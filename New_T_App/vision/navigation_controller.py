"""
Navigation controller — obstacle avoidance OVERRIDES person-following.

Modes:
  MANUAL          — no auto commands (keyboard only)
  PERSON_FOLLOW   — YOLOv8 centering + safe bbox distance
  SAFETY          — ultrasonic avoidance only (stop / steer clear)
"""

from dataclasses import dataclass, asdict
from enum import Enum
from typing import Optional


class NavMode(str, Enum):
    MANUAL = "MANUAL"
    PERSON_FOLLOW = "PERSON_FOLLOW"
    SAFETY = "SAFETY"


# cm — smooth stop when front ultrasonic below this
STOP_DISTANCE_CM = 15
CAUTION_DISTANCE_CM = 25

# bbox area ratio — person too close in frame if above max
TARGET_BBOX_AREA = 0.15
MAX_BBOX_AREA = 0.32
MIN_BBOX_AREA = 0.02

# horizontal tracking — person.x is 0..1, center = 0.5
CENTER_BAND = 0.06   # within this = centered enough to drive forward
TURN_BAND = 0.035    # start turning when person shifts left/right

MAX_LINEAR = 0.35
MAX_ANGULAR = 0.55


@dataclass
class MotorCommand:
    action: str  # forward | backward | left | right | stop
    linear: float = 0.0
    angular: float = 0.0
    reason: str = ""

    def to_dict(self):
        return asdict(self)


@dataclass
class UltrasonicState:
    front: Optional[float] = None
    left: Optional[float] = None
    right: Optional[float] = None
    obstacle: bool = False


@dataclass
class PersonDetection:
    x: float
    y: float
    width: float
    height: float
    confidence: float


def _pick_clear_direction(left_cm, right_cm):
    if left_cm is None and right_cm is None:
        return "left"
    if left_cm is None:
        return "right" if right_cm < left_cm else "left"
    if right_cm is None:
        return "left"
    return "left" if left_cm >= right_cm else "right"


def obstacle_avoidance(ultra: UltrasonicState) -> Optional[MotorCommand]:
    """Returns a command if obstacle logic applies, else None."""
    front = ultra.front
    left = ultra.left
    right = ultra.right
    has_side_sensors = left is not None or right is not None

    if ultra.obstacle or (front is not None and front < STOP_DISTANCE_CM):
        if has_side_sensors:
            turn = _pick_clear_direction(left, right)
            return MotorCommand(
                action=turn,
                linear=0.0,
                angular=MAX_ANGULAR if turn == "left" else -MAX_ANGULAR,
                reason=f"obstacle_stop_front={front}cm",
            )
        return MotorCommand(
            action="stop",
            linear=0.0,
            angular=0.0,
            reason=f"obstacle_stop_front={front}cm",
        )

    if front is not None and front < CAUTION_DISTANCE_CM:
        if has_side_sensors:
            turn = _pick_clear_direction(left, right)
            return MotorCommand(
                action=turn,
                linear=0.05,
                angular=MAX_ANGULAR * 0.6 if turn == "left" else -MAX_ANGULAR * 0.6,
                reason=f"obstacle_caution_front={front}cm",
            )
        return MotorCommand(
            action="backward",
            linear=0.05,
            angular=0.0,
            reason=f"obstacle_caution_front={front}cm",
        )

    return None


def person_follow_command(
    person: Optional[PersonDetection],
    ultra: Optional[UltrasonicState] = None,
) -> MotorCommand:
    # Ultrasonic too close — smooth stop (overrides bbox follow)
    if ultra and ultra.front is not None and ultra.front < STOP_DISTANCE_CM:
        return MotorCommand(
            action="stop",
            linear=0.0,
            angular=0.0,
            reason=f"ultrasonic_close_front={ultra.front}cm",
        )

    if ultra and ultra.obstacle:
        return MotorCommand(action="stop", reason="ultrasonic_obstacle_flag")

    if person is None:
        return MotorCommand(action="stop", reason="no_person_detected")

    area = person.width * person.height
    # negative offset = person left of frame → robot turns left
    # positive offset = person right of frame → robot turns right
    offset_x = person.x - 0.5
    abs_offset = abs(offset_x)

    if area >= MAX_BBOX_AREA:
        return MotorCommand(
            action="stop",
            linear=0.0,
            angular=0.0,
            reason=f"person_too_close_bbox={area:.3f}",
        )

    # Person moved left/right — steer to re-center before / while approaching
    if abs_offset >= TURN_BAND:
        turn = "left" if offset_x < 0 else "right"
        if area < MIN_BBOX_AREA:
            return MotorCommand(
                action=turn,
                linear=0.0,
                angular=MAX_ANGULAR * (0.7 if abs_offset < 0.15 else 1.0),
                reason=f"person_far_steer_x={person.x:.2f}",
            )
        return MotorCommand(
            action=turn,
            linear=0.05 if abs_offset < 0.12 else 0.0,
            angular=MAX_ANGULAR * min(1.0, abs_offset * 4),
            reason=f"person_steer_x={person.x:.2f}",
        )

    # Person centered horizontally — drive forward based on distance
    if area < MIN_BBOX_AREA:
        return MotorCommand(
            action="forward",
            linear=MAX_LINEAR * 0.75,
            angular=0.0,
            reason="person_far_centered_forward",
        )

    if MIN_BBOX_AREA <= area < TARGET_BBOX_AREA:
        return MotorCommand(
            action="forward",
            linear=MAX_LINEAR * 0.5,
            angular=0.0,
            reason="person_centered_follow",
        )

    return MotorCommand(
        action="forward",
        linear=MAX_LINEAR * 0.3,
        angular=0.0,
        reason="person_follow_hold_distance",
    )


def compute_navigation(
    mode: NavMode,
    ultra: UltrasonicState,
    person: Optional[PersonDetection],
) -> MotorCommand:
    """
    Priority: obstacle avoidance ALWAYS overrides person-following.
    """
    avoid = obstacle_avoidance(ultra)
    if avoid is not None:
        return avoid

    if mode == NavMode.MANUAL:
        return MotorCommand(action="stop", reason="manual_mode")

    if mode == NavMode.SAFETY:
        return MotorCommand(action="stop", reason="safety_clear")

    if mode == NavMode.PERSON_FOLLOW:
        return person_follow_command(person, ultra)

    return MotorCommand(action="stop", reason="unknown_mode")
