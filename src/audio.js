/**
 * Chrome Dino: Neon Evolution - Procedural Audio Engine
 * Uses the Web Audio API to synthesize 8-bit retro sounds and background music.
 * Zero external asset dependencies.
 */

class AudioEngine {
    constructor() {
        this.ctx = null;
        this.musicEnabled = true;
        this.sfxEnabled = true;
        
        // Volumes (0 to 1)
        this.musicVolume = 0.4;
        this.sfxVolume = 0.6;
        
        // Audio nodes
        this.masterMusicGain = null;
        this.masterSFXGain = null;
        
        // Sequencer variables for music
        this.isPlayingMusic = false;
        this.schedulerTimer = null;
        this.nextNoteTime = 0.0;
        this.currentStep = 0;
        this.tempo = 120; // Beats per minute (will scale with game speed)
        this.lookahead = 25.0; // How frequently to call scheduler (ms)
        this.scheduleAheadTime = 0.1; // How far ahead to schedule audio (sec)
        
        // 16-step retro bassline & melody pattern (A minor / Pentatonic)
        // 0 = rest, numbers are MIDI note values
        // Bassline: Simple driving eighth-notes
        this.bassSequence = [
            45, 45, 48, 48, 50, 50, 47, 47,
            45, 45, 48, 48, 52, 52, 50, 47
        ];
        
        // Melody: Intermittent lead notes
        this.melodySequence = [
            57,  0, 60, 62,  0, 64,  0, 62,
            57, 57, 60,  0, 67, 64, 62,  0
        ];
    }

