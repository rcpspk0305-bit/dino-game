# Implementation Tasks: Neon Dino Evolution - Ultimate Edition

This document outlines the detailed tasks and checkpoints for developing the ultimate Dino Game features (Weather, Power-Ups, Boss Battles, Leaderboard).

---

## Dependency Graph
```
     [Base Entities / Game Engine Setup (Existing)]
                        │
         ┌──────────────┴──────────────┐
         ▼                             ▼
   [Weather System]             [Power-Up Modules]
    (weather.js)                 (powerups.js)
         │                             │
         └──────────────┬──────────────┘
                        ▼
                [Boss Battle Loop]
                   (boss.js)
                        │
                        ▼
            [Score Leaderboard & Polish]
```

---

## Task List

### Phase 1: Dynamic Weather System

#### Task 1: Weather Particle Engine [COMPLETED]
**Description:** Create `src/weather.js` to render particle overlays on the canvas for Rain, Snow, Sandstorms, and Thunderstorms.
**Acceptance criteria:**
- [x] Particle systems are defined for rain (falling diagonal lines), snow (drifting circles), sand (fast orange/red streaks), and lightning flash events.
- [x] Weather type swaps dynamically based on level timers.
- [x] Particle buffers are cleaned up automatically when weather changes to prevent leaks.
**Verification:**
- [x] Manual check: Open game page, trigger weather states manually in console, and verify particles are rendering smoothly.
**Dependencies:** None (Base Engine)
**Files likely touched:**
- `src/weather.js` [NEW]
- `index.html` [MODIFY] (script loading)
**Estimated scope:** Small: 1-2 files

#### Task 2: Weather Physics Modifications
**Description:** Implement play physics variations matching the active weather conditions (low friction during snow, drag forces during storms).
**Acceptance criteria:**
- [ ] Snow reduces Dino sliding friction, causing a slide delay.
- [ ] Rain/Sandstorm applies mild horizontal drag force on Dino velocity.
- [ ] Thunderstorms trigger screen-flash visuals and randomized sound effects.
**Verification:**
- [ ] Manual check: Play in Snow mode and observe Dino slides longer when ducking. Verify lightning flashes sound correctly.
**Dependencies:** Task 1
**Files likely touched:**
- `src/game.js` [MODIFY]
- `src/dino.js` [MODIFY]
**Estimated scope:** Medium: 2 files

---

### Checkpoint: Weather System
- [ ] All weather particle effects render at high frame rates (60fps).
- [ ] Physics variations correctly alter Dino jump/duck behaviors.
- [ ] No compilation/loading errors when starting the game.

---

### Phase 2: Power-Ups System

#### Task 3: Spawning & Collectibles Logic
**Description:** Create `src/powerups.js` to manage the spawning and collection logic of dynamic pickups (Double Jump, Slow-Mo, Magnet, Shield).
**Acceptance criteria:**
- [ ] Power-ups spawn at set distances above obstacles.
- [ ] Bounding box overlap logic accurately triggers collection.
- [ ] Collecting items displays localized splash particle bursts.
**Verification:**
- [ ] Manual check: Verify items spawn and disappear offscreen cleanly. Check that collecting plays chimes.
**Dependencies:** None (Base Engine)
**Files likely touched:**
- `src/powerups.js` [NEW]
- `index.html` [MODIFY] (script loading)
**Estimated scope:** Small: 1-2 files

#### Task 4: Dino Power-Up States
**Description:** Program the physics behaviors for the collected power-ups in the Dino controller (allowing double-jump, attracting stars, slowing frame speeds).
**Acceptance criteria:**
- [ ] *Double Jump:* Allows pressing jump button mid-air.
- [ ] *Slow Motion:* Modifies global engine scroll speed and scales audio tempo.
- [ ] *Magnet:* Pulls nearby stars and eggs towards the player's coordinate.
- [ ] *Shield:* Provides a glowing shell and absorbs one hit.
**Verification:**
- [ ] Manual check: Pick up Double Jump and trigger it. Verify Slow-Mo slows the game rate.
**Dependencies:** Task 3
**Files likely touched:**
- `src/dino.js` [MODIFY]
- `src/game.js` [MODIFY]
**Estimated scope:** Medium: 2 files

#### Task 5: HUD Power-Up Status Indicators
**Description:** Add glassmorphic overlay indicators and depletion bars for active power-ups to the game UI.
**Acceptance criteria:**
- [ ] HTML bar meters appear at the top-left of the HUD when a power-up is active.
- [ ] The meter scales down proportionally as the power-up timer decays.
- [ ] Colors of meters match the power-up type (e.g. Green for Shield, Cyan for Slow-Mo).
**Verification:**
- [ ] Manual check: Observe HUD bar depletes smoothly and disappears upon expiration.
**Dependencies:** Task 4
**Files likely touched:**
- `index.html` [MODIFY]
- `src/style.css` [MODIFY]
**Estimated scope:** Small: 2 files

