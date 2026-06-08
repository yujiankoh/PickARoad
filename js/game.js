/**
 * game.js — Core game engine and orchestrator
 * Grow Singapore 2050
 * 
 * Manages game state, turn processing, UI interactions,
 * and coordinates renderer + animations + audio + particles.
 */
window.GS = window.GS || {};

class Game {
  constructor() {
    // DOM elements
    this.canvas = document.getElementById('game-canvas');
    this.panelsContainer = document.getElementById('panels-container');
    this.scoreDisplay = document.getElementById('score-display');
    this.turnDisplay = document.getElementById('turn-display');
    this.messageBox = document.getElementById('message-box');
    this.messageText = document.getElementById('message-text');

    // Core systems
    this.renderer = new GS.IslandRenderer(this.canvas);
    this.animManager = new GS.AnimationManager();
    this.particles = new GS.ParticleSystem(this.renderer.ctx);
    this.audio = new GS.AudioSystem();

    // Game state
    this.state = {
      phase: 'title', // title, intro, playing, animating, ending
      placed: [],      // Array of { id, level, order }
      available: [...GS.INNOVATIONS], // Innovations not yet placed
      turn: 0,
      totalScore: 0,
      levels: {}       // { innovationId: currentLevel }
    };

    // Animation state
    this.lastTime = 0;
    this.isAnimating = false;

    // Bind methods
    this._gameLoop = this._gameLoop.bind(this);
    this._onPanelClick = this._onPanelClick.bind(this);
    this._onPanelHover = this._onPanelHover.bind(this);

    // Responsive canvas
    this._setupResponsive();
    window.addEventListener('resize', () => this._setupResponsive());
  }

  // ─── Initialization ──────────────────────────────────────────
  init() {
    this.audio.init();
    this._createPanels();
    this._showTitleScreen();
    requestAnimationFrame(this._gameLoop);
  }

  _setupResponsive() {
    const container = document.getElementById('canvas-container');
    if (!container) return;
    if (this.renderer && typeof this.renderer.resize === 'function') {
      this.renderer.resize(container.clientWidth, container.clientHeight);
    }
  }

  // ─── Game Loop ───────────────────────────────────────────────
  _gameLoop(timestamp) {
    const dt = this.lastTime ? Math.min(timestamp - this.lastTime, 50) : 16;
    this.lastTime = timestamp;

    // Update systems
    this.animManager.update(dt);
    this.renderer.update(dt);
    this.particles.update(dt / 1000); // particles expects seconds

    // Render
    this.renderer.render(this.state);
    this.particles.draw(this.renderer.ctx);

    // Check if animation finished
    if (this.isAnimating && !this.animManager.isAnimating()) {
      this.isAnimating = false;
      this._onAnimationComplete();
    }

    requestAnimationFrame(this._gameLoop);
  }

  // ─── Title Screen ────────────────────────────────────────────
  _showTitleScreen() {
    this.state.phase = 'title';
    const overlay = document.getElementById('title-overlay');
    overlay.classList.add('visible');

    const startBtn = document.getElementById('start-btn');
    startBtn.onclick = () => {
      this.audio.unlock();
      this.audio.play('select');
      overlay.classList.remove('visible');
      setTimeout(() => this._showIntro(), 500);
    };
  }

  // ─── Intro Screen ───────────────────────────────────────────
  _showIntro() {
    this.state.phase = 'intro';
    const overlay = document.getElementById('intro-overlay');
    overlay.classList.add('visible');

    const playBtn = document.getElementById('play-btn');
    playBtn.onclick = () => {
      this.audio.play('select');
      overlay.classList.remove('visible');
      setTimeout(() => this._startGame(), 500);
    };
  }

  // ─── Start Game ──────────────────────────────────────────────
  _startGame() {
    this.state.phase = 'playing';
    this.state.placed = [];
    this.state.available = [...GS.INNOVATIONS];
    this.state.turn = 0;
    this.state.totalScore = 0;
    this.state.levels = {};

    this._updateUI();
    this._enablePanels();
    this._showMessage('Choose your first transport innovation! 🏗️', 3000);
    this.audio.play('whoosh');
  }

