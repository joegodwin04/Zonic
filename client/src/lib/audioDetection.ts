// Real Microphone Audio Activity & Speaking Detection using Web Audio API

class AudioSpeakingDetector {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private animFrameId: number | null = null;
  private isSpeaking = false;
  private silenceTimer: number | null = null;
  private onSpeakingChangeCallback: ((speaking: boolean) => void) | null = null;

  // Configurable thresholds
  private readonly threshold = 14; // Minimum volume level (0-255) to qualify as speech
  private readonly silenceTimeoutMs = 350; // Delay before speech is considered stopped

  public start(
    stream: MediaStream,
    onSpeakingChange: (speaking: boolean) => void
  ) {
    this.stop(); // Clean up any existing session
    this.onSpeakingChangeCallback = onSpeakingChange;

    const audioTrack = stream.getAudioTracks()[0];
    if (!audioTrack || !audioTrack.enabled) {
      return;
    }

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioCtx = new AudioContextClass();
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.3;

      this.sourceNode = this.audioCtx.createMediaStreamSource(stream);
      this.sourceNode.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkVolume = () => {
        if (!this.analyser) return;

        this.analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;

        const isCurrentlyLoud = avg > this.threshold;

        if (isCurrentlyLoud) {
          if (this.silenceTimer !== null) {
            window.clearTimeout(this.silenceTimer);
            this.silenceTimer = null;
          }

          if (!this.isSpeaking) {
            this.isSpeaking = true;
            this.onSpeakingChangeCallback?.(true);
          }
        } else {
          if (this.isSpeaking && this.silenceTimer === null) {
            this.silenceTimer = window.setTimeout(() => {
              this.isSpeaking = false;
              this.silenceTimer = null;
              this.onSpeakingChangeCallback?.(false);
            }, this.silenceTimeoutMs);
          }
        }

        this.animFrameId = requestAnimationFrame(checkVolume);
      };

      this.animFrameId = requestAnimationFrame(checkVolume);
    } catch (err) {
      console.warn('[AudioDetector] Could not initialize Web Audio Analyser:', err);
    }
  }

  public stop() {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.silenceTimer !== null) {
      window.clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {}
      this.sourceNode = null;
    }
    if (this.audioCtx) {
      try {
        this.audioCtx.close().catch(() => {});
      } catch {}
      this.audioCtx = null;
    }
    this.analyser = null;

    if (this.isSpeaking) {
      this.isSpeaking = false;
      this.onSpeakingChangeCallback?.(false);
    }
    this.onSpeakingChangeCallback = null;
  }
}

export const audioDetector = new AudioSpeakingDetector();
