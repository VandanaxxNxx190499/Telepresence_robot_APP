import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export function VideoPanel({
  stream,
  label,
  isMain = false,
  onClick,
  mirrored = false,
  muted = true,
  placeholder = 'Waiting for stream…',
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (stream) {
      video.srcObject = stream;
    } else {
      video.srcObject = null;
    }
  }, [stream]);

  return (
    <motion.div
      layout
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
      className={`video-fullscreen group relative overflow-hidden rounded-xl border border-cyan-500/25 bg-black/80 ${onClick ? 'cursor-pointer' : ''} ${isMain ? 'h-full min-h-[240px] w-full' : 'h-full w-full'}`}
      whileHover={onClick ? { scale: 1.01 } : {}}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={`h-full w-full object-cover ${mirrored ? '-scale-x-100' : ''}`}
      />
      {!stream && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-900 to-cyber-bg">
          <p className="font-mono text-sm text-cyan-500/60 animate-pulse">{placeholder}</p>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
      <span className="absolute left-3 top-3 rounded-md bg-black/60 px-2 py-1 font-mono text-xs text-cyan-300 backdrop-blur-sm">
        {label}
      </span>
      {onClick && (
        <span className="absolute bottom-3 right-3 rounded-md bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] text-cyan-400 opacity-0 group-hover:opacity-100">
          Click to swap
        </span>
      )}
    </motion.div>
  );
}