    /**
     * Initializes the Web Audio API context.
     * Must be called inside a user interaction callback due to browser security.
     */
    init() {
        if (this.ctx) return; // Already initialized

        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContextClass();
            
            // Create master gain nodes
            this.masterMusicGain = this.ctx.createGain();
            this.masterSFXGain = this.ctx.createGain();
            
            this.masterMusicGain.gain.value = this.musicEnabled ? this.musicVolume : 0;
            this.masterSFXGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;
            
            this.masterMusicGain.connect(this.ctx.destination);
            this.masterSFXGain.connect(this.ctx.destination);
            
            // Resume context if suspended
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        } catch (e) {
            console.error("Failed to initialize Web Audio API:", e);
        }
    }

    resumeContext() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    setMusicEnabled(enabled) {
        this.musicEnabled = enabled;
        if (this.masterMusicGain) {
            this.masterMusicGain.gain.setValueAtTime(enabled ? this.musicVolume : 0, this.ctx.currentTime);
        }
        if (enabled && !this.isPlayingMusic) {
            this.startMusic();
        } else if (!enabled && this.isPlayingMusic) {
            this.stopMusic();
        }
    }

    setSFXEnabled(enabled) {
        this.sfxEnabled = enabled;
        if (this.masterSFXGain) {
            this.masterSFXGain.gain.setValueAtTime(enabled ? this.sfxVolume : 0, this.ctx.currentTime);
        }
    }

    setMusicVolume(vol) {
        this.musicVolume = vol;
        if (this.musicEnabled && this.masterMusicGain) {
            this.masterMusicGain.gain.setValueAtTime(vol, this.ctx.currentTime);
        }
    }

    setSFXVolume(vol) {
        this.sfxVolume = vol;
        if (this.sfxEnabled && this.masterSFXGain) {
            this.masterSFXGain.gain.setValueAtTime(vol, this.ctx.currentTime);
        }
    }

    /**
     * Speeds up or slows down the background music based on a speed multiplier.
     */
    setTempoScale(speedRatio) {
        // Base tempo is 120 bpm, speed ratio scales it up to max 170 bpm
        this.tempo = Math.min(120 + (speedRatio - 1) * 35, 175);
    }

    midiToFreq(note) {
        return 440 * Math.pow(2, (note - 69) / 12);
    }

    /* --- Sound Effects Synthesis --- */

    playJump() {
        if (!this.ctx || !this.sfxEnabled) return;
        this.resumeContext();

        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle'; // Retro feel
        osc.frequency.setValueAtTime(160, time);
        // Quick sweep upwards
        osc.frequency.exponentialRampToValueAtTime(780, time + 0.12);

        gain.gain.setValueAtTime(0.4, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.12);

        osc.connect(gain);
        gain.connect(this.masterSFXGain);

        osc.start(time);
        osc.stop(time + 0.12);
    }

    playDuck() {
        if (!this.ctx || !this.sfxEnabled) return;
        this.resumeContext();

        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(450, time);
        // Quick slide down
        osc.frequency.exponentialRampToValueAtTime(120, time + 0.15);

        gain.gain.setValueAtTime(0.3, time);
        gain.gain.exponentialRampToValueAtTime(0.01, time + 0.15);

        osc.connect(gain);
        gain.connect(this.masterSFXGain);

        osc.start(time);
        osc.stop(time + 0.15);
    }

    playScoreMilestone() {
        if (!this.ctx || !this.sfxEnabled) return;
        this.resumeContext();

        const time = this.ctx.currentTime;
        
        // Two quick square-wave beeps (8-bit highlight)
        const playBeep = (freq, startOffset, duration) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, time + startOffset);
            
            gain.gain.setValueAtTime(0.15, time + startOffset);
            gain.gain.setValueAtTime(0.15, time + startOffset + duration - 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, time + startOffset + duration);
            
            osc.connect(gain);
            gain.connect(this.masterSFXGain);
            
            osc.start(time + startOffset);
            osc.stop(time + startOffset + duration);
        };

        playBeep(880, 0.0, 0.08);   // Note 1 (high A)
        playBeep(1174.66, 0.08, 0.15); // Note 2 (high D)
    }

    playCollect() {
        if (!this.ctx || !this.sfxEnabled) return;
        this.resumeContext();

        const time = this.ctx.currentTime;
        
        // Dynamic upward arpeggio
        const notes = [60, 64, 67, 72]; // C4, E4, G4, C5
        notes.forEach((note, index) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(this.midiToFreq(note), time + index * 0.05);
            
            gain.gain.setValueAtTime(0.25, time + index * 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, time + index * 0.05 + 0.15);
            
            osc.connect(gain);
            gain.connect(this.masterSFXGain);
            
            osc.start(time + index * 0.05);
            osc.stop(time + index * 0.05 + 0.15);
        });
    }

    playCollision() {
        if (!this.ctx || !this.sfxEnabled) return;
        this.resumeContext();

        const time = this.ctx.currentTime;
        
        // 1. Synthesize crash explosion using white noise buffer
        const bufferSize = this.ctx.sampleRate * 0.35; // 0.35 seconds
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }

        const noiseNode = this.ctx.createBufferSource();
        noiseNode.buffer = noiseBuffer;

        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.setValueAtTime(800, time);
        noiseFilter.frequency.exponentialRampToValueAtTime(80, time + 0.3);

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.6, time);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, time + 0.35);

        noiseNode.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.masterSFXGain);

        // 2. Synthesize deep bass sub-crash rumble
        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();

        subOsc.type = 'triangle';
        subOsc.frequency.setValueAtTime(150, time);
        subOsc.frequency.linearRampToValueAtTime(40, time + 0.3);

        subGain.gain.setValueAtTime(0.5, time);
        subGain.gain.exponentialRampToValueAtTime(0.01, time + 0.3);

        subOsc.connect(subGain);
        subGain.connect(this.masterSFXGain);

        // Start both
        noiseNode.start(time);
        subOsc.start(time);
        
        noiseNode.stop(time + 0.35);
        subOsc.stop(time + 0.3);
    }

    /* --- Background Music Sequencer --- */

    startMusic() {
        if (!this.ctx || !this.musicEnabled || this.isPlayingMusic) return;
        this.resumeContext();
        
        this.isPlayingMusic = true;
        this.currentStep = 0;
        this.nextNoteTime = this.ctx.currentTime;
        
        this.scheduler();
    }

    stopMusic() {
        this.isPlayingMusic = false;
        if (this.schedulerTimer) {
            clearTimeout(this.schedulerTimer);
            this.schedulerTimer = null;
        }
    }

    scheduler() {
        if (!this.isPlayingMusic) return;

        // While there are notes to play before the next interval, schedule them
        while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
            this.scheduleNote(this.currentStep, this.nextNoteTime);
            this.advanceStep();
        }

        // Run scheduler periodically
        this.schedulerTimer = setTimeout(() => this.scheduler(), this.lookahead);
    }

    advanceStep() {
        // Step duration (16th notes: quarter beat divided by 4)
        // 60 / tempo = duration of a beat (quarter note). 
        // Eighth note = beat / 2.
        const secondsPerBeat = 60.0 / this.tempo;
        const stepDuration = 0.5 * secondsPerBeat; // Eighth notes
        
        this.nextNoteTime += stepDuration;
        this.currentStep = (this.currentStep + 1) % 16;
    }

    scheduleNote(step, time) {
        if (!this.musicEnabled) return;

        // 1. Play bassline (triangle wave, simple driving beat)
        const bassNote = this.bassSequence[step];
        if (bassNote > 0) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'triangle';
            osc.frequency.value = this.midiToFreq(bassNote);
            
            // Fading envelope to make it punchy
            gain.gain.setValueAtTime(0.25, time);
            gain.gain.exponentialRampToValueAtTime(0.01, time + 0.22);
            
            osc.connect(gain);
            gain.connect(this.masterMusicGain);
            
            osc.start(time);
            osc.stop(time + 0.25);
        }

        // 2. Play lead melody (square wave, softer, retro melody)
        // We only play melody on every alternate loop step to make it less overwhelming
        const melodyNote = this.melodySequence[step];
        if (melodyNote > 0 && Math.random() > 0.15) { // Add a little organic variance
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            // Narrow pulse-width approximation using standard square
            osc.type = 'square';
            osc.frequency.value = this.midiToFreq(melodyNote);
            
            // Low volume for melody so it sits nicely in the mix
            gain.gain.setValueAtTime(0.05, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
            
            osc.connect(gain);
            gain.connect(this.masterMusicGain);
            
            osc.start(time);
            osc.stop(time + 0.2);
        }
    }
}

// Instantiate globally to be accessed by game.js
window.gameAudio = new AudioEngine();
