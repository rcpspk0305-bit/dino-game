# Neon Dino: Evolution

An advanced, highly polished, and dependency-free recreation of the classic Google Chrome Dino Game. Experience fluid gameplay, procedurally synthesized retro sound effects, a dynamic weather system, changing day/night cycles, power-ups, and epic boss fights.

---

## 🌟 Key Features

*   **100% Pure Vanilla Stack**: Built entirely with HTML5, CSS3, and JavaScript. Zero external frameworks, libraries, or builders. Run it by simply double-clicking `index.html`.
*   **Procedural Vector Graphics**: High-DPI crisp rendering on any screen size. Smooth animations for running, jumping, ducking, and taking damage.
*   **Dynamic Weather System**: Experiencing varying weather conditions like Rain, Snow, Sandstorms, and Thunderstorms, which alter gameplay physics, visibility, and color palettes.
*   **Web Audio API Synthesizer**: All audio is synthesized procedurally on-the-fly! Features retro 8-bit sound effects (jumps, slides, power-up collections, explosions) and an adaptive background chiptune track that speeds up as the game gets faster.
*   **Power-Up Mechanics**: Collect items to gain tactical advantages:
    *   **Shield**: Grants a temporary protective forcefield that absorbs one collision.
    *   **Double Jump**: Allows a second jump in mid-air to dodge difficult obstacles.
    *   **Slow Motion**: Dial down time temporarily to thread through tight hazards.
    *   **Magnet**: Automatically pull in nearby score stars and power-up items.
*   **Boss Battles**: Meet boss encounters at major score milestones (e.g., 1000, 2500, etc.). Dodge targeted projectile barrages and fire back by collecting power cores to win.
*   **Local High Score Leaderboard**: Tracks and persists your top scores locally using `localStorage`.

---

## 📂 Project Structure

```
├── index.html           # Main game interface
├── SPEC.md              # Project specifications & architecture
├── TASKS.md             # Development roadmap & task status
├── README.md            # You are here!
├── .gitignore           # Version control Exclusions
├── src/
│   ├── audio.js         # Sound effects & background music synthesizer
│   ├── particles.js     # Particle emitter & physics engine
│   ├── weather.js       # Weather particle systems & environment shaders
│   ├── game.js          # Core engine, player physics, collision detection & state
│   └── style.css        # Glassmorphic UI design, color schemes & animations
└── tests/
    ├── index.html       # In-browser test runner
    └── game.test.js     # Unit tests (Dino physics, collisions, etc.)
```

---

## 🎮 How to Play

### 💻 Desktop Controls
- **Jump/Start Game**: `SPACE` or `UP ARROW` or `W`
- **Duck/Slide**: `DOWN ARROW` or `S`
- **Pause/Resume**: `ESC` or `P`

### 📱 Mobile Controls
- **Jump**: Tap anywhere on the screen, swipe up, or press the on-screen **JUMP** button.
- **Duck**: Swipe down or press and hold the on-screen **DUCK** button.

---

## 🧪 Testing and Verification

To run the unit tests, double-click the **`tests/index.html`** file in your file explorer. It will execute the suite and print a detailed pass/fail report directly in your browser without requiring Node.js.
