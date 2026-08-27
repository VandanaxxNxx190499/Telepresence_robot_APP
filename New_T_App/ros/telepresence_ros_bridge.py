#!/usr/bin/env python3
"""
ROS nodes for telepresence robot (optional — requires ROS + rospy).

Topics published:
  /telepresence/person_bbox   geometry_msgs/Point (x,y = center norm, z = area)
  /telepresence/head_pose     geometry_msgs/Vector3 (yaw, pitch, roll)
  /telepresence/nav_command   std_msgs/String (JSON motor command)
  /telepresence/mode          std_msgs/String

Topics subscribed:
  /ultrasonic/front, /ultrasonic/left, /ultrasonic/right  sensor_msgs/Range
  /orb_slam3/camera_pose   geometry_msgs/PoseStamped  (ORB-SLAM3 output)

Run:
  source /opt/ros/noetic/setup.bash   # or Humble
  python3 ros/telepresence_ros_bridge.py
"""

import json
import threading
import urllib.request

try:
    import rospy
    from geometry_msgs.msg import Point, PoseStamped, Vector3
    from sensor_msgs.msg import Range
    from std_msgs.msg import String

    HAS_ROS = True
except ImportError:
    HAS_ROS = False

VISION_URL = "http://127.0.0.1:5000"


def post_json(path, data):
    req = urllib.request.Request(
        f"{VISION_URL}{path}",
        data=json.dumps(data).encode(),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=2) as resp:
        return json.loads(resp.read())


class TelepresenceRosBridge:
    def __init__(self):
        rospy.init_node("telepresence_ros_bridge", anonymous=True)

        self.ultra = {"front": None, "left": None, "right": None, "obstacle": False}

        rospy.Subscriber("/ultrasonic/front", Range, self._ultra_cb, "front")
        rospy.Subscriber("/ultrasonic/left", Range, self._ultra_cb, "left")
        rospy.Subscriber("/ultrasonic/right", Range, self._ultra_cb, "right")
        rospy.Subscriber("/telepresence/mode_set", String, self._mode_cb)
        rospy.Subscriber("/orb_slam3/camera_pose", PoseStamped, self._slam_cb)

        self.pub_person = rospy.Publisher("/telepresence/person_bbox", Point, queue_size=10)
        self.pub_head = rospy.Publisher("/telepresence/head_pose", Vector3, queue_size=10)
        self.pub_nav = rospy.Publisher("/telepresence/nav_command", String, queue_size=10)
        self.pub_mode = rospy.Publisher("/telepresence/mode", String, queue_size=10)
        self.pub_slam = rospy.Publisher("/telepresence/slam_status", String, queue_size=10)

        self.slam_poses = []
        threading.Thread(target=self._sync_ultra_loop, daemon=True).start()

    def _ultra_cb(self, msg, side):
        cm = round(msg.range * 100, 1) if msg.range >= 0 else None
        self.ultra[side] = cm
        front = self.ultra.get("front")
        self.ultra["obstacle"] = front is not None and front < 20

    def _mode_cb(self, msg):
        post_json("/mode", {"mode": msg.data})
        self.pub_mode.publish(msg)

    def _slam_cb(self, msg):
        p = msg.pose.position
        q = msg.pose.orientation
        self.slam_poses.append(
            {"x": p.x, "y": p.y, "z": p.z, "qx": q.x, "qy": q.y, "qz": q.z, "qw": q.w}
        )
        if len(self.slam_poses) > 500:
            self.slam_poses = self.slam_poses[-500:]
        post_json("/slam", {"active": True, "poses": self.slam_poses})
        self.pub_slam.publish(String(data=json.dumps({"poses": len(self.slam_poses)})))

    def _sync_ultra_loop(self):
        rate = rospy.Rate(5)
        while not rospy.is_shutdown():
            try:
                post_json("/ultrasonic", self.ultra)
            except Exception:
                pass
            rate.sleep()

    def publish_vision_result(self, result):
        person = result.get("target_person")
        if person:
            pt = Point(
                x=person["x"],
                y=person["y"],
                z=person["width"] * person["height"],
            )
            self.pub_person.publish(pt)

        head = result.get("head_pose")
        if head:
            self.pub_head.publish(
                Vector3(x=head["yaw"], y=head["pitch"], z=head["roll"])
            )

        nav = result.get("navigation")
        if nav:
            self.pub_nav.publish(String(data=json.dumps(nav)))


def main():
    if not HAS_ROS:
        print("[ros] rospy not found — install ROS or run vision/server.py standalone")
        return

    bridge = TelepresenceRosBridge()
    rospy.loginfo("telepresence_ros_bridge running")
    rospy.spin()


if __name__ == "__main__":
    main()
