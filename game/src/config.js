// Duel Senja — configuration: arena, fighters, moves, rounds.
// All numbers are tuned for a 960x540 stage; the canvas scales to fit.
export const STAGE = {
  width: 960,
  height: 540,
  groundY: 452,
  leftWall: 48,
  rightWall: 912,
  roundTime: 60,
  roundsToWin: 2,
  gravity: 0.9,
  walkSpeed: 3.4,
  jumpSpeed: -14.5,
};

// A fighter is defined by silhouette, palette and move numbers, so the two
// rivals feel different to play: Raka is quick and close, Sari hits harder
// from farther away.
export const FIGHTERS = {
  raka: {
    id: 'raka',
    name: 'RAKA',
    title: 'Si Kilat Senja',
    skin: '#e8a06a',
    cloth: '#c0392b',
    clothDark: '#8e2418',
    trim: '#f5c542',
    hair: '#2b1a12',
    height: 152,
    width: 50,
    walkSpeed: 3.9,
    jumpSpeed: -15.2,
    jab: { range: 62, damage: 6, startup: 4, active: 3, recover: 9, knock: 2.5, stun: 13 },
    kick: { range: 92, damage: 10, startup: 8, active: 4, recover: 14, knock: 5, stun: 19 },
    special: { name: 'Tebasan Senja', damage: 14, speed: 7.5, cooldown: 180, startup: 12, recover: 18 },
    health: 100,
  },
  sari: {
    id: 'sari',
    name: 'SARI',
    title: 'Penjaga Embun',
    skin: '#d9a06f',
    cloth: '#0f766e',
    clothDark: '#0a4a44',
    trim: '#7dd3fc',
    hair: '#14232e',
    height: 144,
    width: 56,
    walkSpeed: 3.1,
    jumpSpeed: -14.0,
    jab: { range: 58, damage: 7, startup: 5, active: 3, recover: 10, knock: 3, stun: 14 },
    kick: { range: 104, damage: 13, startup: 10, active: 4, recover: 17, knock: 7, stun: 22 },
    special: { name: 'Gelombang Embun', damage: 12, speed: 6.2, cooldown: 210, startup: 14, recover: 20 },
    health: 100,
  },
};

// Keyboard layout shown on the title screen and the pause hint.
export const CONTROLS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', special: 'KeyH', label: 'P1 — A/D gerak · W lompat · S jongkok/blok · F pukul · G tendang · H jurus',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
    jab: 'Comma', kick: 'Period', special: 'Slash', label: 'P2 — ←/→ gerak · ↑ lompat · ↓ jongkok/blok · , pukul · . tendang · / jurus',
  },
};
