import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { VideoPanel } from './VideoPanel.jsx';
import { MediaControls } from './MediaControls.jsx';

/**
 * Meet-style layout: main + PiP with click-to-swap.
 * mainIsRemote: operator sees robot (remote) large; viewer sees laptop (remote) large.
 */
export function VideoLayout({
  localStream,
  remoteStream,
  localLabel,
  remoteLabel,
  mainIsRemote = true,
  localMirrored = true,
  showControls = true,
  audioEnabled,
  videoEnabled,
  onToggleAudio,
  onToggleVideo,
}) {
  const containerRef = useRef(null);
  const [swap, setSwap] = useState(false);

  const showRemoteAsMain = swap ? !mainIsRemote : mainIsRemote;

  const mainStream = showRemoteAsMain ? remoteStream : localStream;
  const pipStream = showRemoteAsMain ? localStream : remoteStream;
  const mainLabel = showRemoteAsMain ? remoteLabel : localLabel;
  const pipLabel = showRemoteAsMain ? localLabel : remoteLabel;
  const mainMirrored = !showRemoteAsMain && localMirrored;
  const pipMirrored = showRemoteAsMain && localMirrored;

  const handleSwap = useCallback(() => setSwap((s) => !s), []);

  const enterFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      el.requestFullscreen?.();
    }
  }, []);

  return (
    <div className="flex h-full flex-col gap-3">
      <div
        ref={containerRef}
        className="relative aspect-video w-full flex-1 overflow-hidden rounded-2xl border border-cyan-500/20 shadow-glow md:min-h-[320px] lg:min-h-[400px]"
      >
        <VideoPanel
          stream={mainStream}
          label={mainLabel}
          isMain
          mirrored={mainMirrored}
          muted={!showRemoteAsMain}
          onClick={handleSwap}
        />

        <AnimatePresence mode="popLayout">
          <motion.div
            key={swap ? 'pip-b' : 'pip-a'}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute bottom-3 right-3 z-10 h-[28%] min-h-[80px] w-[35%] min-w-[120px] max-w-[220px] shadow-lg md:h-[30%] md:w-[32%]"
          >
            <VideoPanel
              stream={pipStream}
              label={pipLabel}
              mirrored={pipMirrored}
              muted={showRemoteAsMain}
              onClick={handleSwap}
              placeholder="Local preview"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {showControls && (
        <MediaControls
          audioEnabled={audioEnabled}
          videoEnabled={videoEnabled}
          onToggleAudio={onToggleAudio}
          onToggleVideo={onToggleVideo}
          onFullscreen={enterFullscreen}
        />
      )}
    </div>
  );
}
