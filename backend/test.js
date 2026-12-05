'use strict';
// Run: node backend/test.js   (no dependencies)
const assert = require('assert');
const { analyze, fieldAt } = require('./physics');
const near = (a, b, tol, msg) => assert(Math.abs(a - b) <= tol * Math.abs(b), `${msg}: got ${a}, expected ~${b}`);
let n = 0; const ok = (m) => { n++; console.log('PASS', m); };

let r = analyze({ f: 12e9, b: 0.03, er: 1, mr: 1, n: 1, mode: 'TE' });
near(r.modes[0].fc, 4.997e9, 1e-3, 'air fc1'); near(r.modes[1].fc, 9.993e9, 1e-3, 'air fc2');
near(r.selected.beta, 228.66, 1e-3, 'air beta'); near(r.selected.lambdaG, 0.02748, 2e-3, 'air lambda_g');
assert.strictEqual(r.numPropagating, 2); ok('Case 1: air, TE1 at 12 GHz');

r = analyze({ f: 12e9, b: 0.02, er: 2.1, mr: 1, n: 1, mode: 'TE' });
near(r.medium.speed, 2.069e8, 1e-3, 'teflon v'); near(r.modes[0].fc, 5.172e9, 1e-3, 'teflon fc1');
assert.strictEqual(r.numPropagating, 2); ok('Case 2: Teflon');

r = analyze({ f: 3e9, b: 0.03, er: 1, mr: 1, n: 1, mode: 'TE' });
assert.strictEqual(r.selected.propagating, false); near(r.selected.alpha, 83.7, 2e-3, 'alpha');
near(r.selected.decayLength, 0.01195, 3e-3, 'decay length'); ok('Case 3: below cutoff');

r = analyze({ f: 7e9, b: 0.03, er: 1, mr: 1, n: 0, mode: 'TM' });
near(r.selected.vp, r.medium.speed, 1e-9, 'TM0 vp'); near(r.selected.vg, r.medium.speed, 1e-9, 'TM0 vg');
assert.strictEqual(r.selected.fc, 0); ok('Case 4: TM0 is TEM, no cutoff');

const a = analyze({ f: 12e9, b: 0.03, er: 1, mr: 1, n: 1, mode: 'TE' }).modes[0].fc;
near(analyze({ f: 12e9, b: 0.06, er: 1, mr: 1, n: 1, mode: 'TE' }).modes[0].fc, a / 2, 1e-12, 'b doubled'); ok('Case 5: doubling b halves fc');
near(analyze({ f: 12e9, b: 0.03, er: 4, mr: 1, n: 1, mode: 'TE' }).modes[0].fc, a / 2, 1e-12, 'er=4'); ok('Case 6: er = 4 halves fc');

for (const mode of ['TE', 'TM']) for (const nn of [mode === 'TE' ? 1 : 0, 2, 3]) {
  const p = { f: 12e9, b: 0.03, er: 1, mr: 1, n: nn, mode, E0: 1 };
  for (const z of [0, 0.01, 0.02]) for (const ph of [0, 1, 2]) {
    const bTE = fieldAt(p, nn, 0, z, ph), bTop = fieldAt(p, nn, 0.03, z, ph);
    if (mode === 'TE') { assert(Math.abs(bTE.scalar) < 1e-9 && Math.abs(bTop.scalar) < 1e-9, 'Ex on plate'); }
    else { assert(Math.abs(bTE.vz) < 1e-9 && Math.abs(bTop.vz) < 1e-9, 'Ez on plate'); }
  }
}
ok('Case 7: boundary conditions hold on both plates (TE and TM)');

// Power must flow along +z (time-averaged Poynting vector). TE: Sz = Ex*Hy. TM: Sz = -Ey*Hx.
for (const mode of ['TE', 'TM']) for (const nn of [mode === 'TE' ? 1 : 0, 1, 2]) { // propagating modes at 12 GHz
  const p = { f: 12e9, b: 0.03, er: 1, mr: 1, n: nn, mode, E0: 1 };
  let S = 0, W = 0;
  for (let t = 0; t < 64; t++) for (let i = 0; i < 64; i++) {
    const r = fieldAt(p, nn, p.b * (i + .5) / 64, 0.01, 2 * Math.PI * t / 64);
    S += mode === 'TE' ? r.scalar * r.vy : -r.vy * r.scalar;
    W += Math.abs(r.scalar * r.vy) + Math.abs(r.vy * r.scalar);
  }
  assert(S > 0 && S / W > 0.05, `${mode}${nn}: power must flow along +z (S=${S})`);
}
ok('Case 8: E x H points along +z for TE and TM (H sign check)');
// Faraday check for TE: dHz/dy - ... use finite differences on Hy, Hz vs Ex  (curl E = -mu dH/dt)
{
  const p = { f: 12e9, b: 0.03, er: 1, mr: 1, n: 2, mode: 'TE', E0: 1 }, mu = 4e-7 * Math.PI, w = 2 * Math.PI * p.f;
  const y = 0.007, z = 0.004, ph = 0.8, d = 1e-6, dph = 1e-4;
  const dExdz = (fieldAt(p, 2, y, z + d, ph).scalar - fieldAt(p, 2, y, z - d, ph).scalar) / (2 * d);
  const dExdy = (fieldAt(p, 2, y + d, z, ph).scalar - fieldAt(p, 2, y - d, z, ph).scalar) / (2 * d);
  const dHy = (fieldAt(p, 2, y, z, ph + dph).vy - fieldAt(p, 2, y, z, ph - dph).vy) / (2 * dph) * w;
  const dHz = (fieldAt(p, 2, y, z, ph + dph).vz - fieldAt(p, 2, y, z, ph - dph).vz) / (2 * dph) * w;
  near(-mu * dHy, dExdz, 1e-4, 'Faraday y'); near(-mu * dHz, -dExdy, 1e-4, 'Faraday z');
}
ok('Case 9: TE fields satisfy Faraday\'s law (curl E = -mu dH/dt)');

assert.throws(() => analyze({ f: -1, b: 0.03, er: 1, mr: 1, n: 1, mode: 'TE' })); 
assert.throws(() => analyze({ f: 1e9, b: 0.03, er: 1, mr: 1, n: 0, mode: 'TE' })); ok('Validation rejects bad input');
console.log(`\n${n} test groups passed`);
