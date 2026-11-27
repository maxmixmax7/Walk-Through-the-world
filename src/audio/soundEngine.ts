import { MusicStationId } from '../types/game';
import { MUSIC_STATIONS } from '../data/catalog';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicBassFilter: BiquadFilterNode | null = null;

  // Deep combustion-pulse V-engine synth (zero shrill mosquito frequencies)
  private vSubOsc: OscillatorNode | null = null; // 28..95 Hz pure chest sub
  private vPulseOsc: OscillatorNode | null = null; // 42..185 Hz firing pulse
  private vCrossOsc: OscillatorNode | null = null; // 1.5x crossplane V8 burble
  private vRumbleLfo: OscillatorNode | null = null; // Exhaust chug modulation
  private vRumbleModGain: GainNode | null = null;
  private vExhaustLP1: BiquadFilterNode | null = null;
  private vExhaustLP2: BiquadFilterNode | null = null;
  private vEngineMaster: GainNode | null = null;

  // Brown-filtered combustion exhaust noise layer
  private vAirNoise: AudioBufferSourceNode | null = null;
  private vAirFilter: BiquadFilterNode | null = null;
  private vAirGain: GainNode | null = null;

  // Tire screech / wet drift hiss
  private driftNoiseSource: AudioBufferSourceNode | null = null;
  private driftFilter: BiquadFilterNode | null = null;
  private driftGain: GainNode | null = null;

  // Rain ambience
  private rainNoiseSource: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;

  // Police pursuit siren
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;

  private sfxEnabled = true;
  private musicEnabled = true;
  private musicStation: MusicStationId = 'bass_phonk';
  private bassBoost = true;
  private initialized = false;
  private lastFootstepTime = 0;
  private prevThrottle = 0;
  private lastBurbleTime = 0;

  private musicTimerId: number | null = null;
  private musicStep = 0;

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
      sfxMaster.gain.value = this.sfxEnabled ? 0.52 : 0;
      sfxMaster.connect(ctx.destination);
      this.sfxGain = sfxMaster;

      const bassShelf = ctx.createBiquadFilter();
      bassShelf.type = 'lowshelf';
      bassShelf.frequency.value = 78;
      bassShelf.gain.value = this.bassBoost ? 11.5 : 0;

      const musicMaster = ctx.createGain();
      musicMaster.gain.value = this.musicEnabled ? 0.22 : 0;
      bassShelf.connect(musicMaster);
      musicMaster.connect(ctx.destination);
      this.musicBassFilter = bassShelf;
      this.musicGain = musicMaster;

      // White noise & warm Brown noise buffers
      const bufferSize = ctx.sampleRate * 2;
      const whiteBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const brownBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const wOut = whiteBuf.getChannelData(0);
      const bOut = brownBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        wOut[i] = w;
        lastOut = (lastOut + 0.035 * w) / 1.035;
        bOut[i] = Math.max(-1, Math.min(1, lastOut * 3.4));
      }
      this.noiseBuffer = whiteBuf;
      this.brownNoiseBuffer = brownBuf;

      // --- Deep Combustion-Pulse V-Engine Synth ---
      // Dual cascaded 12dB -> 24dB/oct lowpass filters strip ALL shrill high-frequency buzz
      const lp1 = ctx.createBiquadFilter();
      lp1.type = 'lowpass';
      lp1.frequency.value = 260;
      lp1.Q.value = 0.85;

      const lp2 = ctx.createBiquadFilter();
      lp2.type = 'lowpass';
      lp2.frequency.value = 340;
      lp2.Q.value = 0.7;

      const engMaster = ctx.createGain();
      engMaster.gain.value = 0;

      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.value = 34;

      const pulseOsc = ctx.createOscillator();
      pulseOsc.type = 'sawtooth';
      pulseOsc.frequency.value = 54;

      const crossOsc = ctx.createOscillator();
      crossOsc.type = 'triangle';
      crossOsc.frequency.value = 81;

      const gSub = ctx.createGain();
      gSub.gain.value = 0.55;
      const gPulse = ctx.createGain();
      gPulse.gain.value = 0.42;
      const gCross = ctx.createGain();
      gCross.gain.value = 0.25;

      // Cylinder firing LFO rumble modulation on pulse gain
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 18;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.14;
      lfo.connect(lfoGain).connect(gPulse.gain);

      subOsc.connect(gSub).connect(lp1);
      pulseOsc.connect(gPulse).connect(lp1);
      crossOsc.connect(gCross).connect(lp1);
      lp1.connect(lp2).connect(engMaster).connect(sfxMaster);

      // Deep brown-noise exhaust rush layer
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = brownBuf;
      airSrc.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'lowpass';
      airFilter.frequency.value = 320;
      airFilter.Q.value = 1.0;
      const airGain = ctx.createGain();
      airGain.gain.value = 0;
      airSrc.connect(airFilter).connect(airGain).connect(sfxMaster);

      subOsc.start();
      pulseOsc.start();
      crossOsc.start();
      lfo.start();
      airSrc.start();

      this.vSubOsc = subOsc;
      this.vPulseOsc = pulseOsc;
      this.vCrossOsc = crossOsc;
      this.vRumbleLfo = lfo;
      this.vRumbleModGain = lfoGain;
      this.vExhaustLP1 = lp1;
      this.vExhaustLP2 = lp2;
      this.vEngineMaster = engMaster;
      this.vAirNoise = airSrc;
      this.vAirFilter = airFilter;
      this.vAirGain = airGain;

      // Tire screech / wet drift hiss
      const driftSrc = ctx.createBufferSource();
      driftSrc.buffer = whiteBuf;
      driftSrc.loop = true;
      const driftFilter = ctx.createBiquadFilter();
      driftFilter.type = 'bandpass';
      driftFilter.frequency.value = 1280;
      driftFilter.Q.value = 3.0;
      const driftGain = ctx.createGain();
      driftGain.gain.value = 0;
      driftSrc.connect(driftFilter).connect(driftGain).connect(sfxMaster);
      driftSrc.start();
      this.driftNoiseSource = driftSrc;
      this.driftFilter = driftFilter;
      this.driftGain = driftGain;

      // Rain ambience
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = whiteBuf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 950;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainFilter).connect(rainGain).connect(sfxMaster);
      rainSrc.start();
      this.rainNoiseSource = rainSrc;
      this.rainFilter = rainFilter;
      this.rainGain = rainGain;

      // Police Siren (warm lowpassed dual-tone wail)
      const sirenOsc = ctx.createOscillator();
      sirenOsc.type = 'triangle';
      sirenOsc.frequency.value = 680;
      const sirenFilter = ctx.createBiquadFilter();
      sirenFilter.type = 'lowpass';
      sirenFilter.frequency.value = 1400;
      const sirenGain = ctx.createGain();
      sirenGain.gain.value = 0;
      sirenOsc.connect(sirenFilter).connect(sirenGain).connect(sfxMaster);
      sirenOsc.start();
      this.sirenOsc = sirenOsc;
      this.sirenGain = sirenGain;

      this.initialized = true;
      this.restartMusicSequencer();
    } catch {
      // AudioContext unavailable
    }
  }

  private restartMusicSequencer() {
    if (this.musicTimerId !== null) {
      clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
    if (!this.ctx || !this.musicBassFilter) return;

    const station = MUSIC_STATIONS[this.musicStation];
    const stepMs = Math.round((60 / station.bpm / 2) * 1000); // 8th-note steps

    this.musicTimerId = window.setInterval(() => {
      if (!this.ctx || !this.musicBassFilter || !this.musicEnabled || this.ctx.state !== 'running') {
        return;
      }

      const now = this.ctx.currentTime;
      const step = this.musicStep % 16;
      this.musicStep += 1;
      const dest = this.musicBassFilter;

      if (this.musicStation === 'bass_phonk') {
        // 808 Phonk FM: Sub-heavy 808 slides, cowbell hook & punchy trap drums
        const bass808 = [46.25, 0, 46.25, 51.91, 41.2, 0, 46.25, 0, 38.89, 0, 38.89, 46.25, 41.2, 0, 55.0, 49.0];
        const f808 = bass808[step];
        if (f808 > 0) {
          const osc = this.ctx.createOscillator();
          const env = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f808 * 1.35, now);
          osc.frequency.exponentialRampToValueAtTime(f808, now + 0.045);
          env.gain.setValueAtTime(0.001, now);
          env.gain.linearRampToValueAtTime(0.36, now + 0.012);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          osc.connect(env).connect(dest);
          osc.start(now);
          osc.stop(now + 0.3);
        }

        // Memphis Cowbell melody
        const cowPattern = [540, 0, 640, 540, 0, 720, 640, 0, 540, 0, 640, 810, 720, 0, 640, 540];
        const cowF = cowPattern[step];
        if (cowF > 0) {
          const c1 = this.ctx.createOscillator();
          const env = this.ctx.createGain();
          c1.type = 'triangle';
          c1.frequency.setValueAtTime(cowF, now);
          env.gain.setValueAtTime(0.075, now);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          c1.connect(env).connect(dest);
          c1.start(now);
          c1.stop(now + 0.12);
        }

        if (step % 4 === 0 || step === 10) {
          this.triggerKick(now, dest, 0.32);
        }
        if (step % 4 === 2) {
          this.triggerSnare(now, dest, 0.12, 1800);
        } else {
          this.triggerHiHat(now, dest, step % 2 === 1 ? 0.045 : 0.025);
        }
      } else if (this.musicStation === 'synthwave') {
        // Midnight Synthwave: driving octave bass + lush analog pads
        const bass = [55.0, 55.0, 110.0, 55.0, 49.0, 49.0, 98.0, 49.0, 43.65, 43.65, 87.31, 43.65, 49.0, 55.0, 65.41, 73.42];
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bass[step], now);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(520, now);
        lp.frequency.exponentialRampToValueAtTime(170, now + 0.18);
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.22, now + 0.015);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.connect(lp).connect(env).connect(dest);
        osc.start(now);
        osc.stop(now + 0.22);

        if (step % 4 === 0) this.triggerKick(now, dest, 0.26);
        if (step % 4 === 2) this.triggerSnare(now, dest, 0.1, 1400);
        if (step % 4 === 0) {
          const chords = [
            [220, 261.63, 329.63],
            [196, 246.94, 293.66],
            [174.61, 220, 261.63],
            [196, 246.94, 329.63],
          ];
          chords[Math.floor(step / 4)].forEach((freq) => {
            if (!this.ctx) return;
            const pad = this.ctx.createOscillator();
            const pEnv = this.ctx.createGain();
            pad.type = 'sine';
            pad.frequency.setValueAtTime(freq, now);
            pEnv.gain.setValueAtTime(0.001, now);
            pEnv.gain.linearRampToValueAtTime(0.048, now + 0.15);
            pEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
            pad.connect(pEnv).connect(dest);
            pad.start(now);
            pad.stop(now + 0.88);
          });
        }
      } else if (this.musicStation === 'lofi_rain') {
        // Velvet Rain Lo-Fi: warm Rhodes jazz chords + mellow sub + soft rimshot
        if (step % 4 === 0) {
          const jazzChords = [
            [174.61, 220, 261.63, 329.63],
            [164.81, 196, 246.94, 293.66],
            [146.83, 174.61, 220, 261.63],
            [130.81, 164.81, 196, 246.94],
          ];
          const c = jazzChords[Math.floor(step / 4)];
          c.forEach((f) => {
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const env = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now);
            env.gain.setValueAtTime(0.001, now);
            env.gain.linearRampToValueAtTime(0.045, now + 0.04);
            env.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
            osc.connect(env).connect(dest);
            osc.start(now);
            osc.stop(now + 1.15);
          });

          const sub = this.ctx.createOscillator();
          const sEnv = this.ctx.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(c[0] * 0.5, now);
          sEnv.gain.setValueAtTime(0.001, now);
          sEnv.gain.linearRampToValueAtTime(0.18, now + 0.03);
          sEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
          sub.connect(sEnv).connect(dest);
          sub.start(now);
          sub.stop(now + 0.85);
        }
        if (step === 0 || step === 6 || step === 8) this.triggerKick(now, dest, 0.2);
        if (step === 4 || step === 12) this.triggerSnare(now, dest, 0.055, 950);
      } else {
        // Apex Autobahn Euro Techno: 4-on-floor kick, rolling off-beat bass, arpeggio synth
        if (step % 2 === 0) {
          this.triggerKick(now, dest, 0.3);
        } else {
          const osc = this.ctx.createOscillator();
          const env = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(step > 7 ? 55 : 49, now);
          env.gain.setValueAtTime(0.24, now);
          env.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(env).connect(dest);
          osc.start(now);
          osc.stop(now + 0.18);
        }
        const arp = [220, 329.63, 293.66, 329.63, 220, 392, 329.63, 293.66];
        const lead = this.ctx.createOscillator();
        const lEnv = this.ctx.createGain();
        lead.type = 'sine';
        lead.frequency.setValueAtTime(arp[step % arp.length], now);
        lEnv.gain.setValueAtTime(0.045, now);
        lEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        lead.connect(lEnv).connect(dest);
        lead.start(now);
        lead.stop(now + 0.14);
        if (step % 2 === 1) this.triggerHiHat(now, dest, 0.04);
      }
    }, stepMs);
  }

  private triggerKick(now: number, dest: AudioNode, vol: number) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
    env.gain.setValueAtTime(vol, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(env).connect(dest);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private triggerSnare(now: number, dest: AudioNode, vol: number, cutoff: number) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = cutoff;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(vol, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(bp).connect(env).connect(dest);
    src.start(now);
    src.stop(now + 0.14);
  }

  private triggerHiHat(now: number, dest: AudioNode, vol: number) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6000;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(vol, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(hp).connect(env).connect(dest);
    src.start(now);
    src.stop(now + 0.05);
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.52 : 0, this.ctx.currentTime, 0.05);
    }
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.22 : 0, this.ctx.currentTime, 0.08);
    }
  }

  public setMusicStation(station: MusicStationId) {
    this.musicStation = station;
    if (this.initialized) {
      this.restartMusicSequencer();
    }
  }

  public setBassBoost(enabled: boolean) {
    this.bassBoost = enabled;
    if (this.musicBassFilter && this.ctx) {
      this.musicBassFilter.gain.setTargetAtTime(enabled ? 11.5 : 0, this.ctx.currentTime, 0.06);
    }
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
    rpm: number;
    throttle: number;
    driftIntensity: number;
    rainIntensity: number;
    walkSpeed: number;
    boosting: boolean;
    inCockpit: boolean;
    revLimiter: boolean;
    cylinders?: number;
    policeWantedStars?: number;
    nearestPoliceDist?: number;
  }) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (!params.active) {
      this.vEngineMaster?.gain.setTargetAtTime(0, now, 0.08);
      this.vAirGain?.gain.setTargetAtTime(0, now, 0.08);
      this.driftGain?.gain.setTargetAtTime(0, now, 0.08);
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.08);
      this.rainGain?.gain.setTargetAtTime(params.rainIntensity * 0.04, now, 0.25);
      return;
    }

    const cabinDamp = params.inCockpit ? 0.62 : 1.0;

    // Rain ambience
    if (this.rainGain && this.rainFilter) {
      const targetRainGain = params.rainIntensity * (params.driving ? 0.08 * cabinDamp : 0.13);
      this.rainGain.gain.setTargetAtTime(targetRainGain, now, 0.25);
      this.rainFilter.frequency.setTargetAtTime(
        (params.inCockpit ? 480 : 820) + params.rainIntensity * (params.inCockpit ? 400 : 900),
        now,
        0.2,
      );
    }

    // Police Wail Siren
    if (this.sirenOsc && this.sirenGain) {
      const stars = params.policeWantedStars ?? 0;
      const dist = params.nearestPoliceDist ?? 999;
      if (stars > 0 && dist < 210) {
        const proximity = Math.max(0.08, 1 - dist / 210);
        const wail = 720 + Math.sin(now * 4.4) * 190;
        this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.03);
        this.sirenGain.gain.setTargetAtTime(0.065 * proximity * cabinDamp, now, 0.06);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.1);
      }
    }

    if (params.driving) {
      const cyl = params.cylinders ?? 8;
      const limiterChop = params.revLimiter ? Math.sin(now * 48) * 260 : 0;
      const effectiveRpm = Math.max(850, params.rpm + limiterChop);
      const rpmNorm = Math.max(0, Math.min(1, (effectiveRpm - 850) / 6800));

      // Keep combustion firing fundamental strictly low-octave (42 Hz idle -> ~182 Hz redline)
      // so the twin 24dB lowpass filters produce deep V8/V10 growl, never mosquito buzz!
      const firingHz = 42 + rpmNorm * (cyl === 10 ? 148 : cyl === 6 ? 136 : 128);

      // Decel exhaust burble pops when lifting off throttle at high RPM
      if (this.prevThrottle > 0.35 && params.throttle < 0.08 && effectiveRpm > 3400 && now - this.lastBurbleTime > 0.45) {
        this.lastBurbleTime = now;
        this.playExhaustPop();
      }
      this.prevThrottle = params.throttle;

      if (
        this.vSubOsc &&
        this.vPulseOsc &&
        this.vCrossOsc &&
        this.vRumbleLfo &&
        this.vRumbleModGain &&
        this.vExhaustLP1 &&
        this.vExhaustLP2 &&
        this.vEngineMaster &&
        this.vAirFilter &&
        this.vAirGain
      ) {
        this.vSubOsc.frequency.setTargetAtTime(firingHz * 0.52, now, 0.035);
        this.vPulseOsc.frequency.setTargetAtTime(firingHz, now, 0.035);
        this.vCrossOsc.frequency.setTargetAtTime(firingHz * (cyl === 10 ? 1.25 : 1.5), now, 0.035);
        this.vRumbleLfo.frequency.setTargetAtTime(14 + rpmNorm * 28, now, 0.04);
        this.vRumbleModGain.gain.setTargetAtTime(0.16 - rpmNorm * 0.07, now, 0.05);

        // Dual lowpass cutoff strictly below 580 Hz -> warm resonant exhaust note
        const cutoff1 = (params.inCockpit ? 185 : 220) + rpmNorm * 290 + params.throttle * 95;
        const cutoff2 = cutoff1 * 1.18;
        this.vExhaustLP1.frequency.setTargetAtTime(cutoff1, now, 0.04);
        this.vExhaustLP2.frequency.setTargetAtTime(cutoff2, now, 0.04);

        const engLevel = (0.14 + params.throttle * 0.1 + rpmNorm * 0.08) * (params.inCockpit ? 0.85 : 1.0);
        this.vEngineMaster.gain.setTargetAtTime(engLevel, now, 0.04);

        // Deep brown-noise exhaust roar
        this.vAirFilter.frequency.setTargetAtTime(240 + rpmNorm * 360 + (params.boosting ? 220 : 0), now, 0.05);
        this.vAirGain.gain.setTargetAtTime(
          (0.05 + params.throttle * 0.09 + (params.boosting ? 0.08 : 0)) * cabinDamp,
          now,
          0.05,
        );
      }

      if (this.driftGain && this.driftFilter) {
        const wetnessShift = params.rainIntensity > 0.35 ? 1850 : 1240;
        this.driftFilter.frequency.setTargetAtTime(
          (wetnessShift + params.driftIntensity * 450) * (params.inCockpit ? 0.7 : 1.0),
          now,
          0.05,
        );
        this.driftGain.gain.setTargetAtTime(params.driftIntensity * 0.13 * cabinDamp, now, 0.04);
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

  private playExhaustPop() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [0, 0.075].forEach((offset) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(105, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.06);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.08);
    });
  }

  public playExhaustFireBlast(strength = 1.0) {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.36, 0.18 * strength);

    // Sharp silencer crack + backfire thump
    const bang = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    bang.type = 'triangle';
    bang.frequency.setValueAtTime(155, now);
    bang.frequency.exponentialRampToValueAtTime(34, now + 0.09);
    bGain.gain.setValueAtTime(vol, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    bang.connect(bGain).connect(this.sfxGain);
    bang.start(now);
    bang.stop(now + 0.12);

    // Afterburner flame whoosh out of exhaust pipe
    if (this.brownNoiseBuffer) {
      const rush = this.ctx.createBufferSource();
      rush.buffer = this.brownNoiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(520, now);
      lp.frequency.exponentialRampToValueAtTime(210, now + 0.22);
      lp.Q.value = 1.1;
      const rGain = this.ctx.createGain();
      rGain.gain.setValueAtTime(vol * 0.9, now);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      rush.connect(lp).connect(rGain).connect(this.sfxGain);
      rush.start(now);
      rush.stop(now + 0.25);
    }
  }

  public playGearShift(upshift: boolean, hasTurbo: boolean) {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;

    const clunk = this.ctx.createOscillator();
    const clunkGain = this.ctx.createGain();
    clunk.type = 'sine';
    clunk.frequency.setValueAtTime(upshift ? 135 : 175, now);
    clunk.frequency.exponentialRampToValueAtTime(48, now + 0.06);
    clunkGain.gain.setValueAtTime(0.22, now);
    clunkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    clunk.connect(clunkGain).connect(this.sfxGain);
    clunk.start(now);
    clunk.stop(now + 0.08);

    if (this.brownNoiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.brownNoiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      if (upshift && hasTurbo) {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1750, now);
        filter.frequency.exponentialRampToValueAtTime(750, now + 0.14);
        filter.Q.value = 3.2;
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      } else {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(480, now);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      }

      noise.connect(filter).connect(gain).connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.18);
    }
  }

  public playGunshot(isSmg: boolean) {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const punch = this.ctx.createOscillator();
    const pEnv = this.ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(isSmg ? 160 : 135, now);
    punch.frequency.exponentialRampToValueAtTime(42, now + 0.08);
    pEnv.gain.setValueAtTime(0.32, now);
    pEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    punch.connect(pEnv).connect(this.sfxGain);
    punch.start(now);
    punch.stop(now + 0.1);

    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isSmg ? 2400 : 1900, now);
    lp.frequency.exponentialRampToValueAtTime(380, now + 0.11);
    const nEnv = this.ctx.createGain();
    nEnv.gain.setValueAtTime(0.26, now);
    nEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    crack.connect(lp).connect(nEnv).connect(this.sfxGain);
    crack.start(now);
    crack.stop(now + 0.14);
  }

  public playMeleeHit() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playPropSmash() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 650;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(bp).connect(gain).connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.15);
  }

  public playExplosion() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || !this.brownNoiseBuffer) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sEnv = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.55);
    sEnv.gain.setValueAtTime(0.45, now);
    sEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    sub.connect(sEnv).connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.62);

    const rumble = this.ctx.createBufferSource();
    rumble.buffer = this.brownNoiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(600, now);
    lp.frequency.exponentialRampToValueAtTime(110, now + 0.7);
    const rEnv = this.ctx.createGain();
    rEnv.gain.setValueAtTime(0.38, now);
    rEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    rumble.connect(lp).connect(rEnv).connect(this.sfxGain);
    rumble.start(now);
    rumble.stop(now + 0.75);
  }

  private playFootstep(wet: boolean) {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(wet ? 130 : 90, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.07);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(this.sfxGain);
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
      filter.frequency.value = 1100;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.02);
      gain.gain.setValueAtTime(0.11, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(filter).connect(gain).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public playDoorToggle() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.11);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playImpact(strength: number) {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.18);
    gain.gain.setValueAtTime(Math.min(0.32, 0.1 + strength * 0.22), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playWaterDrink() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [320, 440, 560, 480].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.45, t + 0.07);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  public playEatMeal() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((offset) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.06);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain).connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.08);
    });
    this.playRewardChime();
  }

  public playFuelPump() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const click = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(420, now);
    click.frequency.exponentialRampToValueAtTime(160, now + 0.05);
    cGain.gain.setValueAtTime(0.16, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    click.connect(cGain).connect(this.sfxGain);
    click.start(now);
    click.stop(now + 0.07);

    if (this.brownNoiseBuffer) {
      const flow = this.ctx.createBufferSource();
      flow.buffer = this.brownNoiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(480, now + 0.05);
      bp.Q.value = 1.6;
      const fGain = this.ctx.createGain();
      fGain.gain.setValueAtTime(0.001, now + 0.05);
      fGain.gain.linearRampToValueAtTime(0.14, now + 0.12);
      fGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      flow.connect(bp).connect(fGain).connect(this.sfxGain);
      flow.start(now + 0.05);
      flow.stop(now + 0.45);
    }
  }

  public playCameraShutter() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    src.connect(hp).connect(gain).connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.065);
  }

  public playPlayerHurt() {
    if (!this.ctx || !this.sfxGain || !this.sfxEnabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(lp).connect(gain).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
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
      osc.connect(gain).connect(this.sfxGain);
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
      this.vSubOsc?.stop();
      this.vPulseOsc?.stop();
      this.vCrossOsc?.stop();
      this.vRumbleLfo?.stop();
      this.vAirNoise?.stop();
      this.driftNoiseSource?.stop();
      this.rainNoiseSource?.stop();
      this.sirenOsc?.stop();
      void this.ctx?.close();
    } catch {
      // ignore cleanup errors
    }
    this.initialized = false;
  }
}
