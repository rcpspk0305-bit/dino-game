/**
 * Chrome Dino: Neon Evolution - Dynamic Weather Particle System
 * Implements Rain, Snow, Sandstorms, and Thunderstorms with zero external assets.
 */

class WeatherSystem {
    constructor() {
        this.activeWeather = 'clear';
        this.particles = [];
        
        // Timer for dynamic weather shifting
        this.timer = 0;
        this.duration = 1200; // Weather shifts approx every 20 seconds (1200 frames at 60fps)
        
        // Thunderstorm lightning parameters
        this.flashDuration = 0;
        this.nextFlashTime = Math.random() * 400 + 200;
        
        // All active weather options
        this.types = ['clear', 'rain', 'snow', 'sandstorm', 'thunderstorm'];
    }

    setWeather(type) {
        if (this.activeWeather === type) return;
        
        this.activeWeather = type;
        this.particles = []; // Clear buffers instantly to avoid visual overlap & leaks
        this.flashDuration = 0;
        this.nextFlashTime = Math.random() * 400 + 200;
        console.log(`Weather shifted to: ${type.toUpperCase()}`);
    }

    update(speed, dt) {
        // Dynamic cycling timer
        this.timer += dt;
        if (this.timer >= this.duration) {
            this.timer = 0;
            const currentIdx = this.types.indexOf(this.activeWeather);
            let nextIdx;
            do {
                nextIdx = Math.floor(Math.random() * this.types.length);
            } while (nextIdx === currentIdx); // Ensure a new weather type is selected
            this.setWeather(this.types[nextIdx]);
        }

        // Spawn new weather particles
        this.spawnParticles();

        // Update active particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            let isOffscreen = false;

            if (this.activeWeather === 'rain' || this.activeWeather === 'thunderstorm') {
                if (p.y > 330 || p.x < -10) isOffscreen = true; // 330 is GROUND_Y
            } else if (this.activeWeather === 'snow') {
                // Apply sinewave side sway to snowflakes
                p.swayPhase += p.swaySpeed * dt;
                p.x += Math.sin(p.swayPhase) * 0.4 * dt;
                if (p.y > 330) isOffscreen = true;
            } else if (this.activeWeather === 'sandstorm') {
                if (p.x < -20) isOffscreen = true;
            }

            if (isOffscreen) {
                this.particles.splice(i, 1);
            }
        }

        // Thunderstorm lightning strikes controller
        if (this.activeWeather === 'thunderstorm') {
            this.nextFlashTime -= dt;
            if (this.nextFlashTime <= 0) {
                this.flashDuration = Math.random() * 8 + 4; // Flash length in frames
                this.nextFlashTime = Math.random() * 500 + 300; // Next flash in 5-13 seconds
                
                // Trigger synthesized chiptune thunder rumble
                this.playThunderSound();
            }

            if (this.flashDuration > 0) {
                this.flashDuration -= dt;
            }
        }
    }

    spawnParticles() {
        const maxParticles = {
            'clear': 0,
            'rain': 70,
            'snow': 50,
            'sandstorm': 90,
            'thunderstorm': 70
        };

        const limit = maxParticles[this.activeWeather] || 0;
        if (this.particles.length >= limit) return;

        // Moderate spawn rate per frame to distribute particles evenly
        const spawns = Math.min(limit - this.particles.length, 3);

        for (let i = 0; i < spawns; i++) {
            if (this.activeWeather === 'rain' || this.activeWeather === 'thunderstorm') {
                this.particles.push({
                    x: Math.random() * 1100, // Extend past right screen boundary
                    y: -10 - Math.random() * 20,
                    vx: -4 - Math.random() * 2,
                    vy: 7 + Math.random() * 3,
                    color: 'rgba(0, 243, 255, 0.45)'
                });
            } else if (this.activeWeather === 'snow') {
                this.particles.push({
                    x: Math.random() * 1000,
                    y: -10 - Math.random() * 10,
                    vx: -0.6 - Math.random() * 0.6,
                    vy: 0.8 + Math.random() * 0.8,
                    size: Math.random() * 2.5 + 1.0,
                    swaySpeed: Math.random() * 0.06 + 0.02,
                    swayPhase: Math.random() * Math.PI * 2
                });
            } else if (this.activeWeather === 'sandstorm') {
                this.particles.push({
                    x: 1010,
                    y: Math.random() * 330,
                    vx: -11 - Math.random() * 6,
                    vy: Math.random() * 0.6 - 0.3,
                    thickness: Math.random() * 1.5 + 0.5,
                    length: Math.random() * 18 + 8,
                    color: Math.random() > 0.5 ? 'rgba(255, 126, 95, 0.35)' : 'rgba(254, 180, 123, 0.22)'
                });
            }
        }
    }

    draw(ctx) {
        ctx.save();

        // 1. Draw lightning flashes overlay
        if (this.activeWeather === 'thunderstorm' && this.flashDuration > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.18 * (Math.random() * 0.5 + 0.5)})`;
            ctx.fillRect(0, 0, 1000, 400); // Match V_WIDTH and V_HEIGHT virtual coords
        }

        // 2. Draw particles
        if (this.activeWeather === 'rain' || this.activeWeather === 'thunderstorm') {
            ctx.strokeStyle = 'rgba(0, 243, 255, 0.55)';
            ctx.lineWidth = 1.0;
            for (let i = 0; i < this.particles.length; i++) {
                const p = this.particles[i];
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x + p.vx * 1.2, p.y + p.vy * 1.2);
                ctx.stroke();
            }
        } else if (this.activeWeather === 'snow') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
            for (let i = 0; i < this.particles.length; i++) {
                const p = this.particles[i];
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (this.activeWeather === 'sandstorm') {
            for (let i = 0; i < this.particles.length; i++) {
                const p = this.particles[i];
                ctx.strokeStyle = p.color;
                ctx.lineWidth = p.thickness;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x + p.vx * 1.2, p.y + p.vy * 1.2);
                ctx.stroke();
            }
        }

        ctx.restore();
    }

    /**
     * Synthesize an 8-bit lightning explosion rumble using lowpassed noise
     */
    playThunderSound() {
        if (!window.gameAudio || !window.gameAudio.ctx || !window.gameAudio.sfxEnabled) return;
        
        try {
            const audio = window.gameAudio;
            const time = audio.ctx.currentTime;
            
            // Create noise buffer
            const bufferSize = audio.ctx.sampleRate * 0.85; // 0.85s rumble length
            const buffer = audio.ctx.createBuffer(1, bufferSize, audio.ctx.sampleRate);
            const output = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }

            const source = audio.ctx.createBufferSource();
            source.buffer = buffer;

            // Lowpass filter creates deep thunderous rumblings
            const filter = audio.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(100, time);
            filter.frequency.exponentialRampToValueAtTime(25, time + 0.8);

            const gain = audio.ctx.createGain();
            // Scale gain matching user SFX configurations
            gain.gain.setValueAtTime(0.4 * audio.sfxVolume, time);
            gain.gain.linearRampToValueAtTime(0.01, time + 0.85);

            source.connect(filter);
            filter.connect(gain);
            gain.connect(audio.masterSFXGain);

            source.start(time);
            source.stop(time + 0.85);
        } catch (e) {
            console.warn("Failed to synthesize thunder sound:", e);
        }
    }
}

// Instantiate globally so it can be called from game.js loops
window.gameWeather = new WeatherSystem();
