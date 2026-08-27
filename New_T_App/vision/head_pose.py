"""Estimate head yaw, pitch, roll from MediaPipe Face Mesh landmarks."""

import math
import numpy as np

# 6 key landmarks for solvePnP (nose tip, chin, L/R eye outer, L/R mouth corner)
POSE_LANDMARKS = [1, 152, 33, 263, 61, 291]

# Generic 3D face model points (mm), origin at nose bridge
MODEL_POINTS = np.array(
    [
        (0.0, 0.0, 0.0),
        (0.0, -63.6, -12.5),
        (-43.3, 32.7, -26.0),
        (43.3, 32.7, -26.0),
        (-28.9, -28.9, -24.9),
        (28.9, -28.9, -24.9),
    ],
    dtype=np.float64,
)


def _rotation_matrix_to_euler(rmat):
    sy = math.sqrt(rmat[0, 0] ** 2 + rmat[1, 0] ** 2)
    if sy > 1e-6:
        pitch = math.degrees(math.atan2(-rmat[2, 0], sy))
        yaw = math.degrees(math.atan2(rmat[1, 0], rmat[0, 0]))
        roll = math.degrees(math.atan2(rmat[2, 1], rmat[2, 2]))
    else:
        pitch = math.degrees(math.atan2(-rmat[2, 0], sy))
        yaw = math.degrees(math.atan2(-rmat[1, 2], rmat[1, 1]))
        roll = 0.0
    return {"yaw": round(yaw, 1), "pitch": round(pitch, 1), "roll": round(roll, 1)}


def estimate_head_pose(landmarks, image_width, image_height):
    """
    @param landmarks: MediaPipe normalized landmarks list
    @returns dict with yaw, pitch, roll in degrees or None
    """
    import cv2

    if not landmarks or len(landmarks) < 300:
        return None

    image_points = []
    for idx in POSE_LANDMARKS:
        lm = landmarks[idx]
        image_points.append((lm.x * image_width, lm.y * image_height))
    image_points = np.array(image_points, dtype=np.float64)

    focal = image_width
    cam_matrix = np.array(
        [[focal, 0, image_width / 2], [0, focal, image_height / 2], [0, 0, 1]],
        dtype=np.float64,
    )
    dist = np.zeros((4, 1))

    ok, rvec, tvec = cv2.solvePnP(
        MODEL_POINTS, image_points, cam_matrix, dist, flags=cv2.SOLVEPNP_ITERATIVE
    )
    if not ok:
        return None

    rmat, _ = cv2.Rodrigues(rvec)
    return _rotation_matrix_to_euler(rmat)
