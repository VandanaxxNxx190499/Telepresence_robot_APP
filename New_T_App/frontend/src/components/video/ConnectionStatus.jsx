import { StatusBadge } from '../ui/StatusBadge.jsx';

function mapRtcStatus(rtc) {
  if (rtc === 'connected') return 'online';
  if (['connecting', 'new'].includes(rtc)) return 'connecting';
  if (rtc === 'failed' || rtc === 'disconnected') return 'error';
  return 'offline';
}

function mapSignaling(s) {
  if (s === 'in-room') return 'online';
  if (s === 'connected') return 'connecting';
  return 'offline';
}

export function ConnectionStatus({ signalingStatus, rtcStatus, wifiConnected, compact = false }) {
  return (
    <div className={`flex flex-wrap gap-2 ${compact ? 'text-xs' : ''}`}>
      <StatusBadge
        label={`Signaling: ${signalingStatus}`}
        status={mapSignaling(signalingStatus)}
        pulse={signalingStatus === 'connected'}
      />
      <StatusBadge
        label={`WebRTC: ${rtcStatus}`}
        status={mapRtcStatus(rtcStatus)}
        pulse={rtcStatus === 'connecting'}
      />
      {wifiConnected !== undefined && (
        <StatusBadge
          label={wifiConnected ? 'Robot WiFi: OK' : 'Robot WiFi: --'}
          status={wifiConnected ? 'online' : 'offline'}
        />
      )}
    </div>
  );
}
