// Deterministic screenshot scenes, driven by ?shot= and ?seed=.
// title: the menu. fight: mid-round with both fighters trading blows and
// health already chipped. ko: the KO banner over a fallen fighter.
// win: the winner screen. Every pose comes from the seeded RNG, never from
// wall-clock time, so two captures of the same URL are identical.
import { FIGHTERS } from './config.js';

export function applyShot(game, shot, seed) {
  const rng = game.rng;
  if (shot === 'title') {
    game.phase = 'title';
    return;
  }
  if (shot === 'fight') {
    game.startMatch(false);
    game.phase = 'fight';
    const [a, b] = game.fighters;
    a.x = 400; b.x = 545;
    a.health = 68; b.health = 74;
    a.ghostHealth = 68; b.ghostHealth = 74;
    a.state = 'kick'; a.stateFrame = 9; a.facing = 1;
    b.state = 'block'; b.stateFrame = 6; b.facing = -1;
    game.timer = 41;
    for (let i = 0; i < 14; i++) {
      game.sparks.push({
        x: 520 + (rng() - 0.5) * 50, y: 350 + (rng() - 0.5) * 60,
        angle: rng() * Math.PI * 2, size: 14 + rng() * 18,
        life: 10 + rng() * 8, maxLife: 18, color: i % 2 ? '#ffd166' : '#ff9d5c',
      });
    }
    game.renderer.addShake(4);
    return;
  }
  if (shot === 'ko') {
    game.startMatch(false);
    game.phase = 'roundEnd';
    const [a, b] = game.fighters;
    a.x = 330; b.x = 640;
    a.health = 0; b.health = 46;
    a.ghostHealth = 0; b.ghostHealth = 46;
    a.state = 'ko'; a.stateFrame = 30; a.facing = 1; a.y = 452;
    b.state = 'win'; b.stateFrame = 10; b.facing = -1;
    b.wins = 1;
    game.banner = 'K.O.!';
    game.bannerSub = 'SARI merebut ronde pertama';
    game.timer = 23;
    for (let i = 0; i < 22; i++) {
      game.sparks.push({
        x: 340 + (rng() - 0.5) * 110, y: 370 + (rng() - 0.5) * 70,
        angle: rng() * Math.PI * 2, size: 12 + rng() * 22,
        life: 12 + rng() * 10, maxLife: 22, color: i % 3 ? '#ffd166' : '#ef4444',
      });
    }
    game.renderer.addShake(7);
    return;
  }
  if (shot === 'win') {
    game.startMatch(false);
    game.phase = 'matchEnd';
    const [a, b] = game.fighters;
    a.wins = 2; b.wins = 1;
    a.health = 28; b.health = 0;
    a.ghostHealth = 28; b.ghostHealth = 0;
    game.winner = a;
    game.timer = 0;
    return;
  }
  // Unknown shot: fall back to the title screen.
  game.phase = 'title';
}

export { FIGHTERS };
