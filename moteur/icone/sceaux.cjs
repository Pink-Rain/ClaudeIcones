require('../encre.js'); const E = globalThis.Encre;
const TAU = Math.PI * 2;
/* un anneau à la plume : il gonfle en fuseau autour de a0, s'affine ailleurs ; ouvert d'un petit écart, bouts effilés */
function fuseau(pen, cx, cy, R, o) {
  o = Object.assign({ a0: 0, wMin: .5, wMax: 3, p: 2.5, ecart: .25, tour: 1, n: 200, seed: 1, trem: .45 }, o);
  const r = E.rng(o.seed), n1 = r() * 10, pts = [], ws = [], deb = o.a0 + Math.PI + o.ecart / 2, L = TAU * o.tour - o.ecart;
  for (let i = 0; i <= o.n; i++) {
    const t = i / o.n, a = deb + L * t, rr = R * (1 + .012 * Math.sin(2 * a + n1)) + o.trem * (.6 * Math.sin(a * 5 + n1 * 2) + .4 * Math.sin(a * 9 + n1 * 3));
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    const f = Math.pow((1 + Math.cos(a - o.a0)) / 2, o.p), bout = Math.min(1, t / .06, (1 - t) / .06);
    ws.push((o.wMin + (o.wMax - o.wMin) * f) * (.25 + .75 * bout));
  }
  pen.ruban(pts, ws);
}
/* des rayons fins en éventail, d'un anneau à l'autre */
function eventail(pen, cx, cy, r1, r2, a, ouv, n, seed, w) {
  const r = E.rng(seed);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? .5 : i / (n - 1), aa = a + (t - .5) * ouv + (r() - .5) * .015, l1 = r1, l2 = r2 - r() * (r2 - r1) * .12;
    pen.ruban([[cx + Math.cos(aa) * l1, cy + Math.sin(aa) * l1], [cx + Math.cos(aa) * (l1 + l2) / 2, cy + Math.sin(aa) * (l1 + l2) / 2], [cx + Math.cos(aa) * l2, cy + Math.sin(aa) * l2]], [w * (.7 + r() * .4), w * .55, w * .2]);
  }
}
const S = {};
/* 1 · le sceau à la plume : trois anneaux en fuseau, trois éventails */
S.plume = (pen, sd) => {
  const r = E.rng(sd);
  fuseau(pen, 0, 0, 13, { a0: -2.2, wMin: 1.2, wMax: 4.2, seed: sd + 1, ecart: .35 });
  fuseau(pen, 1.2, -.8, 30, { a0: .6, wMin: .6, wMax: 4.4, seed: sd + 2, ecart: .22, p: 3 });
  fuseau(pen, -1, 1, 47, { a0: 2.6, wMin: .45, wMax: 3.6, seed: sd + 3, ecart: .18, p: 3.5 });
  eventail(pen, 0, 0, 15, 29, -2.2, .6, 6, sd + 4, .75);
  eventail(pen, 1, -.5, 32, 46, .6, .5, 8, sd + 5, .7);
  eventail(pen, -.5, .5, 49, 57, 2.6, .4, 5, sd + 6, .6);
  pen.dot(0, 0, 3.2);
};
/* 2 · le sceau de cire : une galette d'encre, les anneaux réservés en papier */
S.cire = (pen, sd) => {
  const r = E.rng(sd), P = [];
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, rr = 54 + 2.2 * Math.sin(a * 5 + 1) + 1.6 * Math.sin(a * 11 + 3) + (Math.sin(a * 2 + .5) > .93 ? 4 : 0); P.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  pen.f(E.curve ? E.curve(P, true) : '', 1);
  pen.gomme(() => {
    fuseau(pen, 0, 0, 11, { a0: -2, wMin: 1, wMax: 3.4, seed: sd + 1, ecart: .4 });
    fuseau(pen, .8, -.6, 25, { a0: .7, wMin: .5, wMax: 3.6, seed: sd + 2, ecart: .25, p: 3 });
    fuseau(pen, -.6, .6, 39, { a0: 2.7, wMin: .45, wMax: 3, seed: sd + 3, ecart: .2, p: 3.5 });
    eventail(pen, 0, 0, 13, 24, -2, .7, 5, sd + 4, 1);
    eventail(pen, .5, -.3, 27, 38, .7, .5, 6, sd + 5, .9);
    pen.s(E.handCircle(0, 0, 47.5, sd + 7, .4, 1.01), .7, .8);
  });
};
/* 3 · l'ensō : un seul anneau d'un geste, deux petits anneaux décentrés dedans */
S.enso = (pen, sd) => {
  fuseau(pen, 0, 0, 48, { a0: -.9, wMin: .8, wMax: 7.5, p: 1.6, seed: sd + 1, ecart: .5, trem: 1.1 });
  fuseau(pen, 6, 5, 20, { a0: 2.4, wMin: .5, wMax: 2.8, seed: sd + 2, ecart: .3 });
  fuseau(pen, 8, 7, 9, { a0: -1, wMin: .6, wMax: 2.2, seed: sd + 3, ecart: .5 });
  eventail(pen, 6, 5, 22, 44, 2.4, .45, 5, sd + 4, 1);
};
/* 4 · le sceau gradué : un anneau gradué comme un instrument, les anneaux du livre dedans */
S.gradue = (pen, sd) => {
  const r = E.rng(sd);
  pen.s(E.handCircle(0, 0, 54, sd + 1, .3, 1.02), 1.3, .95);
  pen.s(E.handCircle(0, 0, 48, sd + 2, .3, 1.01), .6, .8);
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, l = i % 6 === 0 ? 5.5 : 2.6; pen.ruban([[Math.cos(a) * 48.5, Math.sin(a) * 48.5], [Math.cos(a) * (48.5 + l), Math.sin(a) * (48.5 + l)]], [i % 6 === 0 ? .9 : .5, .3]); }
  fuseau(pen, 0, 0, 11, { a0: -2.2, wMin: 1, wMax: 3.4, seed: sd + 3, ecart: .35 });
  fuseau(pen, 1, -.8, 25, { a0: .6, wMin: .5, wMax: 3.6, seed: sd + 4, ecart: .22, p: 3 });
  fuseau(pen, -.8, .8, 38, { a0: 2.6, wMin: .45, wMax: 3, seed: sd + 5, ecart: .18, p: 3.5 });
  eventail(pen, .5, -.4, 27, 37, .6, .5, 6, sd + 6, .9);
  pen.dot(0, 0, 2.6);
};
/* 5 · le sceau sur l'axe : l'axe du menu le traverse, flèche en haut, cercle en pointillé comme le titre d'un livre */
S.axe = (pen, sd) => {
  pen.s(E.handLine(0, 60, 0, -50, sd + 9, { amp: .2, bow: .3, over: 0 }), .8, .95);
  pen.f('M0 -60 L-3.2 -49 L3.2 -49 Z', 1);
  pen.s(E.curve(Array.from({ length: 121 }, (_, i) => [Math.cos(i / 120 * TAU) * 52, Math.sin(i / 120 * TAU) * 52]), true), .9, .85, '0.2 3.2');
  pen.gomme(() => pen.dot(0, 0, 40));
  fuseau(pen, 0, 0, 11, { a0: -2.2, wMin: 1.1, wMax: 3.6, seed: sd + 1, ecart: .35 });
  fuseau(pen, 1, -.6, 24, { a0: .6, wMin: .5, wMax: 3.8, seed: sd + 2, ecart: .22, p: 3 });
  fuseau(pen, -.6, .6, 37, { a0: 2.6, wMin: .45, wMax: 3.2, seed: sd + 3, ecart: .18, p: 3.2 });
  eventail(pen, 0, 0, 13, 23, -2.2, .6, 5, sd + 4, .7);
  eventail(pen, .6, -.4, 26, 36, .6, .45, 6, sd + 5, .65);
  [[0, 52], [0, -40]].forEach(([x, y]) => { pen.gomme(() => pen.dot(x, y, 3)); pen.s(E.handCircle(x, y, 3, sd + 8, .1, 1.02), .8, 1); });
  pen.dot(0, 0, 2.4);
};
/* 6 · la dentelle : cinq anneaux fins, un peu décentrés, des éventails de cheveux entre chacun */
S.dentelle = (pen, sd) => {
  const r = E.rng(sd), R = [9, 19, 29, 39, 50];
  R.forEach((rr, k) => {
    const a0 = -2.4 + k * 1.37, dx = (r() - .5) * 2.2, dy = (r() - .5) * 2.2;
    fuseau(pen, dx, dy, rr, { a0, wMin: .35, wMax: k === 4 ? 2.6 : 1.9, p: 3, seed: sd + 10 + k, ecart: .15 + r() * .2, trem: .3 });
    if (k < 4) eventail(pen, dx, dy, rr + 1.4, R[k + 1] - 1, a0, .5 - k * .05, 5 + k, sd + 20 + k, .55);
  });
  pen.dot(0, 0, 2.2);
};
/* — les mélanges sceau + post-it — */
function postit(pen, cx, cy, s, ang, sd, o) {
  o = o || {}; const c = Math.cos(ang), si = Math.sin(ang), T = (u, v) => [cx + u * c - v * si, cy + u * si + v * c], h = s / 2, k = o.corne || 0;
  const Q = k ? [T(-h, -h), T(h, -h), T(h, h - k), T(h - k, h), T(-h, h)] : [T(-h, -h), T(h, -h), T(h, h), T(-h, h)];
  pen.reserve(Q);
  pen.trait(Q, { style: 'fin', closed: true, sharp: true, seed: sd, epaisseur: o.ep || 1.1 });
  if (k) pen.trait([T(h - k, h), T(h - k * .25, h - k * .3), T(h, h - k)], { style: 'fin', seed: sd + 1, epaisseur: (o.ep || 1.1) * .8 });
  return T;
}
const ecrire = (pen, T, x0, y0, ls, sd, w) => ls.forEach((l, i) => { const a = T(x0, y0 + i * 9), b = T(x0 + l, y0 + i * 9 + .4); pen.s(E.handLine(a[0], a[1], b[0], b[1], sd + i, { amp: .35, bow: .4, over: 0 }), w || 1.2, .9); });
const cireEn = (pen, x, y, k, sd) => pen.at('translate(' + x + ' ' + y + ') scale(' + k + ')', () => S.cire(pen, sd));
/* A · le cachet : un post-it fermé d'un cachet de cire, comme une lettre */
S.cachet = (pen, sd) => {
  const T = postit(pen, -4, -4, 88, -.1, sd + 1, { corne: 0, ep: 1.3 });
  ecrire(pen, T, -32, -28, [46, 58, 38, 50], sd + 5, 1.3);
  cireEn(pen, 26, 26, .5, sd + 7);
};
/* B · le cœur : les anneaux du sceau, un petit post-it au centre */
S.coeur = (pen, sd) => {
  fuseau(pen, 0, 0, 24, { a0: -2.2, wMin: .8, wMax: 3.6, seed: sd + 1, ecart: .3 });
  fuseau(pen, 1, -.8, 37, { a0: .6, wMin: .5, wMax: 3.8, seed: sd + 2, ecart: .22, p: 3 });
  fuseau(pen, -.8, .8, 50, { a0: 2.6, wMin: .45, wMax: 3.4, seed: sd + 3, ecart: .18, p: 3.2 });
  eventail(pen, 0, 0, 26, 36, -2.2, .55, 6, sd + 4, .7);
  eventail(pen, .6, -.4, 39, 49, .6, .45, 7, sd + 5, .65);
  const T = postit(pen, 0, 0, 22, .14, sd + 6, { ep: 1.2, corne: 4 });
  ecrire(pen, T, -6.5, -4.5, [11, 8], sd + 8, .9);
};
/* C · la rosace : des post-it posés en rond, qui se chevauchent comme des pétales, les anneaux au milieu */
S.rosace = (pen, sd) => {
  const n = 9;
  for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2; postit(pen, Math.cos(a) * 36, Math.sin(a) * 36, 22, a + .25, sd + 10 + i, { ep: 1, corne: i === 0 ? 5 : 0 }); }
  pen.gomme(() => pen.dot(0, 0, 22));
  fuseau(pen, 0, 0, 8, { a0: -2.2, wMin: .9, wMax: 3, seed: sd + 1, ecart: .35 });
  fuseau(pen, .6, -.5, 18, { a0: .6, wMin: .5, wMax: 3.2, seed: sd + 2, ecart: .22, p: 3 });
  eventail(pen, 0, 0, 10, 17, -2.2, .6, 5, sd + 4, .6);
  pen.dot(0, 0, 1.8);
};
/* D · le coup de tampon : le sceau tamponné sur un post-it, un peu de travers, un peu usé */
S.tamponne = (pen, sd) => {
  postit(pen, 0, 0, 92, .07, sd + 1, { ep: 1.3, corne: 10 });
  pen.at('translate(4 3) rotate(-11) scale(.72)', () => {
    pen.s(E.handCircle(0, 0, 52, sd + 2, .4, 1.02), 1.6, .9);
    pen.s(E.handCircle(0, 0, 47, sd + 3, .3, 1.01), .6, .8);
    fuseau(pen, 0, 0, 11, { a0: -2.2, wMin: 1.1, wMax: 3.6, seed: sd + 4, ecart: .35 });
    fuseau(pen, 1, -.6, 24, { a0: .6, wMin: .5, wMax: 3.8, seed: sd + 5, ecart: .22, p: 3 });
    fuseau(pen, -.6, .6, 37, { a0: 2.6, wMin: .45, wMax: 3.2, seed: sd + 6, ecart: .18, p: 3.2 });
    eventail(pen, .6, -.4, 26, 36, .6, .45, 6, sd + 7, .65);
    pen.dot(0, 0, 2.4);
    const r = E.rng(sd + 9);
    pen.gomme(() => { for (let i = 0; i < 260; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 54, x = Math.cos(a) * d, y = Math.sin(a) * d; if (r() < .3 + .5 * Math.max(0, Math.cos(a - .8))) pen.dot(x, y, .4 + 1.1 * r() * r()); } });
  });
};
/* — les sceaux riches : le vrai sceau d'un livre (anneaux en fuseau, traits de post-it, voile qui ondule), mis en scène — */
const CANDS = i => ({ seed: 100 + i, chapitres: 4 + (i % 4), pages: 3 + (i % 3), profondeur: 1 + (i % 3), postits: 10 + (i % 5) * 2, faisceau: i % 2 ? 'fils' : 'voile' });
function vraiSceau(pen, i, rayon, o) {
  o = o || {}; const c = Object.assign(CANDS(i), o), L = E.livreExemple(c), R = E.sceauRayon(L, { r0: 12 }), k = rayon / R;
  pen.at('translate(' + (o.x || 0) + ' ' + (o.y || 0) + ') scale(' + k.toFixed(4) + ')', () => E.sceauLivre(pen, L, { seed: c.seed, r0: 12, faisceau: c.faisceau }));
}
S.r_voile = (pen) => vraiSceau(pen, 4, 54);
S.r_gradue = (pen, sd) => {
  pen.s(E.handCircle(0, 0, 57, sd + 1, .3, 1.02), 1.2, .95);
  pen.s(E.handCircle(0, 0, 52.5, sd + 2, .3, 1.01), .5, .8);
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, l = i % 5 === 0 ? 4 : 2; pen.ruban([[Math.cos(a) * 53, Math.sin(a) * 53], [Math.cos(a) * (53 + l), Math.sin(a) * (53 + l)]], [i % 5 === 0 ? .8 : .45, .3]); }
  vraiSceau(pen, 14, 49);
};
S.r_axe = (pen, sd) => {
  pen.s(E.handLine(0, 63, 0, -54, sd + 9, { amp: .2, bow: .3, over: 0 }), .8, .95);
  pen.f('M0 -63 L-3 -53 L3 -53 Z', 1);
  pen.s(E.curve(Array.from({ length: 121 }, (_, i) => [Math.cos(i / 120 * TAU) * 56, Math.sin(i / 120 * TAU) * 56]), true), .9, .85, '0.2 3');
  pen.gomme(() => pen.dot(0, 0, 50));
  vraiSceau(pen, 17, 48);
};
S.r_cire = (pen, sd) => {
  const P = [];
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, rr = 58 + 2.2 * Math.sin(a * 5 + 1) + 1.6 * Math.sin(a * 11 + 3) + (Math.sin(a * 2 + .5) > .93 ? 4 : 0); P.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  pen.f(E.curve(P, true), 1);
  pen.gomme(() => { pen.s(E.handCircle(0, 0, 51, sd + 7, .4, 1.01), .7, .8); vraiSceau(pen, 6, 46); });
};
S.r_dense = (pen) => vraiSceau(pen, 2, 56);
S.r_coeur = (pen) => vraiSceau(pen, 8, 54);
/* — mélanges sceau + post-it, deuxième essai — */
/* E · la spirale : des post-it posés les uns sur les autres, chacun tourné un peu plus, qui dessinent les anneaux */
S.spirale = (pen, sd) => {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), sz = 96 - t * 58, a = t * .95 - .08, c = Math.cos(a), si = Math.sin(a), h = sz / 2;
    const Q = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => [u * c - v * si, u * si + v * c]);
    pen.reserve(Q);
    Q.forEach((p, j) => { const q = Q[(j + 1) % 4]; pen.s(E.handLine(p[0], p[1], q[0], q[1], sd + i * 7 + j, { amp: .3, bow: .5, over: .8 }), 1.3 - t * .4, .95); });
  }
  pen.gomme(() => pen.dot(0, 0, 19));
  vraiSceau(pen, 2, 18);
};
/* F · l'écriture en anneaux : un post-it dont les lignes d'écriture s'enroulent en sceau */
S.ecriture = (pen, sd) => {
  const T = postit(pen, 0, 0, 96, -.06, sd + 1, { ep: 1.3, corne: 11 }), r = E.rng(sd + 2);
  for (let k = 0; k < 5; k++) {
    const R = 8 + k * 7.5; let a = r() * TAU;
    const fin = a + TAU * (.85 + r() * .1);
    while (a < fin) { const l = (.25 + r() * .5) * (14 / R) * 1.4; const pts = []; for (let j = 0; j <= 8; j++) { const aa = a + l * j / 8; pts.push([Math.cos(aa) * (R + Math.sin(aa * 9) * .3), Math.sin(aa) * (R + Math.sin(aa * 9) * .3)]); } pen.s(E.curve(pts, false), .9 + r() * .5, .9); a += l + (.06 + r() * .12) * (14 / R); }
  }
  fuseau(pen, 0, 0, 4.5, { a0: -2, wMin: .8, wMax: 2.4, seed: sd + 9, ecart: .4 });
  pen.dot(0, 0, 1.6);
  [[9, 14, -2.3], [16.5, 22, .4], [24, 29.5, 2.5], [31.5, 37, -.9]].forEach(([a1, a2, a], k) => eventail(pen, 0, 0, a1, a2, a, .5, 6 + k, sd + 20 + k, .5));
  /* les ondes : des fils fins qui suivent les anneaux en ondulant, comme les sous-chapitres */
  [[12, -1.6], [19.5, 1.2], [27, 2.9], [34.5, -.4], [41, 1.9]].forEach(([R0, a0], k) => { for (let f = 0; f < 4; f++) { const pts = []; for (let j = 0; j <= 40; j++) { const t = j / 40, aa = a0 + (t - .5) * 2.2, rr = R0 + (f - 1.5) * .9 + Math.sin(t * 14 + f * 1.3 + k) * (.9 + f * .25); pts.push([Math.cos(aa) * rr, Math.sin(aa) * rr]); } pen.s(E.curve(pts, false), .3, .45); } });
};
/* G · le coin qui se soulève : un post-it plein, dont le coin relevé montre le sceau dessous */
S.coin = (pen, sd) => {
  vraiSceau(pen, 14, 34, { x: 24, y: 24 });
  const h = 48, k = 62, T = (u, v) => [u, v];
  const Q = [[-h, -h], [h, -h], [h, h - k], [h - k, h], [-h, h]];
  pen.reserve(Q); pen.trait(Q, { style: 'fin', closed: true, sharp: true, seed: sd + 1, epaisseur: 1.3 });
  ecrire(pen, T, -36, -32, [56, 64, 44, 30], sd + 5, 1.3);
  const F = [[h - k, h], [h, h - k], [h - k + 4, h - k + 4]];
  pen.reserve(F); pen.hachures(F, { angle: -.78, gap: 1.7, w: .4, op: .5, seed: sd + 6 }); pen.trait(F, { style: 'fin', closed: true, sharp: true, seed: sd + 7, epaisseur: 1.1 });
};
/* H · l'épingle-sceau : un post-it épinglé par une épingle dont la tête est un sceau */
S.epingle = (pen, sd) => {
  const T = postit(pen, -6, 8, 84, .1, sd + 1, { ep: 1.3, corne: 9 });
  ecrire(pen, T, -30, -8, [50, 58, 36, 46], sd + 5, 1.3);
  pen.gomme(() => pen.dot(4, -27, 25));
  vraiSceau(pen, 8, 23, { x: 4, y: -27 });
  pen.ruban([[16, -8], [22, 2], [27, 10]], [1.8, 1.1, .2]);
};
/* la version des toutes petites tailles (32 px et moins) : l'anneau gradué réduit à ses grands repères, trois anneaux pleins */
S.r_gradue_petit = (pen, sd) => {
  pen.s(E.handCircle(0, 0, 56, sd + 1, .2, 1.01), 5, 1);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pen.ruban([[Math.cos(a) * 44, Math.sin(a) * 44], [Math.cos(a) * 52, Math.sin(a) * 52]], [3.2, 2.4]); }
  fuseau(pen, 0, 0, 33, { a0: 2.6, wMin: 3, wMax: 7, seed: sd + 5, ecart: .2, p: 2, trem: .2 });
  fuseau(pen, 1, -1, 18, { a0: .6, wMin: 3.4, wMax: 6.5, seed: sd + 4, ecart: .3, p: 2, trem: .2 });
  pen.dot(0, 0, 6);
};
module.exports = { S, E };
