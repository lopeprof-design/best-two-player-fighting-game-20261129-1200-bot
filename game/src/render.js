// All drawing is procedural canvas 2D: the dusk temple roof, the two
// fighters (distinct silhouettes, palettes and stances), hit sparks,
// projectiles and the HUD. No image asset is loaded anywhere.
import { STAGE } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.shake = 0;
  }

  addShake(amount) { this.shake = Math.max(this.shake, amount); }

  // Deterministic pseudo-random in [-0.5, 0.5): screen shake must render
  // the same pixels on every capture of the same scene.
  detRand(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s) - 0.5;
  }

  draw(game) {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.3) {
      ctx.translate(this.detRand(game.time * 2 + 1) * this.shake, this.detRand(game.time * 2 + 2) * this.shake);
      this.shake *= 0.86;
    } else {
      this.shake = 0;
    }
    this.drawArena(ctx, game.time);
    for (const p of game.projectiles) this.drawProjectile(ctx, p);
    // Draw the fighter farther from the viewer first (lower y = behind).
    const ordered = [...game.fighters].sort((a, b) => a.y - b.y);
    for (const f of ordered) this.drawFighter(ctx, f, game.time);
    for (const s of game.sparks) this.drawSpark(ctx, s);
    this.drawHud(ctx, game);
    if (game.phase === 'title') this.drawTitle(ctx, game);
    if (game.phase === 'intro') this.drawBanner(ctx, game, `RONDE ${game.round}`, game.fighters[0].def.name + '  VS  ' + game.fighters[1].def.name);
    if (game.phase === 'roundEnd') this.drawBanner(ctx, game, game.banner, game.bannerSub);
    if (game.phase === 'matchEnd') this.drawWinner(ctx, game);
    ctx.restore();
  }

  drawArena(ctx, t) {
    const W = STAGE.width, H = STAGE.height;
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#2b1e4f');
    sky.addColorStop(0.45, '#7c3f6d');
    sky.addColorStop(0.75, '#e07a4e');
    sky.addColorStop(1, '#f5b25a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // Low sun and drifting clouds.
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(700, 218, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 190, 140, 0.25)';
    for (let i = 0; i < 3; i++) {
      const cx = ((t * 0.12 + i * 340) % 1100) - 70;
      ctx.beginPath(); ctx.ellipse(cx, 96 + i * 34, 74, 15, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Distant temple roofs and pagoda silhouettes.
    ctx.fillStyle = '#3a2350';
    this.roof(ctx, 60, 300, 210, 44);
    this.roof(ctx, 700, 268, 240, 58);
    ctx.fillStyle = '#2c1a40';
    ctx.fillRect(880, 190, 54, 120);
    this.roof(ctx, 856, 190, 102, 30);
    ctx.fillRect(892, 150, 30, 44);
    this.roof(ctx, 878, 150, 58, 20);
    // Paper lanterns strung across the roof.
    ctx.strokeStyle = 'rgba(40,20,50,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(90, 250); ctx.quadraticCurveTo(480, 300, 870, 250); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const lx = 140 + i * 115;
      const ly = 258 + Math.sin(i * 1.1) * 14;
      const sway = Math.sin(t * 0.03 + i) * 3;
      ctx.fillStyle = i % 2 ? '#ff9d5c' : '#ffd166';
      ctx.beginPath(); ctx.ellipse(lx + sway, ly, 13, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(lx + sway - 5, ly - 20, 10, 4);
    }
    // The roof floor: dark tiles with a warm rim light.
    ctx.fillStyle = '#4a2c3d';
    ctx.fillRect(0, STAGE.groundY, W, H - STAGE.groundY);
    ctx.fillStyle = '#5d3a4d';
    for (let x = 0; x < W; x += 48) ctx.fillRect(x, STAGE.groundY, 2, H - STAGE.groundY);
    ctx.fillStyle = '#f5b25a';
    ctx.fillRect(0, STAGE.groundY, W, 4);
    ctx.fillStyle = 'rgba(245,178,90,0.16)';
    ctx.fillRect(0, STAGE.groundY + 4, W, 10);
  }

  roof(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.quadraticCurveTo(x + w / 2, y - h, x + w + 14, y);
    ctx.lineTo(x + w, y + 10);
    ctx.lineTo(x, y + 10);
    ctx.closePath();
    ctx.fill();
  }

  drawFighter(ctx, f, t) {
    const d = f.def;
    const h = f.height;
    const bob = f.state === 'walk' ? Math.sin(f.walkFrame * 0.55) * 2 : Math.sin(t * 0.05) * 1.2;
    const x = f.x;
    const y = f.y - bob * (f.onGround ? 1 : 0);
    const dir = f.facing;
    // A KO'd fighter lies flat on the roof, head away from the winner.
    if (f.state === 'ko') {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(0, 2, 52, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.scale(f.facing, 1);
      ctx.fillStyle = d.cloth;
      ctx.fillRect(-58, -16, 58, 16);
      ctx.fillStyle = d.trim;
      ctx.fillRect(-20, -16, 8, 16);
      ctx.fillStyle = d.skin;
      ctx.beginPath(); ctx.arc(-64, -8, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = d.hair;
      ctx.beginPath(); ctx.arc(-64, -12, 12, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#241a20';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(26, -2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(24, 4); ctx.stroke();
      // Dizzy stars.
      ctx.fillStyle = '#ffd166';
      for (let i = 0; i < 3; i++) {
        const sx = -64 + (i - 1) * 14;
        const sy = -30 + Math.sin(t * 0.08 + i * 2) * 3;
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      }
      ctx.restore();
      if (f.specialCooldown > 0) {
        const pct = 1 - f.specialCooldown / f.def.special.cooldown;
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(x - 20, y - h - 22, 40, 5);
        ctx.fillStyle = d.trim;
        ctx.fillRect(x - 20, y - h - 22, 40 * pct, 5);
      }
      return;
    }
    const crouchK = h / d.height;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    if (f.flash > 0) ctx.filter = 'brightness(2.2)';
    const attacking = f.state === 'jab' || f.state === 'kick';
    const lunge = attacking ? (f.stateFrame < 6 ? f.stateFrame * 2.2 : 10) : 0;
    const lean = f.state === 'hit' ? -8 : (attacking ? 6 : 2);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 2, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Legs: stance, walk cycle, jump tuck, crouch fold.
    ctx.strokeStyle = '#241a20';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const legSwing = f.state === 'walk' ? Math.sin(f.walkFrame * 0.55) * 12 : 0;
    const legH = 34 * crouchK;
    ctx.beginPath(); ctx.moveTo(-4, -legH); ctx.lineTo(-14 + legSwing, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -legH); ctx.lineTo(16 - legSwing, 0); ctx.stroke();
    // Torso: sash-tied robe in the fighter's colour.
    ctx.fillStyle = d.cloth;
    ctx.beginPath();
    ctx.moveTo(-17, -legH - 4);
    ctx.quadraticCurveTo(-20 + lean, -h * 0.62, -13, -h * 0.78);
    ctx.lineTo(13, -h * 0.78);
    ctx.quadraticCurveTo(20 + lean, -h * 0.62, 17, -legH - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = d.clothDark;
    ctx.fillRect(-17, -legH - 14, 34, 6);
    // Belt / sash.
    ctx.fillStyle = d.trim;
    ctx.fillRect(-18, -legH - 12, 36, 7);
    ctx.fillStyle = d.trim;
    ctx.fillRect(8, -legH - 12, 8, 18);
    // Back arm.
    ctx.strokeStyle = d.skin;
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-8, -h * 0.72); ctx.lineTo(-24, -h * 0.5 + (f.state === 'block' ? -8 : 0)); ctx.stroke();
    // Front arm: jab extends, kick chambers, block raises a guard.
    const armExt = f.state === 'jab' ? 26 + f.stateFrame * 2 : f.state === 'kick' ? 8 : f.state === 'block' ? -6 : 12;
    const armY = f.state === 'block' ? -h * 0.72 : -h * 0.58;
    ctx.beginPath(); ctx.moveTo(8, -h * 0.72); ctx.lineTo(10 + armExt, armY); ctx.stroke();
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(10 + armExt, armY, 5.5, 0, Math.PI * 2); ctx.fill();
    // Extended leg for the kick, with a coloured shin guard.
    if (f.state === 'kick') {
      ctx.strokeStyle = d.clothDark;
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(6, -legH); ctx.lineTo(6 + d.kick.range * 0.62, -h * 0.55); ctx.stroke();
      ctx.fillStyle = d.trim;
      ctx.beginPath(); ctx.arc(6 + d.kick.range * 0.62, -h * 0.55, 7, 0, Math.PI * 2); ctx.fill();
    }
    // Head with hair bun / headband, distinct per fighter.
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(2 + lean * 0.4, -h * 0.86, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath(); ctx.arc(0, -h * 0.9, 13.5, Math.PI, Math.PI * 2); ctx.fill();
    if (d.id === 'raka') {
      // Topknot + red headband tails.
      ctx.beginPath(); ctx.arc(2, -h * 0.9 - 12, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = d.trim;
      ctx.fillRect(-12, -h * 0.9 - 2, 28, 4);
      ctx.beginPath(); ctx.moveTo(-12, -h * 0.9 + 2); ctx.lineTo(-22, -h * 0.8); ctx.lineTo(-14, -h * 0.86); ctx.closePath(); ctx.fill();
    } else {
      // Long braid + teal headband.
      ctx.fillRect(-12, -h * 0.9, 24, 4);
      ctx.strokeStyle = d.hair;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-8, -h * 0.86); ctx.quadraticCurveTo(-20, -h * 0.7, -14, -h * 0.55); ctx.stroke();
      ctx.fillStyle = d.trim;
      ctx.beginPath(); ctx.arc(-14, -h * 0.55, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    // Eyes: determined, facing forward.
    ctx.fillStyle = '#1a1216';
    ctx.fillRect(8, -h * 0.88, 3, 2.5);
    // Special charge glow.
    if (f.state === 'special') {
      ctx.fillStyle = d.id === 'raka' ? 'rgba(245,197,66,0.85)' : 'rgba(125,211,252,0.85)';
      ctx.beginPath(); ctx.arc(26, -h * 0.6, 6 + f.stateFrame, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Cooldown pip above the head.
    if (f.specialCooldown > 0) {
      const pct = 1 - f.specialCooldown / f.def.special.cooldown;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(x - 20, y - h - 22, 40, 5);
      ctx.fillStyle = d.trim;
      ctx.fillRect(x - 20, y - h - 22, 40 * pct, 5);
    }
  }

  drawProjectile(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const col = p.owner === 'raka' ? '#f5c542' : '#7dd3fc';
    ctx.fillStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(-3, -3, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawSpark(ctx, s) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.fillRect(-s.size / 2, -1.5, s.size, 3);
    ctx.fillRect(-1.5, -s.size / 2, 3, s.size);
    ctx.restore();
  }

  drawHud(ctx, game) {
    const W = STAGE.width;
    const [a, b] = game.fighters;
    this.healthBar(ctx, 36, 26, 380, a, false);
    this.healthBar(ctx, W - 416, 26, 380, b, true);
    // Round timer.
    ctx.fillStyle = 'rgba(20,12,30,0.75)';
    ctx.beginPath(); ctx.arc(W / 2, 46, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), W / 2, 47);
    // Round pips.
    for (let i = 0; i < STAGE.roundsToWin; i++) {
      ctx.fillStyle = i < a.wins ? '#f5c542' : 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(52 + i * 22, 62, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < b.wins ? '#f5c542' : 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(W - 52 - i * 22, 62, 7, 0, Math.PI * 2); ctx.fill();
    }
    // Names and special names.
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(a.def.name, 36, 82);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.name, W - 36, 82);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'left';
    ctx.fillText(a.def.special.name + (a.specialCooldown > 0 ? ' …' : ' ✓'), 36, 100);
    ctx.textAlign = 'right';
    ctx.fillText(b.def.special.name + (b.specialCooldown > 0 ? ' …' : ' ✓'), W - 36, 100);
    // Mode + mute hint.
    ctx.font = '12px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.textAlign = 'center';
    ctx.fillText(game.vsCpu ? 'LAWAN CPU  ·  M bisu  ·  R ulang ronde' : '2 PEMAIN  ·  M bisu  ·  R ulang ronde', W / 2, 528);
  }

  healthBar(ctx, x, y, w, f, flip) {
    ctx.fillStyle = 'rgba(10,6,18,0.8)';
    ctx.fillRect(x - 2, y - 2, w + 4, 22);
    const pct = Math.max(0, f.health / f.def.health);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(1, '#ef4444');
    ctx.fillStyle = '#3f1d2b';
    ctx.fillRect(x, y, w, 18);
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w * (1 - pct), y, w * pct, 18);
    else ctx.fillRect(x, y, w * pct, 18);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, 18);
    // Damage flash: a pale ghost bar of recent health.
    if (f.ghostHealth !== undefined && f.ghostHealth > f.health) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      if (flip) ctx.fillRect(x + w * (1 - f.ghostHealth / 100), y, w * (f.ghostHealth - f.health) / 100, 18);
      else ctx.fillRect(x + w * f.health / 100, y, w * (f.ghostHealth - f.health) / 100, 18);
    }
  }

  drawBanner(ctx, game, big, small) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,10,30,0.55)';
    ctx.fillRect(0, 190, STAGE.width, 110);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 52px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(big, STAGE.width / 2, 232);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(small, STAGE.width / 2, 278);
    ctx.restore();
  }

  drawTitle(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(24,12,40,0.72)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('DUEL SENJA', STAGE.width / 2, 120);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Dua pendekar. Satu atap kuil. Best-of-3 ronde.', STAGE.width / 2, 160);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#f5c542';
    ctx.fillText('RAKA — Si Kilat Senja', 300, 205);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('SARI — Penjaga Embun', 660, 205);
    // Buttons (positions mirrored in main.js click handling).
    this.menuButton(ctx, game.buttons.vs, '⚔  DUEL 2 PEMAIN', 'Dua orang, satu keyboard');
    this.menuButton(ctx, game.buttons.cpu, '🤖  LAWAN CPU', 'Satu orang melawan Sari');
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '15px sans-serif';
    ctx.fillText('P1: A/D gerak · W lompat · S jongkok/blok · F pukul · G tendang · H jurus', STAGE.width / 2, 420);
    ctx.fillText('P2: ←/→ gerak · ↑ lompat · ↓ jongkok/blok · , pukul · . tendang · / jurus', STAGE.width / 2, 444);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '13px sans-serif';
    ctx.fillText('Klik tombol atau tekan 1 / 2 untuk mulai. Suara: WebAudio synth, tanpa file audio.', STAGE.width / 2, 478);
    ctx.restore();
  }

  menuButton(ctx, b, label, sub) {
    ctx.fillStyle = b.hover ? '#f5c542' : '#e07a4e';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#241120';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 - 8);
    ctx.font = '13px sans-serif';
    ctx.fillText(sub, b.x + b.w / 2, b.y + b.h / 2 + 18);
  }

  drawWinner(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(24,12,40,0.78)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    const w = game.winner;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('PEMENANG', STAGE.width / 2, 150);
    ctx.fillStyle = w.def.cloth === '#c0392b' ? '#f5c542' : '#7dd3fc';
    ctx.font = 'bold 72px sans-serif';
    ctx.fillText(w.def.name, STAGE.width / 2, 230);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(`${w.def.title} · menang ${w.wins}–${game.fighters[1 - game.fighters.indexOf(w)].wins}`, STAGE.width / 2, 278);
    ctx.font = '16px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Klik atau tekan Enter untuk kembali ke menu.', STAGE.width / 2, 330);
    ctx.restore();
  }
}
