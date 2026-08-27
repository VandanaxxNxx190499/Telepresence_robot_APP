/**
 * Video layout matching the original telepresence_app.zip:
 * side-by-side panels, click to enlarge (local vs remote), not PiP overlay.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MediaControls } from './MediaControls.jsx';

function VideoTile({ stream, label, isLarge, onClick, mirrored, muted }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.srcObject = stream || null;
  }, [stream]);

  return (
    <motion.div
      layout
      onClick={onClick}
      className={`video-tile group relative cursor-pointer overflow-hidden rounded-xl bg-black shadow-lg transition-all duration-300 ${
        isLarge ? 'min-h-[200px] flex-1' : 'h-[140px] w-full shrink-0 md:h-[180px] md:w-[220px]'
      }`}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={`h-full w-full object-cover ${mirrored ? '-scale-x-100' : ''}`}
      />
      {!stream && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <p className="text-sm text-lime-300/70">Waiting for stream…</p>
        </div>
      )}
      <div className="absolute bottom-0 left-0 right-0 bg-tele-primary/90 py-2 text-center text-sm font-semibold text-white backdrop-blur-sm">
        {label}
      </div>
      <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white opacity-0 transition group-hover:opacity-100">
        Click to enlarge
      </span>
    </motion.div>
  );
}

export function SideBySideVideo({
  localStream,
  remoteStream,
  localLabel,
  remoteLabel,
  mainIsRemote = true,
  localMirrored = true,
  audioEnabled,
  videoEnabled,
  onToggleAudio,
  onToggleVideo,
  showControls = true,
}) {
  const containerRef = useRef(null);
  const [mainVideo, setMainVideo] = useState(mainIsRemote ? 'remote' : 'local');

  const swap = useCallback(
    (type) => {
      if (type === mainVideo) return;
      setMainVideo(type);
    },
    [mainVideo]
  );

  const remoteLarge = mainVideo === 'remote';
  const localLarge = mainVideo === 'local';

  const enterFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  return (
    <div className="flex h-full flex-col gap-3">
      <div
        ref={containerRef}
        className={`video-fullscreen flex flex-1 flex-col gap-2 md:flex-row md:gap-3 ${
          localLarge ? 'md:[&>*:first-child]:order-2' : ''
        }`}
      >
        <VideoTile
          stream={localStream}
          label={localLabel}
          isLarge={localLarge}
          onClick={() => swap('local')}
          mirrored={localMirrored}
          muted
        />
        <VideoTile
          stream={remoteStream}
          label={remoteLabel}
          isLarge={remoteLarge}
          onClick={() => swap('remote')}
          mirrored={false}
          muted={false}
        />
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
