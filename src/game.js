/**
 * Chrome Dino: Neon Evolution - Core Game Engine
 * Implements game loop, physics, collisions, responsive canvas scaling,
 * day/night cycle, procedural vector rendering, and controls.
 */

// Global Virtual Coordinates
const V_WIDTH = 1000;
const V_HEIGHT = 400;
const GROUND_Y = 330;

// Game State Enum
const STATE = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'game_over'
};

class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = STATE.MENU;
        
        // Timing
        this.lastTime = 0;
        this.gameSpeed = 6.0;
        this.baseSpeed = 6.0;
        this.maxSpeed = 16.0;
        this.speedIncrement = 0.0008; // progressive difficulty
        
        // Scores
        this.score = 0;
        this.scoreFraction = 0;
        this.highScore = parseInt(localStorage.getItem('dinoHighScore') || '0', 10);
        this.level = 1;
        this.lastLevelUpScore = 0;

        // Entities
        this.dino = null;
        this.obstacles = [];
        this.collectibles = [];
        this.scenery = {
            clouds: [],
            stars: [],
            groundDetails: [],
            dayNightRatio: 0.0, // 0 = day, 1 = night
            cycleDirection: 1,  // 1 = sunsetting, -1 = sunrising
            cycleTime: 0
        };

        // Theme and Visual Customization
        this.activeTheme = 'cyberpunk'; // 'cyberpunk', 'sunset', 'classic'
        
        // Touch & Swipe Controls
        this.touchStartX = 0;
        this.touchStartY = 0;
        
        // Register DOM Elements
        this.cacheDOM();
        this.bindEvents();
        this.resizeCanvas();
        this.initScenery();
        this.resetGameData();
        
        // Start Render Loop (runs in menu state as background)
        requestAnimationFrame((t) => this.loop(t));
    }

    cacheDOM() {
        this.dom = {
            container: document.getElementById('game-container'),
            hud: document.getElementById('hud'),
            scoreVal: document.getElementById('score-val'),
            highScoreVal: document.getElementById('high-score-val'),
            levelDisplay: document.getElementById('level-display'),
            multiplierDisplay: document.getElementById('multiplier-display'),
            shieldDisplay: document.getElementById('shield-display'),
            
            // Screens
            startScreen: document.getElementById('start-screen'),
            pauseScreen: document.getElementById('pause-screen'),
            gameOverScreen: document.getElementById('game-over-screen'),
            settingsModal: document.getElementById('settings-modal'),
            
            // Buttons
            startBtn: document.getElementById('start-btn'),
            settingsBtn: document.getElementById('settings-btn'),
            resumeBtn: document.getElementById('resume-btn'),
            restartPauseBtn: document.getElementById('restart-pause-btn'),
            settingsPauseBtn: document.getElementById('settings-pause-btn'),
            restartBtn: document.getElementById('restart-btn'),
            menuBtn: document.getElementById('menu-btn'),
            closeSettingsBtn: document.getElementById('close-settings-btn'),
            
            // Configs
            musicToggle: document.getElementById('music-toggle'),
            musicVolume: document.getElementById('music-volume'),
            sfxToggle: document.getElementById('sfx-toggle'),
            sfxVolume: document.getElementById('sfx-volume'),
            themeBtns: document.querySelectorAll('.theme-btn'),
            
            // Mobile Buttons
            mobileControls: document.getElementById('mobile-controls'),
            mobileJump: document.getElementById('mobile-jump'),
            mobileDuck: document.getElementById('mobile-duck'),
            pauseBtn: document.getElementById('pause-btn'),
            musicStatusDisplay: document.getElementById('music-status-display'),
            
            // Text results
            finalScore: document.getElementById('final-score'),
            finalHighScore: document.getElementById('final-highscore'),
            newHighScoreBanner: document.getElementById('new-high-score-banner')
        };
    }

    bindEvents() {
        // Window Resize
        window.addEventListener('resize', () => this.resizeCanvas());

        // Keyboard Inputs
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // Screen Buttons
        this.dom.startBtn.addEventListener('click', () => this.startGame());
        this.dom.settingsBtn.addEventListener('click', () => this.showSettings(true));
        this.dom.settingsPauseBtn.addEventListener('click', () => this.showSettings(true));
        this.dom.closeSettingsBtn.addEventListener('click', () => this.showSettings(false));
        
        this.dom.resumeBtn.addEventListener('click', () => this.resumeGame());
        this.dom.restartPauseBtn.addEventListener('click', () => this.restartGame());
        this.dom.restartBtn.addEventListener('click', () => this.restartGame());
        this.dom.menuBtn.addEventListener('click', () => this.goToMainMenu());

        // Config Controls
        this.dom.musicToggle.addEventListener('change', (e) => {
            window.gameAudio.init();
            window.gameAudio.setMusicEnabled(e.target.checked);
            this.updateMusicStatusUI();
        });
        this.dom.musicVolume.addEventListener('input', (e) => {
            window.gameAudio.init();
            window.gameAudio.setMusicVolume(e.target.value / 100);
        });
        this.dom.sfxToggle.addEventListener('change', (e) => {
            window.gameAudio.init();
            window.gameAudio.setSFXEnabled(e.target.checked);
        });
        this.dom.sfxVolume.addEventListener('input', (e) => {
            window.gameAudio.init();
            window.gameAudio.setSFXVolume(e.target.value / 100);
        });

        // Theme buttons
        this.dom.themeBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.dom.themeBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.setTheme(e.target.dataset.theme);
            });
        });

        // Resume AudioContext on first user gesture (Problem 5)
        const resumeAudio = () => {
            if (window.gameAudio) {
                window.gameAudio.init();
                window.gameAudio.resumeContext();
                this.updateMusicStatusUI();
            }
        };
        document.addEventListener('click', resumeAudio, { once: true });
        document.addEventListener('touchstart', resumeAudio, { once: true });

        // Touch Control Listeners
        window.addEventListener('touchstart', (e) => {
            this.touchStartX = e.touches[0].clientX;
            this.touchStartY = e.touches[0].clientY;
        }, { passive: true });

        window.addEventListener('touchend', (e) => {
            const diffX = e.changedTouches[0].clientX - this.touchStartX;
            const diffY = e.changedTouches[0].clientY - this.touchStartY;

            if (this.gameState === STATE.PLAYING) {
                // Swipe down to duck
                if (diffY > 40 && Math.abs(diffY) > Math.abs(diffX)) {
                    this.dino.duck(true);
                    // Reset duck after delay
                    setTimeout(() => {
                        this.dino.duck(false);
                    }, 600);
                } 
                // Swipe up or simple tap to jump
                else if ((diffY < -40 && Math.abs(diffY) > Math.abs(diffX)) || Math.abs(diffY) < 10) {
                    if (this.dino.y >= GROUND_Y - this.dino.height) {
                        this.dino.jump();
                    }
                }
            } else if (this.gameState === STATE.MENU && Math.abs(diffY) < 10 && Math.abs(diffX) < 10) {
                // Allow tapping to start if click was not on button (optional, startBtn handles it best)
            }
        }, { passive: true });

        // Mobile Buttons (HUD-Overlay action buttons) (Problem 3)
        const handleJump = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (this.gameState === STATE.PLAYING) {
                this.dino.jump();
            }
        };

        const handleDuckStart = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (this.gameState === STATE.PLAYING) {
                this.dino.duck(true);
            }
        };

        const handleDuckEnd = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (this.gameState === STATE.PLAYING) {
                this.dino.duck(false);
            }
        };

        // Jump button listeners (support touch & mouse)
        this.dom.mobileJump.addEventListener('touchstart', handleJump);
        this.dom.mobileJump.addEventListener('mousedown', handleJump);

        // Duck button listeners (support touch & mouse)
        this.dom.mobileDuck.addEventListener('touchstart', handleDuckStart);
        this.dom.mobileDuck.addEventListener('mousedown', handleDuckStart);
        this.dom.mobileDuck.addEventListener('touchend', handleDuckEnd);
        this.dom.mobileDuck.addEventListener('mouseup', handleDuckEnd);
        this.dom.mobileDuck.addEventListener('mouseleave', handleDuckEnd);

        // HUD Pause button listeners (Problem 6)
        const handlePauseClick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (this.gameState === STATE.PLAYING) {
                this.pauseGame();
            } else if (this.gameState === STATE.PAUSED) {
                this.resumeGame();
            }
        };
        if (this.dom.pauseBtn) {
            this.dom.pauseBtn.addEventListener('click', handlePauseClick);
            this.dom.pauseBtn.addEventListener('touchstart', handlePauseClick);
        }

        // Detect touch capabilities to show mobile panel
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            this.dom.mobileControls.classList.remove('hidden');
        }
    }

    updateMusicStatusUI() {
        if (this.dom.musicStatusDisplay) {
            const enabled = window.gameAudio && window.gameAudio.musicEnabled;
            this.dom.musicStatusDisplay.textContent = enabled ? '🔊' : '🔇';
        }
    }

    setTheme(themeName) {
        this.activeTheme = themeName;
        // Strip other theme classes
        this.dom.container.classList.remove('theme-cyberpunk', 'theme-sunset', 'theme-classic');
        this.dom.container.classList.add(`theme-${themeName}`);
        
        // Synchronize body styles if necessary
        if (themeName === 'classic') {
            document.body.style.backgroundColor = '#f0f0f0';
        } else {
            document.body.style.backgroundColor = '#070714';
        }
    }

    resizeCanvas() {
        // Compute standard sizing keeping 16:9 ratio
        const containerWidth = this.dom.container.clientWidth;
        const containerHeight = this.dom.container.clientHeight;

        // Account for Retina / high-DPI displays
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = containerWidth * dpr;
        this.canvas.height = containerHeight * dpr;
        
        // Set scale so css matches drawing
        this.ctx.imageSmoothingEnabled = false;
        
        // Reset scale before applying new one
        this.ctx.setTransform(1, 0, 0, 1, 0, 0);
        this.ctx.scale(dpr, dpr);
    }

    initScenery() {
        this.scenery.clouds = [];
        this.scenery.stars = [];
        this.scenery.groundDetails = [];
        this.scenery.dayNightRatio = 0.0;
        this.scenery.cycleTime = 0;

        // Distribute 6 clouds
        for (let i = 0; i < 6; i++) {
            this.scenery.clouds.push({
                x: Math.random() * V_WIDTH * 1.5,
                y: Math.random() * 80 + 30,
                speed: Math.random() * 0.4 + 0.1,
                size: Math.random() * 40 + 20
            });
        }

        // Distribute twinkling stars (visible at night)
        for (let i = 0; i < 40; i++) {
            this.scenery.stars.push({
                x: Math.random() * V_WIDTH,
                y: Math.random() * GROUND_Y * 0.7,
                size: Math.random() * 2 + 0.5,
                twinkleSpeed: Math.random() * 0.05 + 0.02,
                twinklePhase: Math.random() * Math.PI
            });
        }

        // Distribute scrolling rocks on ground
        for (let i = 0; i < 15; i++) {
            this.scenery.groundDetails.push({
                x: Math.random() * V_WIDTH,
                y: GROUND_Y + Math.random() * 50 + 10,
                width: Math.random() * 15 + 5,
                height: Math.random() * 4 + 2
            });
        }
    }

    resetGameData() {
        this.dino = new Dino();
        this.obstacles = [];
        this.collectibles = [];
        this.score = 0;
        this.scoreFraction = 0;
        this.level = 1;
        this.lastLevelUpScore = 0;
        this.gameSpeed = this.baseSpeed;
        
        this.dom.scoreVal.textContent = '00000';
        this.dom.highScoreVal.textContent = String(this.highScore).padStart(5, '0');
        this.dom.levelDisplay.textContent = 'LEVEL 01';
        this.dom.shieldDisplay.classList.add('hidden');
        this.dom.multiplierDisplay.classList.add('hidden');
        
        window.gameParticles.clear();
        if (window.gameWeather) {
            window.gameWeather.setWeather('clear');
            window.gameWeather.timer = 0;
        }
        this.initScenery();
    }

    startGame() {
        window.gameAudio.init();
        window.gameAudio.setTempoScale(1.0);
        window.gameAudio.startMusic();
        
        this.resetGameData();
        this.gameState = STATE.PLAYING;
        
        this.dom.startScreen.classList.add('hidden');
        this.dom.hud.classList.remove('hidden');
        
        window.gameParticles.emitLandingShockwave(this.dino.x + this.dino.width / 2, GROUND_Y, this.activeTheme);
    }

    pauseGame() {
        if (this.gameState !== STATE.PLAYING) return;
        this.gameState = STATE.PAUSED;
        window.gameAudio.stopMusic();
        this.dom.pauseScreen.classList.remove('hidden');
    }

    resumeGame() {
        if (this.gameState !== STATE.PAUSED) return;
        this.gameState = STATE.PLAYING;
        window.gameAudio.startMusic();
        this.dom.pauseScreen.classList.add('hidden');
    }

    restartGame() {
        this.dom.pauseScreen.classList.add('hidden');
        this.dom.gameOverScreen.classList.add('hidden');
        this.startGame();
    }

    goToMainMenu() {
        this.gameState = STATE.MENU;
        window.gameAudio.stopMusic();
        this.dom.gameOverScreen.classList.add('hidden');
        this.dom.pauseScreen.classList.add('hidden');
        this.dom.hud.classList.add('hidden');
        this.dom.startScreen.classList.remove('hidden');
        this.resetGameData();
    }

    gameOver() {
        this.gameState = STATE.GAME_OVER;
        window.gameAudio.stopMusic();
        window.gameAudio.playCollision();
        
        window.gameParticles.emitCollisionExplosion(
            this.dino.x + this.dino.width / 2, 
            this.dino.y + this.dino.height / 2, 
            this.activeTheme
        );

        const isNewHighScore = this.score > this.highScore && this.score > 0;
        if (isNewHighScore) {
            this.highScore = this.score;
            localStorage.setItem('dinoHighScore', this.highScore);
            this.dom.newHighScoreBanner.classList.remove('hidden');
        } else {
            this.dom.newHighScoreBanner.classList.add('hidden');
        }

        this.dom.finalScore.textContent = this.score;
        this.dom.finalHighScore.textContent = this.highScore;
        this.dom.gameOverScreen.classList.remove('hidden');
    }

    showSettings(show) {
        window.gameAudio.init();
        if (show) {
            this.dom.settingsModal.classList.remove('hidden');
        } else {
            this.dom.settingsModal.classList.add('hidden');
        }
    }

    handleKeyDown(e) {
        // Prevent default browser scrolling on arrow keys and space
        if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code) && this.gameState === STATE.PLAYING) {
            e.preventDefault();
        }

        if (this.gameState === STATE.PLAYING) {
            if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
                this.dino.jump();
            }
            if (e.code === 'ArrowDown' || e.code === 'KeyS') {
                this.dino.duck(true);
            }
            if (e.code === 'Escape' || e.code === 'KeyP') {
                this.pauseGame();
            }
        } else if (this.gameState === STATE.MENU) {
            if (e.code === 'Space' || e.code === 'ArrowUp') {
                this.startGame();
            }
        } else if (this.gameState === STATE.PAUSED) {
            if (e.code === 'Escape' || e.code === 'KeyP') {
                this.resumeGame();
            }
        } else if (this.gameState === STATE.GAME_OVER) {
            if (e.code === 'Space' || e.code === 'ArrowUp') {
                this.restartGame();
            }
        }
    }

    handleKeyUp(e) {
        if (this.gameState === STATE.PLAYING) {
            if (e.code === 'ArrowDown' || e.code === 'KeyS') {
                this.dino.duck(false);
            }
        }
    }

    /**
     * Main updates logic (runs every frame)
     */
    update(dt) {
        if (this.gameState !== STATE.PLAYING) {
            // Background scrolls slowly on menu
            this.updateScenery(dt, this.gameSpeed * 0.2);
            window.gameParticles.update();
            if (window.gameWeather) {
                window.gameWeather.update(this.gameSpeed * 0.2, dt);
            }
            return;
        }

        // 1. Progress difficulty speed
        this.gameSpeed = Math.min(this.gameSpeed + this.speedIncrement, this.maxSpeed);
        window.gameAudio.setTempoScale(this.gameSpeed / this.baseSpeed);

        // 2. Update player score
        this.scoreFraction += (this.gameSpeed * 0.15);
        if (this.scoreFraction >= 1) {
            const oldScore = this.score;
            this.score += Math.floor(this.scoreFraction);
            this.scoreFraction %= 1;

            // Check milestone sound effect (every 100 points)
            if (Math.floor(this.score / 100) > Math.floor(oldScore / 100)) {
                window.gameAudio.playScoreMilestone();
                window.gameParticles.emitLevelUpSparks(this.dino.x + 20, this.dino.y, this.activeTheme);
            }

            // Check level up (every 500 points) (Problem 7)
            const calculatedLevel = Math.floor(this.score / 500) + 1;
            if (calculatedLevel > this.level) {
                this.level = calculatedLevel;
                this.dom.levelDisplay.textContent = `LEVEL ${String(this.level).padStart(2, '0')}`;
                this.gameSpeed = Math.min(this.gameSpeed + 0.5, this.maxSpeed);
            }

            this.dom.scoreVal.textContent = String(this.score).padStart(5, '0');
        }

        // 3. Update Scenery and Day/Night cycle
        this.updateScenery(dt, this.gameSpeed);
        
        // 4. Update entities
        this.dino.update(this.activeTheme);
        window.gameParticles.update();
        if (window.gameWeather) {
            window.gameWeather.update(this.gameSpeed, dt);
        }

        // 5. Manage obstacles spawning & lifecycle
        this.manageObstacles(dt);

        // 6. Manage collectibles spawning & lifecycle
        this.manageCollectibles(dt);

        // 7. Check Collisions
        this.checkCollisions();
    }

    updateScenery(dt, speed) {
        // Clouds move left at custom wind speeds
        this.scenery.clouds.forEach(cloud => {
            cloud.x -= speed * cloud.speed;
            if (cloud.x + cloud.size * 2 < 0) {
                cloud.x = V_WIDTH + Math.random() * 200;
                cloud.y = Math.random() * 80 + 30;
                cloud.size = Math.random() * 40 + 20;
            }
        });

        // Ground details scroll left
        this.scenery.groundDetails.forEach(detail => {
            detail.x -= speed;
            if (detail.x + detail.width < 0) {
                detail.x = V_WIDTH + Math.random() * 100;
                detail.y = GROUND_Y + Math.random() * 50 + 10;
            }
        });

        // Twinkle stars
        this.scenery.stars.forEach(star => {
            star.twinklePhase += star.twinkleSpeed;
        });

        if (this.gameState !== STATE.PLAYING) return;

        // Day / Night transition logic based on level scoring
        // Let sky cycle ratios fluctuate
        this.scenery.cycleTime += 0.0005;
        this.scenery.dayNightRatio = (Math.sin(this.scenery.cycleTime) + 1) / 2; // oscillates between 0 (day) and 1 (night)

        // Randomly emit shooting stars at night
        if (this.scenery.dayNightRatio > 0.6 && Math.random() < 0.005) {
            window.gameParticles.emitShootingStar(V_WIDTH, V_HEIGHT);
        }
    }

    manageObstacles(dt) {
        // Update obstacles positions
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obs = this.obstacles[i];
            obs.update(this.gameSpeed);
            if (obs.x + obs.width < 0) {
                this.obstacles.splice(i, 1); // Remove offscreen
            }
        }

        // Spawn a new obstacle if conditions met
        let spawnNew = false;
        if (this.obstacles.length === 0) {
            spawnNew = true;
        } else {
            const lastObs = this.obstacles[this.obstacles.length - 1];
            // Safe gap depends on speed
            const safeDistance = Math.max(250 + this.gameSpeed * 18, 280) + Math.random() * 180;
            if (V_WIDTH - lastObs.x >= safeDistance) {
                spawnNew = true;
            }
        }

        if (spawnNew) {
            // Obstacle types: 0 = Cactus, 1 = Pterodactyl (Level 2+), 2 = Falling Meteor (Level 3+ and Night Mode)
            let allowedTypes = [0];
            if (this.level >= 2) allowedTypes.push(1);
            if (this.level >= 3 && this.scenery.dayNightRatio > 0.4) allowedTypes.push(2);

            const chosenType = allowedTypes[Math.floor(Math.random() * allowedTypes.length)];
            let newObstacle;

            if (chosenType === 0) {
                newObstacle = new Cactus(V_WIDTH);
            } else if (chosenType === 1) {
                newObstacle = new Pterodactyl(V_WIDTH);
            } else if (chosenType === 2) {
                newObstacle = new Meteor(V_WIDTH);
            }

            this.obstacles.push(newObstacle);
        }
    }

    manageCollectibles(dt) {
        // Update collectibles
        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const item = this.collectibles[i];
            item.update(this.gameSpeed);
            if (item.x + item.width < 0) {
                this.collectibles.splice(i, 1);
            }
        }

        // Spawn collectibles occasionally (level 2+, spacing 1000px on average)
        if (this.collectibles.length === 0 && Math.random() < 0.002) {
            // Spawns float heights
            const py = GROUND_Y - 50 - Math.random() * 70;
            const itemType = Math.random() > 0.65 ? 'shield' : 'star';
            this.collectibles.push(new Collectible(V_WIDTH, py, itemType));
        }
    }

    checkCollisions() {
        const dBox = this.dino.getHitbox();

        // 1. Collectible pickups
        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const item = this.collectibles[i];
            const iBox = item.getHitbox();
            
            if (this.rectIntersect(dBox, iBox)) {
                // Pickup item
                window.gameAudio.playCollect();
                window.gameParticles.emitCollectibleGlow(item.x + item.width / 2, item.y + item.height / 2, this.activeTheme);
                
                if (item.type === 'shield') {
                    this.dino.activateShield(5000); // 5 seconds shield
                    this.dom.shieldDisplay.classList.remove('hidden');
                } else {
                    // Star collectible gives double points boost or flat +150 score
                    this.score += 150;
                    this.dom.scoreVal.textContent = String(this.score).padStart(5, '0');
                }
                
                this.collectibles.splice(i, 1);
            }
        }

        // 2. Obstacle hazards
        for (let i = 0; i < this.obstacles.length; i++) {
            const obs = this.obstacles[i];
            const oBox = obs.getHitbox();

            if (this.rectIntersect(dBox, oBox)) {
                // If shield is active, shatter the shield instead of dying
                if (this.dino.shieldActive) {
                    this.dino.shieldActive = false;
                    this.dino.shieldTimer = 0;
                    this.dom.shieldDisplay.classList.add('hidden');
                    
                    // Trigger shockwave & explode obstacle
                    window.gameAudio.playCollect(); // High chime
                    window.gameParticles.emitLandingShockwave(obs.x + obs.width / 2, obs.y + obs.height / 2, this.activeTheme);
                    
                    // Remove the hit obstacle
                    this.obstacles.splice(i, 1);
                    break;
                } else {
                    this.gameOver();
                    break;
                }
            }
        }
    }

    rectIntersect(r1, r2) {
        return !(
            r2.left > r1.right ||
            r2.right < r1.left ||
            r2.top > r1.bottom ||
            r2.bottom < r1.top
        );
    }

    /**
     * Render / Draw loop
     */
    draw() {
        const w = this.canvas.clientWidth;
        const h = this.canvas.clientHeight;

        // Clear canvas
        this.ctx.clearRect(0, 0, w, h);

        // Standard scaling wrapping to ensure high-res responsive drawing
        this.ctx.save();
        this.ctx.scale(w / V_WIDTH, h / V_HEIGHT);

        // 1. Draw Sky Gradient (cycles day / sunset / night)
        this.drawSky(V_WIDTH, V_HEIGHT);

        // 2. Draw Scenic Stars, Sun, Moon & Clouds
        this.drawCelestialBodies();
        
        // 3. Draw Scrolling Mountains/City background layers
        this.drawParallaxHills();

        // 4. Draw Scrolling Ground Line & ground details
        this.drawGround();

        // 5. Draw Particles
        window.gameParticles.draw(this.ctx);

        // 6. Draw Collectibles
        this.collectibles.forEach(item => item.draw(this.ctx, this.activeTheme));

        // 7. Draw Obstacles
        this.obstacles.forEach(obs => obs.draw(this.ctx, this.activeTheme));

        // 8. Draw Dino
        this.dino.draw(this.ctx, this.activeTheme);

        // 9. Draw Weather Overlay on top of all gameplay entities
        if (window.gameWeather) {
            window.gameWeather.draw(this.ctx);
        }

        this.ctx.restore();
    }

    drawSky(width, height) {
        const grad = this.ctx.createLinearGradient(0, 0, 0, height);
        const ratio = this.scenery.dayNightRatio;

        if (this.activeTheme === 'cyberpunk') {
            // Cyberpunk: Shifts from Indigo dark day to Pitch Black purple neon night
            const dayStop1 = '#090924';
            const dayStop2 = '#150630';
            const nightStop1 = '#030308';
            const nightStop2 = '#0d0214';
            
            grad.addColorStop(0, this.lerpColor(dayStop1, nightStop1, ratio));
            grad.addColorStop(1, this.lerpColor(dayStop2, nightStop2, ratio));
        } else if (this.activeTheme === 'sunset') {
            // Sunset: Shifts from Bright sky to purple pink gradient sunset
            const dayStop1 = '#4a154b';
            const dayStop2 = '#9c27b0';
            const nightStop1 = '#1f0326';
            const nightStop2 = '#e65100'; // fiery low skyline
            
            grad.addColorStop(0, this.lerpColor(dayStop1, nightStop1, ratio));
            grad.addColorStop(1, this.lerpColor(dayStop2, nightStop2, ratio));
        } else {
            // Classic: White to Light Gray
            grad.addColorStop(0, '#f7f7f7');
            grad.addColorStop(1, '#eaeaea');
        }

        this.ctx.fillStyle = grad;
        this.ctx.fillRect(0, 0, width, height);
    }

    lerpColor(a, b, amount) {
        // Hex colors interpolation
        const ah = parseInt(a.replace(/#/g, ''), 16),
              ar = ah >> 16, ag = (ah >> 8) & 0xff, ab = ah & 0xff,
              bh = parseInt(b.replace(/#/g, ''), 16),
              br = bh >> 16, bg = (bh >> 8) & 0xff, bb = bh & 0xff,
              rr = ar + amount * (br - ar),
              rg = ag + amount * (bg - ag),
              rb = ab + amount * (bb - ab);
        return `rgb(${Math.round(rr)}, ${Math.round(rg)}, ${Math.round(rb)})`;
    }

    drawCelestialBodies() {
        const ratio = this.scenery.dayNightRatio;
        
        if (this.activeTheme === 'classic') return; // Clean classic retro

        // Draw Twinkling Stars (visible in night phase)
        if (ratio > 0.15) {
            this.ctx.save();
            this.ctx.globalAlpha = (ratio - 0.15) / 0.85; // fade stars in
            this.scenery.stars.forEach(star => {
                const twinkle = Math.sin(star.twinklePhase);
                const starAlpha = Math.max(0.2, (twinkle + 1) / 2);
                this.ctx.fillStyle = `rgba(255, 255, 255, ${starAlpha})`;
                this.ctx.beginPath();
                this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                this.ctx.fill();
            });
            this.ctx.restore();
        }

        // Draw Sun/Moon (Sun sets as moon rises based on dayNightRatio)
        const sunX = V_WIDTH * 0.75;
        const sunY = 70 + ratio * 200; // Sun sets downwards
        const moonX = V_WIDTH * 0.25;
        const moonY = 180 - ratio * 100; // Moon rises upwards

        this.ctx.save();

        if (this.activeTheme === 'cyberpunk') {
            // 1. Cyberpunk Moon (Glows neon pink crescent)
            if (ratio > 0.1) {
                this.ctx.globalAlpha = (ratio - 0.1) / 0.9;
                this.ctx.fillStyle = '#ff007f';
                this.ctx.shadowBlur = 15;
                this.ctx.shadowColor = '#ff007f';
                
                this.ctx.beginPath();
                // Outer crescent
                this.ctx.arc(moonX, moonY, 28, -Math.PI / 2, Math.PI / 2);
                // Cutout inner curve
                this.ctx.quadraticCurveTo(moonX + 12, moonY, moonX, moonY - 28);
                this.ctx.closePath();
                this.ctx.fill();
            }
            
            // 2. Cyberpunk Sun (Cyan grid sun setting)
            if (ratio < 0.9) {
                this.ctx.globalAlpha = (1 - ratio);
                this.ctx.fillStyle = '#00f3ff';
                this.ctx.shadowBlur = 20;
                this.ctx.shadowColor = '#00f3ff';
                this.ctx.beginPath();
                this.ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
                this.ctx.fill();
            }
        } else if (this.activeTheme === 'sunset') {
            // Sunset Theme Golden Sun & Moon
            if (ratio > 0.1) {
                this.ctx.globalAlpha = (ratio - 0.1) / 0.9;
                this.ctx.fillStyle = '#feb47b';
                this.ctx.beginPath();
                this.ctx.arc(moonX, moonY, 20, 0, Math.PI * 2);
                this.ctx.fill();
            }
            if (ratio < 0.9) {
                this.ctx.globalAlpha = (1 - ratio);
                this.ctx.fillStyle = '#ff7e5f';
                this.ctx.beginPath();
                this.ctx.arc(sunX, sunY, 35, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }

        this.ctx.restore();

        // Draw Clouds
        this.ctx.save();
        this.ctx.fillStyle = this.activeTheme === 'classic' ? 'rgba(34, 34, 34, 0.08)' : 'rgba(255, 255, 255, 0.12)';
        this.scenery.clouds.forEach(cloud => {
            this.ctx.beginPath();
            // Draw a rounded cloud puff shape
            const cx = cloud.x;
            const cy = cloud.y;
            const s = cloud.size;
            
            this.ctx.arc(cx, cy, s * 0.4, 0, Math.PI * 2);
            this.ctx.arc(cx + s * 0.3, cy - s * 0.1, s * 0.45, 0, Math.PI * 2);
            this.ctx.arc(cx + s * 0.6, cy, s * 0.35, 0, Math.PI * 2);
            this.ctx.closePath();
            this.ctx.fill();
        });
        this.ctx.restore();
    }

    drawParallaxHills() {
        if (this.activeTheme === 'classic') return; // Keep classic retro minimalist

        const ratio = this.scenery.dayNightRatio;
        this.ctx.save();

        if (this.activeTheme === 'cyberpunk') {
            // Neon glowing grid horizon line or skyline city vectors
            this.ctx.strokeStyle = this.lerpColor('rgba(0, 243, 255, 0.15)', 'rgba(255, 0, 127, 0.15)', ratio);
            this.ctx.lineWidth = 1;
            
            // Draw a futuristic wireframe mountains
            this.ctx.beginPath();
            this.ctx.moveTo(0, GROUND_Y);
            const mPts = [
                {x: 80, y: 220}, {x: 170, y: 290}, {x: 230, y: 200}, {x: 350, y: 310},
                {x: 480, y: 170}, {x: 600, y: 280}, {x: 690, y: 210}, {x: 800, y: 310},
                {x: 900, y: 190}, {x: 1000, y: GROUND_Y}
            ];
            mPts.forEach(pt => this.ctx.lineTo(pt.x, pt.y));
            this.ctx.stroke();
        } else if (this.activeTheme === 'sunset') {
            // Flat purple sunset dunes
            this.ctx.fillStyle = this.lerpColor('rgba(123, 44, 191, 0.2)', 'rgba(31, 3, 38, 0.5)', ratio);
            this.ctx.beginPath();
            this.ctx.moveTo(0, GROUND_Y);
            this.ctx.quadraticCurveTo(200, 220, 450, 300);
            this.ctx.quadraticCurveTo(750, 240, 1000, GROUND_Y);
            this.ctx.closePath();
            this.ctx.fill();
        }

        this.ctx.restore();
    }

    drawGround() {
        this.ctx.save();

        // Set colors based on theme
        if (this.activeTheme === 'cyberpunk') {
            const glowColor = this.lerpColor(this.scenery.dayNightRatio > 0.5 ? '#ff007f' : '#00f3ff', '#39ff14', this.dino.shieldActive ? 1.0 : 0.0);
            this.ctx.strokeStyle = glowColor;
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = glowColor;
            this.ctx.lineWidth = 3;
            
            // Draw main ground neon line
            this.ctx.beginPath();
            this.ctx.moveTo(0, GROUND_Y);
            this.ctx.lineTo(V_WIDTH, GROUND_Y);
            this.ctx.stroke();

            // Draw grid-like perspective elements underneath
            this.ctx.shadowBlur = 0;
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            this.ctx.lineWidth = 1;
            this.scenery.groundDetails.forEach(detail => {
                this.ctx.beginPath();
                this.ctx.moveTo(detail.x, detail.y);
                this.ctx.lineTo(detail.x + detail.width, detail.y);
                this.ctx.stroke();
            });
        } else if (this.activeTheme === 'sunset') {
            this.ctx.strokeStyle = '#feb47b';
            this.ctx.lineWidth = 2;
            
            this.ctx.beginPath();
            this.ctx.moveTo(0, GROUND_Y);
            this.ctx.lineTo(V_WIDTH, GROUND_Y);
            this.ctx.stroke();

            // Ground rocks/dunes
            this.ctx.fillStyle = 'rgba(254, 180, 123, 0.4)';
            this.scenery.groundDetails.forEach(detail => {
                this.ctx.fillRect(detail.x, detail.y, detail.width, detail.height);
            });
        } else {
            // Classic Chrome style (pixel dotted line)
            this.ctx.strokeStyle = '#222222';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.moveTo(0, GROUND_Y);
            this.ctx.lineTo(V_WIDTH, GROUND_Y);
            this.ctx.stroke();

            // Small ticks representing ground textures
            this.ctx.fillStyle = '#222222';
            this.scenery.groundDetails.forEach(detail => {
                this.ctx.fillRect(detail.x, detail.y, 2, 2);
                this.ctx.fillRect(detail.x + detail.width / 2, detail.y + 3, 3, 1);
            });
        }

        this.ctx.restore();
    }

    /**
     * Core Loop controller
     */
    loop(timestamp) {
        if (!this.lastTime) this.lastTime = timestamp;
        
        let dt = (timestamp - this.lastTime) / 16.666; // Normalized to ~1.0 at 60fps
        if (dt > 4.0) dt = 1.0; // Prevent massive jumps due to browser focus loss
        
        this.lastTime = timestamp;

        this.update(dt);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }
}

/* ==========================================
   ENTITY 1: Dinosaur (T-Rex)
   ========================================== */
class Dino {
    constructor() {
        this.x = 100;
        this.width = 44;
        this.height = 48;
        this.y = GROUND_Y - this.height;
        this.vy = 0;
        this.gravity = 0.65;
        this.jumpForce = -12.5;
        
        this.duckHeight = 28;
        this.runHeight = 48;
        
        this.isDucking = false;
        this.runFrame = 0;
        this.runTimer = 0;
        this.blinkTimer = 0;
        this.isBlinking = false;
        
        // Shield
        this.shieldActive = false;
        this.shieldTimer = 0;
    }

    jump() {
        // Only jump if grounded
        if (this.y >= GROUND_Y - this.height) {
            this.vy = this.jumpForce;
            this.y += this.vy; // Break grounding immediately
            window.gameAudio.playJump();
        }
    }

    duck(ducking) {
        if (this.isDucking === ducking) return;
        
        this.isDucking = ducking;
        if (ducking) {
            this.height = this.duckHeight;
            // Shift position down to sit flat on ground
            this.y = GROUND_Y - this.height;
            window.gameAudio.playDuck();
        } else {
            this.height = this.runHeight;
            this.y = GROUND_Y - this.height;
        }
    }

    activateShield(durationMs) {
        this.shieldActive = true;
        this.shieldTimer = durationMs;
    }

    getHitbox() {
        // Bounding rect for overlaps
        // Margins added to feel extra forgiving for player
        const hitMarginX = 6;
        const hitMarginY = 4;
        return {
            left: this.x + hitMarginX,
            right: this.x + this.width - hitMarginX,
            top: this.y + hitMarginY,
            bottom: this.y + this.height
        };
    }

    update(theme) {
        // Physics update
        this.vy += this.gravity;
        this.y += this.vy;

        // Ground constraint
        if (this.y >= GROUND_Y - this.height) {
            const wasAirborne = (this.y + this.vy < GROUND_Y - this.height);
            this.y = GROUND_Y - this.height;
            this.vy = 0;
            
            // Emit landing dust shockwave
            if (wasAirborne) {
                window.gameParticles.emitLandingShockwave(this.x + this.width / 2, GROUND_Y, theme);
            }
        }

        // Animate legs
        this.runTimer += 1.0;
        if (this.runTimer >= 6.0) {
            this.runFrame = (this.runFrame + 1) % 2;
            this.runTimer = 0;
            
            // Emit run dust if grounded
            if (this.y >= GROUND_Y - this.height) {
                window.gameParticles.emitRunningDust(this.x, GROUND_Y - 2, theme);
            }
        }

        // Blinking Eye timing
        this.blinkTimer++;
        if (this.isBlinking && this.blinkTimer > 10) {
            this.isBlinking = false;
            this.blinkTimer = 0;
        } else if (!this.isBlinking && this.blinkTimer > 200 + Math.random() * 200) {
            this.isBlinking = true;
            this.blinkTimer = 0;
        }

        // Shield timer cooldown
        if (this.shieldActive) {
            // Subtract frame delta approx 16.6ms
            this.shieldTimer -= 16.666;
            if (this.shieldTimer <= 0) {
                this.shieldActive = false;
                document.getElementById('shield-display').classList.add('hidden');
            }
        }
    }

    draw(ctx, theme) {
        ctx.save();

        let outlineColor = '#ffffff';
        if (theme === 'cyberpunk') outlineColor = '#00f3ff';
        else if (theme === 'sunset') outlineColor = '#7b2cbf';
        else if (theme === 'classic') outlineColor = '#222222';

        if (this.shieldActive) {
            // Overlay pulsing green/cyan glow on neon dino
            outlineColor = theme === 'cyberpunk' ? '#39ff14' : '#ffffff';
        }

        ctx.strokeStyle = outlineColor;
        ctx.lineWidth = theme === 'classic' ? 3 : 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        
        // Add neon outline glow
        if (theme !== 'classic') {
            ctx.shadowBlur = this.shieldActive ? 12 : 8;
            ctx.shadowColor = outlineColor;
        }

        // Vector Path Dino Drawing
        ctx.beginPath();
        const tx = this.x;
        const ty = this.y;
        
        if (!this.isDucking) {
            // --- Standard running Dino path ---
            // Head/snout
            ctx.moveTo(tx + 22, ty + 12);
            ctx.lineTo(tx + 42, ty + 12);
            ctx.lineTo(tx + 42, ty + 2);
            ctx.lineTo(tx + 26, ty + 2);
            ctx.lineTo(tx + 26, ty + 0);
            ctx.lineTo(tx + 42, ty + 0);
            ctx.lineTo(tx + 44, ty + 2);
            ctx.lineTo(tx + 44, ty + 18);
            ctx.lineTo(tx + 36, ty + 18);
            ctx.lineTo(tx + 36, ty + 24);
            ctx.lineTo(tx + 26, ty + 24);
            ctx.lineTo(tx + 26, ty + 20);
            
            // Neck & Back
            ctx.lineTo(tx + 22, ty + 20);
            ctx.lineTo(tx + 22, ty + 28);
            
            // Chest/arms
            ctx.lineTo(tx + 28, ty + 28);
            ctx.lineTo(tx + 28, ty + 30);
            ctx.lineTo(tx + 24, ty + 30);
            ctx.lineTo(tx + 24, ty + 28);
            ctx.lineTo(tx + 20, ty + 28);
            
            // Belly & tail
            ctx.lineTo(tx + 20, ty + 36);
            ctx.lineTo(tx + 12, ty + 36);
            
            // Tail rising up
            ctx.lineTo(tx + 4, ty + 32);
            ctx.lineTo(tx + 0, ty + 20);
            ctx.lineTo(tx + 4, ty + 20);
            ctx.lineTo(tx + 8, ty + 26);
            ctx.lineTo(tx + 14, ty + 26);
            ctx.lineTo(tx + 14, ty + 20);
            ctx.lineTo(tx + 18, ty + 20);
            ctx.lineTo(tx + 22, ty + 12);
            ctx.closePath();
            ctx.stroke();

            // Blinking Eye
            if (!this.isBlinking) {
                ctx.fillStyle = outlineColor;
                ctx.fillRect(tx + 30, ty + 4, 3, 3);
            }

            // Draw alternating legs
            ctx.beginPath();
            ctx.lineWidth = theme === 'classic' ? 3 : 2;
            const isGrounded = ty >= GROUND_Y - this.height;
            
            // Left leg
            if (isGrounded && this.runFrame === 0) {
                ctx.moveTo(tx + 18, ty + 36);
                ctx.lineTo(tx + 18, ty + 44);
                ctx.lineTo(tx + 22, ty + 44);
            } else {
                ctx.moveTo(tx + 18, ty + 36);
                ctx.lineTo(tx + 16, ty + 42);
                ctx.lineTo(tx + 19, ty + 42);
            }
            
            // Right leg
            if (isGrounded && this.runFrame === 1) {
                ctx.moveTo(tx + 26, ty + 36);
                ctx.lineTo(tx + 26, ty + 44);
                ctx.lineTo(tx + 30, ty + 44);
            } else {
                ctx.moveTo(tx + 26, ty + 36);
                ctx.lineTo(tx + 24, ty + 42);
                ctx.lineTo(tx + 27, ty + 42);
            }
            ctx.stroke();
            
        } else {
            // --- Ducking/sliding Dino path ---
            // Torso flat
            ctx.moveTo(tx + 6, ty + 10);
            ctx.lineTo(tx + 12, ty + 10);
            // Snout/Head forward
            ctx.lineTo(tx + 14, ty + 4);
            ctx.lineTo(tx + 30, ty + 4);
            ctx.lineTo(tx + 30, ty + 0);
            ctx.lineTo(tx + 46, ty + 0);
            ctx.lineTo(tx + 46, ty + 14);
            ctx.lineTo(tx + 34, ty + 14);
            ctx.lineTo(tx + 34, ty + 20);
            ctx.lineTo(tx + 26, ty + 20);
            ctx.lineTo(tx + 26, ty + 24);
            // Belly & tail
            ctx.lineTo(tx + 12, ty + 24);
            ctx.lineTo(tx + 0, ty + 16);
            ctx.lineTo(tx + 0, ty + 12);
            ctx.lineTo(tx + 6, ty + 12);
            ctx.closePath();
            ctx.stroke();

            // Eye
            if (!this.isBlinking) {
                ctx.fillStyle = outlineColor;
                ctx.fillRect(tx + 36, ty + 4, 3, 3);
            }

            // Alternating short legs for ducking run
            ctx.beginPath();
            if (this.runFrame === 0) {
                ctx.moveTo(tx + 14, ty + 24);
                ctx.lineTo(tx + 14, ty + 28);
                ctx.lineTo(tx + 18, ty + 28);
            } else {
                ctx.moveTo(tx + 22, ty + 24);
                ctx.lineTo(tx + 22, ty + 28);
                ctx.lineTo(tx + 26, ty + 28);
            }
            ctx.stroke();
        }

        // Draw active energy shield bubble
        if (this.shieldActive) {
            ctx.shadowBlur = 15;
            ctx.strokeStyle = theme === 'cyberpunk' ? '#39ff14' : 'rgba(255, 255, 255, 0.9)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(
                tx + this.width / 2, 
                ty + this.height / 2, 
                Math.max(this.width, this.height) * 0.72, 
                0, 
                Math.PI * 2
            );
            ctx.stroke();
        }

        ctx.restore();
    }
}

/* ==========================================
   ENTITY 2: Obstacles (Base Class & Types)
   ========================================== */
class Obstacle {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    update(speed) {
        this.x -= speed;
    }

    getHitbox() {
        // Tight padding for fair collision
        const marginX = 4;
        const marginY = 4;
        return {
            left: this.x + marginX,
            right: this.x + this.width - marginX,
            top: this.y + marginY,
            bottom: this.y + this.height
        };
    }
}

/**
 * Cactus obstacle (renders standard, clusters, large)
 */
class Cactus extends Obstacle {
    constructor(startX) {
        // Randomize Cactus type (Single Small, Double Small, Single Large, Triple Small)
        const types = [
            { w: 16, h: 36, name: 'single_small' },
            { w: 30, h: 36, name: 'double_small' },
            { w: 22, h: 46, name: 'single_large' },
            { w: 42, h: 36, name: 'triple_small' }
        ];
        
        const type = types[Math.floor(Math.random() * types.length)];
        super(startX, GROUND_Y - type.h, type.w, type.h);
        this.cactusType = type.name;
    }

    draw(ctx, theme) {
        ctx.save();
        
        let color = '#ffffff';
        if (theme === 'cyberpunk') color = '#ff007f'; // cyber hot pink
        else if (theme === 'sunset') color = '#2e1f47'; // deep dark violet
        else if (theme === 'classic') color = '#222222';

        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = theme === 'classic' ? 3 : 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        if (theme !== 'classic') {
            ctx.shadowBlur = 6;
            ctx.shadowColor = color;
        }

        // Draw Cactus procedural branches
        const cx = this.x;
        const cy = this.y;
        const ch = this.height;
        const cw = this.width;

        // Render branching cacti vector paths
        if (this.cactusType === 'single_small' || this.cactusType === 'single_large') {
            this.drawSingleCactus(ctx, cx, cy, cw, ch);
        } else if (this.cactusType === 'double_small') {
            this.drawSingleCactus(ctx, cx, cy + 4, cw * 0.45, ch - 4);
            this.drawSingleCactus(ctx, cx + cw * 0.55, cy, cw * 0.45, ch);
        } else if (this.cactusType === 'triple_small') {
            this.drawSingleCactus(ctx, cx, cy + 6, cw * 0.28, ch - 6);
            this.drawSingleCactus(ctx, cx + cw * 0.36, cy, cw * 0.28, ch);
            this.drawSingleCactus(ctx, cx + cw * 0.72, cy + 4, cw * 0.28, ch - 4);
        }

        ctx.restore();
    }

    drawSingleCactus(ctx, x, y, w, h) {
        const midX = x + w / 2;
        
        ctx.beginPath();
        // Main Trunk
        ctx.moveTo(midX, y + h);
        ctx.lineTo(midX, y + 2);
        ctx.quadraticCurveTo(midX, y, midX - 2, y);
        ctx.lineTo(midX - w*0.1, y);
        ctx.quadraticCurveTo(midX - w*0.2, y, midX - w*0.2, y + 2);
        ctx.lineTo(midX - w*0.2, y + h);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Left Branch
        ctx.beginPath();
        ctx.moveTo(midX - w*0.2, y + h * 0.65);
        ctx.lineTo(midX - w*0.4, y + h * 0.65);
        ctx.quadraticCurveTo(midX - w*0.48, y + h*0.65, midX - w*0.48, y + h*0.55);
        ctx.lineTo(midX - w*0.48, y + h * 0.32);
        ctx.lineTo(midX - w*0.35, y + h * 0.32);
        ctx.lineTo(midX - w*0.35, y + h * 0.52);
        ctx.lineTo(midX - w*0.2, y + h * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Right Branch
        ctx.beginPath();
        ctx.moveTo(midX + w*0.1, y + h * 0.55);
        ctx.lineTo(midX + w*0.3, y + h * 0.55);
        ctx.quadraticCurveTo(midX + w*0.38, y + h*0.55, midX + w*0.38, y + h*0.45);
        ctx.lineTo(midX + w*0.38, y + h * 0.25);
        ctx.lineTo(midX + w*0.25, y + h * 0.25);
        ctx.lineTo(midX + w*0.25, y + h * 0.42);
        ctx.lineTo(midX + w*0.1, y + h * 0.42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
}

/**
 * Flying Pterodactyl obstacle
 */
class Pterodactyl extends Obstacle {
    constructor(startX) {
        // Heights: Low (ground level jump), Mid (must duck), High (flyover)
        const heights = [GROUND_Y - 32, GROUND_Y - 65, GROUND_Y - 95];
        const chosenY = heights[Math.floor(Math.random() * heights.length)];
        
        super(startX, chosenY, 36, 28);
        this.wingTimer = 0;
        this.wingFrame = 0;
    }

    update(speed) {
        super.update(speed + 1.2); // Pterodactyls fly faster than ground speed!
        
        // Flap wings
        this.wingTimer += 1.0;
        if (this.wingTimer >= 8.0) {
            this.wingFrame = (this.wingFrame + 1) % 2;
            this.wingTimer = 0;
        }
    }

    draw(ctx, theme) {
        ctx.save();

        let color = '#ffffff';
        if (theme === 'cyberpunk') color = '#ffe600'; // vibrant yellow
        else if (theme === 'sunset') color = '#ff7e5f'; // bright orange
        else if (theme === 'classic') color = '#222222';

        ctx.strokeStyle = color;
        ctx.lineWidth = theme === 'classic' ? 3 : 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        if (theme !== 'classic') {
            ctx.shadowBlur = 6;
            ctx.shadowColor = color;
        }

        const tx = this.x;
        const ty = this.y;
        
        ctx.beginPath();
        // Body / Beak beak pointing left
        ctx.moveTo(tx, ty + 10);
        ctx.lineTo(tx + 12, ty + 16);
        ctx.lineTo(tx + 18, ty + 12);
        ctx.lineTo(tx + 30, ty + 12);
        // Tail
        ctx.lineTo(tx + 36, ty + 6);
        ctx.lineTo(tx + 32, ty + 14);
        ctx.lineTo(tx + 22, ty + 18);
        ctx.lineTo(tx + 10, ty + 18);
        ctx.closePath();
        ctx.stroke();

        // Eye
        ctx.fillStyle = color;
        ctx.fillRect(tx + 12, ty + 12, 2, 2);

        // Flapping Wings
        ctx.beginPath();
        if (this.wingFrame === 0) {
            // Wing pointed UP
            ctx.moveTo(tx + 18, ty + 12);
            ctx.lineTo(tx + 22, ty + 0);
            ctx.lineTo(tx + 26, ty + 12);
        } else {
            // Wing pointed DOWN
            ctx.moveTo(tx + 18, ty + 15);
            ctx.lineTo(tx + 22, ty + 26);
            ctx.lineTo(tx + 26, ty + 15);
        }
        ctx.stroke();

        ctx.restore();
    }
}

/**
 * Falling Meteor obstacle (Level 3+ / Night Mode)
 */
class Meteor extends Obstacle {
    constructor(startX) {
        // Starts high, falls diagonally
        super(startX + 100, Math.random() * 50 - 40, 24, 24);
        this.vy = 2.5; // diagonal falling speed
        this.vx = 8.5; 
        
        // Custom rotation for effect
        this.angle = 0;
    }

    update(speed) {
        this.x -= (speed + this.vx * 0.5);
        this.y += this.vy;
        
        this.angle += 0.08;

        // Emit burning particles into particle system
        if (Math.random() < 0.35) {
            window.gameParticles.particles.push(new Particle(
                this.x + this.width / 2 + (Math.random()*8 - 4),
                this.y + this.height / 2 + (Math.random()*8 - 4),
                Math.random() * 2 + 1, // shoot back right
                -Math.random() * 1.5 - 0.5,
                {
                    color: '#ff007f',
                    size: Math.random() * 4 + 2,
                    decay: Math.random() * 0.06 + 0.04,
                    glow: true
                }
            ));
        }
    }

    draw(ctx, theme) {
        ctx.save();

        let color = '#ff007f'; // default Cyber neon magenta
        if (theme === 'sunset') color = '#7b2cbf';
        else if (theme === 'classic') color = '#222222';

        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 8;
        ctx.shadowColor = color;

        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        const r = this.width / 2;

        ctx.translate(cx, cy);
        ctx.rotate(this.angle);

        // Draw spiked meteor circle
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const rot = (i / 8) * Math.PI * 2;
            const dist = r + (i % 2 === 0 ? 3 : -2);
            const px = Math.cos(rot) * dist;
            const py = Math.sin(rot) * dist;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.restore();
    }
}

/* ==========================================
   ENTITY 3: Pickups / Collectibles
   ========================================== */
class Collectible {
    constructor(startX, startY, type) {
        this.x = startX;
        this.y = startY;
        this.width = 18;
        this.height = 18;
        this.type = type; // 'star', 'shield'
        this.hoverOffset = 0;
        this.hoverDir = 1;
    }

    update(speed) {
        this.x -= speed;
        
        // Soft hover bounce animation
        this.hoverOffset += 0.06 * this.hoverDir;
        if (Math.abs(this.hoverOffset) > 4) {
            this.hoverDir *= -1;
        }
    }

    getHitbox() {
        return {
            left: this.x,
            right: this.x + this.width,
            top: this.y + this.hoverOffset,
            bottom: this.y + this.height + this.hoverOffset
        };
    }

    draw(ctx, theme) {
        ctx.save();

        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2 + this.hoverOffset;
        const r = this.width / 2;

        let color = '#39ff14'; // Green shield glow
        if (this.type === 'star') {
            color = theme === 'cyberpunk' ? '#ffe600' : '#ff7e5f'; // Star colors
        }
        if (theme === 'classic') color = '#222222';

        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2;
        
        if (theme !== 'classic') {
            ctx.shadowBlur = 10;
            ctx.shadowColor = color;
        }

        if (this.type === 'shield') {
            // Draw glowing hexagonal shield shape
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
                const px = cx + Math.cos(angle) * r;
                const py = cy + Math.sin(angle) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();

            // Inner cross pattern
            ctx.beginPath();
            ctx.moveTo(cx, cy - r*0.5);
            ctx.lineTo(cx, cy + r*0.5);
            ctx.moveTo(cx - r*0.5, cy);
            ctx.lineTo(cx + r*0.5, cy);
            ctx.stroke();
        } else {
            // Draw classic 5 point floating star
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
                const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
                const dist = i % 2 === 0 ? r : r * 0.45;
                const px = cx + Math.cos(angle) * dist;
                const py = cy + Math.sin(angle) * dist;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
        }

        ctx.restore();
    }
}

// Launch the Game Engine once script finishes loading
window.addEventListener('load', () => {
    window.gameEngine = new Game();
});
