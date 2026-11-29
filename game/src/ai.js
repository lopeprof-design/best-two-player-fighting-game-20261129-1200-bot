// Simple CPU rival: walks into range, blocks sometimes, and attacks when
// the spacing favours it. Its decisions tick every 12 frames so it reads as
// a thinking opponent rather than a frame-perfect one.
export class CpuBrain {
  constructor(seedFn) {
    this.rng = seedFn;
    this.tick = 0;
    this.plan = { left: false, right: false, jump: false, crouch: false };
    this.attack = null; // 'jab' | 'kick' | 'special' | null, consumed by main
    this.aggression = 0.55;
  }

  reset() {
    this.tick = 0;
    this.plan = { left: false, right: false, jump: false, crouch: false };
    this.attack = null;
  }

  decide(me, foe) {
    this.tick++;
    if (this.tick % 12 !== 0) return { ...this.plan, attack: null };
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';
    const r = this.rng();
    this.plan = { left: false, right: false, jump: false, crouch: false };
    this.attack = null;

    if (me.state === 'hit' || me.state === 'ko') return { ...this.plan, attack: null };

    // Sometimes hold a block when the foe is winding up an attack.
    if ((foe.state === 'jab' || foe.state === 'kick') && dist < 140 && r < 0.45) {
      this.plan[away] = true;
      this.plan.crouch = true;
      return { ...this.plan, attack: null };
    }
    if (dist > me.def.kick.range + 30) {
      // Close the gap; occasionally jump in or fire the special from afar.
      this.plan[toward] = true;
      if (dist > 320 && me.specialCooldown <= 0 && r < 0.3) this.attack = 'special';
      else if (dist > 220 && r < 0.12) this.plan.jump = true;
    } else if (dist > me.def.jab.range + 8) {
      this.plan[toward] = true;
      if (r < this.aggression * 0.5) this.attack = 'kick';
    } else {
      // In jab range: mix jab, kick and a short retreat.
      if (r < 0.45) this.attack = 'jab';
      else if (r < 0.65) this.attack = 'kick';
      else if (r < 0.75) this.plan[away] = true;
      else if (me.specialCooldown <= 0) this.attack = 'special';
    }
    // The game reads jab/kick/special as separate edge flags, exactly like
    // the keyboard input shape, so the CPU plugs into the same code path.
    const out = {
      ...this.plan,
      jab: this.attack === 'jab',
      kick: this.attack === 'kick',
      special: this.attack === 'special',
    };
    this.attack = null;
    return out;
  }
}
