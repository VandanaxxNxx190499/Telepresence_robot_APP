#!/usr/bin/env python3
"""
Small SLAM visualization test — sends fake robot trajectory to vision server.
No ORB-SLAM3 or ROS required. Draws a path on the dashboard SLAM panel.

Usage:
  1. npm run dev:vision    (terminal 1)
  2. npm run start         (terminal 2)
  3. python3 scripts/slam_demo.py   (terminal 3)
  4. Open operator page — see "Visual SLAM" panel with cyan path
"""

import json
import math
import time
import urllib.request

VISION_URL = "http://127.0.0.1:5000/slam"


def post_slam(poses):
    data = json.dumps({"active": True, "poses": poses}).encode()
    req = urllib.request.Request(
        VISION_URL,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=3) as resp:
        return resp.status


def main():
    print("[slam-demo] Sending fake trajectory to", VISION_URL)
    print("[slam-demo] Press Ctrl+C to stop")
    poses = []
    t = 0.0
    try:
        while True:
            # Figure-8 path in meters (simulated)
            x = 1.2 * math.sin(t)
            y = 0.6 * math.sin(t * 2)
            poses.append({"x": round(x, 3), "y": round(y, 3), "z": 0.0})
            if len(poses) > 200:
                poses = poses[-200:]

            try:
                post_slam(poses)
                print(f"\r[slam-demo] poses={len(poses):3d}  pos=({x:+.2f}, {y:+.2f})", end="", flush=True)
            except Exception as e:
                print(f"\n[slam-demo] error: {e} — is vision running? (npm run dev:vision)")

            t += 0.15
            time.sleep(0.3)
    except KeyboardInterrupt:
        print("\n[slam-demo] stopped")


if __name__ == "__main__":
    main()
