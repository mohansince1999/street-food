// A value that chases its target a little every frame, at the same pace on any refresh rate.
// Scroll positions fed through one of these arrive as glides instead of jumps.
export class Eased {
  constructor(rate = 0.18, eps = 0.0005) {
    this.rate = rate;
    this.eps = eps;
    this.v = 0;
    this.t = 0;
  }

  set(t) {
    this.t = t;
  }

  jump(t) {
    this.t = t;
    this.v = t;
  }

  get moving() {
    return this.v !== this.t;
  }

  // Advance by dt milliseconds. Returns true when the value changed.
  step(dt) {
    if (this.v === this.t) return false;
    const d = this.t - this.v;
    if (this.rate >= 1 || Math.abs(d) < this.eps) this.v = this.t;
    else this.v += d * (1 - Math.pow(1 - this.rate, Math.min(dt, 100) / 16.667));
    return true;
  }
}
