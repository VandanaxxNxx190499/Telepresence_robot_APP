export function EmergencyStop({ onStop }) {
  return (
    <button type="button" className="tele-btn tele-btn-danger w-full py-3 font-bold tracking-wide" onClick={onStop}>
      EMERGENCY STOP
    </button>
  );
}
