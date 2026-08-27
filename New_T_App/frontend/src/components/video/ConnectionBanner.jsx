/**
 * Top connection banner — matches original app connection-status bar.
 */

const STYLES = {
  connected: 'bg-gradient-to-r from-emerald-600 to-teal-500',
  connecting: 'bg-gradient-to-r from-amber-500 to-orange-500',
  waiting: 'bg-gradient-to-r from-amber-600 to-yellow-600',
  disconnected: 'bg-gradient-to-r from-red-600 to-red-700',
  error: 'bg-gradient-to-r from-red-700 to-red-800',
};

export function ConnectionBanner({ message, type = 'connecting' }) {
  return (
    <div
      className={`mb-3 rounded-lg px-4 py-2.5 text-center text-sm font-semibold text-white shadow-md ${STYLES[type] || STYLES.connecting}`}
    >
      {message}
    </div>
  );
}

export function connectionTypeFromRtc(rtc, signaling, peerCount) {
  if (rtc === 'connected') return { message: 'Connected!', type: 'connected' };
  if (rtc === 'failed' || rtc === 'disconnected') {
    return { message: 'Connection lost — check peer device', type: 'error' };
  }
  if (signaling === 'in-room' && peerCount < 2) {
    return { message: 'Waiting for another user to join…', type: 'waiting' };
  }
  if (['connecting', 'new'].includes(rtc)) {
    return { message: 'Connecting…', type: 'connecting' };
  }
  if (signaling === 'connected') return { message: 'Joining room…', type: 'connecting' };
  return { message: 'Disconnected', type: 'disconnected' };
}