  // ─── Panel Management ────────────────────────────────────────
  _createPanels() {
    this.panelsContainer.innerHTML = '';
    for (const innovation of GS.INNOVATIONS) {
      const panel = document.createElement('button');
      panel.className = 'innovation-panel';
      panel.dataset.id = innovation.id;
      panel.innerHTML = `
        <span class="panel-icon">${innovation.icon}</span>
        <span class="panel-name">${innovation.shortName}</span>
        <div class="panel-level-dots">
          <span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="dot"></span>
        </div>
      `;
      panel.style.setProperty('--panel-color', innovation.color);
      panel.style.setProperty('--panel-color-light', innovation.colorLight);
      panel.style.setProperty('--panel-color-dark', innovation.colorDark);

      panel.addEventListener('click', () => this._onPanelClick(innovation.id));
      panel.addEventListener('mouseenter', () => this._onPanelHover(innovation.id));

      this.panelsContainer.appendChild(panel);
    }
  }

  _enablePanels() {
    const panels = this.panelsContainer.querySelectorAll('.innovation-panel');
    panels.forEach(panel => {
      const id = panel.dataset.id;
      const isPlaced = this.state.placed.some(p => p.id === id);
      panel.classList.toggle('placed', isPlaced);
      panel.disabled = isPlaced || this.isAnimating;
    });
  }

  _disableAllPanels() {
    const panels = this.panelsContainer.querySelectorAll('.innovation-panel');
    panels.forEach(panel => { panel.disabled = true; });
  }

  _onPanelHover(id) {
    if (this.state.phase !== 'playing' || this.isAnimating) return;
    if (this.state.placed.some(p => p.id === id)) return;

    this.audio.play('hover');

    // Show preview info
    const innovation = GS.getInnovation(id);
    const alreadyPlaced = this.state.placed.map(p => p.id);
    const result = GS.calculatePlacement(id, alreadyPlaced);

    let previewText = `${innovation.icon} ${innovation.name} — ${innovation.description}`;
    if (result.interactions.length > 0) {
      previewText += '\n\nSynergies: ';
      previewText += result.interactions.map(i => {
        const other = GS.getInnovation(i.with);
        return `${i.mod > 0 ? '✅' : '❌'} ${other.icon} ${i.desc}`;
      }).join(' | ');
    }

    this._showTooltip(previewText);
  }

  _showTooltip(text) {
    const tooltip = document.getElementById('tooltip');
    tooltip.textContent = text;
    tooltip.classList.add('visible');
    clearTimeout(this._tooltipTimeout);
    this._tooltipTimeout = setTimeout(() => {
      tooltip.classList.remove('visible');
    }, 3000);
  }

