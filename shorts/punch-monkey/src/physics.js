// Physics for cartoon motion. Every function is a pure function of time in seconds, so frames can render in any order.
// 1 world unit = 1 stick-figure body unit; G is tuned by eye for characters about 2.6 units tall. Raise it for snappier falls.
export const G = 18;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// Height during a fall from h0 (never below 0), and the moment it lands.
export const fallTime = (h0, g = G) => Math.sqrt((2 * h0) / g);
export const fall = (t, h0, g = G) => (t <= 0 ? h0 : Math.max(0, h0 - 0.5 * g * t * t));

// Thrown object from a to b ([x, y, z]) in T seconds along a true arc. Use arcTime to pick T from the peak height.
export const arc = (t, a, b, T, g = G) => {
  const s = clamp(t, 0, T), u = s / T, vy = (b[1] - a[1]) / T + 0.5 * g * T;
  return [a[0] + (b[0] - a[0]) * u, a[1] + vy * s - 0.5 * g * s * s, a[2] + (b[2] - a[2]) * u];
};
export const arcTime = (y0, y1, peak, g = G) => { // peak must be at least max(y0, y1)
  const top = Math.max(peak, y0, y1); return Math.sqrt((2 * (top - y0)) / g) + Math.sqrt((2 * (top - y1)) / g);
};

// Drop from h0, then bounce. e = share of speed kept: rubber .75, apple .45, wood .3, sack or body .12.
// Returns { y, hit, v }: height, seconds since the last landing (Infinity before the first), speed of that landing.
export const bounce = (t, h0, e = 0.45, g = G) => {
  const t0 = fallTime(h0, g); if (t < t0) return { y: fall(t, h0, g), hit: Infinity, v: 0 };
  let s = t - t0, v = g * t0;
  for (let i = 0; i < 40; i++) {
    const up = v * e, T = (2 * up) / g;
    if (up < 0.25) return { y: 0, hit: s, v };          // too small to see: at rest
    if (s < T) return { y: up * s - 0.5 * g * s * s, hit: s, v };
    s -= T; v = up;
  }
  return { y: 0, hit: s, v };
};

// Settle from 0 to 1 with overshoot, for signs, doors and pops. hz = wobbles per second; damp .2 loose, .5 firm, .9 almost none.
export const spring = (t, hz = 3, damp = 0.35) => {
  if (t <= 0) return 0; const w = hz * 2 * Math.PI, d = Math.min(damp, 0.99), wd = w * Math.sqrt(1 - d * d);
  return 1 - Math.exp(-d * w * t) * (Math.cos(wd * t) + ((d * w) / wd) * Math.sin(wd * t));
};

// Follow-through: how far a hat, hair or coat trails behind a body whose position is pos(t). Hats lag .06, hair .1, cloth .16.
export const drag = (pos, t, lag = 0.1, max = 0.5) => {
  let sum = 0, n = 0; for (let i = 1; i <= 8; i++) { const k = Math.exp(-i / 4); sum += pos(t - (i / 4) * lag) * k; n += k; }
  return clamp(sum / n - pos(t), -max, max);
};

// Landing squash for scale: x and z = 1 / sqrt(y) keeps the volume. v = landing speed, mass 0 (feather) to 1 (piano).
export const squash = (hit, v = 6, mass = 0.5) => {
  if (!(hit >= 0) || hit === Infinity) return { y: 1, xz: 1 };
  const y = 1 - Math.min(0.35, v * 0.03) * (1.15 - 0.6 * mass) * Math.exp(-hit * 12) * Math.cos(hit * 26); return { y, xz: 1 / Math.sqrt(y) };
};

// Camera shake after a heavy landing: [dx, dy]. One short decaying wobble, not a flicker.
export const shake = (hit, amount = 0.08) => (!(hit >= 0) || hit === Infinity ? [0, 0]
  : [Math.sin(hit * 31) * amount * 0.5 * Math.exp(-hit * 9), -Math.cos(hit * 38) * amount * Math.exp(-hit * 9)]);

// Jump: crouch, leave the ground, land, recover. Returns { y, crouch 0..1, hit }.
export const jump = (t, height, prep = 0.22, g = G) => {
  const v = Math.sqrt(2 * g * height), T = (2 * v) / g;
  if (t <= 0) return { y: 0, crouch: 0, hit: Infinity };
  if (t < prep) return { y: 0, crouch: Math.sin((Math.PI / 2) * Math.min(1, t / (prep * 0.75))) * (t > prep * 0.85 ? (prep - t) / (prep * 0.15) : 1), hit: Infinity };
  const s = t - prep; if (s < T) return { y: v * s - 0.5 * g * s * s, crouch: 0, hit: Infinity };
  return { y: 0, crouch: 0.7 * Math.exp(-(s - T) * 9), hit: s - T };
};

// Walk with planted feet. x = distance the BODY has travelled (not time), stride = length of one full cycle.
// Returns the foot's [x offset from the hip, height]. side 0 or 1. While grounded, the foot stays fixed in the world.
export const foot = (x, side, stride = 1.6, lift = 0.28, ground = 0.55) => {
  const p = (((x / stride + side * 0.5) % 1) + 1) % 1, half = (ground * stride) / 2;
  if (p < ground) return [half - p * stride, 0];
  const u = (p - ground) / (1 - ground), e = u * u * (3 - 2 * u); return [-half + 2 * half * e, Math.sin(Math.PI * u) * lift];
};
