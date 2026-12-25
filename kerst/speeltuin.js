// Speeltuin: tijdens de pauze loopt iedereen vrij rond in de sneeuw. Berg op, glijbaan af, trampoline, ijs en sneeuwballen.
// Geen punten en geen klok: alles gebeurt hier op de laptop, de telefoons sturen alleen richting en knoppen.
export function maakSpeeltuin({ T, S, spat, spelers, vlok, doe, buiten, grond, bos, vlokken, mesh, mat, groep, weg, vrij, klem, lerp, rnd }) {
  const TOP = 4, G = 15, BAAN = .88, Z0 = -4.7, Z1 = 2.7, glad = (t) => { const k = klem(t); return k * k * (3 - 2 * k); }, v = new T.Vector3();
  const geluid = (k, s) => { try { s ? Geluid.sfx(k) : Geluid.speel(k); } catch { /* geluid is extra */ } };
  // ── De vorm van het land ──
  const BANEN = [
    { k: '#e0304a', l: '#ff8a98', x: () => -3.9, extra: () => 0 },
    { k: '#f0a81c', l: '#ffe08a', x: () => 0, extra: (z) => .3 * Math.sin((z + 3.6) * 3.3) * klem((z + 3.6) / .8) * klem((.9 - z) / .8) + .6 * glad((z - 1.5) / 1.1) },
    { k: '#2f7fe0', l: '#9fd8ff', x: (z) => 4 + 1.05 * Math.sin((z + 4.7) * 1.15), extra: () => 0 },
  ];
  const baanH = (b, z) => .18 + TOP * (1 - glad((z - Z0) / 6.2)) + b.extra(z), baanBij = (x, z) => (z > Z0 && z < Z1 ? BANEN.find((b) => Math.abs(x - b.x(z)) < BAAN) : null);
  const land = (x, z) => { const a = Math.abs(x); return .1 + TOP * (1 - glad((z + 4.6) / 5.8)) * (1 - glad((a - 5.7) / 4.8)); };
  const TRAMP = { x: -7, z: 3.3, r: 1.3, h: .62 }, IJS = { x: 6.3, z: 3.9, a: 2.9, b: 1.6 }, VUUR = { x: -10.1, z: .9 }, PAAL = [{ x: VUUR.x, z: VUUR.z, r: 1 }];
  const opIjs = (x, z) => ((x - IJS.x) / IJS.a) ** 2 + ((z - IJS.z) / IJS.b) ** 2 < 1, opTramp = (x, z) => Math.hypot(x - TRAMP.x, z - TRAMP.z) < TRAMP.r;
  const bodem = (x, z) => { const b = baanBij(x, z); return b ? baanH(b, z) : opTramp(x, z) ? TRAMP.h : land(x, z); };

  return (_ids, _f) => {
    buiten(true, 1.7); const g = new T.Group(); S.add(g); const n = Math.max(1, spelers.size), maat = n > 8 ? .56 : n > 4 ? .64 : .74;
    // de grond, met een kuil onder elke glijbaan
    const ver = grond(120, 60, 13, 6.5); ver.material.color.set('#aab9e2'); ver.position.set(0, .04, -14); g.add(ver);
    const vl = grond(46, 24, 5, 2.6); { vl.rotation.x = 0; vl.geometry.dispose(); const p = new T.PlaneGeometry(46, 24, 140, 76).rotateX(-Math.PI / 2).translate(0, 0, -2), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); let y = land(x, z) + .035 * Math.sin(x * 2.1 + z) * Math.sin(z * 1.7); for (const b of BANEN) if (z > Z0 - .2 && z < Z1 + .1) y -= .42 * (1 - glad((Math.abs(x - b.x(z)) - .75) / .55)) * klem((y - .1) * 3); a.setY(i, y); } p.computeVertexNormals(); vl.geometry = p; vl.material.color.set('#b3c1e6'); vl.castShadow = true; } g.add(vl);
    // glijbanen
    for (const b of BANEN) {
      const p = [], k = [], ix = [], N = 74, M = 6, kl = new T.Color(), O = [[], []]; for (let i = 0; i <= N; i++) { const z = lerp(Z0, Z1, i / N), y = baanH(b, z), cx = b.x(z); for (let j = 0; j <= M; j++) { const d = (j / M * 2 - 1); p.push(cx + d * BAAN, y + .2 * d ** 4, z); kl.set(Math.floor(i / 5) % 2 ? b.l : b.k); k.push(kl.r, kl.g, kl.b); if (i < N && j < M) { const q = i * (M + 1) + j; ix.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); } } if (i % 3 === 0 || i === N) for (const s of [0, 1]) O[s].push(new T.Vector3(cx + (s ? BAAN : -BAAN), y + .22, z)); }
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(p, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(k, 3)); ge.setIndex(ix); ge.computeVertexNormals(); const o = new T.Mesh(ge, new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: T.DoubleSide, envMapIntensity: .8 })); o.receiveShadow = true; g.add(o);
      for (const L of O) g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(L), 90, .1, 8), mat('#dfe7fb', { roughness: .5 })));
      const px = b.x(Z0), py = baanH(b, Z0), pr = mat('#7a4526'); g.add(mesh(new T.CylinderGeometry(.09, .11, 2.2, 8), pr, px - 1.05, py + 1.05, Z0 - .1), mesh(new T.CylinderGeometry(.09, .11, 2.2, 8), pr, px + 1.05, py + 1.05, Z0 - .1), mesh(new T.BoxGeometry(2.6, .42, .14), mat(b.k, { emissive: b.k, emissiveIntensity: .25 }), px, py + 2.15, Z0 - .1)); for (const s of [-1, 1]) g.add(mesh(new T.SphereGeometry(.15, 12, 10), new T.MeshBasicMaterial({ color: '#ffe3a0', fog: false }), px + s * 1.05, py + 2.42, Z0 - .1));
    }
    // trappen aan de zijkanten: hier loop je omhoog
    for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const x = s * (5.9 + i * .36); g.add(mesh(new T.BoxGeometry(.3, .13, 1.5), mat(i % 2 ? '#9a5f36' : '#84502c'), x, land(x, -5.5) + .05, -5.5)); }
    // trampoline, ijs, kampvuur
    const doek = mesh(new T.CylinderGeometry(TRAMP.r - .12, TRAMP.r - .12, .08, 28), mat('#5b3fb8', { roughness: .5 }), TRAMP.x, TRAMP.h - .04, TRAMP.z); g.add(doek, mesh(new T.TorusGeometry(TRAMP.r, .13, 10, 34).rotateX(Math.PI / 2), mat('#ffc42e'), TRAMP.x, TRAMP.h - .02, TRAMP.z)); for (let i = 0; i < 6; i++) g.add(mesh(new T.CylinderGeometry(.07, .07, TRAMP.h, 6), mat('#d8dff2'), TRAMP.x + Math.cos(i * 1.047) * TRAMP.r, TRAMP.h / 2, TRAMP.z + Math.sin(i * 1.047) * TRAMP.r));
    const ijs = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#5a93d6', roughness: .75, metalness: 0, envMapIntensity: .8 })); ijs.scale.set(IJS.a, 1, IJS.b); ijs.position.set(IJS.x, .16, IJS.z); ijs.receiveShadow = true; g.add(ijs); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; g.add(mesh(new T.SphereGeometry(rnd(.2, .34), 10, 8).scale(1.3, .55, 1), mat('#b9c7ea', { roughness: 1 }), IJS.x + Math.cos(a) * (IJS.a + .1), .12, IJS.z + Math.sin(a) * (IJS.b + .1))); }
    const vlam = []; for (let i = 0; i < 5; i++) { const o = mesh(new T.CylinderGeometry(.1, .12, 1.1, 7).rotateZ(Math.PI / 2 - .3), mat('#5a3519'), VUUR.x, .25, VUUR.z); o.rotation.y = i * 1.257; g.add(o); } for (let i = 0; i < 4; i++) { const o = new T.Mesh(new T.ConeGeometry(.34 - i * .06, .9 - i * .1, 9), new T.MeshBasicMaterial({ color: ['#ff6a1f', '#ff9a2a', '#ffc24a', '#fff0a8'][i], transparent: true, opacity: .85, fog: false })); o.position.set(VUUR.x + rnd(-.12, .12), .62, VUUR.z + i * .05); g.add(o); vlam.push(o); } const gloed = new T.PointLight('#ff9a3c', 14, 9, 1.7); gloed.position.set(VUUR.x + .3, 1.3, VUUR.z + .6); g.add(gloed);
    vlok.vrij = 1; vlok.sprong = null; vlok.schaal = 1.15; vlok.g.position.set(VUUR.x - .3, .1, VUUR.z - 2.1); vlok.kijk = .55;
    g.add(bos(34, (i) => { const s = i % 2 ? -1 : 1, x = s * rnd(11.8, 21); return { x, y: 0, z: rnd(-12, 4) }; }, [1, 2]).o, bos(15, (i) => { const x = -9.5 + i * 1.36; return { x, y: land(x, -9) - .1, z: rnd(-10.6, -8.4) }; }, [.8, 1.35]).o);
    { const kop = ['#ff5a6e', '#ffd34a', '#5ad0ff', '#9dff9a'], P = [[-8.6, 3.6], [-3.9, 6.6], [0, 6.6], [4, 6.6], [8.6, 3.6]]; for (let a = 0; a < P.length - 1; a++) for (let i = 0; i < 9; i++) { const k = i / 9; g.add(mesh(new T.SphereGeometry(.12, 8, 6), new T.MeshBasicMaterial({ color: kop[(i + a) % 4], fog: false }), lerp(P[a][0], P[a + 1][0], k), lerp(P[a][1], P[a + 1][1], k) - .6 * Math.sin(k * Math.PI), Z0 - .3)); } }
    const sn = vlokken(340, [[-14, 14], [0, 13], [-9, 10]]); S.add(sn.o);
    // de reuzensneeuwbal
    const R = .85, bal = grond(1, 1, 2, 1); bal.geometry.dispose(); bal.geometry = new T.SphereGeometry(R, 26, 18); bal.rotation.x = 0; bal.castShadow = true; bal.material.color.set('#dbe4fa'); g.add(bal); const B = { x: 1.6, z: 4.9, vx: 0, vz: 0, y: 0 }, as = new T.Vector3(), dq = new T.Quaternion();
    // ── Spelers ──
    const X = new Map(); let t = 0, plek = 0, stil = 0; const worp = [], balGeo = new T.SphereGeometry(.17, 10, 8), balMat = mat('#eef3ff', { roughness: 1 });
    const erbij = (id, s) => { vrij(s, maat, 0); s.tuin = 1; const i = plek++, x = ((i % 6) - 2.5) * 1.5, q = { x, z: 4.2 + (i % 2) * .9, y: .1, vx: 0, vy: 0, vz: 0, ix: 0, iz: 0, op: 1, uit: 0, laatst: -5, koel: 0, ai: null }; s.g.position.set(q.x, q.y, q.z); doe(s, 'groet'); X.set(id, q); return q; };
    // Wie zijn telefoon weglegt, speelt vanzelf: trap op, glijbaan af.
    const denk = (q, dt) => { const a = q.ai ||= { i: 0, L: null, t: 0 }; if (!a.L || a.i >= a.L.length || a.t > 9) { const k = Math.floor(rnd(0, 3)), s = k === 1 ? (Math.random() < .5 ? -1 : 1) : k ? 1 : -1; a.L = Math.random() < .25 ? [[TRAMP.x, TRAMP.z]] : [[s * 10.2, -4.2], [s * 9.9, -5.5], [s * 5.6, -5.8], [BANEN[k].x(Z0), -5.7], [BANEN[k].x(Z0), -4.2]]; a.i = 0; a.t = 0; } a.t += dt; const [x, z] = a.L[a.i], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (d < .4) { a.i++; a.t = 0; return [0, 0]; } return [dx / d * .78, dz / d * .78]; };
    const stap1 = (id, s, q, dt) => {
      let ix = q.ix, iz = q.iz; if (t - q.laatst > 11) { if (!q.baan) [ix, iz] = denk(q, dt); } else q.ai = null; q.koel -= dt; q.uit -= dt; if (q.neer > 0) { q.neer -= dt; ix = iz = 0; }
      const b = q.op ? baanBij(q.x, q.z) : q.baan && baanBij(q.x, q.z), y0 = bodem(q.x, q.z), e = .12;
      if (b) { const cx = b.x(q.z), dx = (b.x(q.z + e) - b.x(q.z - e)) / (2 * e), hel = (baanH({ ...b, extra: () => 0 }, q.z + e) - baanH({ ...b, extra: () => 0 }, q.z - e)) / (2 * e); if (q.op) { q.vx += (45 * (cx - q.x) + 9 * (dx * q.vz - q.vx) + ix * 7) * dt; q.vz = Math.min(8.6, Math.max(1.7, q.vz + (-hel * 9 + 1.5) * dt)); } q.uit = 1; if (!q.baan) { doe(s, 'glij'); if (t - stil > .5) { stil = t; geluid('binnen'); } } }
      else if (q.op) { const lx = (land(q.x + e, q.z) - land(q.x - e, q.z)) / (2 * e), lz = (land(q.x, q.z + e) - land(q.x, q.z - e)) / (2 * e), op = Math.max(0, ix * lx + iz * lz), v0 = 5.5 / (1 + op * .75), grip = q.uit > 0 ? 2.3 : opIjs(q.x, q.z) ? 1.5 : 10, k = Math.min(1, dt * grip); q.vx += (ix * v0 - q.vx) * k; q.vz += (iz * v0 - q.vz) * k; }
      else { q.vx += (ix * 4 - q.vx) * dt * 1.4; q.vz += (iz * 4 - q.vz) * dt * .8; }
      if (q.baan && !b) { if (s.doe === 'glij') doe(s, Math.random() < .45 && q.op ? 'juich' : 'rust'); } q.baan = b || null;
      q.x += q.vx * dt; q.z += q.vz * dt; if (Math.abs(q.x) > 10.9) { q.x = klem(q.x, -10.9, 10.9); q.vx *= -.3; } if (q.z > 6.3 || q.z < -7.4) { q.z = klem(q.z, -7.4, 6.3); q.vz *= -.3; }
      for (const p of PAAL) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || .01; if (d < p.r + .4) { q.x = p.x + dx / d * (p.r + .4); q.z = p.z + dz / d * (p.r + .4); } }
      const y1 = bodem(q.x, q.z); if (q.op) { const vy = klem((y1 - y0) / dt, -9, 9), plat = q.y + (q.vyO ?? 0) * dt - G * dt * dt; if (b && plat > y1 + .05 && (q.vyO ?? 0) > .6) { q.op = 0; q.vy = q.vyO; } else if (y1 < q.y - .7) { q.op = 0; q.vy = 0; } else { q.y = y1; q.vyO = lerp(q.vyO ?? 0, vy, .5); } if (opTramp(q.x, q.z)) { q.op = 0; q.vy = 8.4; q.y = TRAMP.h; } }
      if (!q.op) { q.vy -= G * dt; q.y += q.vy * dt; if (q.y <= y1 && q.vy <= 0) { q.y = y1; if (opTramp(q.x, q.z)) { q.vy = 8.4; doek.position.y = TRAMP.h - .22; if (t - stil > .3) { stil = t; geluid('tok'); } if (Math.random() < .3) doe(s, 'rondje'); } else { const klap = q.vy; q.op = 1; q.vy = 0; q.vyO = 0; if (klap < -5) spat(v.set(q.x, q.y + .15, q.z), '#dfe8ff', 16, 1.8, .5, -4); } } }
    };
    const stap = (dt) => {
      t += dt; sn.stap(dt, .35, -1.1, 0); doek.position.y += (TRAMP.h - .04 - doek.position.y) * Math.min(1, dt * 9); vlam.forEach((o, i) => { o.scale.set(1 + .12 * Math.sin(t * 9 + i), 1 + .22 * Math.sin(t * 11 + i * 2), 1); }); gloed.intensity = 14 + 3 * Math.sin(t * 12) + 2 * Math.sin(t * 7.3); if (Math.random() < dt * 6) spat(v.set(VUUR.x, 1, VUUR.z), ['#ffb24a', '#ff7a2a'], 1, .8, 1, 1);
      for (const id of [...X.keys()]) if (!spelers.has(id)) X.delete(id); const L = []; for (const [id, s] of spelers) { const q = X.get(id) || erbij(id, s); if (!s.vrij) vrij(s, maat, s.kijk); L.push([id, s, q]); }
      for (const [id, s, q] of L) for (let i = 0; i < 2; i++) stap1(id, s, q, dt / 2);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i][2], b = L[j][2], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, m = 1.05 * maat; if (d < m && Math.abs(a.y - b.y) < 1) { const k = (m - d) * .5 * Math.min(1, dt * 14), ux = dx / d || 1, uz = dz / d; if (!a.baan) { a.x -= ux * k; a.z -= uz * k; } if (!b.baan) { b.x += ux * k; b.z += uz * k; } } }
      // reuzenbal: duwen, rollen, van de helling af
      { const e = .15; B.vx -= (land(B.x + e, B.z) - land(B.x - e, B.z)) / (2 * e) * 7 * dt; B.vz -= (land(B.x, B.z + e) - land(B.x, B.z - e)) / (2 * e) * 7 * dt; const w = Math.max(0, 1 - dt * (opIjs(B.x, B.z) ? .25 : .8)); B.vx *= w; B.vz *= w; for (const [, , q] of L) { const dx = B.x - q.x, dz = B.z - q.z, d = Math.hypot(dx, dz) || .01, m = R + .42; if (d < m && Math.abs(q.y - land(B.x, B.z)) < 1.3) { const ux = dx / d, uz = dz / d, sp = Math.max(1.2, q.vx * ux + q.vz * uz) * 1.15, nu = B.vx * ux + B.vz * uz; if (nu < sp) { B.vx += ux * (sp - nu); B.vz += uz * (sp - nu); } q.x -= ux * (m - d) * .6; q.z -= uz * (m - d) * .6; } }
        const ox = B.x, oz = B.z; B.x += B.vx * dt; B.z += B.vz * dt; if (Math.abs(B.x) > 10.2) { B.x = klem(B.x, -10.2, 10.2); B.vx *= -.6; } if (B.z > 5.9 || B.z < -6.8) { B.z = klem(B.z, -6.8, 5.9); B.vz *= -.6; } const dx = B.x - ox, dz = B.z - oz, d = Math.hypot(dx, dz); if (d > 1e-5) { as.set(dz / d, 0, -dx / d); bal.quaternion.premultiply(dq.setFromAxisAngle(as, d / R)); } bal.position.set(B.x, land(B.x, B.z) + R - .05, B.z); }
      for (const [, s, q] of L) { const sp = Math.hypot(q.vx, q.vz), loopt = q.op && !q.baan && q.uit <= 0 && sp > .6 && !opIjs(q.x, q.z); s.g.position.set(q.x, q.y, q.z); if (sp > .45) s.kijk = Math.atan2(q.vx, q.vz); else if (t - q.laatst > 2) s.kijk = 0; s.hup = loopt ? .15 * Math.abs(Math.sin(t * 12 + q.x)) : 0; s.hel = loopt ? .08 * Math.sin(t * 12 + q.z) : 0; if ((q.baan || q.uit > .3) && q.op && Math.random() < dt * 22) spat(v.set(q.x + rnd(-.3, .3), q.y + .1, q.z - .3), '#eaf1ff', 1, 1.1, .5, -2); }
      for (let i = worp.length - 1; i >= 0; i--) { const w = worp[i]; w.t += dt; const k = w.t / w.d, d = w.naar && X.get(w.naar); if (d && k < .8) w.b.set(d.x, d.y + 1, d.z); v.lerpVectors(w.a, w.b, Math.min(1, k)); w.o.position.set(v.x, v.y + Math.sin(Math.min(1, k) * Math.PI) * w.h, v.z); if (k >= 1) { spat(w.b, '#f4f8ff', 26, 2.4, .5, -5); const s = d && spelers.get(w.naar); if (s && Math.hypot(d.x - w.b.x, d.z - w.b.z) < 1.1) { doe(s, 'geraakt'); d.neer = .5; geluid('plof', 1); } g.remove(w.o); worp.splice(i, 1); } }
    };
    return {
      zet(id, d) { const q = X.get(id); if (!q) return; q.ix = d.x; q.iz = d.y; const l = Math.hypot(q.ix, q.iz); if (l > 1) { q.ix /= l; q.iz /= l; } if (l > .05) q.laatst = t; },
      ev(id, e) {
        const s = spelers.get(id), q = X.get(id); if (!s || !q || q.neer > 0) return; q.laatst = t;
        if (e === 'spring' && q.op) { q.op = 0; q.vy = 5.6; q.y += .02; if (q.baan) { q.baan = null; } spat(v.set(q.x, q.y + .1, q.z), '#e6eeff', 10, 1.3, .4, -4); }
        if (e === 'gooi' && q.koel <= 0) { q.koel = .5; const kx = Math.sin(s.kijk), kz = Math.cos(s.kijk); let naar = null, best = 99; for (const [o, p] of X) { if (o === id) continue; const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d > 10 || d < .3) continue; const c = (dx * kx + dz * kz) / d, w = d * (1.6 - c); if (c > -.1 && w < best) { best = w; naar = o; } } const o = mesh(balGeo, balMat), a = new T.Vector3(q.x, q.y + 1.2 * maat, q.z), p = naar && X.get(naar), b = p ? new T.Vector3(p.x, p.y + 1, p.z) : new T.Vector3(klem(q.x + kx * 6, -12, 12), 0, q.z + kz * 6); if (!p) b.y = land(b.x, b.z); else s.kijk = Math.atan2(p.x - q.x, p.z - q.z); g.add(o); worp.push({ o, a, b, naar, t: 0, d: Math.max(.28, a.distanceTo(b) / 12), h: .5 + a.distanceTo(b) * .12 }); doe(s, 'tover'); }
      },
      stap, weg() { for (const s of spelers.values()) { s.tuin = 0; if (s.doe === 'glij') doe(s, 'rust'); } weg(g); weg(sn.o); }, X, B,
    };
  };
}
