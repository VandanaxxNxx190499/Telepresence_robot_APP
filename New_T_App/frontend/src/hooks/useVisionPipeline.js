/**
 * Vision pipeline — captures camera frames, runs YOLOv8 + MediaPipe via Python service.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { VISION_API_URL, VISION_FRAME_INTERVAL_MS } from '../utils/constants.js';

export function useVisionPipeline({
  videoStream,
  enabled,
  navigationMode,
  ultrasonic,
}) {
  const [vision, setVision] = useState(null);
  const [slam, setSlam] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [visionOnline, setVisionOnline] = useState(false);
  const [framesAnalyzed, setFramesAnalyzed] = useState(0);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const intervalRef = useRef(null);

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch(`${VISION_API_URL}/health`);
      setVisionOnline(res.ok);
      if (!res.ok) setError('Vision service unavailable');
      return res.ok;
    } catch {
      setVisionOnline(false);
      setError('Vision service offline — run: python3 vision/server.py');
      return false;
    }
  }, []);

  const syncUltrasonic = useCallback(async () => {
    if (!ultrasonic) return;
    try {
      await fetch(`${VISION_API_URL}/ultrasonic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ultrasonic),
      });
    } catch {
      /* vision offline */
    }
  }, [ultrasonic]);

  const setMode = useCallback(async (mode) => {
    try {
      await fetch(`${VISION_API_URL}/mode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
    } catch {
      /* ignore */
    }
  }, []);

  const captureAndAnalyze = useCallback(async () => {
    if (!videoStream || !enabled) return;

    const track = videoStream.getVideoTracks()[0];
    if (!track || track.readyState === 'ended') {
      setError('No active camera stream — connect phone viewer or enable laptop camera');
      return;
    }

    let video = videoRef.current;
    if (!video) {
      video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      videoRef.current = video;
    }

    if (video.srcObject !== videoStream) {
      video.srcObject = videoStream;
      await video.play().catch(() => {});
    }

    if (video.videoWidth === 0) {
      await new Promise((resolve) => {
        if (video.videoWidth > 0) {
          resolve();
          return;
        }
        video.onloadeddata = () => resolve();
        setTimeout(resolve, 500);
      });
    }

    if (video.videoWidth === 0) return;

    let canvas = canvasRef.current;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvasRef.current = canvas;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.65));
    if (!blob) return;

    setRunning(true);
    try {
      const res = await fetch(`${VISION_API_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: await blobToBase64(blob),
        }),
      });

      if (!res.ok) throw new Error('Vision analyze failed');
      const data = await res.json();
      setVision(data);
      setFramesAnalyzed((n) => n + 1);
      setVisionOnline(true);
      setError(null);
    } catch (err) {
      setError(err.message || 'Vision service error');
      await checkHealth();
    } finally {
      setRunning(false);
    }
  }, [videoStream, enabled, checkHealth]);

  useEffect(() => {
    if (!enabled) return undefined;
    checkHealth();
    setMode(navigationMode);
    const healthId = setInterval(checkHealth, 5000);
    return () => clearInterval(healthId);
  }, [enabled, navigationMode, setMode, checkHealth]);

  useEffect(() => {
    syncUltrasonic();
  }, [syncUltrasonic]);

  useEffect(() => {
    if (!enabled || !videoStream) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return undefined;
    }

    captureAndAnalyze();
    intervalRef.current = setInterval(captureAndAnalyze, VISION_FRAME_INTERVAL_MS);
    return () => clearInterval(intervalRef.current);
  }, [enabled, videoStream, captureAndAnalyze]);

  useEffect(() => {
    if (!enabled) return undefined;
    const pollSlam = async () => {
      try {
        const res = await fetch(`${VISION_API_URL}/state`);
        if (res.ok) {
          const data = await res.json();
          setSlam(data.slam);
        }
      } catch {
        /* offline */
      }
    };
    pollSlam();
    const id = setInterval(pollSlam, 2000);
    return () => clearInterval(id);
  }, [enabled]);

  return {
    vision,
    slam,
    running,
    error,
    visionOnline,
    framesAnalyzed,
    refresh: captureAndAnalyze,
  };
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
