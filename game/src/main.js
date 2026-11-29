// Duel Senja — game loop, rounds, collisions, projectiles and menus.
// The loop runs at a fixed 60 Hz step; rendering follows the same state, so
// a screenshot URL (?shot=…) can freeze a scene deterministically.
import { STAGE, FIGHTERS } from './config.js';
import { Fighter, STATE } from './fighter.js';
import { CpuBrain } from './ai.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { mulberry32, seedFromUrl } from './random.js';
import { applyShot } from './shots.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.sounds = new SoundBank();
    this.input = new Input();
    this.rng = mulberry32(seedFromUrl());
    this.fighters = [
      new Fighter(FIGHTERS.raka, 300, 1),
      new Fighter(FIGHTERS.sari, 660, -1),
    ];
    this.cpu = new CpuBrain(this.rng);
    this.vsCpu = false;
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.phaseFrame = 0;
    this.round = 1;
    this.timer = STAGE.roundTime;
    this.time = 0;
    this.projectiles = [];
    this.sparks = [];
    this.banner = '';
    this.bannerSub = '';
    this.winner = null;
    this.shotMode = new URLSearchParams(window.location.search).has('shot');
    this.buttons = {
      vs: { id: 'vs', x: 180, y: 300, w: 280, h: 76, hover: false },
      cpu: { id: 'cpu', x: 500, y: 300, w: 280, h: 76, hover: false },
    };
    this.bindInput();
  }

  bindInput() {
    this.input.onMenuKey = (code) => {
      if (code === 'KeyM') { this.sounds.ensure(); this.sounds.toggleMute(); return; }
      if (this.phase === 'title') {
        if (code === 'Digit1') this.startMatch(false);
        if (code === 'Digit2') this.startMatch(true);
      } else if (this.phase === 'matchEnd') {
        if (code === 'Enter' || code === 'Space') this.toTitle();
      } else if (code === 'KeyR') {
        this.startRound();
      }
    };
    this.input.onAnyKey = () => this.sounds.ensure();
    this.canvas.addEventListener('click', (e) => {
      this.sounds.ensure();
      const rect = this.canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (STAGE.width / rect.width);
      const y = (e.clientY - rect.top) * (STAGE.height / rect.height);
      if (this.phase === 'title') {
        const hit = Input.hitTest(Object.values(this.buttons), x, y);
        if (hit === 'vs') this.startMatch(false);
        if (hit === 'cpu') this.startMatch(true);
      } else if (this.phase === 'matchEnd') {
        this.toTitle();
      }
    });
    this.canvas.addEventListener('mousemove', (e) => {
      if (this.phase !== 'title') return;
      const rect = this.canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (STAGE.width / rect.width);
      const y = (e.clientY - rect.top) * (STAGE.height / rect.height);
      for (const b of Object.values(this.buttons)) {
        b.hover = x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
      }
    });
  }

  toTitle() {
    this.phase = 'title';
    this.phaseFrame = 0;
    this.fighters[0].reset(300, 1);
    this.fighters[1].reset(660, -1);
    this.fighters[0].wins = 0;
    this.fighters[1].wins = 0;
    this.projectiles = [];
    this.sparks = [];
    this.winner = null;
  }

  startMatch(vsCpu) {
    this.vsCpu = vsCpu;
    this.round = 1;
    this.fighters[0].wins = 0;
    this.fighters[1].wins = 0;
    this.cpu.reset();
    this.sounds.ensure();
    this.sounds.startMusic();
    this.startRound();
  }

  startRound() {
    this.fighters[0].reset(300, 1);
    this.fighters[1].reset(660, -1);
    this.fighters[0].ghostHealth = 100;
    this.fighters[1].ghostHealth = 100;
    this.projectiles = [];
    this.sparks = [];
    this.timer = STAGE.roundTime;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.sounds.round();
  }

  endRound(winnerIdx, reason) {
    const loser = this.fighters[1 - winnerIdx];
    const winner = this.fighters[winnerIdx];
    winner.wins++;
    winner.state = STATE.WIN;
    winner.stateFrame = 0;
    if (loser.health > 0) { loser.state = STATE.KO; loser.stateFrame = 0; }
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.banner = reason === 'timeout' ? 'WAKTU HABIS!' : 'K.O.!';
    this.bannerSub = `${winner.def.name} merebut ronde ${this.round}`;
    this.projectiles = [];
    if (reason === 'ko') this.sounds.ko();
    else this.sounds.round();
    if (winner.wins >= STAGE.roundsToWin) {
      this.winner = winner;
      this.phase = 'matchEnd';
      this.sounds.win();
      this.sounds.stopMusic();
    }
  }

  spawnProjectile(f) {
    const d = f.def.special;
    this.projectiles.push({
      x: f.x + f.facing * 40,
      y: f.y - f.height * 0.62,
      vx: f.facing * d.speed,
      damage: d.damage,
      owner: f.def.id,
      life: 150,
    });
    this.sounds.special();
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      this.sparks.push({
        x, y, angle: a, size: 10 + this.rng() * 20,
        life: 12 + this.rng() * 8, maxLife: 20, color,
      });
    }
  }

  // One fixed 60 Hz step.
  step() {
    this.time++;
    this.phaseFrame++;
    if (this.phase === 'intro' && this.phaseFrame > 90) {
      this.phase = 'fight';
      this.phaseFrame = 0;
    }
    if (this.phase === 'roundEnd' && this.phaseFrame > 150) {
      if (this.winner) { this.phase = 'matchEnd'; this.phaseFrame = 0; }
      else if (this.roundDraw) { this.roundDraw = false; this.startRound(); }
      else { this.round++; this.startRound(); }
    }
    if (this.phase !== 'fight') {
      // Idle animation on menus: fighters breathe, sparks fade.
      this.sparks = this.sparks.filter((s) => --s.life > 0);
      this.input.endFrame();
      return;
    }

    // Timer.
    if (this.phaseFrame % 60 === 0) this.timer--;
    if (this.timer <= 0) {
      this.timer = 0;
      const [a, b] = this.fighters;
      if (a.health === b.health) {
        // A drawn round is replayed: no win is awarded to either side.
        this.phase = 'roundEnd';
        this.phaseFrame = 0;
        this.banner = 'SERI!';
        this.bannerSub = `Ronde ${this.round} diulang — kesehatan sama`;
        this.roundDraw = true;
        this.projectiles = [];
        this.sounds.round();
      } else {
        this.endRound(a.health > b.health ? 0 : 1, 'timeout');
      }
      this.input.endFrame();
      return;
    }

    const [a, b] = this.fighters;
    // Face each other while both are standing.
    if (a.state !== STATE.KO && b.state !== STATE.KO) {
      a.facing = a.x < b.x ? 1 : -1;
      b.facing = b.x < a.x ? 1 : -1;
    }
    const inA = this.input.playerState('p1');
    const inB = this.vsCpu ? this.cpu.decide(b, a) : this.input.playerState('p2');
    if (inA.jab) { if (a.startAttack('jab')) this.sounds.jab(); }
    if (inA.kick) { if (a.startAttack('kick')) this.sounds.kick(); }
    if (inA.special && a.startAttack('special')) this.spawnProjectile(a);
    if (inB.jab) { if (b.startAttack('jab')) this.sounds.jab(); }
    if (inB.kick) { if (b.startAttack('kick')) this.sounds.kick(); }
    if (inB.special && b.startAttack('special')) this.spawnProjectile(b);

    a.update(inA);
    b.update(inB);

    // Keep fighters from walking through each other.
    const minGap = (a.width + b.width) / 2 + 4;
    if (Math.abs(a.x - b.x) < minGap && a.onGround && b.onGround) {
      const mid = (a.x + b.x) / 2;
      const dir = a.x < b.x ? -1 : 1;
      a.x = mid + dir * minGap / 2;
      b.x = mid - dir * minGap / 2;
    }

    // Melee hit tests, once per swing.
    for (const [atk, def] of [[a, b], [b, a]]) {
      const kind = atk.activeMove();
      if (kind && !atk.attackHasHit) {
        const box = atk.attackBox(kind);
        const body = def.bodyBox();
        const overlap = box.x < body.x + body.w && box.x + box.w > body.x
          && box.y < body.y + body.h && box.y + box.h > body.y;
        if (overlap) {
          atk.attackHasHit = true;
          const move = kind === 'jab' ? atk.def.jab : atk.def.kick;
          const dealt = def.takeHit(move, atk.x);
          const hx = def.x - def.facing * 10;
          const hy = def.y - def.height * 0.6;
          this.burst(hx, hy, def.blocking ? '#7dd3fc' : '#ffd166', def.blocking ? 5 : 12);
          this.renderer.addShake(def.blocking ? 2 : 6);
          if (def.blocking) this.sounds.block();
          if (def.health <= 0) this.endRound(this.fighters.indexOf(atk), 'ko');
        }
      }
    }

    // Projectiles.
    for (const p of this.projectiles) {
      p.x += p.vx;
      p.life--;
      const target = p.owner === a.def.id ? b : a;
      const body = target.bodyBox();
      if (p.x > body.x - 8 && p.x < body.x + body.w + 8 && p.y > body.y && p.y < body.y + body.h) {
        p.life = 0;
        const dealt = target.takeHit({ damage: p.damage, knock: 6, stun: 18 }, p.x - p.vx);
        this.burst(p.x, p.y, p.owner === 'raka' ? '#f5c542' : '#7dd3fc', 10);
        this.renderer.addShake(5);
        if (target.health <= 0) this.endRound(this.fighters.indexOf(p.owner === a.def.id ? a : b), 'ko');
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < STAGE.width + 40);

    // Ghost health bar drains toward real health.
    for (const f of this.fighters) {
      if (f.ghostHealth === undefined) f.ghostHealth = f.health;
      if (f.ghostHealth > f.health) f.ghostHealth = Math.max(f.health, f.ghostHealth - 0.4);
    }
    this.sparks = this.sparks.filter((s) => --s.life > 0);
    this.input.endFrame();
  }
}

function boot() {
  const canvas = document.getElementById('game');
  canvas.width = STAGE.width;
  canvas.height = STAGE.height;
  const game = new Game(canvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(game, shot, parseInt(params.get('seed') || '7', 10));
    game.renderer.draw(game);
    // Freeze: a screenshot scene never advances.
    window.__game = game;
    return;
  }
  window.__game = game;
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += now - last;
    last = now;
    let n = 0;
    while (acc >= 1000 / 60 && n < 4) { game.step(); acc -= 1000 / 60; n++; }
    if (n === 4) acc = 0;
    game.renderer.draw(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
