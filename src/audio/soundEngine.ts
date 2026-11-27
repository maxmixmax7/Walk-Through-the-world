export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  // Authentic V8 / V10 multi-harmonic engine synth
  private vOscFund: OscillatorNode | null = null; // Firing fundamental (triangle)
  private vOscCross: OscillatorNode | null = null; // 1.5x cross-plane V8 burble (sine)
  private vOscOct: OscillatorNode | null = null; // 2x harmonic body (triangle)
  private vOscTop: OscillatorNode | null = null; // 3x upper scream (sine)
  private vSubOsc: OscillatorNode | null = null; // Warm sub-bass (sine)
  private vDriveGain: GainNode | null = null;
  private vShaper: WaveShaperNode | null = null;
  private vExhaustFilter: BiquadFilterNode | null = null;
  private vIntakeFilter: BiquadFilterNode | null = null;
  private vEngineMaster: GainNode | null = null;
  private vAirNoise: AudioBufferSourceNode | null = null;
  private vAirFilter: BiquadFilterNode | null = null;
  private vAirGain: GainNode | null = null;

  private driftNoiseSource: AudioBufferSourceNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;

  private rainNoiseSource: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;

  private sfxEnabled = true;
  private musicEnabled = true;
  private initialized = false;
  private lastFootstepTime = 0;

  private musicTimerId: number | null = null;
  private musicStep = 0;

  private makeWarmSaturationCurve(amount = 3.2): Float32Array<ArrayBuffer> {
    const samples = 512;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * amount);
    }
    return curve;
  }

  public unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const sfxMaster = ctx.createGain();
      sfxMaster.gain.value = this.sfxEnabled ? 0.5 : 0;
      sfxMaster.connect(ctx.destination);
      this.sfxGain = sfxMaster;

      const musicMaster = ctx.createGain();
      musicMaster.gain.value = this.musicEnabled ? 0.2 : 0;
      musicMaster.connect(ctx.destination);
      this.musicGain = musicMaster;

      // Shared white noise buffer
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = noiseBuffer;

      // --- Authentic V8 / V10 Engine Synth ---
      // Smooth harmonic oscillators summed into soft-saturation WaveShaper -> Dual Formant Filters (Exhaust + Intake)
      const driveGain = ctx.createGain();
      driveGain.gain.value = 0.7;

      const shaper = ctx.createWaveShaper();
      shaper.curve = this.makeWarmSaturationCurve(2.6);
      shaper.oversample = '2x';

      const exhaustFilter = ctx.createBiquadFilter();
      exhaustFilter.type = 'lowpass';
      exhaustFilter.frequency.value = 340;
      exhaustFilter.Q.value = 1.1;

      const intakeFilter = ctx.createBiquadFilter();
      intakeFilter.type = 'bandpass';
      intakeFilter.frequency.value = 520;
      intakeFilter.Q.value = 1.4;

      const engineMaster = ctx.createGain();
      engineMaster.gain.value = 0;

      const oscFund = ctx.createOscillator();
      oscFund.type = 'triangle';
      oscFund.frequency.value = 60;

      const oscCross = ctx.createOscillator();
      oscCross.type = 'sine';
      oscCross.frequency.value = 90;

      const oscOct = ctx.createOscillator();
      oscOct.type = 'triangle';
      oscOct.frequency.value = 120;

      const oscTop = ctx.createOscillator();
      oscTop.type = 'sine';
      oscTop.frequency.value = 180;

      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.value = 30;

      // Individual harmonic mix weights for deep V-engine timber
      const gFund = ctx.createGain();
      gFund.gain.value = 0.45;
      const gCross = ctx.createGain();
      gCross.gain.value = 0.28;
      const gOct = ctx.createGain();
      gOct.gain.value = 0.26;
      const gTop = ctx.createGain();
      gTop.gain.value = 0.14;
      const gSub = ctx.createGain();
      gSub.gain.value = 0.35;

      oscFund.connect(gFund).connect(driveGain);
      oscCross.connect(gCross).connect(driveGain);
      oscOct.connect(gOct).connect(driveGain);
      oscTop.connect(gTop).connect(driveGain);
      subOsc.connect(gSub).connect(exhaustFilter);

      driveGain.connect(shaper);
      shaper.connect(exhaustFilter);
      shaper.connect(intakeFilter);
      exhaustFilter.connect(engineMaster);
      intakeFilter.connect(engineMaster);
      engineMaster.connect(sfxMaster);

      // Induction / exhaust air roar noise layer
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = noiseBuffer;
      airSrc.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.value = 460;
      airFilter.Q.value = 1.6;
      const airGain = ctx.createGain();
      airGain.gain.value = 0;
      airSrc.connect(airFilter).connect(airGain).connect(sfxMaster);
      airSrc.start();

      oscFund.start();
      oscCross.start();
      oscOct.start();
      oscTop.start();
      subOsc.start();

      this.vOscFund = oscFund;
      this.vOscCross = oscCross;
      this.vOscOct = oscOct;
      this.vOscTop = oscTop;
      this.vSubOsc = subOsc;
      this.vDriveGain = driveGain;
      this.vShaper = shaper;
      this.vExhaustFilter = exhaustFilter;
      this.vIntakeFilter = intakeFilter;
      this.vEngineMaster = engineMaster;
      this.vAirNoise = airSrc;
      this.vAirFilter = airFilter;
      this.vAirGain = airGain;

      // Tire screech / wet drift hiss
      const driftSrc = ctx.createBufferSource();
      driftSrc.buffer = noiseBuffer;
      driftSrc.loop = true;

      const driftFilter = ctx.createBiquadFilter();
      driftFilter.type = 'bandpass';
      driftFilter.frequency.value = 1350;
      driftFilter.Q.value = 3.2;

      const driftGain = ctx.createGain();
      driftGain.gain.value = 0;

      driftSrc.connect(driftFilter);
      driftFilter.connect(driftGain);
      driftGain.connect(sfxMaster);
      driftSrc.start();

      this.driftNoiseSource = driftSrc;
      this.driftFilter = driftFilter;
      this.driftGain = driftGain;

      // Rain ambience
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 1100;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;

      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(sfxMaster);
      rainSrc.start();

      this.rainNoiseSource = rainSrc;
      this.rainFilter = rainFilter;
      this.rainGain = rainGain;

      this.initialized = true;
      this.startMusicSequencer();
    } catch {
      // AudioContext blocked or unavailable
    }
  }

  private startMusicSequencer() {
    if (this.musicTimerId !== null) return;
    const stepMs = 240;
    const bassNotes = [
      55.0, 55.0, 65.41, 55.0, 49.0, 49.0, 61.74, 49.0,
      43.65, 43.65, 55.0, 43.65, 49.0, 55.0, 65.41, 73.42,
    ];
    const leadChords = [
      [220, 261.63, 329.63],
      [196, 246.94, 293.66],
      [174.61, 220, 261.63],
      [196, 246.94, 329.63],
    ];

    this.musicTimerId = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || !this.musicEnabled || this.ctx.state !== 'running') {
        return;
      }

      const now = this.ctx.currentTime;
      const step = this.musicStep % 16;
      this.musicStep += 1;

      const bassFreq = bassNotes[step];
      const bassOsc = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassEnv = this.ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(bassFreq, now);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(420, now);
      bassFilter.frequency.exponentialRampToValueAtTime(160, now + 0.19);
      bassEnv.gain.setValueAtTime(0.001, now);
      bassEnv.gain.linearRampToValueAtTime(0.2, now + 0.015);
      bassEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      bassOsc.connect(bassFilter);
      bassFilter.connect(bassEnv);
      bassEnv.connect(this.musicGain);
      bassOsc.start(now);
      bassOsc.stop(now + 0.23);

      if (step % 4 === 0) {
        const kickOsc = this.ctx.createOscillator();
        const kickEnv = this.ctx.createGain();
        kickOsc.type = 'sine';
        kickOsc.frequency.setValueAtTime(118, now);
        kickOsc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
        kickEnv.gain.setValueAtTime(0.28, now);
        kickEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        kickOsc.connect(kickEnv);
        kickEnv.connect(this.musicGain);
        kickOsc.start(now);
        kickOsc.stop(now + 0.16);
      }

      if (this.noiseBuffer && (step % 4 === 2 || step % 2 === 1)) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = step % 4 === 2 ? 1600 : 5200;
        const nEnv = this.ctx.createGain();
        const vol = step % 4 === 2 ? 0.1 : 0.04;
        nEnv.gain.setValueAtTime(vol, now);
        nEnv.gain.exponentialRampToValueAtTime(0.001, now + (step % 4 === 2 ? 0.12 : 0.05));
        noise.connect(hp);
        hp.connect(nEnv);
        nEnv.connect(this.musicGain);
        noise.start(now);
        noise.stop(now + 0.14);
      }

      if (step % 4 === 0) {
        const chordIdx = Math.floor(step / 4) % leadChords.length;
        leadChords[chordIdx].forEach((freq) => {
          if (!this.ctx || !this.musicGain) return;
          const pad = this.ctx.createOscillator();
          const padEnv = this.ctx.createGain();
          pad.type = 'sine';
          pad.frequency.setValueAtTime(freq, now);
          padEnv.gain.setValueAtTime(0.001, now);
          padEnv.gain.linearRampToValueAtTime(0.05, now + 0.18);
          padEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
          pad.connect(padEnv);
          padEnv.connect(this.musicGain);
          pad.start(now);
          pad.stop(now + 0.95);
        });
      }
    }, stepMs);
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.5 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.2 : 0, this.ctx.currentTime, 0.08);
    }
  }

  public setMuted(muted: boolean) {
    this.setSfxEnabled(!muted);
    this.setMusicEnabled(!muted);
  }

  public isSfxEnabled() {
    return this.sfxEnabled;
  }

  public isMusicEnabled() {
    return this.musicEnabled;
  }

  public updateLoop(params: {
    active: boolean;
    driving: boolean;
    rpm: number; // 850..8000
    throttle: number; // 0..1
    driftIntensity: number; // 0..1
    rainIntensity: number; // 0..1
    walkSpeed: number; // m/s when walking
    boosting: boolean;
    inCockpit: boolean;
    revLimiter: boolean;
    cylinders?: number; // 8 for V8, 10 for V10, 6 for flat-6/V6
  }) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (!params.active) {
      this.vEngineMaster?.gain.setTargetAtTime(0, now, 0.08);
      this.vAirGain?.gain.setTargetAtTime(0, now, 0.08);
      this.driftGain?.gain.setTargetAtTime(0, now, 0.08);
      this.rainGain?.gain.setTargetAtTime(params.rainIntensity * 0.05, now, 0.25);
      return;
    }

    const cabinDamp = params.inCockpit ? 0.6 : 1.0;

    // Rain ambience
    if (this.rainGain && this.rainFilter) {
      const targetRainGain = params.rainIntensity * (params.driving ? 0.08 * cabinDamp : 0.13);
      this.rainGain.gain.setTargetAtTime(targetRainGain, now, 0.25);
      this.rainFilter.frequency.setTargetAtTime(
        (params.inCockpit ? 520 : 820) + params.rainIntensity * (params.inCockpit ? 450 : 950),
        now,
        0.2,
      );
    }

    // Authentic V-Engine Firing Frequency Synth
    if (params.driving) {
      const cyl = params.cylinders ?? 8;
      // 4-stroke firing frequency: (RPM / 60) * (cylinders / 2)
      // At 900 RPM V8 -> 60 Hz warm idle; at 7200 RPM V8 -> 480 Hz scream!
      const limiterChop = params.revLimiter ? Math.sin(now * 52) * 320 : 0;
      const effectiveRpm = Math.max(850, params.rpm + limiterChop);
      const firingHz = (effectiveRpm / 60) * (cyl / 2);
      const rpmNorm = Math.max(0, Math.min(1, (effectiveRpm - 850) / 6800));

      if (
        this.vOscFund &&
        this.vOscCross &&
        this.vOscOct &&
        this.vOscTop &&
        this.vSubOsc &&
        this.vDriveGain &&
        this.vExhaustFilter &&
        this.vIntakeFilter &&
        this.vEngineMaster &&
        this.vAirFilter &&
        this.vAirGain
      ) {
        this.vOscFund.frequency.setTargetAtTime(firingHz, now, 0.03);
        this.vOscCross.frequency.setTargetAtTime(firingHz * 1.498, now, 0.03); // classic V8 crossplane burble interval
        this.vOscOct.frequency.setTargetAtTime(firingHz * 2.004, now, 0.03);
        this.vOscTop.frequency.setTargetAtTime(firingHz * 3.0, now, 0.03);
        this.vSubOsc.frequency.setTargetAtTime(firingHz * 0.5, now, 0.03);

        this.vDriveGain.gain.setTargetAtTime(0.55 + params.throttle * 0.45 + rpmNorm * 0.35, now, 0.04);

        const exhaustCutoff =
          (params.inCockpit ? 240 : 320) +
          rpmNorm * (params.inCockpit ? 780 : 1250) +
          params.throttle * 420;
        this.vExhaustFilter.frequency.setTargetAtTime(exhaustCutoff, now, 0.04);

        this.vIntakeFilter.frequency.setTargetAtTime(380 + rpmNorm * 950 + (params.boosting ? 400 : 0), now, 0.04);

        const engLevel = (0.09 + params.throttle * 0.09 + rpmNorm * 0.06) * (params.inCockpit ? 0.85 : 1.0);
        this.vEngineMaster.gain.setTargetAtTime(engLevel, now, 0.04);

        // Air intake / turbo induction whoosh
        this.vAirFilter.frequency.setTargetAtTime(520 + rpmNorm * 1800 + (params.boosting ? 900 : 0), now, 0.05);
        this.vAirGain.gain.setTargetAtTime(
          (0.01 + params.throttle * 0.035 + (params.boosting ? 0.05 : 0)) * cabinDamp,
          now,
          0.05,
        );
      }

      if (this.driftGain && this.driftFilter) {
        const wetnessShift = params.rainIntensity > 0.35 ? 1900 : 1280;
        this.driftFilter.frequency.setTargetAtTime(
          (wetnessShift + params.driftIntensity * 500) * (params.inCockpit ? 0.72 : 1.0),
          now,
          0.05,
        );
        this.driftGain.gain.setTargetAtTime(params.driftIntensity * 0.14 * cabinDamp, now, 0.04);
      }
    } else {
      this.vEngineMaster?.gain.setTargetAtTime(0, now, 0.08);
      this.vAirGain?.gain.setTargetAtTime(0, now, 0.08);
      this.driftGain?.gain.setTargetAtTime(0, now, 0.06);

      if (params.walkSpeed > 0.6) {
        const interval = params.walkSpeed > 5.5 ? 0.31 : 0.46;
        if (now - this.lastFootstepTime > interval) {
          this.lastFootstepTime = now;
          this.playFootstep(params.rainIntensity > 0.3);
        }
      }
    }
  }

  public playGearShift(upshift: boolean, hasTurbo: boolean) {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;

    const clunk = this.ctx.createOscillator();
    const clunkGain = this.ctx.createGain();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(upshift ? 170 : 225, now);
    clunk.frequency.exponentialRampToValueAtTime(58, now + 0.06);
    clunkGain.gain.setValueAtTime(0.2, now);
    clunkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    clunk.connect(clunkGain);
    clunkGain.connect(this.sfxGain);
    clunk.start(now);
    clunk.stop(now + 0.08);

    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      if (upshift && hasTurbo) {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2400, now);
        filter.frequency.exponentialRampToValueAtTime(950, now + 0.16);
        filter.Q.value = 4.0;
        gain.gain.setValueAtTime(0.13, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      } else if (!upshift) {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(580, now);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      } else {
        filter.type = 'bandpass';
        filter.frequency.value = 900;
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      }

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.2);
    }
  }

  private playFootstep(wet: boolean) {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(wet ? 140 : 95, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.07);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playHorn() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [349.23, 440].forEach((freq) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
      gain.gain.setValueAtTime(0.12, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public playDoorToggle() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.11);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playImpact(strength: number) {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.18);
    gain.gain.setValueAtTime(Math.min(0.28, 0.08 + strength * 0.2), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playRewardChime() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public dispose() {
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    try {
      this.vOscFund?.stop();
      this.vOscCross?.stop();
      this.vOscOct?.stop();
      this.vOscTop?.stop();
      this.vSubOsc?.stop();
      this.vAirNoise?.stop();
      this.driftNoiseSource?.stop();
      this.rainNoiseSource?.stop();
      void this.ctx?.close();
    } catch {
      // ignore cleanup errors
    }
    this.initialized = false;
  }
}
