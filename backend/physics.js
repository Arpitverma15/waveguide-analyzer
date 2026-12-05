'use strict';
/**
 * Reference physics engine for the parallel-plate waveguide.
 * Plates at y = 0 and y = b, infinite in x and z, wave travelling in +z.
 * TE_n: E along x, n >= 1.   TM_n: E in the y-z plane, n >= 0 (TM0 = TEM).
 */
const MU0 = 4e-7 * Math.PI;
const EP0 = 8.8541878128e-12;
const TAU = 2 * Math.PI;
const MAX_N = 30;

function validate(p) {
  const e = [];
  if (!(p.f > 0)) e.push('f must be > 0');
  if (!(p.b > 0)) e.push('b must be > 0');
  if (!(p.er >= 1)) e.push('er must be >= 1');
  if (!(p.mr > 0)) e.push('mr must be > 0');
  if (p.mode !== 'TE' && p.mode !== 'TM') e.push('mode must be TE or TM');
  const nmin = p.mode === 'TE' ? 1 : 0;
  if (!Number.isInteger(p.n) || p.n < nmin || p.n > MAX_N) e.push(`n must be an integer from ${nmin} to ${MAX_N} for ${p.mode}`);
  if (p.E0 !== undefined && !Number.isFinite(p.E0)) e.push('E0 must be a number');
  if (e.length) throw new Error(e.join('; '));
}

function medium(p) {
  const mu = MU0 * p.mr, ep = EP0 * p.er, v = 1 / Math.sqrt(mu * ep);
  return { mu, ep, v, eta: Math.sqrt(mu / ep), k: TAU * p.f / v };
}

/** Cutoff frequency (Hz) of mode n: fc = n / (2 b sqrt(mu eps)). */
function cutoff(p, n) { return n * medium(p).v / (2 * p.b); }

function modeInfo(p, n) {
  const { v, eta, k } = medium(p);
  const kc = n * Math.PI / p.b, fc = cutoff(p, n);
  const prop = k > kc;
  const out = { n, mode: p.mode + n, fc, propagating: prop || n === 0 };
  if (prop) {
    const r = fc / p.f, q = Math.sqrt(1 - r * r), beta = k * q;
    Object.assign(out, {
      beta, alpha: 0, lambdaG: TAU / beta, vp: v / q, vg: v * q,
      impedance: p.mode === 'TE' ? eta / q : eta * q,
      thetaDeg: Math.acos(r) * 180 / Math.PI
    });
  } else {
    const alpha = Math.sqrt(kc * kc - k * k);
    Object.assign(out, { beta: 0, alpha, decayLength: 1 / alpha, lossDbPerM: 8.686 * alpha });
  }
  return out;
}

function analyze(p, maxN = 10) {
  validate(p);
  const te = p.mode === 'TE', { v, eta } = medium(p), fc1 = v / (2 * p.b);
  const N = Math.floor(p.f / fc1 + 1e-9);
  const modes = [];
  for (let i = te ? 1 : 0; i <= Math.max(maxN, p.n); i++) modes.push(modeInfo(p, i));
  return {
    input: { f: p.f, b: p.b, er: p.er, mr: p.mr, n: p.n, mode: p.mode, E0: p.E0 === undefined ? 1 : p.E0 },
    medium: { speed: v, impedance: eta },
    selected: modeInfo(p, p.n),
    modes,
    highestPropagatingN: N,
    numPropagating: te ? N : N + 1,
    singleModeBRange: te ? { min: v / (2 * p.f), max: v / p.f, note: 'only TE1 propagates when b is inside this range' }
                         : { min: 0, max: v / (2 * p.f), note: 'only TM0 propagates when b is below max' },
    singleModeFreqBand: te ? { min: fc1, max: 2 * fc1 } : { min: 0, max: fc1 }
  };
}

/** Instantaneous real fields at (y, z) and phase ph = omega*t. Returns {scalar, vy, vz}.
 *  TE: scalar = Ex, (vy, vz) = (Hy, Hz).   TM: scalar = Hx, (vy, vz) = (Ey, Ez). */
function fieldAt(p, n, y, z, ph) {
  const E0 = p.E0 === undefined ? 1 : p.E0;
  const { mu, ep, k } = medium(p), wr = TAU * p.f, kc = n * Math.PI / p.b;
  const prop = k > kc;
  const beta = prop ? Math.sqrt(k * k - kc * kc) : 0, alpha = prop ? 0 : Math.sqrt(kc * kc - k * k);
  const q = Math.max(prop ? beta : alpha, 1e-3 * k);
  let Cx, Sx;
  if (prop) { const f = ph - beta * z; Cx = Math.cos(f); Sx = Math.sin(f); }
  else { const A = Math.exp(-alpha * z); Cx = A * Math.cos(ph); Sx = A * Math.sin(ph); }
  const S = Math.sin(kc * y), C = Math.cos(kc * y);
  if (p.mode === 'TE') {
    return { scalar: E0 * S * Cx, vy: (q / (wr * mu)) * E0 * S * (prop ? Cx : Sx), vz: (kc / (wr * mu)) * E0 * C * Sx };
  }
  return {
    scalar: prop ? -(wr * ep / q) * E0 * C * Cx : (wr * ep / q) * E0 * C * Sx,
    vy: E0 * C * Cx,
    vz: -(kc / q) * E0 * S * (prop ? Sx : Cx)
  };
}

/** Sample the fields on a ny x nz grid over y in (0,b) and z in (0, zSpan). */
function fieldGrid(p, opt = {}) {
  validate(p);
  const ny = Math.min(opt.ny || 40, 200), nz = Math.min(opt.nz || 120, 400), ph = opt.phase || 0;
  const { k } = medium(p), kc = p.n * Math.PI / p.b, prop = k > kc;
  const beta = prop ? Math.sqrt(k * k - kc * kc) : 0, alpha = prop ? 0 : Math.sqrt(kc * kc - k * k);
  const zSpan = prop ? 2 * TAU / Math.max(beta, .05 * k) : Math.min(4 / alpha, 40 * TAU / k);
  const y = [], z = [], scalar = [], vy = [], vz = [];
  for (let j = 0; j < ny; j++) y.push(p.b * (1 - (j + .5) / ny));
  for (let i = 0; i < nz; i++) z.push(zSpan * (i + .5) / nz);
  for (let j = 0; j < ny; j++) {
    const a = [], b2 = [], c = [];
    for (let i = 0; i < nz; i++) { const f = fieldAt(p, p.n, y[j], z[i], ph); a.push(f.scalar); b2.push(f.vy); c.push(f.vz); }
    scalar.push(a); vy.push(b2); vz.push(c);
  }
  return { propagating: prop, zSpan, y, z, scalar, vy, vz,
    legend: p.mode === 'TE' ? 'scalar = Ex (+x into page); vectors = H (Hy, Hz)' : 'scalar = Hx (+x into page); vectors = E (Ey, Ez)' };
}

function parseQuery(q) {
  const num = (x, d) => (x === undefined || x === '' ? d : Number(x));
  return { f: num(q.f), b: num(q.b), er: num(q.er, 1), mr: num(q.mr, 1), n: num(q.n, 1), E0: num(q.E0, 1),
           mode: String(q.mode || 'TE').toUpperCase() };
}

module.exports = { analyze, fieldAt, fieldGrid, cutoff, validate, parseQuery, MAX_N };
