# Spec: Neon Dino Evolution - Ultimate Edition

This specification outlines the requirements, architecture, and validation criteria for the ultimate browser-based Dino Game. 

---

## 1. Objective

Build the most features-rich, visually outstanding Dino Game using pure HTML, CSS, and JavaScript. 
The player controls a dinosaur running through a side-scrolling landscape, dodging obstacles, collecting power-ups, surviving dynamic weather conditions, and fighting epic boss battles at specific milestones.

### Key Features
- **Responsive Layout:** Automatically scales aspect-ratio (16:9) to fit mobile screens, tablets, and high-DPI desktop viewports.
- **Mobile Controls:** Touch indicators (virtual jump/duck buttons, swipe support) with visual feedback.
- **Day/Night Cycle:** Continuous visual transitions between dawn, day, dusk, and starry nights.
- **Dynamic Weather System:** Randomly occurring weather shifts (Rain, Snow, Thunderstorms, Sandstorms) affecting visibility, visual aesthetics, and gameplay physics (e.g., wind drag, low friction).
- **Power-Ups:** 
  - *Shield:* Ignores one collision.
  - *Double Jump:* Allows an extra jump mid-air.
  - *Slow Motion:* Slows down game time temporarily.
  - *Magnet:* Pulls collectibles towards the Dino.
- **Boss Battles:** Bosses spawn at set score milestones (e.g. 1000, 2500, 5000 score), launching target projectiles and changing scrolling patterns.
- **Local High Scores:** High scores leaderboard stored in `localStorage`.

---

## 2. Tech Stack

- **Core:** Pure HTML5, CSS3, ES6 JavaScript.
- **Graphics:** HTML5 2D Canvas rendering using procedural vectors to ensure crisp scaling, custom themes, and particle effects.
- **Audio:** Web Audio API synthesizers for 8-bit chiptune sound effects, music tempo alterations, and ambient weather soundscapes.
- **No external frameworks or libraries** (pure vanilla setup to support double-click running from local desktop folder).

---

## 3. Commands

- **Build / Packaging:** None (static asset directory).
- **Dev Server:** Double-click `index.html` or run `python -m http.server 8000`.
- **Test:** Open `tests/index.html` in browser to execute tests and view visual PASS/FAIL report.

---

## 4. Project Structure

The project code will be organized in a modular structure:
```
/
├── index.html           → Main game portal & UI overlays
├── SPEC.md              → Project specification
├── README.md            → General overview
├── src/
│   ├── style.css        → Responsive style rules, glassmorphism layouts, theme colors
│   ├── audio.js         → Web Audio API procedural sound synthesizers
│   ├── particles.js     → Particle system for explosions, weather, trails, and impact sparks
│   ├── game.js          → Main game engine loop, state machine, input binds, collision checks
│   ├── dino.js          → Dino physics, animation, and state controllers (Run, Jump, Duck, Shield)
│   ├── obstacles.js     → Obstacle definitions (Cacti, Birds, Meteors, Boss projectles)
│   ├── powerups.js      → Spawning logic and activation effects for pickups
│   ├── boss.js          → Boss battle controllers, attack patterns, and health bars
│   └── weather.js       → Weather effect particle generators and environment shaders
└── tests/
    ├── index.html       → Browser-based unit testing portal
    └── game.test.js     → Assertion checks for physics, mechanics, and systems
```

---

## 5. Code Style

We follow modern ES6 coding guidelines. All entities inherit from baseline classes where applicable. Below is a code style example:

```javascript
/**
 * Base Entity class representing objects drawn on the game canvas.
 */
class GameEntity {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    update(speed, dt) {
        this.x -= speed * dt;
    }

    draw(ctx, theme) {
        // Overridden by child classes
    }

    getHitbox() {
        return {
            left: this.x,
            right: this.x + this.width,
            top: this.y,
            bottom: this.y + this.height
        };
    }
}
```

---

## 6. Testing Strategy

- **Test environment:** Browser-based test harness (`tests/index.html`) using raw JS assertions, eliminating Node/npm dependency issues.
- **Unit Testing Targets:**
  - Dino physics (gravity, jump force, double jump, duck bounds).
  - Weather physics modifications (e.g. snow drift velocity adjustments).
  - Rectangle intersection math.
  - Power-up lifecycle triggers.
  - Boss state transitions and projectile trajectory calculations.

---

## 7. Boundaries

- **Always do:**
  - Handle resizing dynamically without stretching graphics.
  - Perform clean particle cleanup to prevent memory leaks.
  - Use clear namespaces and document custom canvas paths.
- **Ask first:**
  - Introducing heavy SVG or image assets (prefer procedural vector paths for speed and theme compatibility).
- **Never do:**
  - Add external libraries (e.g. jQuery, React, Phaser, Tailwind).
  - Run continuous loops when the game is paused.

---

## 8. Success Criteria

- [ ] **Responsive Fit:** Game container resizes automatically to fit 16:9 viewports.
- [ ] **Day/Night Cycle:** Sky colors shift dynamically and stars twinkle based on progress time.
- [ ] **Weather System:** 4 distinct weather patterns (Rain, Snow, Thunderstorms, Sandstorms) visually spawn overlay particles and modify play parameters (e.g. ice reduces sliding speed, rain causes minor wind drift).
- [ ] **Powerups:** 4 pickup item types (Shield, Double Jump, Slow-Mo, Magnet) that spawn, can be picked up, activate temporary effects with UI indicator bars, and cleanly expire.
- [ ] **Boss Battles:** A dedicated boss character appears at 1000-point intervals, shoots projectiles, displays a top-centered health bar, and must be defeated to resume normal scrolling.
- [ ] **Audio Feedback:** Play synthesized chiptune music that speeds up over time, and custom sound effects for jumps, weather ambient sounds, boss hits, and picking up power-ups.
- [ ] **Test Coverage:** All unit tests pass in `tests/index.html` browser runner.

---

## 9. Assumptions and Clarifications

### Assumptions I'm Making:
1. **Procedural Aesthetics:** The client prefers procedural shapes and vector outlines (retro-neon style) over raster pixel sprites since it makes weather effects (falling sand, raindrops, snow flakes) and boss transformations look fluid and clean.
2. **Audio Autoplay:** Since browser policies block autoplay audio, sound/music will not start playing until the user initiates the game by clicking "START MISSION" or pressing spacebar.
3. **Boss Spawning:** While the boss is active, normal obstacles stop spawning. The scrolling background halts or slows, shifting focus to dodging boss attacks and hitting the boss.

---

## 10. Open Questions

1. **Boss Defeat Mechanics:** How should the player attack the boss? Should the dino jump *on* the boss's weak spots, collect reflective shield tokens that bounce attacks back, or should the Dino fire projectles? *(Recommended: Collecting glowing projectiles/reflectors to bounce attacks back, keeping it simple and fitting the running/jumping theme).*
2. **Leaderboard Scope:** Is local persistence (`localStorage` for top 5 scores) sufficient, or is a remote server leaderboard desired? *(Recommended: Local persistence to maintain 0 external framework dependencies).*
