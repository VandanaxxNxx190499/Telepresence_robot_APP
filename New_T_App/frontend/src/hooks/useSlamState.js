/**
 * Poll SLAM trajectory from vision server (visualization only).
 */

import { useEffect, useState } from 'react';
import { VISION_API_URL } from '../utils/constants.js';

export function useSlamState(enabled = true) {
  const [slam, setSlam] = useState(null);
  const [online, setOnline] = useState(false);

  useEffect(() => {
    if (!enabled) return undefined;

    const poll = async () => {
      try {
        const res = await fetch(`${VISION_API_URL}/state`);
        if (!res.ok) {
          setOnline(false);
          return;
        }
        const data = await res.json();
        setSlam(data.slam);
        setOnline(true);
      } catch {
        setOnline(false);
      }
    };

    poll();
    const id = setInterval(poll, 1500);
    return () => clearInterval(id);
  }, [enabled]);

  return { slam, online };
}
