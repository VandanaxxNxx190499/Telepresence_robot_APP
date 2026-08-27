import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useWebRTC } from '../../hooks/useWebRTC.js';
import { useRobotControls } from '../../hooks/useRobotControls.js';
import { useKeyboardTeleop } from '../../hooks/useKeyboardTeleop.js';
import { useRosBridge } from '../../hooks/useRosBridge.js';
import { useNavigationMode } from '../../hooks/useNavigationMode.js';
import { useVisionPipeline } from '../../hooks/useVisionPipeline.js';
import { useAutoNavigation } from '../../hooks/useAutoNavigation.js';
import { useRobot } from '../../hooks/useRobot.js';
import { ROLES } from '../../utils/roles.js';
import { DEFAULT_ROOM_ID, NAVIGATION_MODES, OBSTACLE_STOP_CM } from '../../utils/constants.js';
import { SideBySideVideo } from '../video/SideBySideVideo.jsx';
import { ConnectionBanner, connectionTypeFromRtc } from '../video/ConnectionBanner.jsx';
import { ConnectionStatus } from '../video/ConnectionStatus.jsx';
import { StatusBar } from '../telemetry/StatusBar.jsx';
import { RobotConnectionPanel } from '../telemetry/RobotConnectionPanel.jsx';
import { DirectionPad } from '../robot/DirectionPad.jsx';
import { VerticalSpeedSlider } from '../robot/VerticalSpeedSlider.jsx';
import { NavigationModePanel } from '../robot/NavigationModePanel.jsx';
import { EmergencyStop } from '../robot/EmergencyStop.jsx';
import { VisionOverlay } from '../vision/VisionOverlay.jsx';
import { PersonFollowPanel } from '../vision/PersonFollowPanel.jsx';
import { FaceOrientationPanel } from '../vision/FaceOrientationPanel.jsx';
import { SlamMapPanel } from '../vision/SlamMapPanel.jsx';
import { useSlamState } from '../../hooks/useSlamState.js';