  // ─── Core Gameplay: Place Innovation ─────────────────────────
  _onPanelClick(id) {
    if (this.state.phase !== 'playing' || this.isAnimating) return;
    if (this.state.placed.some(p => p.id === id)) return;

    this.audio.play('select');
    this._disableAllPanels();
    this.isAnimating = true;
    this.state.phase = 'animating';

    // Hide tooltip
    const tooltip = document.getElementById('tooltip');
    tooltip.classList.remove('visible');

    // Calculate placement result
    const alreadyPlaced = this.state.placed.map(p => p.id);
    const result = GS.calculatePlacement(id, alreadyPlaced);
    const innovation = GS.getInnovation(id);

    // Record placement
    const placement = {
      id: id,
      level: result.level,
      order: this.state.turn
    };
    this.state.placed.push(placement);
    this.state.levels[id] = result.level;
    this.state.turn++;

    // Apply retro-boosts to already placed innovations
    for (const boost of result.retroBoosts) {
      const existing = this.state.placed.find(p => p.id === boost.target);
      if (existing) {
        existing.level = Math.max(1, Math.min(4, existing.level + boost.mod));
        this.state.levels[boost.target] = existing.level;
      }
    }

    // Mark panel as placed
    const panel = this.panelsContainer.querySelector(`[data-id="${id}"]`);
    panel.classList.add('placing');

    // ─── Build Animation Sequence ────────────────────────────
    const screenPos = this.renderer.getInnovationScreenPos(id);
    const panelRect = panel.getBoundingClientRect();
    const canvasRect = this.canvas.getBoundingClientRect();
    const scaleX = GS.CANVAS_W / canvasRect.width;
    const scaleY = GS.CANVAS_H / canvasRect.height;
    const fromX = (panelRect.left + panelRect.width / 2 - canvasRect.left) * scaleX;
    const fromY = (panelRect.top - canvasRect.top) * scaleY;

    // Initialize innovation render state
    this.renderer.innovationStates[id] = {
      scale: 0,
      alpha: 0,
      glowIntensity: 0
    };

    const queue = this.animManager.createQueue();

    // Step 1: Flying icon from panel to island
    queue.addCallback(() => {
      this.renderer.addFlyingIcon(innovation.icon, fromX, fromY, screenPos.x, screenPos.y, 700);
      this.audio.play('whoosh');
    });
    queue.addDelay(600);

    // Step 2: Place sound + construction particles
    queue.addCallback(() => {
      this.audio.play('place');
      this.particles.emitBurst(screenPos.x, screenPos.y, 'construction', 20);
      // Start scale-in animation
      this.animManager.tween(
        this.renderer.innovationStates[id],
        { scale: 1, alpha: 1 },
        600,
        { ease: GS.Ease.outBack }
      );
    });
    queue.addDelay(400);

    // Step 3: Growth animation + sound
    queue.addCallback(() => {
      this.audio.play('grow');
      this.particles.emitStream(screenPos.x, screenPos.y - 20, 'smoke', 8, 1.0);
    });
    queue.addDelay(800);

    // Step 4: Show interactions
    if (result.interactions.length > 0) {
      queue.addCallback(() => {
        for (const interaction of result.interactions) {
          const otherInnovation = GS.getInnovation(interaction.with);
          const otherPos = this.renderer.getInnovationScreenPos(interaction.with);

          if (interaction.mod > 0) {
            // Positive interaction - sparkle trail between innovations
            this.audio.play('levelup');
            this.particles.emitBurst(otherPos.x, otherPos.y - 10, 'sparkle', 10);
            this.particles.emitBurst(screenPos.x, screenPos.y - 10, 'sparkle', 10);

            // Show interaction description
            this.renderer.addFloatingText(
              `+${interaction.mod} ${otherInnovation.icon}→${innovation.icon}`,
              (screenPos.x + otherPos.x) / 2,
              (screenPos.y + otherPos.y) / 2 - 20,
              '#4caf50', 14
            );
          } else {
            // Negative interaction
            this.audio.play('leveldown');
            this.particles.emitBurst(screenPos.x, screenPos.y, 'smoke', 15);

            this.renderer.addFloatingText(
              `${interaction.mod} ⚠️`,
              screenPos.x,
              screenPos.y - 30,
              '#f44336', 16
            );
          }
        }
      });
      queue.addDelay(600);
    }

    // Step 5: Retro-boosts
    if (result.retroBoosts.length > 0) {
      queue.addCallback(() => {
        for (const boost of result.retroBoosts) {
          const targetPos = this.renderer.getInnovationScreenPos(boost.target);
          const targetInnovation = GS.getInnovation(boost.target);
          this.particles.emitBurst(targetPos.x, targetPos.y - 10, 'sparkle', 8);

          this.renderer.addFloatingText(
            `${targetInnovation.icon} +${boost.mod}!`,
            targetPos.x,
            targetPos.y - 25,
            '#2196f3', 14
          );
        }
      });
      queue.addDelay(500);
    }

    // Step 6: Level popup
    queue.addCallback(() => {
      const levelText = `Level ${result.level}!`;
      const levelColor = result.level >= 3 ? '#4caf50' : result.level >= 2 ? '#ff9800' : '#f44336';
      this.renderer.addFloatingText(levelText, screenPos.x, screenPos.y - 40, levelColor, 22);

      if (result.level >= 3) {
        this.particles.emitBurst(screenPos.x, screenPos.y - 20, 'sparkle', 25);
      }

      // Update panel to show level dots
      const dots = panel.querySelectorAll('.dot');
      for (let i = 0; i < 4; i++) {
        dots[i].classList.toggle('filled', i < result.level);
      }

      // Show interaction message
      if (result.interactions.length > 0) {
        const mainInteraction = result.interactions[0];
        this._showMessage(mainInteraction.desc, 3000);
      } else {
        const levelDesc = innovation.levels[result.level - 1];
        this._showMessage(`${innovation.icon} ${levelDesc.name}: ${levelDesc.desc}`, 3000);
      }
    });
    queue.addDelay(500);

    // Step 7: Level-specific particles
    queue.addCallback(() => {
      if (id === 'green') {
        this.particles.emitBurst(screenPos.x, screenPos.y - 10, 'leaves', 15);
      } else if (id === 'smart') {
        this.particles.emitBurst(screenPos.x, screenPos.y - 15, 'electric', 12);
      } else if (id === 'av' || id === 'bus') {
        this.particles.emitStream(screenPos.x, screenPos.y, 'smoke', 5, 0.5);
      }
    });

    // Start the queue
    queue.play(() => {
      // Animation complete callback handled by _onAnimationComplete
    });

    // Store pending result for when animation completes
    this._pendingResult = { id, result, innovation };
  }

