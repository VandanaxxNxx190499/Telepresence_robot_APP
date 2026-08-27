import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { isSecureMediaContext, mediaAccessHelpMessage } from '../../utils/mediaDevices.js';
import { useWebRTC } from '../../hooks/useWebRTC.js';
import { ROLES } from '../../utils/roles.js';
import { DEFAULT_ROOM_ID } from '../../utils/constants.js';
import { SideBySideVideo } from '../video/SideBySideVideo.jsx';
import { ConnectionBanner, connectionTypeFromRtc } from '../video/ConnectionBanner.jsx';
import { StatusBar } from '../telemetry/StatusBar.jsx';

/**
 * Mobile robot camera — video only (no robot controls), same layout as original call UI.
 */
export function ViewerDashboard({ roomId: initialRoom = DEFAULT_ROOM_ID }) {
  const [roomId] = useState(initialRoom);
  const webrtc = useWebRTC({ roomId, role: ROLES.VIEWER });

  useEffect(() => {
    webrtc.startSession();
    return () => webrtc.stopSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const conn = connectionTypeFromRtc(
    webrtc.rtcStatus,
    webrtc.signalingStatus,
    webrtc.roomStatus.peerCount
  );

  return (
    <div className="mx-auto max-w-[1400px] p-4">
      <motion.header
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mb-4 text-center"
      >
        <h1 className="tele-title text-xl md:text-2xl">📱 Robot Camera</h1>
        <p className="mt-1 text-sm text-lime-200/70">Viewer only · no robot controls</p>
      </motion.header>

      {!isSecureMediaContext() && (
        <div className="mb-3 rounded-lg border border-amber-400/50 bg-amber-900/40 px-3 py-3 text-center text-sm text-amber-100">
          <strong>HTTPS required for camera on phone.</strong>
          <br />
          On laptop run: <code className="text-amber-200">npm run start:https</code>
          <br />
          Then open: <code className="text-amber-200">https://&lt;LAPTOP_IP&gt;:3000/#/viewer?room=robot-1</code>
        </div>
      )}

      {webrtc.error && (
        <div className="mb-3 rounded-lg bg-red-900/50 px-3 py-2 text-center text-sm text-red-200">
          {webrtc.error}
        </div>
      )}

      <section className="tele-panel min-h-[70vh] p-4">
        <ConnectionBanner message={conn.message} type={conn.type} />
        <SideBySideVideo
          localStream={webrtc.localStream}
          remoteStream={webrtc.remoteStream}
          localLabel="📹 Your camera"
          remoteLabel="💻 Operator"
          mainIsRemote
          localMirrored
          audioEnabled={webrtc.audioEnabled}
          videoEnabled={webrtc.videoEnabled}
          onToggleAudio={webrtc.toggleAudio}
          onToggleVideo={webrtc.toggleVideo}
        />
      </section>

      <StatusBar
        status={{}}
        rtcStatus={webrtc.rtcStatus}
        signalingStatus={webrtc.signalingStatus}
        obstacle={false}
        showRobotFields={false}
      />

      <p className="mt-4 text-center text-xs text-lime-200/50">
        Open operator dashboard on laptop with the same room: <strong>{roomId}</strong>
      </p>
    </div>
  );
}