export function OperatorDashboard({ roomId: initialRoom = DEFAULT_ROOM_ID }) {
  const [roomId] = useState(initialRoom);
  const [ready, setReady] = useState(false);
  const [speed, setSpeed] = useState(512);

  const webrtc = useWebRTC({ roomId, role: ROLES.OPERATOR });
  const robot = useRobot();
  const telemetry = robot.telemetry;
  const ros = useRosBridge(false);

  const nav = useNavigationMode({
    rosPublishMode: ros.publishMode,
    onEspAutoOn: () => {},
    onEspAutoOff: () => {},
  });

  const controls = useRobotControls({
    isAutoMode: nav.isAutoMode,
    distance: telemetry.status.distance,
    obstacle: telemetry.status.obstacle,
  });

  const ultrasonic = {
    front: telemetry.status.distance,
    obstacle: telemetry.status.obstacle,
  };

  const visionEnabled = nav.mode === NAVIGATION_MODES.PERSON_FOLLOW;

  const cameraStream = webrtc.remoteStream ?? webrtc.localStream;
  const cameraSource = webrtc.remoteStream
    ? 'Robot camera (phone)'
    : webrtc.localStream
      ? 'Laptop camera (fallback)'
      : 'No camera';

  const slamPoll = useSlamState(ready);

  const vision = useVisionPipeline({
    videoStream: cameraStream,
    enabled: ready && visionEnabled,
    navigationMode: nav.mode,
    ultrasonic,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await webrtc.startSession();
        if (!cancelled) setReady(true);
      } catch (err) {
        console.error('[operator] session start failed', err);
      }
    })();
    return () => {
      cancelled = true;
      webrtc.stopSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  useEffect(() => {
    if (ready) controls.setSpeed(speed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // Stop ESP if it reports forward while ultrasonic safety is active
  useEffect(() => {
    const blocked =
      telemetry.status.obstacle ||
      (telemetry.status.distance != null && telemetry.status.distance < OBSTACLE_STOP_CM);
    if (blocked && telemetry.status.state === 'FORWARD') {
      controls.stop();
    }
  }, [
    telemetry.status.obstacle,
    telemetry.status.distance,
    telemetry.status.state,
    controls,
  ]);

  const handleMove = useCallback(
    (action, opts) => {
      if (!opts?.auto && !nav.isManual) return;
      const map = {
        forward: controls.forward,
        backward: controls.backward,
        left: controls.left,
        right: controls.right,
      };
      map[action]?.(opts);
    },
    [controls, nav.isManual]
  );

  useKeyboardTeleop({
    enabled: ready && nav.isManual,
    isAutoMode: !nav.isManual,
    onMove: handleMove,
    onStop: controls.stop,
  });

  useAutoNavigation({
    enabled: ready && !nav.isManual,
    navigationMode: nav.mode,
    navCommand: vision.vision?.navigation || ros.telemetry.navigation,
    onMove: handleMove,
    onStop: controls.stop,
  });

  const conn = connectionTypeFromRtc(
    webrtc.rtcStatus,
    webrtc.signalingStatus,
    webrtc.roomStatus.peerCount
  );

  const handleSpeedChange = (v) => {
    setSpeed(v);
    controls.setSpeed(v);
  };

  const headPose = vision.vision?.head_pose || ros.telemetry.headPose;
  const slamData = slamPoll.slam || vision.slam || ros.telemetry.slam;

  const mergedStatus = {
    ...telemetry.status,
    distance: telemetry.status.distance ?? ros.telemetry.distance ?? null,
    obstacle: telemetry.status.obstacle || Boolean(ros.telemetry.obstacle),
    mode: nav.mode,
  };

  return (
    <div className="mx-auto max-w-[1400px] p-4 md:p-5">
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 text-center"
      >
        <h1 className="tele-title">🤖 Telepresence Robot Control</h1>
        <p className="mt-2 text-sm text-lime-200/80">Operator · Room: {roomId}</p>
        <div className="mt-3 flex justify-center">
          <ConnectionStatus
            signalingStatus={webrtc.signalingStatus}
            rtcStatus={webrtc.rtcStatus}
            wifiConnected={telemetry.wifiConnected}
          />
        </div>
      </motion.header>

      {webrtc.error && (
        <div className="mb-3 rounded-lg bg-red-900/50 px-3 py-2 text-center text-sm text-red-200">
          {webrtc.error}
        </div>
      )}

      {visionEnabled && !vision.visionOnline && (
        <div className="mb-3 rounded-lg border border-amber-400/40 bg-amber-900/30 px-3 py-2 text-center text-sm text-amber-100">
          Vision service offline — in a second terminal run:{' '}
          <code className="text-amber-200">cd ~/New_T_App && npm run dev:vision</code>
        </div>
      )}

      {visionEnabled && !cameraStream && (
        <div className="mb-3 rounded-lg border border-red-400/40 bg-red-900/30 px-3 py-2 text-center text-sm text-red-100">
          No camera stream — connect phone viewer or allow laptop camera for person detection
        </div>
      )}

      <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
        <section className="tele-panel relative flex min-h-[45vh] flex-col p-4 lg:min-h-[55vh]">
          <ConnectionBanner message={conn.message} type={conn.type} />
          <div className="relative flex-1">
            <SideBySideVideo
              localStream={webrtc.localStream}
              remoteStream={webrtc.remoteStream}
              localLabel="📹 Local Video (You)"
              remoteLabel="📱 Robot Camera"
              mainIsRemote
              localMirrored
              audioEnabled={webrtc.audioEnabled}
              videoEnabled={webrtc.videoEnabled}
              onToggleAudio={webrtc.toggleAudio}
              onToggleVideo={webrtc.toggleVideo}
            />
            {visionEnabled && (
              <VisionOverlay vision={vision.vision} headPose={headPose} />
            )}
          </div>
          <p className="mt-3 text-center text-sm text-lime-300/70">
            {nav.isManual
              ? 'Manual: Arrow keys + WASD · hold to move · ultrasonic safety always on'
              : `Auto: ${nav.mode} · ultrasonic safety overrides follow`}
          </p>
        </section>

        <div className="space-y-4">
          <RobotConnectionPanel
            wifiConnected={telemetry.wifiConnected}
            error={telemetry.error}
            lastUpdate={telemetry.lastUpdate}
            status={mergedStatus}
            storedEntries={telemetry.storedEntries}
            distance={telemetry.status.distance}
            onEspIpChange={robot.refresh}
            onRetry={robot.refresh}
          />
          {visionEnabled && (
            <PersonFollowPanel
              visionOnline={vision.visionOnline}
              visionRunning={vision.running}
              framesAnalyzed={vision.framesAnalyzed}
              cameraSource={cameraSource}
              personDetected={Boolean(vision.vision?.target_person)}
              targetPerson={vision.vision?.target_person}
              navigation={vision.vision?.navigation}
              ultrasonicDistance={telemetry.status.distance}
              error={vision.error}
              activeMotion={controls.activeMotion}
            />
          )}
          {visionEnabled && (
            <FaceOrientationPanel headPose={headPose} rosConnected={false} />
          )}
          <SlamMapPanel
            slamData={slamData}
            rosConnected={ros.connected}
            visionOnline={slamPoll.online}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_260px]">
        <section className="tele-panel p-4">
          <h2 className="mb-4 text-center text-lg font-semibold text-lime-300">🎮 Manual Control</h2>
          <div className="flex flex-col items-center gap-6 md:flex-row md:justify-center">
            <DirectionPad
              onForward={controls.forward}
              onBackward={controls.backward}
              onLeft={controls.left}
              onRight={controls.right}
              onStop={controls.stop}
              disabled={!nav.isManual}
              activeState={mergedStatus.state}
            />
            <VerticalSpeedSlider
              value={speed}
              onChange={handleSpeedChange}
              disabled={!nav.isManual}
            />
          </div>
          <div className="mx-auto mt-4 max-w-xs">
            <EmergencyStop onStop={controls.emergencyStop} />
          </div>
        </section>

        <aside className="tele-panel p-4">
          <NavigationModePanel
            mode={nav.mode}
            onModeChange={nav.setNavigationMode}
            rosConnected={ros.connected}
            visionRunning={vision.running}
            navReason={vision.vision?.navigation?.reason}
          />
        </aside>
      </div>

      <StatusBar
        status={mergedStatus}
        rtcStatus={webrtc.rtcStatus}
        signalingStatus={webrtc.signalingStatus}
        obstacle={mergedStatus.obstacle}
        showRobotFields
      />
    </div>
  );
}
