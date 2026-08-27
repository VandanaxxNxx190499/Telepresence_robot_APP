"""
Vision pipeline: YOLOv8 person detection + MediaPipe Face Mesh head pose.
No custom training — uses pretrained models only.
"""

import base64
import io
import threading
import time

import cv2
import numpy as np
from flask import Flask, jsonify, request
from flask_cors import CORS

from head_pose import estimate_head_pose
from navigation_controller import (
    NavMode,
    PersonDetection,
    UltrasonicState,
    compute_navigation,
)

app = Flask(__name__)
CORS(app)

# Lazy-loaded models
_yolo = None
_face_mesh = None
_lock = threading.Lock()

# Shared state for ROS bridge / polling
_state = {
    "person": None,
    "head_pose": None,
    "navigation": None,
    "mode": NavMode.MANUAL.value,
    "ultrasonic": {"front": None, "left": None, "right": None, "obstacle": False},
    "slam": {"poses": [], "active": False},
    "ts": 0,
}


def get_yolo():
    global _yolo
    if _yolo is None:
        from ultralytics import YOLO

        _yolo = YOLO("yolov8n.pt")
    return _yolo


def get_face_mesh():
    global _face_mesh
    if _face_mesh is None:
        import mediapipe as mp

        _face_mesh = mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.5,
        )
    return _face_mesh


def decode_image():
    if request.content_type and "json" in request.content_type:
        data = request.get_json(silent=True) or {}
        b64 = data.get("image", "")
        if b64.startswith("data:"):
            b64 = b64.split(",", 1)[1]
        raw = base64.b64decode(b64)
        arr = np.frombuffer(raw, dtype=np.uint8)
        return cv2.imdecode(arr, cv2.IMREAD_COLOR)

    raw = request.get_data()
    arr = np.frombuffer(raw, dtype=np.uint8)
    return cv2.imdecode(arr, cv2.IMREAD_COLOR)


def detect_persons(frame):
    model = get_yolo()
    h, w = frame.shape[:2]
    results = model(frame, verbose=False, classes=[0])  # class 0 = person

    persons = []
    best = None
    best_area = 0

    for r in results:
        for box in r.boxes:
            conf = float(box.conf[0])
            if conf < 0.35:
                continue
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            cx = ((x1 + x2) / 2) / w
            cy = ((y1 + y2) / 2) / h
            bw = (x2 - x1) / w
            bh = (y2 - y1) / h
            entry = {
                "x": round(cx, 4),
                "y": round(cy, 4),
                "width": round(bw, 4),
                "height": round(bh, 4),
                "confidence": round(conf, 3),
                "bbox_px": [int(x1), int(y1), int(x2), int(y2)],
            }
            persons.append(entry)
            area = bw * bh
            if area > best_area:
                best_area = area
                best = entry

    return persons, best, w, h


def detect_face_pose(frame):
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    mesh = get_face_mesh()
    result = mesh.process(rgb)
    if not result.multi_face_landmarks:
        return None

    lm = result.multi_face_landmarks[0].landmark
    h, w = frame.shape[:2]
    pose = estimate_head_pose(lm, w, h)
    if not pose:
        return None

    return {
        **pose,
        "face_detected": True,
        "landmark_count": len(lm),
    }


def try_publish_ros(payload):
    try:
        import rospy
        from std_msgs.msg import String

        if not hasattr(try_publish_ros, "_pub"):
            try_publish_ros._pub = rospy.Publisher(
                "/telepresence/vision", String, queue_size=10
            )
        import json

        try_publish_ros._pub.publish(String(data=json.dumps(payload)))
    except Exception:
        pass


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"ok": True, "service": "telepresence-vision"})


@app.route("/state", methods=["GET"])
def get_state():
    with _lock:
        return jsonify(_state)


@app.route("/mode", methods=["POST"])
def set_mode():
    data = request.get_json(silent=True) or {}
    mode = data.get("mode", NavMode.MANUAL.value)
    with _lock:
        _state["mode"] = mode
    return jsonify({"ok": True, "mode": mode})


@app.route("/ultrasonic", methods=["POST"])
def set_ultrasonic():
    data = request.get_json(silent=True) or {}
    with _lock:
        _state["ultrasonic"] = {
            "front": data.get("front") or data.get("distance"),
            "left": data.get("left"),
            "right": data.get("right"),
            "obstacle": bool(data.get("obstacle")),
        }
    return jsonify({"ok": True})


@app.route("/slam", methods=["POST"])
def set_slam():
    """ORB-SLAM3 bridge posts trajectory poses here."""
    data = request.get_json(silent=True) or {}
    with _lock:
        _state["slam"] = {
            "active": bool(data.get("active")),
            "poses": data.get("poses", [])[:500],
        }
    return jsonify({"ok": True})


@app.route("/analyze", methods=["POST"])
def analyze():
    frame = decode_image()
    if frame is None:
        return jsonify({"error": "Invalid image"}), 400

    with _lock:
        mode_str = _state["mode"]
        ultra_data = dict(_state["ultrasonic"])

    persons, best, fw, fh = detect_persons(frame)
    head_pose = detect_face_pose(frame)

    person_det = None
    if best:
        person_det = PersonDetection(
            x=best["x"],
            y=best["y"],
            width=best["width"],
            height=best["height"],
            confidence=best["confidence"],
        )

    ultra = UltrasonicState(
        front=ultra_data.get("front"),
        left=ultra_data.get("left"),
        right=ultra_data.get("right"),
        obstacle=ultra_data.get("obstacle", False),
    )

    try:
        nav_mode = NavMode(mode_str)
    except ValueError:
        nav_mode = NavMode.MANUAL

    nav_cmd = compute_navigation(nav_mode, ultra, person_det)

    payload = {
        "frame_width": fw,
        "frame_height": fh,
        "persons": persons,
        "target_person": best,
        "head_pose": head_pose,
        "navigation": nav_cmd.to_dict(),
        "mode": mode_str,
        "ultrasonic": ultra_data,
        "ts": int(time.time() * 1000),
    }

    with _lock:
        _state.update(
            {
                "person": best,
                "head_pose": head_pose,
                "navigation": nav_cmd.to_dict(),
                "ts": payload["ts"],
            }
        )

    try_publish_ros(payload)
    return jsonify(payload)


if __name__ == "__main__":
    import os

    port = int(os.environ.get("VISION_PORT", "5000"))
    print(f"[vision] YOLOv8 + MediaPipe on http://0.0.0.0:{port}")
    app.run(host="0.0.0.0", port=port, threaded=True)
