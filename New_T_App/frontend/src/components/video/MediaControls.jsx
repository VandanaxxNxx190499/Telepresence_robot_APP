export function MediaControls({
  audioEnabled,
  videoEnabled,
  onToggleAudio,
  onToggleVideo,
  onFullscreen,
}) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <button
        type="button"
        className={`tele-btn ${videoEnabled ? 'tele-btn-active' : ''}`}
        onClick={onToggleVideo}
      >
        {videoEnabled ? '📷 Camera ON' : '📷 Camera OFF'}
      </button>
      <button
        type="button"
        className={`tele-btn ${audioEnabled ? 'tele-btn-active' : ''}`}
        onClick={onToggleAudio}
      >
        {audioEnabled ? '🎤 Microphone ON' : '🎤 Microphone OFF'}
      </button>
      {onFullscreen && (
        <button type="button" className="tele-btn" onClick={onFullscreen}>
          ⛶ Fullscreen
        </button>
      )}
    </div>
  );
}
