/**
 * WebRTC + Socket.IO hook for two-party video/audio.
 * Operator initiates offer when viewer joins; handles ICE, media toggles, connection state.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createSignalingSocket } from '../services/signaling.js';
import { RTC_CONFIG } from '../utils/constants.js';
import { ROLES } from '../utils/roles.js';
import { requestUserMedia } from '../utils/mediaDevices.js';

export function useWebRTC({ roomId, role }) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [signalingStatus, setSignalingStatus] = useState('disconnected');
  const [rtcStatus, setRtcStatus] = useState('new');
  const [roomStatus, setRoomStatus] = useState({
    operatorConnected: false,
    viewerConnected: false,
    peerCount: 0,
  });
  const [error, setError] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);

  const pcRef = useRef(null);
  const socketRef = useRef(null);
  const localStreamRef = useRef(null);
  const makingOfferRef = useRef(false);
  const pendingIceRef = useRef([]);
  const sessionStartedRef = useRef(false);

  const isOperator = role === ROLES.OPERATOR;

  const cleanupPeer = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    setRemoteStream(null);
    setRtcStatus('closed');
  }, []);

  const createPeerConnection = useCallback(() => {
    const pc = new RTCPeerConnection(RTC_CONFIG);

    pc.onicecandidate = (e) => {
      if (e.candidate && socketRef.current?.connected) {
        socketRef.current.emit('ice-candidate', {
          candidate: e.candidate,
          roomId,
        });
      }
    };

    pc.ontrack = (e) => {
      const [stream] = e.streams;
      if (stream) setRemoteStream(stream);
    };

    pc.onconnectionstatechange = () => {
      setRtcStatus(pc.connectionState);
    };

    pc.onnegotiationneeded = async () => {
      if (!isOperator || makingOfferRef.current) return;
      try {
        makingOfferRef.current = true;
        await pc.setLocalDescription(await pc.createOffer());
        socketRef.current?.emit('offer', {
          sdp: pc.localDescription,
          roomId,
        });
      } catch (err) {
        setError(err.message);
      } finally {
        makingOfferRef.current = false;
      }
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    pcRef.current = pc;
    return pc;
  }, [isOperator, roomId]);

  const flushPendingIce = useCallback(async () => {
    const pc = pcRef.current;
    if (!pc?.remoteDescription || pendingIceRef.current.length === 0) return;
    const pending = [...pendingIceRef.current];
    pendingIceRef.current = [];
    for (const candidate of pending) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        /* ignore stale */
      }
    }
  }, []);

  const handleOffer = useCallback(
    async ({ sdp }) => {
      let pc = pcRef.current;
      if (!pc) pc = createPeerConnection();

      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      await flushPendingIce();
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socketRef.current?.emit('answer', { sdp: pc.localDescription, roomId });
    },
    [createPeerConnection, roomId, flushPendingIce]
  );

  const handleAnswer = useCallback(
    async ({ sdp }) => {
      const pc = pcRef.current;
      if (!pc) return;
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      await flushPendingIce();
    },
    [flushPendingIce]
  );

  const handleIce = useCallback(
    async ({ candidate }) => {
      if (!candidate) return;
      const pc = pcRef.current;
      if (!pc?.remoteDescription) {
        pendingIceRef.current.push(candidate);
        return;
      }
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        pendingIceRef.current.push(candidate);
      }
    },
    []
  );

  const startLocalMedia = useCallback(async () => {
    try {
      const stream = await requestUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: true,
      });
      localStreamRef.current = stream;
      setLocalStream(stream);

      if (pcRef.current) {
        stream.getTracks().forEach((track) => {
          pcRef.current.addTrack(track, stream);
        });
      }
      return stream;
    } catch (err) {
      setError(`Camera/mic access denied: ${err.message}`);
      throw err;
    }
  }, []);

  const startSession = useCallback(async () => {
    if (sessionStartedRef.current) return;
    sessionStartedRef.current = true;
    setError(null);

    try {
      await startLocalMedia();
    } catch {
      /* UI still loads; user can fix camera permissions and refresh */
    }

    const socket = createSignalingSocket();
    socketRef.current = socket;

    socket.on('connect', () => setSignalingStatus('connected'));
    socket.on('disconnect', () => {
      setSignalingStatus('disconnected');
      cleanupPeer();
    });

    socket.on('joined', () => {
      setSignalingStatus('in-room');
    });

    socket.on('room-status', (status) => setRoomStatus(status));

    socket.on('peer-joined', () => {
      if (isOperator) createPeerConnection();
    });

    socket.on('peer-left', () => {
      cleanupPeer();
    });

    socket.on('offer', handleOffer);
    socket.on('answer', handleAnswer);
    socket.on('ice-candidate', handleIce);

    socket.on('error', (payload) => setError(payload?.message || 'Signaling error'));

    socket.connect();
    socket.emit('join-room', { roomId, role });
  }, [
    roomId,
    role,
    isOperator,
    startLocalMedia,
    createPeerConnection,
    cleanupPeer,
    handleOffer,
    handleAnswer,
    handleIce,
  ]);

  const toggleAudio = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !t.enabled;
    });
    setAudioEnabled((v) => !v);
  }, []);

  const toggleVideo = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = !t.enabled;
    });
    setVideoEnabled((v) => !v);
  }, []);

  const stopSession = useCallback(() => {
    sessionStartedRef.current = false;
    pendingIceRef.current = [];
    cleanupPeer();
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    socketRef.current?.disconnect();
    socketRef.current = null;
    setSignalingStatus('disconnected');
  }, [cleanupPeer]);

  // Session lifecycle is owned by OperatorDashboard / ViewerDashboard (not auto-cleanup here).

  return {
    localStream,
    remoteStream,
    signalingStatus,
    rtcStatus,
    roomStatus,
    error,
    audioEnabled,
    videoEnabled,
    startSession,
    stopSession,
    toggleAudio,
    toggleVideo,
  };
}