  _onAnimationComplete() {
    // Update total score
    this.state.totalScore = Object.values(this.state.levels).reduce((sum, l) => sum + l, 0);
    this._updateUI();

    if (this.state.turn >= 8) {
      // All innovations placed!
      setTimeout(() => this._showEnding(), 1000);
    } else {
      this.state.phase = 'playing';
      this._enablePanels();

      // Hint for next turn
      const remaining = 8 - this.state.turn;
      this._showMessage(`${remaining} innovation${remaining > 1 ? 's' : ''} remaining. Choose wisely! 🤔`, 2500);
    }
  }

  // ─── Ending Screen ──────────────────────────────────────────
  _showEnding() {
    this.state.phase = 'ending';
    this._disableAllPanels();

    // Calculate final score
    const scoreResult = GS.calculateScore(this.state.placed.map(p => p.id));
    const ending = scoreResult.ending;

    // Play ending sound
    if (scoreResult.totalScore >= 30) {
      this.audio.play('perfect');
      // Confetti explosion!
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          this.particles.emitBurst(
            100 + Math.random() * (GS.CANVAS_W - 200),
            50 + Math.random() * 100,
            'confetti', 30
          );
        }, i * 300);
      }
    } else if (scoreResult.totalScore >= 20) {
      this.audio.play('complete');
      this.particles.emitBurst(GS.CANVAS_W / 2, 100, 'sparkle', 40);
    } else {
      this.audio.play('fail');
    }

    // Show ending overlay
    setTimeout(() => {
      const overlay = document.getElementById('ending-overlay');
      document.getElementById('ending-title').textContent = ending.title;
      document.getElementById('ending-message').textContent = ending.message;
      document.getElementById('ending-score').textContent = `Total Score: ${scoreResult.totalScore} / 32`;

      // Show level breakdown
      const breakdown = document.getElementById('ending-breakdown');
      breakdown.innerHTML = '';
      for (const item of this.state.placed) {
        const innovation = GS.getInnovation(item.id);
        const div = document.createElement('div');
        div.className = 'breakdown-item';
        div.innerHTML = `
          <span class="breakdown-icon">${innovation.icon}</span>
          <span class="breakdown-name">${innovation.shortName}</span>
          <span class="breakdown-level">
            ${'★'.repeat(item.level)}${'☆'.repeat(4 - item.level)}
          </span>
        `;
        breakdown.appendChild(div);
      }

      // Show optimal order hint
      const hintEl = document.getElementById('ending-hint');
      if (scoreResult.totalScore < 30) {
        const optimalNames = GS.OPTIMAL_ORDER.map(id => GS.getInnovation(id).icon).join(' → ');
        hintEl.innerHTML = `<strong>💡 Hint:</strong> Think about what needs to be built first for other systems to work well. Try: ${optimalNames}`;
        hintEl.style.display = 'block';
      } else {
        hintEl.innerHTML = '🎉 You found the perfect order! Singapore 2050 is a transport paradise!';
        hintEl.style.display = 'block';
      }

      overlay.classList.add('visible');

      // Replay button
      document.getElementById('replay-btn').onclick = () => {
        this.audio.play('select');
        overlay.classList.remove('visible');
        setTimeout(() => {
          this.renderer.innovationStates = {};
          this.particles.clear();
          this.animManager.clearAll();
          this._createPanels();
          this._startGame();
        }, 500);
      };
    }, 1500);
  }

  // ─── UI Updates ──────────────────────────────────────────────
  _updateUI() {
    if (this.scoreDisplay) {
      const maxScore = 32;
      const stars = Math.ceil((this.state.totalScore / maxScore) * 5);
      this.scoreDisplay.innerHTML = `Score: <span class="score-value">${this.state.totalScore}</span>`;
    }
    if (this.turnDisplay) {
      this.turnDisplay.textContent = `Turn ${this.state.turn} / 8`;
    }
  }

  _showMessage(text, duration = 3000) {
    if (this.messageBox && this.messageText) {
      this.messageText.textContent = text;
      this.messageBox.classList.add('visible');
      clearTimeout(this._messageTimeout);
      this._messageTimeout = setTimeout(() => {
        this.messageBox.classList.remove('visible');
      }, duration);
    }
  }
}

// ─── Bootstrap ─────────────────────────────────────────────────
GS.Game = Game;

document.addEventListener('DOMContentLoaded', () => {
  const game = new GS.Game();
  game.init();
  window.game = game; // Expose for debugging
});
