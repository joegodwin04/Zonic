import { Socket } from 'socket.io-client';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

type StreamCallback = (socketId: string, stream: MediaStream) => void;
type RemoveCallback = (socketId: string) => void;

export interface MediaToggleResult {
  ok: boolean;
  stream: MediaStream | null;
  error?: string;
}

function formatMediaError(err: unknown, kind: 'camera' | 'microphone'): string {
  const name = (err as { name?: string })?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return `${kind === 'camera' ? 'Camera' : 'Microphone'} permission was denied. Allow access in your browser settings and try again.`;
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return `No ${kind} device was found on this system.`;
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return `Your ${kind} is already in use by another application.`;
  }
  return `Could not access ${kind}. Check device permissions and try again.`;
}

class WebRTCManager {
  private peers: Map<string, RTCPeerConnection> = new Map();
  private localStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private mixedAudioStream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private socket: Socket | null = null;
  private onRemoteStreamAdded: StreamCallback | null = null;
  private onRemoteStreamRemoved: RemoveCallback | null = null;
  private onScreenShareEndedCallback: (() => void) | null = null;

  public init(
    socket: Socket,
    onStreamAdded?: StreamCallback,
    onStreamRemoved?: RemoveCallback
  ) {
    this.socket = socket;
    if (onStreamAdded) this.onRemoteStreamAdded = onStreamAdded;
    if (onStreamRemoved) this.onRemoteStreamRemoved = onStreamRemoved;

    this.socket.off('webrtc:signal');
    this.socket.on('webrtc:signal', async (data: { from: string; signal: any; type: string }) => {
      await this.handleSignal(data.from, data.signal, data.type);
    });
  }

  public setScreenEndedCallback(cb: () => void) {
    this.onScreenShareEndedCallback = cb;
  }

