/**
 * Safe getUserMedia — mobile browsers require HTTPS (secure context).
 * Plain http://192.168.x.x leaves navigator.mediaDevices undefined.
 */

export function isSecureMediaContext() {
  if (typeof window === 'undefined') return true;
  return window.isSecureContext === true;
}

export function getMediaDevicesApi() {
  if (typeof navigator === 'undefined') return null;

  if (navigator.mediaDevices?.getUserMedia) {
    return navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  }

  // Legacy prefixed APIs (older Android WebViews)
  const legacy =
    navigator.getUserMedia ||
    navigator.webkitGetUserMedia ||
    navigator.mozGetUserMedia;

  if (legacy) {
    return (constraints) =>
      new Promise((resolve, reject) => {
        legacy.call(navigator, constraints, resolve, reject);
      });
  }

  return null;
}

export function mediaAccessHelpMessage() {
  const host = typeof window !== 'undefined' ? window.location.host : 'your-laptop-ip';
  if (!isSecureMediaContext()) {
    return (
      `Camera needs HTTPS. On your phone use: https://${host}/#/viewer?room=robot-1 ` +
      `(accept the security warning once). Do not use http:// on mobile.`
    );
  }
  return 'Allow camera and microphone when the browser asks.';
}

/**
 * @param {MediaStreamConstraints} constraints
 * @returns {Promise<MediaStream>}
 */
export async function requestUserMedia(constraints) {
  const getUserMedia = getMediaDevicesApi();

  if (!getUserMedia) {
    throw new Error(mediaAccessHelpMessage());
  }

  try {
    return await getUserMedia(constraints);
  } catch (err) {
    if (err?.name === 'NotAllowedError') {
      throw new Error('Permission denied — allow camera/mic in browser site settings.');
    }
    if (err?.name === 'NotFoundError') {
      throw new Error('No camera or microphone found on this device.');
    }
    throw err;
  }
}
