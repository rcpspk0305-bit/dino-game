/**
 * Chrome Dino: Neon Evolution - Particle System Engine
 * Manages dynamic visual feedback, explosions, trails, and atmospheric details.
 */

class Particle {
    constructor(x, y, vx, vy, options = {}) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        
        // Custom configurations
        this.color = options.color || '#ffffff';
        this.size = options.size !== undefined ? options.size : Math.random() * 4 + 2;
        this.alpha = options.alpha !== undefined ? options.alpha : 1.0;
        this.life = options.life || 1.0; // Life starts at 1.0 and decays to 0
        this.decay = options.decay || Math.random() * 0.05 + 0.02;
        this.gravity = options.gravity || 0;
        this.friction = options.friction || 0.98;
        this.shape = options.shape || 'circle'; // 'circle', 'square', 'star'
        this.glow = options.glow || false;
    }

    update() {
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.vy += this.gravity;
        
        this.x += this.vx;
        this.y += this.vy;
        
        this.life -= this.decay;
        if (this.life < 0) this.life = 0;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life * this.alpha;
        
        if (this.glow) {
            ctx.shadowBlur = this.size * 2;
            ctx.shadowColor = this.color;
        }

        ctx.fillStyle = this.color;
        ctx.beginPath();
        
        if (this.shape === 'circle') {
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.shape === 'square') {
            ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        } else if (this.shape === 'star') {
            // Simple four-point star/cross
            const s = this.size;
            ctx.moveTo(this.x, this.y - s);
            ctx.lineTo(this.x + s * 0.3, this.y - s * 0.3);
            ctx.lineTo(this.x + s, this.y);
            ctx.lineTo(this.x + s * 0.3, this.y + s * 0.3);
            ctx.lineTo(this.x, this.y + s);
            ctx.lineTo(this.x - s * 0.3, this.y + s * 0.3);
            ctx.lineTo(this.x - s, this.y);
            ctx.lineTo(this.x - s * 0.3, this.y - s * 0.3);
            ctx.closePath();
            ctx.fill();
        }

        ctx.restore();
    }
}

class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    update() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.update();
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    draw(ctx) {
        for (let i = 0; i < this.particles.length; i++) {
            this.particles[i].draw(ctx);
        }
    }

    clear() {
        this.particles = [];
    }

    /**
     * Puff of dust behind running dino
     */
    emitRunningDust(x, y, theme) {
        let color = 'rgba(255, 255, 255, 0.4)';
        if (theme === 'cyberpunk') color = 'rgba(0, 243, 255, 0.3)';
        else if (theme === 'sunset') color = 'rgba(254, 180, 123, 0.3)';
        else if (theme === 'classic') color = 'rgba(34, 34, 34, 0.2)';

        const vx = -Math.random() * 2 - 1;
        const vy = -Math.random() * 0.8;
        
        this.particles.push(new Particle(x, y, vx, vy, {
            color: color,
            size: Math.random() * 5 + 3,
            decay: Math.random() * 0.04 + 0.03,
            shape: 'circle'
        }));
    }

    /**
     * Rings of expanding shockwave dust when landing
     */
    emitLandingShockwave(x, y, theme) {
        let color = '#ffffff';
        if (theme === 'cyberpunk') color = 'rgba(0, 243, 255, 0.8)';
        else if (theme === 'sunset') color = 'rgba(255, 126, 95, 0.8)';
        else if (theme === 'classic') color = 'rgba(34, 34, 34, 0.5)';

        const count = 12;
        for (let i = 0; i < count; i++) {
            // Expand outward to left and right
            const angle = Math.PI + (i / (count - 1)) * Math.PI; // Upper semicircle
            const speed = Math.random() * 3 + 2;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed * 0.3 - 0.5; // Flatter vertical expansion

            this.particles.push(new Particle(x, y, vx, vy, {
                color: color,
                size: Math.random() * 4 + 2,
                decay: Math.random() * 0.05 + 0.05,
                friction: 0.95,
                shape: 'circle',
                glow: theme !== 'classic'
            }));
        }
    }

    /**
     * Violent explosion on collision
     */
    emitCollisionExplosion(x, y, theme) {
        let colors = ['#ffffff', '#ff007f', '#00f3ff', '#ffe600'];
        if (theme === 'sunset') colors = ['#ffffff', '#ff7e5f', '#feb47b', '#7b2cbf'];
        else if (theme === 'classic') colors = ['#222222', '#555555', '#888888', '#aaaaaa'];

        const count = 35;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 8 + 3;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed - 2; // Bias upwards
            
            const color = colors[Math.floor(Math.random() * colors.length)];
            const size = Math.random() * 6 + 3;
            const shape = Math.random() > 0.5 ? 'square' : 'circle';

            this.particles.push(new Particle(x, y, vx, vy, {
                color: color,
                size: size,
                decay: Math.random() * 0.02 + 0.015,
                gravity: 0.25, // Fall down
                friction: 0.97,
                shape: shape,
                glow: theme !== 'classic'
            }));
        }
    }

    /**
     * Shooting stars in the sky (during night or sunset)
     */
    emitShootingStar(width, height) {
        // Spawn high on right, shoot down-left
        const startX = Math.random() * width * 0.5 + width * 0.5;
        const startY = Math.random() * height * 0.4;
        
        const vx = -Math.random() * 10 - 10;
        const vy = Math.random() * 4 + 4;
        
        this.particles.push(new Particle(startX, startY, vx, vy, {
            color: '#ffffff',
            size: Math.random() * 3 + 2,
            decay: 0.015,
            friction: 1.0, // No air resistance for stars!
            shape: 'circle',
            glow: true,
            alpha: 1.0
        }));
    }

    /**
     * Sparkles when item collected
     */
    emitCollectibleGlow(x, y, theme) {
        let color = '#ffe600'; // Gold
        if (theme === 'cyberpunk') color = '#39ff14'; // Bright green
        else if (theme === 'classic') color = '#222222';

        const count = 15;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 4 + 1;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;

            this.particles.push(new Particle(x, y, vx, vy, {
                color: color,
                size: Math.random() * 5 + 3,
                decay: Math.random() * 0.04 + 0.02,
                friction: 0.94,
                shape: 'star',
                glow: theme !== 'classic'
            }));
        }
    }

    /**
     * Level up halo sparks
     */
    emitLevelUpSparks(x, y, theme) {
        let colors = ['#00f3ff', '#39ff14', '#ffe600'];
        if (theme === 'sunset') colors = ['#ff7e5f', '#feb47b', '#ffffff'];
        else if (theme === 'classic') colors = ['#222222'];

        const count = 20;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const vx = Math.cos(angle) * 2;
            const vy = -Math.random() * 4 - 1; // Rise upwards

            const color = colors[Math.floor(Math.random() * colors.length)];

            this.particles.push(new Particle(x + (Math.random() * 40 - 20), y, vx, vy, {
                color: color,
                size: Math.random() * 4 + 2,
                decay: Math.random() * 0.03 + 0.02,
                gravity: -0.05, // Float upwards
                friction: 0.97,
                shape: 'star',
                glow: theme !== 'classic'
            }));
        }
    }
}

// Instantiate globally to be accessed by game.js
window.gameParticles = new ParticleSystem();