---

### Checkpoint: Power-Ups
- [ ] All four power-up types can be collected and trigger correct play changes.
- [ ] HUD displays timer progress bars accurately.
- [ ] Visual indicators clear out properly after expiration.

---

### Phase 3: Boss Battles

#### Task 6: Boss Controller & Drawing
**Description:** Create `src/boss.js` containing state machines, rendering vectors, and motion logic for the boss enemy.
**Acceptance criteria:**
- [ ] Boss entity scales onto the screen from the right side at 1000-point milestones.
- [ ] Boss has distinct states: ENTERING, HOVERING, ATTACKING, DEFEATED.
- [ ] Beautiful neon outline vectors represent the Boss character.
**Verification:**
- [ ] Manual check: Instantiate boss via console and verify entry animations play smoothly.
**Dependencies:** None (Base Engine)
**Files likely touched:**
- `src/boss.js` [NEW]
- `index.html` [MODIFY] (script loading)
**Estimated scope:** Small: 1-2 files

#### Task 7: Boss Attacks & Game Loop Integration
**Description:** Integrate the boss into the main game loop, pause obstacle spawns, and schedule targeted projectile fires.
**Acceptance criteria:**
- [ ] Standard obstacle spawning is blocked while boss health is > 0.
- [ ] Boss moves up and down dynamically, aiming and firing neon projectiles at the player.
- [ ] Projectiles travel towards Dino's last position, requiring well-timed jumps/ducks.
**Verification:**
- [ ] Manual check: Survive a boss battle milestone, verify obstacles halt, and dodge fired projectiles.
**Dependencies:** Task 6
**Files likely touched:**
- `src/game.js` [MODIFY]
- `src/boss.js` [MODIFY]
**Estimated scope:** Medium: 2 files

#### Task 8: Health Bar & Defeat Conditions
**Description:** Implement boss damage mechanics, health HUD displays, and boss defeat transitions.
**Acceptance criteria:**
- [ ] A top-centered boss health bar is rendered.
- [ ] Player collects glowing energy cores that spawn in the air to bounce/fire damage back to the boss.
- [ ] Boss explodes in particle bursts upon reaching 0 HP, restarting normal obstacle cycles.
**Verification:**
- [ ] Manual check: Grab energy cores, observe boss taking damage, and verify victory state.
**Dependencies:** Task 7
**Files likely touched:**
- `src/game.js` [MODIFY]
- `index.html` [MODIFY]
- `src/style.css` [MODIFY]
**Estimated scope:** Medium: 3 files

---

### Checkpoint: Boss Battles
- [ ] Milestones trigger boss spawn transitions correctly.
- [ ] Player can dodge projectile attacks and defeat the boss using energy cores.
- [ ] Defeating the boss restores standard obstacle runs cleanly.

---

### Phase 4: High Scores & Test Verification

#### Task 9: Leaderboard persistence
**Description:** Implement a local high-score panel saving the Top 5 runs in the user's browser storage.
**Acceptance criteria:**
- [ ] High scores leaderboard overlay is created in HTML/CSS.
- [ ] Top 5 scores with player names/initials persist in `localStorage`.
- [ ] Results panel populates at Game Over screen.
**Verification:**
- [ ] Manual check: Achieve high scores, verify they append to leaderboard, reload browser, check persistence.
**Dependencies:** None (Base Engine)
**Files likely touched:**
- `src/game.js` [MODIFY]
- `index.html` [MODIFY]
- `src/style.css` [MODIFY]
**Estimated scope:** Small: 3 files

#### Task 10: Unit Testing Coverage
**Description:** Write unit tests for weather impacts, double-jump physics, power-up timers, and boss attack checks.
**Acceptance criteria:**
- [ ] `tests/game.test.js` is expanded with new assertion groups.
- [ ] Visual page `tests/index.html` is updated to load all new scripts (`weather.js`, `powerups.js`, `boss.js`).
- [ ] All unit tests report PASS inside the browser harness.
**Verification:**
- [ ] Test check: Open `tests/index.html` and verify all tests pass.
**Dependencies:** Task 2, Task 4, Task 8
**Files likely touched:**
- `tests/game.test.js` [MODIFY]
- `tests/index.html` [MODIFY]
**Estimated scope:** Medium: 2 files

---

### Checkpoint: Final Polish
- [ ] Leaderboard tracks top runs reliably.
- [ ] All unit tests pass in the browser test suite.
- [ ] Gameplay is fully stable on mobile viewport simulations and desktop inputs.
