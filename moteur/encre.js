/* Note Book — l'encre. Fabrique des tracés à la main sous forme de calques SVG (chemin + style).
   Chaque élément a un numéro de tirage : son trait est unique et toujours le même.
   v1 : la base de l'artéfact Note Book (post-it, sceaux, icônes provisoires), mêmes tirages.
        Depuis : contour « encre » un poil plus marqué, et trois contours de plus (onde, ruban, aiguille), des fonds dessinés
        (grain revu, aquarelle, voile, écolier, sale) et un fond texturé (torchon, via un filtre SVG).
   v2 : la boîte à outils pour dessiner n'importe quoi à la main, sans relief (plus bas). */
(function (g) {
  'use strict';
  var THEMES = {
    papier: { paper: '#fbfbf8', ink: '#0e0e0f' },
    nuit: { paper: '#0e0e0f', ink: '#fbfbf8' },
    cafe: { paper: '#ece2cf', ink: '#3a2618' }
  };
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function noise1(seed) {
    var r = rng(seed), v = []; for (var i = 0; i < 97; i++) v.push(r() * 2 - 1);
    return function (t) { var i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f), a = v[((i % 97) + 97) % 97], b = v[(((i + 1) % 97) + 97) % 97]; return a + (b - a) * u; };
  }
  function f1(n) { return (Math.round(n * 10) / 10).toString(); }
  function curve(pts, closed) {
    if (pts.length < 2) return '';
    var P = closed ? [pts[pts.length - 1]].concat(pts, [pts[0], pts[1]]) : [pts[0]].concat(pts, [pts[pts.length - 1]]);
    var d = 'M' + f1(P[1][0]) + ' ' + f1(P[1][1]);
    for (var i = 1; i < P.length - 2; i++) {
      var p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2];
      d += ' C' + f1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + f1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + f1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + f1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + f1(p2[0]) + ' ' + f1(p2[1]);
    }
    return d + (closed ? ' Z' : '');
  }
  function handLine(x0, y0, x1, y1, seed, o) {
    var r = rng(seed), n = noise1(seed + 1);
    var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    var e0 = o.over * (0.2 + r()), e1 = o.over * (0.2 + r()), bow = (r() * 2 - 1) * o.bow;
    var m = Math.max(3, Math.round(L / 22)), pts = [];
    for (var k = 0; k <= m; k++) {
      var t = k / m, along = -e0 + (L + e0 + e1) * t, off = o.amp * n(k * 0.7) + bow * Math.sin(Math.PI * t);
      pts.push([x0 + ux * along + nx * off, y0 + uy * along + ny * off]);
    }
    return curve(pts);
  }
  function handRect(w, h, seed, o) {
    var r = rng(seed), j = function () { return (r() * 2 - 1) * o.amp; };
    var c = [[j(), j()], [w + j(), j()], [w + j(), h + j()], [j(), h + j()]], out = [];
    for (var i = 0; i < 4; i++) out.push(handLine(c[i][0], c[i][1], c[(i + 1) % 4][0], c[(i + 1) % 4][1], seed + 11 * (i + 1), o));
    return out;
  }
  function handBlob(w, h, seed, amp) {
    var n = noise1(seed), pts = [], per = 2 * (w + h), N = Math.max(12, Math.round(per / 18));
    for (var i = 0; i < N; i++) {
      var d = (i / N) * per, x, y, nx, ny;
      if (d < w) { x = d; y = 0; nx = 0; ny = -1; }
      else if ((d -= w) < h) { x = w; y = d; nx = 1; ny = 0; }
      else if ((d -= h) < w) { x = w - d; y = h; nx = 0; ny = 1; }
      else { d -= w; x = 0; y = h - d; nx = -1; ny = 0; }
      var off = amp * n(i * 0.55); pts.push([x + nx * off, y + ny * off]);
    }
    return curve(pts, true);
  }
  function handCircle(cx, cy, r, seed, amp, turns) {
    turns = turns || 1.04;
    var n = noise1(seed), a0 = rng(seed + 3)() * Math.PI * 2, N = Math.max(22, Math.round(r * 0.9 * turns)), pts = [];
    for (var i = 0; i <= N; i++) {
      var a = a0 + (Math.PI * 2 * turns * i) / N, rad = r + amp * n(i * 0.3) + (i / N) * amp * 0.5;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    return curve(pts);
  }
  function jitterLine(pts, seed, amp, smooth) {
    var r = rng(seed), p = pts.map(function (q) { return [q[0] + (r() * 2 - 1) * amp, q[1] + (r() * 2 - 1) * amp]; });
    return smooth ? curve(p) : 'M' + p.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L');
  }
  function circleD(x, y, r) { return 'M' + f1(x - r) + ' ' + f1(y) + ' a' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(2 * r) + ' 0 a' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(-2 * r) + ' 0'; }

  /* Le stylo : on y pose des tracés, il les regroupe par style en calques. */
  /* Le stylo : on y pose des tracés, il les regroupe par style en calques.
     v2 : il garde aussi une couleur courante (encre ou papier, pour gommer), un
     facteur d'opacité (pour l'écho) et une suite de graines (chaque tracé a la sienne,
     toujours la même pour un même dessin). Sans ces options, il rend exactement
     les mêmes calques qu'avant. */
  function Pen(seed) { this.items = []; this.tf = 'translate(0 0)'; this.col = 'ink'; this.opk = 1; this.sd = (seed >>> 0) || 1; }
  Pen.prototype._op = function (op) { return this.opk === 1 ? op : op * this.opk; };
  Pen.prototype.s = function (d, w, op, dash) { this.items.push({ d: d, fill: 'none', stroke: this.col, sw: w, op: this._op(op), dash: dash || 'none', tf: this.tf }); };
  Pen.prototype.f = function (d, op, col) { this.items.push({ d: d, fill: col || this.col, stroke: 'none', sw: 0, op: this._op(op == null ? 1 : op), dash: 'none', tf: this.tf }); };
  Pen.prototype.fs = function (d, fill, w) { this.items.push({ d: d, fill: fill, stroke: this.col, sw: w, op: this._op(1), dash: 'none', tf: this.tf }); };
  Pen.prototype.dot = function (x, y, r, op) { this.f(circleD(x, y, r), op); };
  Pen.prototype.at = function (tf, fn) { var old = this.tf; this.tf = tf; fn(); this.tf = old; };
  /* theme : un nom de THEMES, ou directement { paper, ink } (ex. { ink: 'currentColor', paper: 'var(--papier)' }).
     o.fusion : 'tout' (défaut, comme avant : un calque par style), 'suite' (seulement les tracés
     consécutifs : l'ordre de superposition est respecté, utile avec la gomme), 'aucune' (un calque par tracé,
     nécessaire pour l'encre animée). */
  Pen.prototype.layers = function (theme, o) {
    var T = theme && typeof theme === 'object' ? theme : (THEMES[theme] || THEMES.papier), map = {}, order = [];
    var fusion = (o && o.fusion) || 'tout', lastRaw = null, grp = 0;
    var col = function (c) { return c === 'ink' ? T.ink : c === 'paper' ? T.paper : c; };
    this.items.forEach(function (it, i) {
      var raw = [it.fill, it.stroke, it.sw, it.op, it.dash, it.tf].join('|'), key = raw;
      if (fusion === 'aucune') key += '|' + i;
      else if (fusion === 'suite') { if (raw !== lastRaw) grp += 1; key += '|' + grp; }
      else if (it.fill === 'paper') key += '|' + order.length; /* garder l'ordre des pastilles */
      lastRaw = raw;
      if (!map[key]) { map[key] = { d: [], fill: col(it.fill), stroke: col(it.stroke), sw: it.sw, op: it.op, dash: it.dash, tf: it.tf }; order.push(key); }
      map[key].d.push(it.d);
    });
    return order.map(function (k) { var l = map[k]; return { d: l.d.join(' '), fill: l.fill, stroke: l.stroke, sw: l.sw, op: l.op, dash: l.dash, tf: l.tf }; });
  };

  /* Trait validé : « vivant ». */
  var STROKE = { amp: 2.1, bow: 3.4, over: 7 };

  /* ——— Post-it : contour + fond + détails (ce qu'on a nommé ensemble) ——— */
  var CONTOURS = { trait: 'Trait', encre: 'Encre', pointille: 'Pointillé', onde: 'Onde', ruban: 'Ruban', aiguille: 'Aiguille' };
  var FONDS = { aucun: 'Aucun', grain: 'Grain', plein: 'Plein', aquarelle: 'Aquarelle', voile: 'Voile', ecolier: 'Écolier', torchon: 'Torchon', sale: 'Sale' };
  var DETAILS = { cafe: 'Café', hachures: 'Hachures' };

  function contour(pen, kind, w, h, seed, o) {
    var R = function (sd, wd, op, dash) { handRect(w, h, sd, o).forEach(function (d) { pen.s(d, wd, op, dash); }); };
    if (kind === 'encre') {
      /* plus marqué que trait : trait principal plus épais, trois passages plus pâles, un écho */
      pen.at('translate(5 6)', function () { handRect(w, h, seed + 40, o).forEach(function (d) { pen.s(d, 1, .18); }); });
      R(seed, 1.5, .95); R(seed + 7, .95, .5); R(seed + 19, .8, .36); R(seed + 13, .7, .26);
    } else if (kind === 'pointille') { R(seed, 1.7, .85, '0.4 5.4'); R(seed + 7, .6, .14); }
    else if (kind === 'onde') contourOnde(pen, w, h, seed);
    else if (kind === 'ruban') contourRuban(pen, w, h, seed);
    else if (kind === 'aiguille') contourAiguille(pen, w, h, seed);
    else { R(seed, 1.35, .92); R(seed + 7, .6, .3); }
  }

  /* ——— Les contours suivants : tout ce qui change d'un post-it à l'autre vient de son tirage ——— */
  /* Les quatre coins, un peu bougés à la main. */
  function coins(w, h, seed, amp) { var r = rng(seed), j = function () { return (r() * 2 - 1) * amp; }; return [[j(), j()], [w + j(), j()], [w + j(), h + j()], [j(), h + j()]]; }
  /* Un côté, de a à b, décalé perpendiculairement par off(t, L) (t de 0 à 1). */
  function cote(a, b, off, pas) {
    var L = dist(a, b) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, n = Math.max(8, Math.ceil(L / (pas || 4))), out = [];
    for (var k = 0; k <= n; k++) { var t = k / n, v = off(t, L); out.push([a[0] + ux * t * L - uy * v, a[1] + uy * t * L + ux * v]); }
    return out;
  }
  /* Onde : chaque côté ondule, d'autant plus fort qu'il est long, surtout en son milieu.
     Plus il ondule, plus il traîne de traits fantômes (à la manière d'encre). */
  function contourOnde(pen, w, h, seed) {
    var r = rng(seed + 501), C = coins(w, h, seed, STROKE.amp * .8), O = { amp: .5, bow: 1, over: 6, step: 12 };
    for (var i = 0; i < 4; i++) {
      var a = C[i], b = C[(i + 1) % 4], L = dist(a, b), amp = Math.min(12, L * (.017 + r() * .01)), per = 28 + r() * 26, ph = r() * TAU;
      var vague = function (A, P, PH) { return cote(a, b, function (t, Lg) { return A * Math.pow(Math.sin(Math.PI * t), 1.4) * Math.sin(TAU * t * Lg / P + PH); }); };
      pen.s(handPath(vague(amp, per, ph), seed + 11 * (i + 1), O), 1.3, .92);
      var fantomes = 1 + Math.floor(amp / 2.6), PASS = [[.85, .42], [.65, .24], [.55, .16], [.5, .11], [.45, .08]];
      for (var k = 1; k <= fantomes; k++) {
        var ps = PASS[Math.min(k - 1, PASS.length - 1)];
        pen.s(handPath(vague(amp * (1 + .22 * k * (r() - .35)), per * (1 + (r() - .5) * .06), ph + (r() - .5) * .5 * k), seed + 11 * (i + 1) + 7 * k, O), ps[0], ps[1]);
      }
    }
  }
  /* Ruban : des étoffes de fils très fins qui flottent le long des côtés, comme de la fumée (réf. 7j, 7m).
     Les deux bords d'un ruban dérivent chacun de leur côté : là où ils se croisent, le ruban se retourne.
     Les fils se serrent vers les bords (on voit la surface en perspective), deux ou trois rubans par côté
     passent l'un par-dessus l'autre. Aux coins, tout se pince. */
  function contourRuban(pen, w, h, seed) {
    var r = rng(hash('ruban' + seed)), C = coins(w, h, seed, 1.4), O = { amp: .3, bow: .6, over: 3, step: 8 }, OPS = [.16, .24, .32];
    for (var i = 0; i < 4; i++) {
      var a = C[i], b = C[(i + 1) % 4], L = dist(a, b), nR = 2 + (L > 200 && r() < .6 ? 1 : 0);
      for (var q = 0; q < nR; q++) {
        var nc = noise1(seed + 1000 + 97 * i + 13 * q), nw = noise1(seed + 2000 + 97 * i + 13 * q);
        var f1 = 1 / (45 + r() * 50), f2 = 1 / (26 + r() * 34), o1 = r() * 60, o2 = r() * 60;
        var W = Math.min(16, 5 + L * .035) * (.5 + r() * .7), D = Math.min(10, 2.5 + L * .02) * (.5 + r() * .9), n = 13 + Math.floor(r() * 9);
        for (var k = 0; k < n; k++) {
          var s0 = -Math.cos(Math.PI * k / (n - 1)), bord = k === 0 || k === n - 1;
          var fil = cote(a, b, function (t, Lg) { var x = t * Lg; return Math.pow(Math.sin(Math.PI * t), .5) * (D * nc(o1 + x * f1) + s0 * W * nw(o2 + x * f2)); }, 3);
          pen.s(handPath(fil, seed + 31 * i + 7 * q + k, O), bord ? .45 : .3, bord ? .6 : OPS[Math.floor(r() * 3)]);
        }
      }
    }
  }
  /* Aiguille : plus droit que trait, les côtés filent bien au-delà des coins ; derrière, un peu d'encre :
     des passages plus pâles qu'encre, plus droits aussi, et un écho léger. */
  function contourAiguille(pen, w, h, seed) {
    var A = { amp: .8, bow: 1.2, over: 14 }, B = { amp: 1.7, bow: 2.6, over: 6 };
    pen.at('translate(4 5)', function () { handRect(w, h, seed + 40, B).forEach(function (d) { pen.s(d, .8, .13); }); });
    handRect(w, h, seed + 13, B).forEach(function (d) { pen.s(d, .6, .2); });
    handRect(w, h, seed + 7, B).forEach(function (d) { pen.s(d, .8, .38); });
    handRect(w, h, seed, A).forEach(function (d) { pen.s(d, 1.2, .95); });
  }
  function detail(pen, kind, w, h, seed, onInk) {
    var c = onInk ? 'paper' : 'ink';
    if (kind === 'cafe') {
      var r = rng(seed + 99), corner = Math.floor(r() * 4), rad = 26 + r() * 16;
      var cx = (corner % 2 ? w - rad * .6 : rad * .6) + (r() - .5) * 20, cy = (corner < 2 ? rad * .5 : h - rad * .5) + (r() - .5) * 16;
      var items = [[handCircle(cx, cy, rad, seed + 100, 2.2, 1), 6, .06], [handCircle(cx, cy, rad - 2, seed + 101, 1.6, .82), 1, .18], [handCircle(cx + 2, cy + 1, rad * .7, seed + 102, 2.6, .5), .6, .1]];
      items.forEach(function (it) { pen.items.push({ d: it[0], fill: 'none', stroke: c, sw: it[1], op: it[2], dash: 'none', tf: pen.tf }); });
      for (var i = 0; i < 4; i++) { var a = r() * 6.28, dd = rad + 6 + r() * 14; pen.f(circleD(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd, .6 + r() * 1.8), .16, c); }
    } else if (kind === 'hachures') {
      var Lg = Math.min(58, w * .3, h * .5), step = 6.5, k0 = Math.floor(Lg / step);
      for (var j = 0; j < k0; j++) pen.items.push({ d: handLine(w - Lg + j * step, 5, w - 5, Lg - j * step + 5, seed + 60 + j, { amp: .35, bow: .5, over: 1 }), fill: 'none', stroke: c, sw: .8, op: .5, dash: 'none', tf: pen.tf });
    }
  }

  /* ——— Les fonds dessinés. Tout est à l'encre du thème, très dilué ; le tirage décide de tout ——— */
  /* Une forme molle autour de (cx, cy) : rayons rx, ry, tournée de rot ; rough = agitation du bord. Le tour se referme sans couture. */
  function blobPts(cx, cy, rx, ry, rot, seed, rough) {
    var n1 = noise1(seed), n2 = noise1(seed + 7), n3 = noise1(seed + 13), a0 = rng(seed + 2)() * 97, N = Math.max(40, Math.round((rx + ry) * 1.1)), c = Math.cos(rot), s = Math.sin(rot), out = [];
    for (var i = 0; i < N; i++) {
      var a = i / N * TAU, t = a / TAU, lp = function (f, k) { return (1 - t) * f(a0 + k * a) + t * f(a0 + k * (a - TAU)); };
      var k = 1 + rough * lp(n1, 1.3) + rough * .45 * lp(n2, 4.1) + rough * .16 * lp(n3, 13), x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
      out.push([cx + x * c - y * s, cy + x * s + y * c]);
    }
    return orient(out);
  }
  var OPQ = function (v) { return Math.round(v * 1000) / 1000; };
  /* Grain : une poussière d'encre vivante, en amas et en clairières, avec quelques fibres. */
  function fondGrain(pen, w, h, seed) {
    var r = rng(hash('grain' + seed)), nz = noise1(hash('grain-amas' + seed)), N = Math.round(w * h / 42), CL = [[.5, .26], [.75, .36], [1.15, .5]], buckets = {};
    for (var i = 0; i < N; i++) {
      var x = r() * w, y = r() * h, dens = .35 + .65 * Math.max(0, .5 + nz(x * .02 + y * .031) + .5 * nz(50 + x * .07 - y * .05));
      if (r() > dens) continue;
      var c = r() < .78 ? 0 : r() < .8 ? 1 : 2, key = c; (buckets[key] = buckets[key] || []).push('M' + f1(x) + ' ' + f1(y) + 'h.01');
    }
    Object.keys(buckets).forEach(function (k) { pen.s(buckets[k].join(''), CL[k][0], CL[k][1]); });
    var nf = 3 + Math.floor(w * h / 9000);
    for (var j = 0; j < nf; j++) { var fx = r() * w, fy = r() * h, a = r() * TAU, L = 3 + r() * 6; pen.s(curve([[fx, fy], [fx + Math.cos(a) * L * .5 + (r() - .5) * 2, fy + Math.sin(a) * L * .5 + (r() - .5) * 2], [fx + Math.cos(a) * L, fy + Math.sin(a) * L]]), .35, .3); }
  }
  /* Aquarelle : un lavis léger qui couvre presque tout, des taches plus foncées et plus claires qui se mélangent,
     des bords séchés plus marqués, parfois une fleur (le lavis qui a coulé dans une zone presque sèche), un peu de granulation. */
  function fondAquarelle(pen, w, h, seed) {
    var r = rng(hash('aquarelle' + seed)), sd = hash('aq' + seed), m = 3;
    /* une tache molle : trois voiles empilés de plus en plus petits (le pigment se dépose plus au centre), bord séché parfois */
    var tache = function (cx, cy, rx, ry, rot, sdd, rough, op, bord) {
      rx = Math.min(rx, cx - m, w - m - cx); ry = Math.min(ry, cy - m, h - m - cy);
      if (rx < 6 || ry < 6) return null;
      var pts = blobPts(cx, cy, rx, ry, rot, sdd, rough);
      [1, .86, .7].forEach(function (k, i) { pen.f(curve(i ? blobPts(cx + (r() - .5) * rx * .12, cy + (r() - .5) * ry * .12, rx * k, ry * k, rot + (r() - .5) * .3, sdd + 3 * i, rough * 1.1) : pts, true), OPQ(op * (i ? .55 : 1))); });
      if (bord) { var d = curve(pts, true); pen.s(d, .45 + r() * .4, OPQ(.08 + r() * .08)); if (r() < .5) pen.s(curve(blobPts(cx, cy, rx * .995, ry * .995, rot, sdd + 1, rough), true), .35, OPQ(.06 + r() * .05)); }
      return pts;
    };
    /* le lavis de fond : presque tout le post-it, sans en sortir, bords qui ondulent et laissent un peu de papier */
    var lavis = tache(w / 2, h / 2, w / 2 - m - r() * 6, h / 2 - m - r() * 5, (r() - .5) * .04, sd, .07, .045 + r() * .03, r() < .7) || [];
    var nt = 3 + Math.floor(r() * 4);
    for (var k = 0; k < nt; k++) {
      var rx = w * (.08 + r() * .2), ry = h * (.14 + r() * .26), cx = w * (.12 + r() * .76), cy = h * (.18 + r() * .64);
      tache(cx, cy, rx, ry, (r() - .5) * 1.2, sd + 31 * (k + 1), .18 + r() * .14, .03 + r() * .06, r() < .55);
    }
    /* éclaircis : du pigment repris au pinceau humide */
    var nc = 1 + Math.floor(r() * 2);
    for (var q = 0; q < nc; q++) {
      var ex = w * (.2 + r() * .6), ey = h * (.25 + r() * .5), erx = Math.min(w * (.05 + r() * .09), ex - m, w - m - ex), ery = Math.min(h * (.08 + r() * .12), ey - m, h - m - ey);
      if (erx > 4 && ery > 4) pen.gomme(function () { pen.f(curve(blobPts(ex, ey, erx, ery, r() * 3, sd + 500 + q, .25), true), OPQ(.2 + r() * .2)); });
    }
    /* une fleur : le lavis a coulé dans une zone presque sèche, bord en chou-fleur */
    if (r() < .6) {
      var fx = w * (.25 + r() * .5), fy = h * (.3 + r() * .4), fr = Math.min(w, h) * (.1 + r() * .08);
      var fl = tache(fx, fy, fr, fr * (.8 + r() * .3), r() * 3, sd + 700, .38, .02 + r() * .02, false);
      if (fl) pen.s(curve(fl, true), .55, OPQ(.14 + r() * .08));
    }
    /* granulation : quelques grains de pigment dans le lavis */
    var gr = []; for (var g = 0; g < w * h / 220; g++) { var gx = r() * w, gy = r() * h; if (Formes.dedans(lavis, gx, gy)) gr.push('M' + f1(gx) + ' ' + f1(gy) + 'h.01'); }
    if (gr.length) pen.s(gr.join(''), .55, .13);
  }
  /* Voile (réf. 7u) : des bandes translucides qui ondulent autour d'une même ligne, comme des enveloppes de son superposées. */
  function fondVoile(pen, w, h, seed) {
    var r = rng(hash('voile' + seed)), cy = h * (.42 + r() * .16), nb = 4 + Math.floor(r() * 3), tilt = (r() - .5) * h * .12;
    for (var k = 0; k < nb; k++) {
      var cent = k === nb - 1, A = h * (cent ? .05 + r() * .05 : .14 + r() * .3), B = h * (cent ? .05 + r() * .05 : .12 + r() * .3), P = 26 + r() * 60, ph = r() * TAU, ph2 = r() * TAU;
      var nz = noise1(hash('voile' + seed + '-' + k)), top = [], bot = [], n = Math.ceil(w / 4);
      for (var i = 0; i <= n; i++) {
        var t = i / n, x = t * w, env = Math.pow(Math.sin(Math.PI * (.04 + t * .92)), .35), m = .55 + .45 * nz(x * .02), y0 = cy + tilt * (t - .5);
        top.push([x, Math.max(4, y0 - env * A * m * (.6 + .4 * Math.sin(TAU * x / P + ph)))]);
        bot.push([x, Math.min(h - 4, y0 + env * B * m * (.6 + .4 * Math.sin(TAU * x / (P * 1.13) + ph2)))]);
      }
      pen.f(curve(orient(top.concat(bot.reverse())), true), OPQ(cent ? .1 + r() * .04 : .04 + r() * .04));
    }
  }
  /* Écolier : des lignes tracées à la main, à l'horizontale, calées sous les lignes de texte ; parfois une marge. */
  function fondEcolier(pen, w, h, seed, o) {
    var r = rng(hash('ecolier' + seed)), gap = (o && o.interligne) || 24.65, y = (o && o.premiere) || 40, k = 0, L = { amp: .7, bow: 1.3, over: 2 };
    for (; y < h - 7; y += gap, k++) { var x0 = 5 + r() * 9, x1 = w - 5 - r() * 9; pen.s(handLine(x0, y + (r() - .5) * 1.2, x1, y + (r() - .5) * 1.2, hash('ligne' + seed + '-' + k), L), .6, OPQ(.18 + r() * .08)); }
    if (r() < .5) { var mx = 11 + r() * 4; pen.s(handLine(mx, 5 + r() * 6, mx + (r() - .5) * 1.5, h - 5 - r() * 6, hash('marge' + seed), L), .6, .16); }
  }
  /* Sale : quelques taches légères, de toutes les formes : auréole, tache étalée, coup de pinceau sec, goutte tombée. */
  function fondSale(pen, w, h, seed) {
    var r = rng(hash('sale' + seed)), n = 2 + Math.floor(r() * 3), KINDS = ['aureole', 'etale', 'pinceau', 'goutte'];
    for (var k = 0; k < n; k++) {
      var kind = KINDS[Math.floor(r() * 4)], sd = hash('sale' + seed + '-' + k), cx = w * (.12 + r() * .76), cy = h * (.15 + r() * .7);
      if (kind === 'aureole') {
        var ra = Math.min(w, h) * (.12 + r() * .14), d = curve(blobPts(cx, cy, ra, ra * (.85 + r() * .25), r() * 3, sd, .08), true);
        pen.f(d, OPQ(.025 + r() * .03)); pen.s(d, .6 + r() * .6, OPQ(.08 + r() * .08));
      } else if (kind === 'etale') {
        var a = r() * TAU, L = Math.min(w, h) * (.3 + r() * .3), ex = Math.cos(a), ey = Math.sin(a);
        pen.f(curve(blobPts(cx, cy, L / 2, L * (.12 + r() * .1), a, sd, .22), true), OPQ(.04 + r() * .04));
        for (var j = 0; j < 4; j++) { var o2 = (r() - .5) * L * .2; pen.plume([[cx - ex * L * .45 - ey * o2, cy - ey * L * .45 + ex * o2], [cx + ex * L * (.3 + r() * .3) - ey * o2, cy + ey * L * (.3 + r() * .3) + ex * o2]], { seed: sd + 10 + j, w: 1 + r() * 2, taper: [.1, .7], op: OPQ(.04 + r() * .04), amp: 1, step: 12 }); }
      } else if (kind === 'pinceau') {
        var b = (r() - .5) * .6, Lp = w * (.25 + r() * .35), x0 = Math.max(6, cx - Lp / 2), x1 = Math.min(w - 6, cx + Lp / 2), nf = 6 + Math.floor(r() * 6), lg = 8 + r() * 10;
        for (var f = 0; f < nf; f++) { var off = (f / (nf - 1) - .5) * lg, st = x0 + r() * Lp * .15, en = x1 - r() * Lp * .3; if (r() < .25) continue; pen.plume(Formes.tourner([[st, cy + off], [(st + en) / 2, cy + off + (r() - .5) * 2], [en, cy + off]], b, cx, cy), { seed: sd + 30 + f, w: .8 + r() * 1.6, taper: [.05, .5 + r() * .4], pressure: .5, op: OPQ(.06 + r() * .06), amp: .6, step: 14 }); }
      } else {
        var rg = 2.5 + r() * 4; pen.tache(cx, cy, rg, { seed: sd, gouttes: 2 + Math.floor(r() * 3), agitation: .16, op: OPQ(.1 + r() * .08) });
      }
    }
  }
  /* Torchon : la texture épaisse d'un papier aquarelle. Ce n'est pas un tracé : c'est un filtre SVG (relief de la
     fibre éclairé de biais), que les planches posent sous les calques. On ne garde que l'ombre, à l'encre du thème. */
  function torchon(seed, T) {
    var n = parseInt(T.ink.slice(1), 16), c = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(function (v) { return v.toFixed(3); });
    return { freq: '0.07 0.075', oct: 4, seed: hash('torchon' + seed) % 1000, relief: 1.8, elev: 55, op: .5,
      m: '0 0 0 0 ' + c[0] + ' 0 0 0 0 ' + c[1] + ' 0 0 0 0 ' + c[2] + ' -2.4 0 0 0 1.93' };
  }
  var FOND_DESSIN = { grain: fondGrain, aquarelle: fondAquarelle, voile: fondVoile, ecolier: fondEcolier, sale: fondSale };
  /* Un post-it complet. P = marge autour pour les traits qui dépassent. */
  function note(look, w, h, seed, theme, P) {
    P = P == null ? 40 : P;
    var pen = new Pen(), onInk = look.fond === 'plein', det = look.details || [], T = THEMES[theme] || THEMES.papier;
    if (onInk) pen.f(handBlob(w, h, seed, STROKE.amp * 1.2));
    else if (FOND_DESSIN[look.fond]) FOND_DESSIN[look.fond](pen, w, h, seed, look);
    if (det.indexOf('cafe') >= 0) detail(pen, 'cafe', w, h, seed, onInk);
    contour(pen, look.contour, w, h, seed, STROKE);
    if (det.indexOf('hachures') >= 0) detail(pen, 'hachures', w, h, seed, onInk);
    return {
      layers: pen.layers(theme), onInk: onInk,
      /* l'ancien grain (filtre de bruit) est remplacé par le grain dessiné : grain est toujours faux,
         et gm rend le filtre transparent là où une planche le pose encore sans condition */
      grain: false, gm: GM_VIDE,
      tex: look.fond === 'torchon' ? torchon(seed, T) : null,
      vb: (-P) + ' ' + (-P) + ' ' + (w + 2 * P) + ' ' + (h + 2 * P), bw: w + 2 * P, bh: h + 2 * P, off: -P,
      text: onInk ? T.paper : T.ink
    };
  }
  var GM_VIDE = '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0';
  function grainMatrix(hex) {
    var n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, gg = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    return '0 0 0 0 ' + r.toFixed(3) + ' 0 0 0 0 ' + gg.toFixed(3) + ' 0 0 0 0 ' + b.toFixed(3) + ' 1.6 0 0 0 -0.72';
  }

  /* ——— Sceau d'un livre (maquette 1) ———
     p : inner (vide au centre, part du rayon), amp (agitation), grow (agitation vers l'extérieur),
         strokes (traits par anneau), weight (épaisseur), ink (encre), echo (écho fantôme), turns (fermeture) */
  var SIGIL_M1 = { inner: .42, amp: 1, grow: 1, strokes: 2, weight: 1, ink: 1, echo: 1, turns: 1.03 };
  function sigil(pen, cx, cy, R, rings, seed, p) {
    p = Object.assign({}, SIGIL_M1, p || {});
    var base = STROKE.amp + .4;
    for (var k = 0; k < rings; k++) {
      var t = rings === 1 ? 1 : k / (rings - 1), rad = R * (p.inner + (1 - p.inner) * t), a = (1 + t * 4 * p.grow) * base * p.amp;
      for (var st = 0; st < p.strokes; st++) {
        if (st === 0) pen.s(handCircle(cx, cy, rad, seed + k * 13, a, p.turns), p.weight * (1.3 - t * .5), Math.min(1, p.ink * (.95 - t * .35)));
        else pen.s(handCircle(cx, cy, rad + 2.5 * st, seed + k * 13 + 5 * st, a * (1 + .3 * st), p.turns - .05), p.weight * .5, Math.min(1, p.ink * .28));
      }
    }
    if (p.echo) pen.at('translate(5 6)', function () { pen.s(handCircle(cx, cy, R, seed + 400, base * 5 * p.amp, 1.02), .7, .1); });
  }

  /* ——— Icônes provisoires et petits éléments ——— */
  function icon(pen, name, s) {
    var O = function (a, b, c) { return { amp: a, bow: b, over: c }; };
    if (name === 'menu') [7, 13, 19].forEach(function (y, i) { pen.s(handLine(4, y, i === 1 ? 18 : 22, y, s + i, O(.5, .7, 1)), 1.5, .95); });
    else if (name === 'search') { pen.s(handCircle(11, 11, 7, s, .6, 1.08), 1.5, .95); pen.s(handLine(16, 16, 22.5, 22.5, s + 5, O(.4, .4, .5)), 1.6, .95); }
    else if (name === 'close') { pen.s(handLine(3, 3, 15, 15, s, O(.4, .6, 1)), 1.5, 1); pen.s(handLine(15, 3, 3, 15, s + 2, O(.4, .6, 1)), 1.5, 1); }
    else if (name === 'chev') pen.s(jitterLine([[5, 3], [10, 7], [5, 11]], s, .3, false), 1.4, 1);
    else if (name === 'blot') {
      var r = rng(s), n = noise1(s), pts = [];
      for (var i = 0; i < 26; i++) { var a = i / 26 * 6.283, rad = 23 + 3.2 * n(i * 0.8); pts.push([32 + Math.cos(a) * rad, 32 + Math.sin(a) * rad]); }
      pen.f(curve(pts, true));
      for (var j = 0; j < 5; j++) { var b = r() * 6.28, d = 30 + r() * 9; pen.dot(32 + Math.cos(b) * d, 32 + Math.sin(b) * d, .8 + r() * 1.8); }
      pen.items.push({ d: handLine(32, 23, 32.5, 41, s + 7, O(.5, .8, .5)) + ' ' + handLine(23, 32.5, 41, 32, s + 9, O(.5, .8, .5)), fill: 'none', stroke: 'paper', sw: 2.2, op: 1, dash: 'none', tf: pen.tf });
    }
  }
  function sticker(pen, kind, seed) {
    pen.fs(handCircle(20, 20, 18, seed + 5, .8, 1.0), 'paper', .9);
    var parts = [];
    if (kind === 'oeil') parts = [[[[6, 20], [13, 13.5], [20, 12], [27, 13.5], [34, 20]], true], [[[6, 20], [13, 26.5], [20, 28], [27, 26.5], [34, 20]], true]];
    if (kind === 'cle') { var c = []; for (var k = 0; k <= 14; k++) { var a = k / 14 * Math.PI * 2.1; c.push([12 + Math.cos(a) * 5.5, 20 + Math.sin(a) * 5.5]); } parts = [[c, true], [[[17.5, 20], [34, 20]], false], [[[29, 20], [29, 25]], false], [[[33, 20], [33, 24]], false]]; }
    if (kind === 'etoile') { var p = []; for (var i = 0; i <= 10; i++) { var b = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 5.5 : 12.5; p.push([20 + Math.cos(b) * rad, 20 + Math.sin(b) * rad]); } parts = [[p, false]]; }
    for (var pass = 0; pass < 2; pass++) parts.forEach(function (pt) { pen.s(jitterLine(pt[0], seed + pass * 31 + pt[0].length, pass ? .7 : .35, pt[1]), pass ? .8 : 1.7, pass ? .35 : 1); });
    if (kind === 'oeil') pen.dot(20, 20, 3.6);
  }
  function check(pen, done, seed) {
    handRect(14, 14, seed, { amp: .5, bow: .6, over: 1.4 }).forEach(function (d) { pen.s(d, 1.1, .85); });
    if (done) pen.s(jitterLine([[2, 8], [6, 12.5], [16, -1]], seed + 3, .4, true), 1.7, 1);
  }
  /* Raccourci : dessiner avec une fonction, rendre les calques. */
  function draw(theme, fn) { var pen = new Pen(); fn(pen); return pen.layers(theme); }

  /* ═════════════════════ v2 · dessiner n'importe quoi à la main, à plat ═════════════════════
     Tout ce qui suit sort des tracés d'encre unie, sans relief ni ombre : une encre, un papier.
     Le principe reste celui du trait validé : un tracé = une graine = toujours le même trait.
     Les coordonnées sont libres ; les styles disent à quelle échelle on dessine
     (« vivant » pour les post-it et les grandes formes, « icone » pour une grille de 24). */
  var TAU = Math.PI * 2;
  function sstep(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function dist(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function polyLen(pts) { var L = 0; for (var i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i]); return L; }
  /* Toutes les formes pleines tournent dans le même sens que les points (circleD) : posées l'une sur
     l'autre dans un même calque, elles s'additionnent au lieu de se trouer. */
  function orient(pts) { var A = 0; for (var i = 0; i < pts.length; i++) { var p = pts[i], q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; } return A > 0 ? pts.slice().reverse() : pts; }
  function mixPt(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  /* ——— Formes : de simples listes de points, que le trait suit ensuite ——— */
  var Formes = {
    ligne: function (x0, y0, x1, y1) { return [[x0, y0], [x1, y1]]; },
    rect: function (x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; },
    ellipse: function (cx, cy, rx, ry, rot, a0, n) {
      rot = rot || 0; a0 = a0 || 0; n = n || Math.min(360, Math.max(24, Math.ceil(TAU * Math.max(rx, ry) / 4)));
      var c = Math.cos(rot), s = Math.sin(rot), out = [];
      for (var i = 0; i < n; i++) { var a = a0 + TAU * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; out.push([cx + x * c - y * s, cy + x * s + y * c]); }
      return out;
    },
    cercle: function (cx, cy, r, a0) { return Formes.ellipse(cx, cy, r, r, 0, a0); },
    arc: function (cx, cy, r, a0, a1, n) {
      n = n || Math.max(6, Math.ceil(Math.abs(a1 - a0) * r / 4)); var out = [];
      for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      return out;
    },
    rrect: function (x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2); var A = Formes.arc, P = Math.PI;
      return [].concat(A(x + w - r, y + r, r, -P / 2, 0, 5), A(x + w - r, y + h - r, r, 0, P / 2, 5), A(x + r, y + h - r, r, P / 2, P, 5), A(x + r, y + r, r, P, 1.5 * P, 5));
    },
    bezier: function (p0, p1, p2, p3, n) {
      n = n || 24; var out = [];
      for (var i = 0; i <= n; i++) {
        var t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
        out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
      }
      return out;
    },
    polygone: function (cx, cy, r, k, rot) { var out = []; rot = rot == null ? -Math.PI / 2 : rot; for (var i = 0; i < k; i++) { var a = rot + TAU * i / k; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return out; },
    etoile: function (cx, cy, r0, r1, k, rot) { var out = []; rot = rot == null ? -Math.PI / 2 : rot; for (var i = 0; i < 2 * k; i++) { var a = rot + Math.PI * i / k, r = i % 2 ? r1 : r0; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return out; },
    spirale: function (cx, cy, r0, r1, tours, a0) {
      a0 = a0 || 0; var n = Math.max(24, Math.ceil(tours * 48)), out = [];
      for (var i = 0; i <= n; i++) { var t = i / n, a = a0 + TAU * tours * t, r = r0 + (r1 - r0) * t; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      return out;
    },
    /* amp : hauteur ; periode : longueur d'une ondulation ; enveloppe : 'plat' | 'fuseau' (gonfle au milieu) | fonction(t) */
    vague: function (x0, x1, y, amp, periode, phase, enveloppe) {
      var n = Math.max(16, Math.ceil(Math.abs(x1 - x0) / (periode / 12))), out = [];
      var env = typeof enveloppe === 'function' ? enveloppe : enveloppe === 'fuseau' ? function (t) { return Math.sin(Math.PI * t); } : function () { return 1; };
      for (var i = 0; i <= n; i++) { var t = i / n, x = x0 + (x1 - x0) * t; out.push([x, y + amp * env(t) * Math.sin(TAU * (x - x0) / periode + (phase || 0))]); }
      return out;
    },
    deplacer: function (pts, dx, dy) { return pts.map(function (p) { return [p[0] + dx, p[1] + dy]; }); },
    echelle: function (pts, k, cx, cy) { cx = cx || 0; cy = cy || 0; return pts.map(function (p) { return [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]; }); },
    tourner: function (pts, a, cx, cy) { cx = cx || 0; cy = cy || 0; var c = Math.cos(a), s = Math.sin(a); return pts.map(function (p) { var x = p[0] - cx, y = p[1] - cy; return [cx + x * c - y * s, cy + x * s + y * c]; }); },
    /* le point d'un tracé à une fraction t de sa longueur, avec sa direction */
    le_long: function (pts, t) {
      var L = polyLen(pts) * Math.max(0, Math.min(1, t)), acc = 0;
      for (var i = 1; i < pts.length; i++) {
        var l = dist(pts[i - 1], pts[i]);
        if (acc + l >= L || i === pts.length - 1) { var u = l ? Math.min(1, (L - acc) / l) : 0, p = mixPt(pts[i - 1], pts[i], u); return { x: p[0], y: p[1], a: Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) }; }
        acc += l;
      }
      return { x: pts[0][0], y: pts[0][1], a: 0 };
    },
    dedans: function (pts, x, y) {
      var c = false;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var a = pts[i], b = pts[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
      }
      return c;
    },
    boite: function (pts) { var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }); return { x0: x0, y0: y0, x1: x1, y1: y1 }; }
  };

  /* ——— Le trait vivant le long de n'importe quel tracé ———
     o : amp (tremblement), bow (ventre du trait), over (dépasse aux bouts), step (longueur d'un geste),
         closed (forme fermée : la main repasse un peu sur le début, comme les cercles validés),
         overlap (part du tour repassée, 0,05 par défaut). Rend des points, déjà agités. */
  function wobble(pts, seed, o) {
    var r = rng(seed), n = noise1(seed + 1), step = o.step || 22, freq = o.freq || 0.7 / step, amp = o.amp || 0;
    var P = pts.map(function (p) { return [p[0], p[1]]; }), N = pts.length, bow = 0;
    if (o.closed) {
      P.push([pts[0][0], pts[0][1]]);
      var ov = (o.overlap == null ? 0.05 : o.overlap) * polyLen(P), acc = 0;
      for (var i = 0; acc < ov && i < 4 * N; i++) {
        var a = pts[i % N], b = pts[(i + 1) % N], l = dist(a, b);
        if (acc + l >= ov) { P.push(mixPt(a, b, l ? (ov - acc) / l : 0)); break; }
        P.push([b[0], b[1]]); acc += l;
      }
    } else if (P.length > 1) {
      var e0 = (o.over || 0) * (0.2 + r()), e1 = (o.over || 0) * (0.2 + r()), A = P[0], B = P[1], Y = P[P.length - 2], Z = P[P.length - 1];
      var la = dist(A, B) || 1, lz = dist(Y, Z) || 1;
      P[0] = [A[0] - (B[0] - A[0]) / la * e0, A[1] - (B[1] - A[1]) / la * e0];
      P[P.length - 1] = [Z[0] + (Z[0] - Y[0]) / lz * e1, Z[1] + (Z[1] - Y[1]) / lz * e1];
      bow = (r() * 2 - 1) * (o.bow || 0);
    }
    var S = [], tot = 0;
    for (var k = 0; k < P.length - 1; k++) {
      var p = P[k], q = P[k + 1], len = dist(p, q), m = Math.max(P.length === 2 ? 3 : 1, Math.round(len / step));
      for (var j = 0; j < m; j++) S.push([p[0] + (q[0] - p[0]) * j / m, p[1] + (q[1] - p[1]) * j / m, tot + len * j / m]);
      tot += len;
    }
    S.push([P[P.length - 1][0], P[P.length - 1][1], tot]);
    var L = tot || 1;
    return S.map(function (q, i) {
      var a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      var off = amp * n(q[2] * freq) + bow * Math.sin(Math.PI * q[2] / L) + (o.closed ? amp * 0.5 * q[2] / L : 0);
      return [q[0] - dy / l * off, q[1] + dx / l * off];
    });
  }
  /* Le chemin SVG d'un trait vivant. o.sharp : chaque côté est un geste à part qui dépasse aux coins
     (comme les rectangles des post-it) ; sinon un seul geste continu. */
  function handPath(pts, seed, o) {
    if (!o.sharp) return curve(wobble(pts, seed, o));
    var P = o.closed ? pts.concat([pts[0]]) : pts, out = [];
    for (var i = 0; i < P.length - 1; i++) out.push(curve(wobble([P[i], P[i + 1]], seed + 11 * (i + 1), Object.assign({}, o, { closed: false }))));
    return out.join(' ');
  }
  /* Catmull-Rom échantillonné finement (pour les contours de plume). */
  function crSample(pts, fine) {
    if (pts.length < 2) return pts.slice();
    var P = [pts[0]].concat(pts, [pts[pts.length - 1]]), out = [];
    for (var i = 1; i < P.length - 2; i++) {
      var p0 = P[i - 1], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2], m = Math.max(1, Math.ceil(dist(p1, p2) / fine));
      for (var j = 0; j < m; j++) {
        var t = j / m, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(function (c) { return 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3); }));
      }
    }
    out.push(pts[pts.length - 1].slice());
    return out;
  }
  /* ——— La plume : un trait plein qui s'affine, comme un pinceau ou une plume trempée ———
     o : w (largeur au plus fort), taper [début, fin] (part de la longueur où le trait naît et meurt),
         tip (largeur des pointes, en part de w), pressure (la main appuie plus ou moins), + amp, bow, over, step. */
  function plumePath(pts, seed, o) {
    o = Object.assign({ w: 3, taper: [0.2, 0.4], tip: 0.06, pressure: 0.25 }, o);
    var sp = crSample(wobble(pts, seed, o), Math.max(0.4, o.w * 0.5)), n2 = noise1(seed + 5), pf = o.pfreq || 0.7 / (o.step || 22);
    var cum = [0]; for (var i = 1; i < sp.length; i++) cum.push(cum[i - 1] + dist(sp[i - 1], sp[i]));
    var L = cum[cum.length - 1] || 1, left = [], right = [], ang = [];
    sp.forEach(function (p, i) {
      var a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)], th = Math.atan2(b[1] - a[1], b[0] - a[0]), t = cum[i] / L;
      var tin = o.taper[0] > 0 ? sstep(t / o.taper[0]) : 1, tout = o.taper[1] > 0 ? sstep((1 - t) / o.taper[1]) : 1;
      var w = o.w * Math.max(o.tip, Math.min(tin, tout)) * Math.max(0.2, 1 + o.pressure * n2(cum[i] * pf)) / 2;
      left.push([p[0] - Math.sin(th) * w, p[1] + Math.cos(th) * w, w]); right.push([p[0] + Math.sin(th) * w, p[1] - Math.cos(th) * w, w]); ang.push(th);
    });
    var cap = function (p, th, w, from) { var out = []; for (var k = 1; k < 4; k++) { var a = from - Math.PI * k / 4; out.push([p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w]); } return out; };
    var e = sp.length - 1, outline = left.map(function (q) { return [q[0], q[1]]; })
      .concat(cap(sp[e], ang[e], left[e][2], ang[e] + Math.PI / 2))
      .concat(right.slice().reverse().map(function (q) { return [q[0], q[1]]; }))
      .concat(cap(sp[0], ang[0], left[0][2], ang[0] - Math.PI / 2));
    return curve(orient(outline), true);
  }
  /* Une forme pleine au bord tracé à la main (pas de dépassement : c'est de l'encre posée). */
  function fillPath(pts, seed, o) { return curve(orient(wobble(pts, seed, Object.assign({}, o, { closed: true, overlap: 0, over: 0, bow: 0 })).slice(0, -1)), true); }
  /* Les segments de hachures qui tombent dans une forme (angle en radians, gap = écart). */
  function hatchSegs(poly, angle, gap, shift) {
    var ca = Math.cos(angle), sa = Math.sin(angle), proj = function (p) { return -sa * p[0] + ca * p[1]; };
    var lo = Infinity, hi = -Infinity; poly.forEach(function (p) { var v = proj(p); lo = Math.min(lo, v); hi = Math.max(hi, v); });
    var out = [];
    for (var s = lo + gap * (0.5 + (shift || 0)); s < hi; s += gap) {
      var us = [];
      for (var i = 0; i < poly.length; i++) {
        var a = poly[i], b = poly[(i + 1) % poly.length], va = proj(a) - s, vb = proj(b) - s;
        if ((va < 0) !== (vb < 0)) { var t = va / (va - vb), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; us.push(ca * x + sa * y); }
      }
      us.sort(function (p, q) { return p - q; });
      for (var k = 0; k + 1 < us.length; k += 2) out.push([[-sa * s + ca * us[k], ca * s + sa * us[k]], [-sa * s + ca * us[k + 1], ca * s + sa * us[k + 1]]]);
    }
    return out;
  }

  /* ——— Les styles de trait ———
     passes : [épaisseur, opacité, pointillé?] — la première est le trait, les suivantes ses fantômes.
     « vivant » et « encre » reprennent exactement les contours validés des post-it. */
  var STYLES = {
    vivant: { amp: 2.1, bow: 3.4, over: 7, step: 22, passes: [[1.35, .92], [.6, .3]] },
    encre: { amp: 2.1, bow: 3.4, over: 7, step: 22, passes: [[1.5, .95], [.95, .5], [.7, .26], [.8, .36]], echo: [5, 6], echoW: 1, echoOp: .18 },
    pointille: { amp: 2.1, bow: 3.4, over: 7, step: 22, passes: [[1.7, .85, '0.4 5.4'], [.6, .14]] },
    fin: { amp: 1.2, bow: 2, over: 4, step: 18, passes: [[.6, .75]] },
    icone: { amp: .45, bow: .6, over: .9, step: 5, passes: [[1.5, .95]] },
    icone_vivant: { amp: .45, bow: .6, over: .9, step: 5, passes: [[1.5, .95], [.6, .3]] }
  };
  var PASS_SEEDS = [0, 7, 13, 19, 23];
  function style(o) { o = o || {}; return Object.assign({}, STYLES[o.style || 'vivant'], o); }

  Pen.prototype.graine = function () { this.sd = (Math.imul(this.sd, 1664525) + 1013904223) >>> 0; return this.sd; };
  Pen.prototype._sd = function (o) { return o && o.seed != null ? o.seed : this.graine(); };
  /* Dessiner en couleur papier : pour réserver du blanc dans l'encre (gomme, griffure, reflet). */
  Pen.prototype.gomme = function (fn) { var c = this.col; this.col = 'paper'; fn(); this.col = c; };
  /* L'écho fantôme : le même dessin, décalé et très pâle (comme sous les post-it « encre »). */
  Pen.prototype.echo = function (fn, o) {
    o = Object.assign({ dx: 5, dy: 6, op: .12 }, o);
    var tf = this.tf, k = this.opk; this.tf = tf + ' translate(' + o.dx + ' ' + o.dy + ')'; this.opk = k * o.op; fn(); this.tf = tf; this.opk = k;
  };
  /* Un trait, avec toutes ses passes. o.closed pour une forme fermée, o.sharp pour des coins en gestes séparés. */
  Pen.prototype.trait = function (pts, o) {
    o = style(o); var sd = this._sd(o), self = this, ep = o.epaisseur || 1, ink = o.encre || 1;
    o.passes.forEach(function (ps, k) { self.s(handPath(pts, sd + PASS_SEEDS[k % PASS_SEEDS.length], o), ps[0] * ep, Math.min(1, ps[1] * ink), ps[2] || o.dash); });
    if (o.echo) this.echo(function () { self.s(handPath(pts, sd + 40, o), (o.echoW || .8) * ep, 1); }, { dx: o.echo[0], dy: o.echo[1], op: o.echoOp || .12 });
    return this;
  };
  Pen.prototype.forme = function (pts, o) { return this.trait(pts, Object.assign({ closed: true }, o)); };
  Pen.prototype.ligne = function (x0, y0, x1, y1, o) { return this.trait([[x0, y0], [x1, y1]], o); };
  Pen.prototype.cercle = function (cx, cy, r, o) { var sd = this._sd(o); return this.trait(Formes.cercle(cx, cy, r, rng(sd + 3)() * TAU), Object.assign({ closed: true }, o, { seed: sd })); };
  Pen.prototype.ellipse = function (cx, cy, rx, ry, rot, o) { var sd = this._sd(o); return this.trait(Formes.ellipse(cx, cy, rx, ry, rot, rng(sd + 3)() * TAU), Object.assign({ closed: true }, o, { seed: sd })); };
  /* La plume : trait plein qui s'affine aux bouts. */
  Pen.prototype.plume = function (pts, o) {
    o = Object.assign({ amp: 0, bow: 0, over: 0 }, o); this.f(plumePath(pts, this._sd(o), o), o.op == null ? 1 : o.op); return this;
  };
  /* Remplir une forme d'encre pleine, bord à la main. */
  Pen.prototype.remplir = function (pts, o) { o = style(o); this.f(fillPath(pts, this._sd(o), o), o.op == null ? 1 : o.op); return this; };
  /* Hachures dans une forme. o : angle (rad, 45° par défaut comme les post-it), gap, w, op, croise (deuxième passe),
     marge (raccourcit chaque hachure), + agitation du trait (amp, bow, over). */
  Pen.prototype.hachures = function (poly, o) {
    o = Object.assign({ angle: Math.PI / 4, gap: 6.5, w: .8, op: .5, amp: .35, bow: .5, over: 1, marge: 0 }, o);
    var sd = this._sd(o), self = this, angles = [o.angle].concat(o.croise ? [o.angle - Math.PI / 2] : []);
    angles.forEach(function (ang, ai) {
      hatchSegs(poly, ang, o.gap, rng(sd + ai)() * 0.6).forEach(function (sg, j) {
        var l = dist(sg[0], sg[1]); if (l <= 2 * o.marge + 0.5) return;
        var a = mixPt(sg[0], sg[1], o.marge / l), b = mixPt(sg[0], sg[1], 1 - o.marge / l);
        self.s(handLine(a[0], a[1], b[0], b[1], sd + 60 + j + ai * 997, { amp: o.amp, bow: o.bow, over: o.over }), o.w, o.op);
      });
    });
    return this;
  };
  /* Pointillés (stipple) dans une forme : la densité fait le gris, sans jamais sortir de l'encre.
     o : gap (écart moyen), r [min, max], op, fondu { de: [x, y], a: [x, y] } (de plein à vide), densite (0–1). */
  Pen.prototype.pointilles = function (poly, o) {
    o = Object.assign({ gap: 4, r: [.35, .8], op: 1, densite: 1 }, o);
    var r = rng(this._sd(o)), bb = Formes.boite(poly), F = o.fondu, fd = F ? [F.a[0] - F.de[0], F.a[1] - F.de[1]] : null, fl = F ? fd[0] * fd[0] + fd[1] * fd[1] || 1 : 1, d = [];
    for (var y = bb.y0; y <= bb.y1; y += o.gap) for (var x = bb.x0; x <= bb.x1; x += o.gap) {
      var px = x + (r() - .5) * o.gap * .9, py = y + (r() - .5) * o.gap * .9;
      if (!Formes.dedans(poly, px, py)) continue;
      var dens = o.densite;
      if (F) dens *= 1 - Math.max(0, Math.min(1, ((px - F.de[0]) * fd[0] + (py - F.de[1]) * fd[1]) / fl));
      if (r() > dens) continue;
      d.push(circleD(px, py, o.r[0] + (o.r[1] - o.r[0]) * r()));
    }
    if (d.length) this.f(d.join(' '), o.op);
    return this;
  };
  /* Le grain du papier dans une forme : des points minuscules et pâles. */
  Pen.prototype.grain = function (poly, o) { return this.pointilles(poly, Object.assign({ gap: 2.2, r: [.2, .45], op: .35, densite: .55 }, o)); };
  /* Une tache d'encre : bord irrégulier, quelques gouttes autour. o : agitation (part du rayon), gouttes. */
  Pen.prototype.tache = function (cx, cy, rad, o) {
    o = Object.assign({ agitation: .14, gouttes: 5, op: 1 }, o);
    var sd = this._sd(o), n = noise1(sd), m = noise1(sd + 9), N = Math.max(28, Math.round(rad * .9)), pts = [], a0 = rng(sd + 2)() * 97;
    for (var i = 0; i < N; i++) {
      var a = i / N * TAU, t = a / TAU; /* grosses bosses lentes + quelques renflements, jamais de dents ; le tour se referme sans couture */
      var lp = function (f, k) { return (1 - t) * f(a0 + k * a) + t * f(a0 + k * (a - TAU)); };
      var rr = rad * (1 + o.agitation * lp(n, 1.6) + o.agitation * 1.1 * Math.pow(Math.max(0, lp(m, 2.7)), 2));
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    this.f(curve(orient(pts), true), o.op);
    if (o.gouttes) this.eclaboussures(cx, cy, rad * (1 + o.agitation), { n: o.gouttes, seed: sd + 17, op: o.op });
    return this;
  };
  /* Gouttes projetées autour d'un point : plus loin, plus petites ; parfois une petite traînée. */
  Pen.prototype.eclaboussures = function (cx, cy, rad, o) {
    o = Object.assign({ n: 6, taille: 1, op: 1, loin: .7 }, o);
    var r = rng(this._sd(o)), k = Math.max(0.4, rad / 30) * o.taille;
    for (var i = 0; i < o.n; i++) {
      var a = r() * TAU, f = r(), d = rad * (1.08 + o.loin * f), s = (2.2 - 1.6 * f) * k * (0.5 + r() * 0.7);
      this.dot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s, o.op);
      if (r() < .3) this.dot(cx + Math.cos(a) * (d + s * 2.6), cy + Math.sin(a) * (d + s * 2.6), s * .45, o.op);
    }
    return this;
  };
  /* Une coulure : l'encre descend et finit en pointe (o.goutte : une perle au bout). o.angle : direction (bas par défaut). */
  Pen.prototype.coulure = function (x, y, longueur, o) {
    o = Object.assign({ w: 3.6, angle: Math.PI / 2, goutte: false, amp: .6, step: 10 }, o);
    var sd = this._sd(o), c = Math.cos(o.angle), s = Math.sin(o.angle), pts = [];
    for (var i = 0; i <= 4; i++) pts.push([x + c * longueur * i / 4, y + s * longueur * i / 4]);
    this.f(plumePath(pts, sd, { w: o.w, taper: [0, .9], tip: .04, pressure: .3, amp: o.amp, step: o.step }), o.op == null ? 1 : o.op);
    if (o.goutte) this.dot(x + c * longueur * .92, y + s * longueur * .92, o.w * .55, o.op);
    return this;
  };
  /* Une traînée de points le long d'un segment, qui grossissent (r0 → r1). */
  Pen.prototype.trainee = function (p0, p1, o) {
    o = Object.assign({ n: 7, r0: .5, r1: 2.6, op: 1, ecart: 1 }, o);
    var r = rng(this._sd(o));
    for (var i = 0; i < o.n; i++) {
      var t = o.n === 1 ? 1 : Math.pow(i / (o.n - 1), o.ecart), p = mixPt(p0, p1, t), rr = o.r0 + (o.r1 - o.r0) * (o.n === 1 ? 1 : i / (o.n - 1));
      this.dot(p[0] + (r() - .5) * rr * .3, p[1] + (r() - .5) * rr * .3, rr * (0.88 + r() * 0.24), o.op);
    }
    return this;
  };
  /* Un nœud de réseau : 'plein' (point), 'creux' (anneau rempli de papier), 'double' (anneau + point). */
  Pen.prototype.noeud = function (x, y, rad, o) {
    o = Object.assign({ forme: 'creux', w: .9, amp: Math.min(.5, rad * .08) }, o);
    var sd = this._sd(o);
    if (o.forme === 'plein') { this.dot(x, y, rad, o.op); return this; }
    this.fs(handCircle(x, y, rad, sd, o.amp, 1.02), 'paper', o.w);
    if (o.forme === 'double') this.dot(x, y, rad * .45, o.op);
    return this;
  };
  /* Un faisceau : n traits fins qui suivent le même tracé en s'écartant ; le noir naît de leur accumulation.
     o : n, ecart (écart maximal), w, op [min, max], + agitation de chaque fil. */
  Pen.prototype.faisceau = function (pts, o) {
    o = Object.assign({ n: 9, ecart: 8, w: .5, op: [.12, .55], amp: 1, bow: 2, over: 3, step: 16 }, o);
    var sd = this._sd(o), r = rng(sd), base = wobble(pts, sd + 1, Object.assign({}, o, { amp: 0, bow: 0, over: 0 }));
    for (var k = 0; k < o.n; k++) {
      var nk = noise1(sd + 31 * (k + 1)), lane = (r() * 2 - 1), cum = 0;
      var fil = base.map(function (p, i) {
        var a = base[Math.max(0, i - 1)], b = base[Math.min(base.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        if (i) cum += dist(base[i - 1], p);
        var off = o.ecart * (lane * .6 + .4 * nk(cum * .02));
        return [p[0] - dy / l * off, p[1] + dx / l * off];
      });
      this.s(handPath(fil, sd + 100 + k, o), o.w * (0.6 + r() * 0.8), o.op[0] + (o.op[1] - o.op[0]) * r());
    }
    return this;
  };
  /* Anneaux concentriques qui vibrent de plus en plus vers l'extérieur (sceaux, relief d'une onde). */
  Pen.prototype.anneaux = function (cx, cy, r0, r1, o) {
    o = Object.assign({ n: 6, agitation: [.4, 4], w: [1.2, .5], op: [.9, .35], turns: 1.03 }, o);
    var sd = this._sd(o);
    for (var k = 0; k < o.n; k++) {
      var t = o.n === 1 ? 0 : k / (o.n - 1), L = function (v) { return v[0] + (v[1] - v[0]) * t; };
      this.s(handCircle(cx, cy, r0 + (r1 - r0) * t, sd + 13 * k, L(o.agitation), o.turns), L(o.w), L(o.op));
    }
    return this;
  };
  /* Une onde (forme sonore) : plusieurs vagues superposées, déphasées. o : amp, periode, n, enveloppe, w, op. */
  Pen.prototype.onde = function (x0, x1, y, o) {
    o = Object.assign({ amp: 10, periode: 24, n: 3, enveloppe: 'fuseau', w: .8, op: [.85, .3], dephase: .9, style: 'fin' }, o);
    var sd = this._sd(o);
    for (var k = 0; k < o.n; k++) {
      var t = o.n === 1 ? 0 : k / (o.n - 1);
      this.trait(Formes.vague(x0, x1, y, o.amp * (1 - .25 * t), o.periode, k * o.dephase, o.enveloppe), { style: o.style, seed: sd + 7 * k, passes: [[o.w, o.op[0] + (o.op[1] - o.op[0]) * t]], amp: o.amp * .06, bow: 0, over: 0, step: o.periode / 6 });
    }
    return this;
  };

  /* ——— Rendu ———
     calques → SVG (texte) ou canvas. Les couleurs viennent du thème ; { ink: 'currentColor', paper: '…' }
     donne une icône qui prend la couleur du texte autour d'elle. */
  function attr(v) { return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function toSVG(layers, o) {
    o = Object.assign({ x: 0, y: 0, w: 24, h: 24 }, o);
    var W = o.size || o.w, H = o.size ? o.size * o.h / o.w : o.h, out = [], anim = !!o.anime, dur = o.duree || 1.4, n = layers.length;
    out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [o.x, o.y, o.w, o.h].join(' ') + '" width="' + W + '" height="' + H + '"' + (anim ? ' class="encre-anime"' : '') + (o.titre ? ' role="img" aria-label="' + attr(o.titre) + '"' : ' aria-hidden="true"') + '>');
    if (anim) out.push('<style>.encre-anime .t{stroke-dasharray:1;stroke-dashoffset:1;animation:encre-trace ease-out forwards}.encre-anime .p{animation:encre-pose ease-out backwards}@keyframes encre-trace{to{stroke-dashoffset:0}}@keyframes encre-pose{from{opacity:0}}@media (prefers-reduced-motion:reduce){.encre-anime .t{stroke-dashoffset:0;animation:none}.encre-anime .p{animation:none}}</style>');
    if (o.fond) out.push('<rect x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '" fill="' + attr(o.fond) + '"/>');
    layers.forEach(function (l, i) {
      var a = ' d="' + attr(l.d) + '" fill="' + attr(l.fill) + '" stroke="' + attr(l.stroke) + '"';
      if (l.stroke !== 'none') a += ' stroke-width="' + l.sw + '" stroke-linecap="round" stroke-linejoin="round"' + (l.dash && l.dash !== 'none' ? ' stroke-dasharray="' + l.dash + '"' : '');
      if (l.op !== 1) a += ' opacity="' + l.op + '"';
      if (l.tf && l.tf !== 'translate(0 0)') a += ' transform="' + attr(l.tf) + '"';
      if (anim) {
        var delay = (dur * 0.7 * i / Math.max(1, n)).toFixed(3), len = (dur * 0.45).toFixed(3);
        if (l.stroke !== 'none' && l.fill === 'none' && (!l.dash || l.dash === 'none')) a += ' pathLength="1" class="t" style="animation-delay:' + delay + 's;animation-duration:' + len + 's"';
        else a += ' class="p" style="animation-delay:' + delay + 's;animation-duration:' + len + 's"';
      }
      out.push('<path' + a + '/>');
    });
    out.push('</svg>');
    return out.join('');
  }
  function applyTf(ctx, tf) {
    var re = /(translate|scale|rotate)\(([^)]*)\)/g, m;
    while ((m = re.exec(tf || ''))) {
      var v = m[2].trim().split(/[\s,]+/).map(Number);
      if (m[1] === 'translate') ctx.translate(v[0] || 0, v[1] || 0);
      else if (m[1] === 'scale') ctx.scale(v[0], v.length > 1 ? v[1] : v[0]);
      else { if (v.length > 2) ctx.translate(v[1], v[2]); ctx.rotate(v[0] * Math.PI / 180); if (v.length > 2) ctx.translate(-v[1], -v[2]); }
    }
  }
  /* o : x, y, w, h (la zone dessinée), size (côté du canvas en pixels), fond (couleur, sinon transparent), canvas. */
  function toCanvas(layers, o) {
    o = Object.assign({ x: 0, y: 0, w: 24, h: 24, size: 512 }, o);
    var cv = o.canvas || document.createElement('canvas'), k = o.size / Math.max(o.w, o.h);
    cv.width = Math.round(o.w * k); cv.height = Math.round(o.h * k);
    var ctx = cv.getContext('2d');
    if (o.fond) { ctx.fillStyle = o.fond; ctx.fillRect(0, 0, cv.width, cv.height); }
    layers.forEach(function (l) {
      ctx.save(); ctx.scale(k, k); ctx.translate(-o.x, -o.y); applyTf(ctx, l.tf); ctx.globalAlpha = l.op == null ? 1 : l.op;
      var p = new Path2D(l.d);
      if (l.fill !== 'none') { ctx.fillStyle = l.fill; ctx.fill(p); }
      if (l.stroke !== 'none') {
        ctx.strokeStyle = l.stroke; ctx.lineWidth = l.sw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.setLineDash(l.dash && l.dash !== 'none' ? l.dash.split(/[\s,]+/).map(Number) : []); ctx.stroke(p);
      }
      ctx.restore();
    });
    return cv;
  }
  /* Raccourci v2 : dessiner, puis rendre. o : theme, seed (la graine du dessin), fusion, + options de toSVG / toCanvas. */
  function dessin(fn, o) {
    o = o || {}; var pen = new Pen(o.seed == null ? 1 : o.seed); fn(pen, Formes);
    return pen.layers(o.theme || 'papier', { fusion: o.fusion || (o.anime ? 'aucune' : 'suite') });
  }
  function svg(fn, o) { return toSVG(dessin(fn, o), o); }
  function canvas(fn, o) { return toCanvas(dessin(fn, o), o); }

  g.Encre = {
    THEMES: THEMES, STROKE: STROKE, CONTOURS: CONTOURS, FONDS: FONDS, DETAILS: DETAILS, SIGIL_M1: SIGIL_M1,
    hash: hash, rng: rng, Pen: Pen, note: note, sigil: sigil, icon: icon, sticker: sticker, check: check, draw: draw,
    handRect: handRect, handCircle: handCircle, handLine: handLine,
    /* v2 */
    VERSION: 2, STYLES: STYLES, Formes: Formes, noise1: noise1, curve: curve,
    wobble: wobble, handPath: handPath, plumePath: plumePath, fillPath: fillPath, hatchSegs: hatchSegs,
    toSVG: toSVG, toCanvas: toCanvas, dessin: dessin, svg: svg, canvas: canvas
  };
})(typeof window !== 'undefined' ? window : globalThis);