  public hasLiveVideoTrack(): boolean {
    return !!this.localStream?.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled);
  }

  public hasLiveAudioTrack(): boolean {
    return !!this.localStream?.getAudioTracks().some((t) => t.readyState === 'live' && t.enabled);
  }

  /**
   * Enable or disable the local camera track, requesting permission only when turning ON,
   * and stopping the hardware track when turning OFF.
   */
  public async toggleCamera(enable: boolean): Promise<MediaToggleResult> {
    if (!enable) {
      if (this.localStream) {
        this.localStream.getVideoTracks().forEach((t) => {
          t.stop();
          this.localStream?.removeTrack(t);
        });
      }
      if (!this.screenStream) {
        this.syncVideoTrackToPeers(null);
      }
      return { ok: true, stream: this.localStream };
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        ok: false,
        stream: this.localStream,
        error: 'Camera capture is not supported in this browser or requires HTTPS.',
      };
    }

    // Reuse existing live video track if present
    const existingLive = this.localStream?.getVideoTracks().find((t) => t.readyState === 'live');
    if (existingLive) {
      existingLive.enabled = true;
      if (!this.screenStream) this.syncVideoTrackToPeers(existingLive);
      return { ok: true, stream: this.localStream };
    }

    try {
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 } },
        audio: false,
      });
      const videoTrack = camStream.getVideoTracks()[0];
      if (!videoTrack) {
        return { ok: false, stream: this.localStream, error: 'No camera video track available.' };
      }

      if (!this.localStream) {
        this.localStream = new MediaStream();
      }
      this.localStream.addTrack(videoTrack);

      if (!this.screenStream) {
        this.syncVideoTrackToPeers(videoTrack);
      }

      // Return a fresh MediaStream wrapper reference so React state updates trigger re-render
      return { ok: true, stream: new MediaStream(this.localStream.getTracks()) };
    } catch (err) {
      console.warn('[WebRTC] Camera getUserMedia failed:', err);
      return {
        ok: false,
        stream: this.localStream,
        error: formatMediaError(err, 'camera'),
      };
    }
  }

  /**
   * Enable or disable the local microphone track, requesting permission only when turning ON.
   */
  public async toggleMic(enable: boolean): Promise<MediaToggleResult> {
    if (!enable) {
      if (this.localStream) {
        this.localStream.getAudioTracks().forEach((t) => {
          t.enabled = false;
        });
      }
      return { ok: true, stream: this.localStream };
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        ok: false,
        stream: this.localStream,
        error: 'Microphone capture is not supported in this browser or requires HTTPS.',
      };
    }

    const existingLive = this.localStream?.getAudioTracks().find((t) => t.readyState === 'live');
    if (existingLive) {
      existingLive.enabled = true;
      this.syncAudioTrackToPeers(existingLive);
      return { ok: true, stream: this.localStream };
    }

    try {
      const micStream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const audioTrack = micStream.getAudioTracks()[0];
      if (!audioTrack) {
        return { ok: false, stream: this.localStream, error: 'No microphone audio track available.' };
      }

      if (!this.localStream) {
        this.localStream = new MediaStream();
      }
      this.localStream.addTrack(audioTrack);
      this.syncAudioTrackToPeers(audioTrack);

      return { ok: true, stream: new MediaStream(this.localStream.getTracks()) };
    } catch (err) {
      console.warn('[WebRTC] Microphone getUserMedia failed:', err);
      return {
        ok: false,
        stream: this.localStream,
        error: formatMediaError(err, 'microphone'),
      };
    }
  }

  private syncVideoTrackToPeers(videoTrack: MediaStreamTrack | null) {
    this.peers.forEach((pc) => {
      const videoTransceiver = pc.getTransceivers().find(
        (tr) => tr.receiver.track?.kind === 'video' || tr.sender.track?.kind === 'video'
      );
      if (videoTransceiver) {
        videoTransceiver.sender.replaceTrack(videoTrack).catch(() => { });
      }
    });
  }

  private syncAudioTrackToPeers(audioTrack: MediaStreamTrack | null) {
    this.peers.forEach((pc) => {
      const audioTransceiver = pc.getTransceivers().find(
        (tr) => tr.receiver.track?.kind === 'audio' || tr.sender.track?.kind === 'audio'
      );
      if (audioTransceiver) {
        audioTransceiver.sender.replaceTrack(audioTrack).catch(() => { });
      }
    });
  }

  public setMicEnabled(enabled: boolean) {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((t) => (t.enabled = enabled));
    }
  }

  public setCameraEnabled(enabled: boolean) {
    if (this.localStream) {
      this.localStream.getVideoTracks().forEach((t) => (t.enabled = enabled));
    }
  }

  /**
   * Starts screen sharing directly from a user click.
   */
  public async startScreenShare(): Promise<MediaStream | null> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      console.warn('[WebRTC] Screen sharing is not supported by this browser.');
      return null;
    }

    try {
      let stream: MediaStream | null = null;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always', displaySurface: 'monitor' } as any,
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } as any,
        });
      } catch (err: any) {
        if (err.name === 'NotAllowedError') return null;
        stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      }

      if (!stream) return null;

      this.screenStream = stream;
      const screenVideoTrack = stream.getVideoTracks()[0];
      const screenAudioTrack = stream.getAudioTracks()[0];

      if (!screenVideoTrack) {
        this.stopScreenShare();
        return null;
      }

      screenVideoTrack.onended = () => {
        this.stopScreenShare();
        this.onScreenShareEndedCallback?.();
      };

      this.updatePeerAudioTracks(screenAudioTrack);
      this.syncVideoTrackToPeers(screenVideoTrack);

      return stream;
    } catch (err: any) {
      if (err.name === 'NotAllowedError') return null;
      console.warn('[WebRTC] getDisplayMedia unexpected error:', err);
      return null;
    }
  }

  private updatePeerAudioTracks(screenAudioTrack?: MediaStreamTrack) {
    const micTrack = this.localStream?.getAudioTracks()[0];

    if (screenAudioTrack && micTrack) {
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.audioCtx = new AudioContextClass();
        const dest = this.audioCtx.createMediaStreamDestination();

        const micSource = this.audioCtx.createMediaStreamSource(new MediaStream([micTrack]));
        micSource.connect(dest);

        const screenSource = this.audioCtx.createMediaStreamSource(new MediaStream([screenAudioTrack]));
        screenSource.connect(dest);

        const mixedTrack = dest.stream.getAudioTracks()[0];
        this.mixedAudioStream = dest.stream;
        if (mixedTrack) this.syncAudioTrackToPeers(mixedTrack);
        return;
      } catch (err) {
        console.warn('[WebRTC] Could not mix audio tracks:', err);
      }
    }

    const activeAudioTrack = screenAudioTrack || micTrack || null;
    if (activeAudioTrack) this.syncAudioTrackToPeers(activeAudioTrack);
  }

  public stopScreenShare() {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      this.screenStream = null;

      if (this.audioCtx) {
        this.audioCtx.close().catch(() => { });
        this.audioCtx = null;
      }
      this.mixedAudioStream = null;

      const camTrack = this.localStream?.getVideoTracks().find((t) => t.readyState === 'live') || null;
      const micTrack = this.localStream?.getAudioTracks().find((t) => t.readyState === 'live') || null;
      this.syncVideoTrackToPeers(camTrack);
      this.syncAudioTrackToPeers(micTrack);
    }
  }

  public getScreenStream(): MediaStream | null {
    return this.screenStream;
  }

  public async callPeer(targetSocketId: string) {
    if (!this.socket || this.peers.has(targetSocketId)) return;
    const pc = this.createPeerConnection(targetSocketId);
    this.peers.set(targetSocketId, pc);

    const videoTrack =
      this.screenStream?.getVideoTracks()[0] ||
      this.localStream?.getVideoTracks().find((t) => t.readyState === 'live') ||
      null;
    const audioTrack =
      this.mixedAudioStream?.getAudioTracks()[0] ||
      this.localStream?.getAudioTracks().find((t) => t.readyState === 'live') ||
      null;

    this.attachTracksToConnection(pc, videoTrack, audioTrack);

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      this.socket.emit('webrtc:signal', {
        to: targetSocketId,
        signal: offer,
        type: 'offer',
      });
    } catch (err) {
      console.warn('[WebRTC] createOffer failed for peer:', targetSocketId, err);
    }
  }

  private attachTracksToConnection(
    pc: RTCPeerConnection,
    videoTrack: MediaStreamTrack | null,
    audioTrack: MediaStreamTrack | null
  ) {
    const transceivers = pc.getTransceivers();
    const videoTr = transceivers.find((tr) => tr.receiver.track?.kind === 'video');
    const audioTr = transceivers.find((tr) => tr.receiver.track?.kind === 'audio');
    if (videoTr && videoTrack) videoTr.sender.replaceTrack(videoTrack).catch(() => { });
    if (audioTr && audioTrack) audioTr.sender.replaceTrack(audioTrack).catch(() => { });
  }

  private createPeerConnection(remoteSocketId: string): RTCPeerConnection {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    try {
      pc.addTransceiver('audio', { direction: 'sendrecv' });
      pc.addTransceiver('video', { direction: 'sendrecv' });
    } catch { }

    pc.onicecandidate = (event) => {
      if (event.candidate && this.socket) {
        this.socket.emit('webrtc:signal', {
          to: remoteSocketId,
          signal: event.candidate,
          type: 'candidate',
        });
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams[0] || new MediaStream([event.track]);
      this.onRemoteStreamAdded?.(remoteSocketId, stream);
    };

    pc.onconnectionstatechange = () => {
      if (
        pc.connectionState === 'disconnected' ||
        pc.connectionState === 'failed' ||
        pc.connectionState === 'closed'
      ) {
        this.onRemoteStreamRemoved?.(remoteSocketId);
        this.peers.delete(remoteSocketId);
      }
    };

    return pc;
  }

  private async handleSignal(fromSocketId: string, signal: any, type: string) {
    if (!this.socket) return;

    let pc = this.peers.get(fromSocketId);

    if (type === 'offer') {
      if (!pc) {
        pc = this.createPeerConnection(fromSocketId);
        this.peers.set(fromSocketId, pc);

        const videoTrack =
          this.screenStream?.getVideoTracks()[0] ||
          this.localStream?.getVideoTracks().find((t) => t.readyState === 'live') ||
          null;
        const audioTrack =
          this.mixedAudioStream?.getAudioTracks()[0] ||
          this.localStream?.getAudioTracks().find((t) => t.readyState === 'live') ||
          null;

        this.attachTracksToConnection(pc, videoTrack, audioTrack);
      }

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(signal));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        this.socket.emit('webrtc:signal', {
          to: fromSocketId,
          signal: answer,
          type: 'answer',
        });
      } catch (err) {
        console.warn('[WebRTC] Error handling offer:', err);
      }
    } else if (type === 'answer') {
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(signal));
        } catch (err) {
          console.warn('[WebRTC] Error setting remote description for answer:', err);
        }
      }
    } else if (type === 'candidate') {
      if (pc && signal) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal));
        } catch (e) {
          console.warn('[WebRTC] Error adding ICE candidate:', e);
        }
      }
    }
  }

  public removePeer(socketId: string) {
    const pc = this.peers.get(socketId);
    if (pc) {
      pc.close();
      this.peers.delete(socketId);
    }
    this.onRemoteStreamRemoved?.(socketId);
  }

  public destroy() {
    this.stopScreenShare();
    this.peers.forEach((pc) => pc.close());
    this.peers.clear();
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => { });
      this.audioCtx = null;
    }
    this.onScreenShareEndedCallback = null;
  }
}

export const webrtcManager = new WebRTCManager();
