/* Note Book — l'encre. Fabrique des tracés à la main sous forme de calques SVG (chemin + style).
   Chaque élément a un numéro de tirage : son trait est unique et toujours le même.
   v1 : la base de l'artéfact Note Book (post-it, sceaux, icônes provisoires), mêmes tirages.
        Depuis : contour « encre » un poil plus marqué, et trois contours de plus (onde, ruban, aiguille), des fonds dessinés
        (voile, écolier) et des fonds de matière calculés au pixel (grain, aquarelle,
        sale : une image sous les calques, note().img).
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
  /* Un tracé très dense (points à moins d'un pixel) : une ligne brisée en coordonnées relatives, au dixième.
     À l'œil c'est la même courbe que curve(), en quatre fois moins lourd. */
  function polyD(pts, closed) {
    var px = Math.round(pts[0][0] * 10), py = Math.round(pts[0][1] * 10), d = 'M' + px / 10 + ' ' + py / 10 + 'l';
    for (var i = 1; i < pts.length; i++) {
      var x = Math.round(pts[i][0] * 10), y = Math.round(pts[i][1] * 10), dx = (x - px) / 10, dy = (y - py) / 10;
      d += (i > 1 && dx >= 0 ? ' ' : '') + dx + (dy >= 0 ? ' ' : '') + dy; px = x; py = y;
    }
    return d + (closed ? 'z' : '');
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
  var FONDS = { aucun: 'Aucun', grain: 'Grain', plein: 'Plein', aquarelle: 'Aquarelle', voile: 'Voile', ecolier: 'Écolier', sale: 'Sale' };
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
    var r = rng(seed + 501), C = coins(w, h, seed, STROKE.amp * .8);
    for (var i = 0; i < 4; i++) ondeCote(pen, C[i], C[(i + 1) % 4], seed + 11 * (i + 1), r);
  }
  /* un côté d'onde, de a à b (sd : la graine du côté ; r : le hasard partagé du contour) */
  function ondeCote(pen, a, b, sd, r) {
    var O = { amp: .5, bow: 1, over: 6, step: 12 }, L = dist(a, b), amp = Math.min(12, L * (.017 + r() * .01)), per = 28 + r() * 26, ph = r() * TAU;
    var vague = function (A, P, PH) { return cote(a, b, function (t, Lg) { return A * Math.pow(Math.sin(Math.PI * t), 1.4) * Math.sin(TAU * t * Lg / P + PH); }); };
    pen.s(handPath(vague(amp, per, ph), sd, O), 1.3, .92);
    var fantomes = 1 + Math.floor(amp / 2.6), PASS = [[.85, .42], [.65, .24], [.55, .16], [.5, .11], [.45, .08]];
    for (var k = 1; k <= fantomes; k++) {
      var ps = PASS[Math.min(k - 1, PASS.length - 1)];
      pen.s(handPath(vague(amp * (1 + .22 * k * (r() - .35)), per * (1 + (r() - .5) * .06), ph + (r() - .5) * .5 * k), sd + 7 * k, O), ps[0], ps[1]);
    }
  }
  function contourRuban(pen, w, h, seed) {
    var r = rng(hash('ruban' + seed)), C = coins(w, h, seed, 1.4);
    for (var i = 0; i < 4; i++) rubanCote(pen, C[i], C[(i + 1) % 4], seed, i, r);
  }
  /* un côté de ruban, de a à b (i : le numéro du côté, qui entre dans ses graines) */
  function rubanCote(pen, a, b, seed, i, r) {
    var O = { amp: .3, bow: .6, over: 3, step: 16 }, OPS = [.16, .24, .32], L = dist(a, b), nR = 2 + (L > 200 && r() < .6 ? 1 : 0);
    for (var q = 0; q < nR; q++) {
      var nc = noise1(seed + 1000 + 97 * i + 13 * q), nw = noise1(seed + 2000 + 97 * i + 13 * q);
      var f1 = 1 / (45 + r() * 50), f2 = 1 / (26 + r() * 34), o1 = r() * 60, o2 = r() * 60;
      var W = Math.min(16, 5 + L * .035) * (.5 + r() * .7), D = Math.min(10, 2.5 + L * .02) * (.5 + r() * .9), n = 13 + Math.floor(r() * 9);
      for (var k = 0; k < n; k++) {
        var s0 = -Math.cos(Math.PI * k / (n - 1)), bord = k === 0 || k === n - 1;
        var fil = cote(a, b, function (t, Lg) { var x = t * Lg; return Math.pow(Math.sin(Math.PI * t), .5) * (D * nc(o1 + x * f1) + s0 * W * nw(o2 + x * f2)); }, 12);
        pen.s(handPath(fil, seed + 31 * i + 7 * q + k, O), bord ? .45 : .3, bord ? .6 : OPS[Math.floor(r() * 3)]);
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
  /* Voile (réf. 7u) : des bandes translucides qui ondulent autour d'une même ligne, comme des enveloppes de son superposées. */
  function fondVoile(pen, w, h, seed) {
    var r = rng(hash('voile' + seed)), cy = h * (.46 + r() * .08), nb = 4 + Math.floor(r() * 3), tilt = (r() - .5) * h * .12;
    for (var k = 0; k < nb; k++) {
      var cent = k === nb - 1, A = h * (cent ? .06 + r() * .06 : .2 + r() * .26), B = h * (cent ? .06 + r() * .06 : .18 + r() * .28), P = 26 + r() * 60, ph = r() * TAU, ph2 = r() * TAU;
      var nz = noise1(hash('voile' + seed + '-' + k)), top = [], bot = [], n = Math.ceil(w / 4);
      for (var i = 0; i <= n; i++) {
        var t = i / n, x = t * w, env = Math.pow(Math.sin(Math.PI * (.04 + t * .92)), .35), m = .55 + .45 * nz(x * .02), y0 = cy + tilt * (t - .5);
        top.push([x, Math.max(4, y0 - env * A * m * (.6 + .4 * Math.sin(TAU * x / P + ph)))]);
        bot.push([x, Math.min(h - 4, y0 + env * B * m * (.6 + .4 * Math.sin(TAU * x / (P * 1.13) + ph2)))]);
      }
      pen.f(curve(orient(top.concat(bot.reverse())), true), OPQ(cent ? .06 + r() * .025 : .032 + r() * .03));
    }
  }
  /* Écolier : des lignes à la plume, calées sous les lignes de texte ; la plume appuie et relâche, parfois la main se lève. Parfois une marge. */
  function fondEcolier(pen, w, h, seed, o) {
    var r = rng(hash('ecolier' + seed)), gap = (o && o.interligne) || 24.65, y = (o && o.premiere) || 40, k = 0;
    var trait = function (x0, y0, x1, y1, sd) {
      /* une ligne à la plume : elle appuie et relâche, monte ou descend un peu, et parfois la main se lève en route */
      var coupe = r() < .3 ? x0 + (x1 - x0) * (.3 + r() * .4) : null, op = OPQ(.2 + r() * .1), pas = [[x0, y0, coupe == null ? x1 : coupe + (r() - .3) * 4]];
      if (coupe != null) pas.push([coupe + (r() - .6) * 5, y0 + (r() - .5) * 1.4, x1]);
      pas.forEach(function (p, j) {
        var ya = p[1], yb = p[1] + (y1 - y0) * (p[2] - p[0]) / Math.max(1, x1 - x0) + (r() - .5) * 1.2;
        pen.plume([[p[0], ya], [(p[0] + p[2]) / 2, (ya + yb) / 2 + (r() - .5) * 1.6], [p[2], yb]], { seed: sd + j, w: .75 + r() * .35, taper: [.04 + r() * .06, .08 + r() * .1], tip: .3, pressure: .45, amp: .7, bow: 1.2, over: 1.5, step: 18, op: op });
      });
    };
    for (; y < h - 7; y += gap, k++) { var x0 = 4 + r() * 10, x1 = w - 4 - r() * 10; trait(x0, y + (r() - .5) * 1.5, x1, y + (r() - .5) * 2.5, hash('ligne' + seed + '-' + k)); }
    if (r() < .5) { var mx = 11 + r() * 4, m0 = 4 + r() * 8, m1 = h - 4 - r() * 8; pen.plume([[mx, m0], [mx + (r() - .5) * 1.5, (m0 + m1) / 2], [mx + (r() - .5) * 2, m1]], { seed: hash('marge' + seed), w: .8, taper: [.05, .1], tip: .3, pressure: .4, amp: .6, bow: 1, over: 1, step: 18, op: .17 }); }
  }
  var FOND_DESSIN = { voile: fondVoile, ecolier: fondEcolier };
  /* ═════════════════════ La matière : des fonds calculés au pixel ═════════════════════
     Les fonds qui sont de la matière (grain, aquarelle, papier épais, sale) ne se dessinent pas avec des formes :
     ils se calculent point par point, avec du bruit, des déformations et des seuils, comme le papier et l'eau.
     Sortie : une image (WebP, sinon PNG) à l'encre du thème, transparente ailleurs, deux fois plus fine que l'écran.
     Elle se pose sous les calques du post-it. Le tirage décide de tout ; même tirage, même image (gardée en cache). */
  function perlin(seed) {
    var r = rng(hash('perlin' + seed)), P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256), i, j, t;
    for (i = 0; i < 256; i++) P[i] = i;
    for (i = 255; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = P[i]; P[i] = P[j]; P[j] = t; }
    for (i = 0; i < 256; i++) { P[i + 256] = P[i]; var a = r() * TAU; GX[i] = Math.cos(a); GY[i] = Math.sin(a); }
    return function (x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
      var u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
      var a = P[P[X] + Y], b = P[P[X + 1] + Y], c = P[P[X] + Y + 1], d = P[P[X + 1] + Y + 1];
      var n00 = GX[a] * xf + GY[a] * yf, n10 = GX[b] * (xf - 1) + GY[b] * yf, n01 = GX[c] * xf + GY[c] * (yf - 1), n11 = GX[d] * (xf - 1) + GY[d] * (yf - 1);
      var x1 = n00 + u * (n10 - n00), x2 = n01 + u * (n11 - n01);
      return (x1 + v * (x2 - x1)) * 1.42;
    };
  }
  function fbm(N, x, y, oct) { var s = 0, a = .5, f = 1, t = 0; for (var o = 0; o < oct; o++) { s += a * N(x * f + o * 17.3, y * f - o * 9.1); t += a; a *= .5; f *= 2.03; } return s / t; }
  function sst(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  /* Un bruit blanc légèrement aggloméré (des grains d'un pixel et demi, pas des pixels nus), centré sur 0. */
  function grainField(W, H, r) {
    var a = new Float32Array(W * H), b = new Float32Array(W * H), i, x, y;
    for (i = 0; i < a.length; i++) a[i] = r();
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var l = a[y * W + Math.max(0, x - 1)], c = a[y * W + x], rr = a[y * W + Math.min(W - 1, x + 1)]; b[y * W + x] = (l + 2 * c + rr) / 4; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var u = b[Math.max(0, y - 1) * W + x], m = b[y * W + x], d = b[Math.min(H - 1, y + 1) * W + x]; a[y * W + x] = ((u + 2 * m + d) / 4 - .5) * 3.4; }
    return a;
  }
  /* Un champ lent calculé sur une grille grossière (tous les pas pixels) puis lissé : les grandes formes coûtent peu. */
  function grille(W, H, s, pas, fn) {
    var gw = Math.ceil(W / pas) + 2, gh = Math.ceil(H / pas) + 2, G = new Float32Array(gw * gh);
    for (var j = 0; j < gh; j++) for (var i = 0; i < gw; i++) G[j * gw + i] = fn(i * pas / s, j * pas / s);
    return function (x, y) {
      var fx = x / pas, fy = y / pas, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, o = j * gw + i;
      return (G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + gw] * (1 - u) + G[o + gw + 1] * u) * v;
    };
  }
  /* distance signée d'un point à un polygone fermé : positive dedans */
  function distPoly(P, x, y) {
    var m = 1e9;
    for (var i = 0; i < P.length; i++) {
      var a = P[i], b = P[(i + 1) % P.length], sx = b[0] - a[0], sy = b[1] - a[1], l = sx * sx + sy * sy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * sx + (y - a[1]) * sy) / l));
      var dx = x - a[0] - sx * t, dy = y - a[1] - sy * t; m = Math.min(m, dx * dx + dy * dy);
    }
    return (Formes.dedans(P, x, y) ? 1 : -1) * Math.sqrt(m);
  }
  function rgbOf(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  /* Grain : un grain de papier fin et léger, qui vit : des amas et des clairières, de petites poussières
     agglutinées, quelques fibres. Entre un vrai grain de papier et une poussière d'encre dessinée. */
  function matGrain(A, W, H, s, seed) {
    var r = rng(hash('vraigrain' + seed)), g = grainField(W, H, r), M = perlin(seed + 11), Cl = perlin(seed + 13), P = perlin(seed + 12);
    var amas = grille(W, H, s, 3, function (px, py) { return sst(-.3, .35, fbm(Cl, px * .028, py * .028, 3)); });
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = y * W + x, cl = amas(x, y), mot = fbm(M, x / s * .025, y / s * .025, 2);
      A[i] = Math.max(0, .014 + .012 * cl + .038 * g[i] * (.5 + .5 * cl) + .01 * mot);
    }
    /* les poussières : plus nombreuses dans les amas, jamais rondes */
    var nd = Math.round(W * H / 2600);
    for (var k = 0; k < nd; k++) {
      var cx = r() * W, cy = r() * H; if (r() > .25 + .75 * amas(Math.min(W - 1, cx), Math.min(H - 1, cy))) continue;
      var rad = (.3 + r() * .45) * s, op = .16 + r() * .24, ang = r() * TAU, el = 1 + r() * 1.6;
      for (var yy = Math.max(0, Math.floor(cy - rad * el - 2)); yy < Math.min(H, cy + rad * el + 2); yy++) for (var xx = Math.max(0, Math.floor(cx - rad * el - 2)); xx < Math.min(W, cx + rad * el + 2); xx++) {
        var dx = xx - cx, dy = yy - cy, u = (dx * Math.cos(ang) + dy * Math.sin(ang)) / el, v = -dx * Math.sin(ang) + dy * Math.cos(ang), d = Math.hypot(u, v) / rad + .6 * P(xx * .7, yy * .7);
        if (d < 1) A[yy * W + xx] = Math.max(A[yy * W + xx], op * (1 - d * d));
      }
    }
    /* quelques fibres : de petits cheveux courbes, très pâles */
    var nf = 2 + Math.round(W * H / (s * s * 9000));
    for (var f = 0; f < nf; f++) {
      var fx = r() * W, fy = r() * H, a0 = r() * TAU, cour = (r() - .5) * .25, L = (3 + r() * 6) * s, opf = .14 + r() * .12;
      for (var st = 0; st < L; st += .5) {
        var aa = a0 + cour * st / s, X = Math.round(fx), Y = Math.round(fy); fx += Math.cos(aa) * .5; fy += Math.sin(aa) * .5;
        if (X >= 0 && Y >= 0 && X < W && Y < H) A[Y * W + X] = Math.max(A[Y * W + X], opf);
      }
    }
  }

  /* Aquarelle : un lavis qui prend la forme du post-it, posé d'un seul geste humide. Dedans, la densité varie
     comme des nuages ; des zones restent blanches (le papier réservé) ; là où l'eau s'est arrêtée en séchant,
     une ligne de marée fine et dentelée ; le bord extérieur fuse un peu et fonce ; le pigment granule. */
  function matAquarelle(A, W, H, s, seed, w, h, o) {
    var r = rng(hash('aquarelle-mat' + seed)), N1 = perlin(seed + 1), N2 = perlin(seed + 2), N3 = perlin(seed + 3), N4 = perlin(seed + 4), N5 = perlin(seed + 5), N6 = perlin(seed + 6), N7 = perlin(seed + 7);
    var g = grainField(W, H, r), seuil = .2 + r() * .14 + (o && o.seuil || 0), dens = .075 + r() * .04, ox = r() * 50, oy = r() * 50, pente = (r() - .5) * .8;
    /* l'eau déforme tout : chaque champ est lu à travers un courant lent */
    var cw = function (px, py) { return [px + 42 * fbm(N1, px * .009 + ox, py * .009, 3), py + 42 * fbm(N1, px * .009 + 5.2, py * .009 + oy, 3)]; };
    var C = grille(W, H, s, 3, function (px, py) { var q = cw(px, py); return .5 + .95 * fbm(N3, q[0] * .0065, q[1] * .0065, 4) + pente * (py / h - .5) * .6; });
    var Fl = grille(W, H, s, 3, function (px, py) { var q = cw(px, py); return fbm(N6, q[0] * .012 + 9, q[1] * .012, 4); });
    var Rs = grille(W, H, s, 3, function (px, py) { var q = cw(px, py); return fbm(N4, q[0] * .0075, q[1] * .0075, 4) - seuil; });
    var Mo = grille(W, H, s, 3, function (px, py) { return fbm(N7, px * .02, py * .02, 3); });
    var Be = grille(W, H, s, 3, function (px, py) { var q = cw(px, py); return 3.4 * fbm(N2, q[0] * .055, q[1] * .055, 3); });
    var Fi = grille(W, H, s, 2, function (px, py) { return .02 * fbm(N5, px * .2, py * .2, 3); });
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var px = x / s, py = y / s, i = y * W + x;
      /* la forme : le post-it, au bord qui fuse et ondule ; le pigment s'y accumule */
      var d = (o && o.pts ? distPoly(o.pts, px, py) : Math.min(px, py, w - px, h - py)) - 2.5 + Be(x, y);
      if (d < -2) { A[i] = 0; continue; }
      var forme = sst(-1.1, 1.1, d), bordExt = Math.exp(-Math.max(0, d) / 2.4);
      /* nuages de pigment, et des fleurs plus foncées aux bords doux */
      var D = Math.max(.08, C(x, y)), fl = sst(.1, .32, Fl(x, y)) * .7;
      /* le papier réservé : peu de zones, grandes ; leur bord est tantôt net (avec une marée), tantôt fondu */
      var mou = sst(-.1, .25, Mo(x, y)), t = Rs(x, y) + Fi(x, y), larg = .006 + .07 * mou;
      var reserve = sst(-larg * .3, larg, t), maree = (1 - reserve) * Math.exp(-Math.max(0, -t) / .012) * (1 - mou);
      var gran = 1 + .26 * g[i] * (.6 + .4 * D);
      A[i] = Math.max(0, (1 - reserve) * forme * (dens * (D + fl) * gran + .12 * maree + .06 * bordExt)) * (o && o.force || 1);
    }
  }
  /* Sale : quelques salissures choisies par le tirage, chacune avec sa matière : auréole d'eau ou de thé au
     dedans moucheté et à la ligne de marée, frottis de fusain fibreux, coup de pinceau sec qui se déchire,
     éclaboussures, rayures, pli, bords jaunis. Jamais une forme nette : tout est passé au bruit. */
  function matSale(A, W, H, s, seed, w, h) {
    var r = rng(hash('sale-mat' + seed)), g = grainField(W, H, r), Nm = perlin(seed + 31);
    var add = function (i, a) { A[i] = 1 - (1 - A[i]) * (1 - Math.max(0, Math.min(1, a))); };
    var GROS = ['aureole', 'aureole', 'frottis', 'pinceau', 'bords'], PETITS = ['eclaboussures', 'rayures', 'pli', 'aureole', 'eclaboussures'];
    var liste = [GROS[Math.floor(r() * GROS.length)]], np = 1 + Math.floor(r() * 3);
    for (var k = 0; k < np; k++) liste.push(PETITS[Math.floor(r() * PETITS.length)]);
    liste.forEach(function (kind, n) {
      var sd = seed * 7 + n * 101, N = perlin(sd), N2 = perlin(sd + 1), x, y, i;
      if (kind === 'aureole') {
        var R = Math.min(w, h) * (n ? .1 + r() * .1 : .22 + r() * .22), cx = R * .6 + r() * (w - R * 1.2), cy = R * .6 + r() * (h - R * 1.2), op = .06 + r() * .06;
        var x0 = Math.max(0, Math.floor((cx - R * 1.6) * s)), x1 = Math.min(W, Math.ceil((cx + R * 1.6) * s)), y0 = Math.max(0, Math.floor((cy - R * 1.6) * s)), y1 = Math.min(H, Math.ceil((cy + R * 1.6) * s));
        for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) {
          var px = x / s, py = y / s, dx = (px - cx) / R, dy = (py - cy) / R;
          var e = Math.hypot(dx, dy) - 1 - .32 * fbm(N, px / R * 1.1, py / R * 1.1, 4) - .05 * fbm(N2, px * .3, py * .3, 2);
          if (e > .2) continue; i = y * W + x;
          var dedans = sst(.02, -.02, e), maree = Math.exp(-Math.abs(e) / .025), mou = .55 + .45 * fbm(N2, px * .05, py * .05, 4);
          add(i, dedans * op * mou * (1 + .45 * g[i]) + maree * op * 1.7 * (1 + .3 * g[i]));
        }
      } else if (kind === 'frottis') {
        var Rf = Math.min(w, h) * (.18 + r() * .14), fx = Rf + r() * (w - 2 * Rf), fy = Rf * .8 + r() * (h - 1.6 * Rf), ang = r() * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang);
        for (y = Math.max(0, Math.floor((fy - Rf * 1.5) * s)); y < Math.min(H, (fy + Rf * 1.5) * s); y++) for (x = Math.max(0, Math.floor((fx - Rf * 1.5) * s)); x < Math.min(W, (fx + Rf * 1.5) * s); x++) {
          var qx = x / s - fx, qy = y / s - fy, u = (qx * ca + qy * sa) / Rf, v = (-qx * sa + qy * ca) / Rf, d2 = Math.hypot(u * .8, v * 1.25) + .35 * fbm(N, u * 1.5, v * 1.5, 3);
          if (d2 > 1.2) continue; i = y * W + x;
          var fibre = fbm(N2, u * 9, v * 26, 3) + .25 * g[i], noyau = sst(1.05, .2, d2);
          add(i, noyau * sst(.05, .45, fibre) * (.35 + .3 * r()) + noyau * .04);
        }
      } else if (kind === 'pinceau') {
        var p0 = [w * (r() * .3), h * (.2 + r() * .6)], p3 = [w * (.6 + r() * .4), h * (.2 + r() * .6)], c1 = [w * (.2 + r() * .3), h * (r() * 1.2 - .1)], c2 = [w * (.4 + r() * .3), h * (r() * 1.2 - .1)];
        var path = Formes.bezier(p0, c1, c2, p3, 70), larg = 7 + r() * 10, opP = .14 + r() * .12, cum = [0];
        for (var q = 1; q < path.length; q++) cum.push(cum[q - 1] + dist(path[q - 1], path[q]));
        var Lt = cum[cum.length - 1], bb = Formes.boite(path);
        for (y = Math.max(0, Math.floor((bb.y0 - larg) * s)); y < Math.min(H, (bb.y1 + larg) * s); y++) for (x = Math.max(0, Math.floor((bb.x0 - larg) * s)); x < Math.min(W, (bb.x1 + larg) * s); x++) {
          var pxx = x / s, pyy = y / s, bd = 1e9, bu = 0, bv = 0;
          for (q = 0; q < path.length - 1; q++) {
            var A0 = path[q], B0 = path[q + 1], sx = B0[0] - A0[0], sy = B0[1] - A0[1], ll = sx * sx + sy * sy || 1, tt = Math.max(0, Math.min(1, ((pxx - A0[0]) * sx + (pyy - A0[1]) * sy) / ll));
            var ddx = pxx - A0[0] - sx * tt, ddy = pyy - A0[1] - sy * tt, dd = ddx * ddx + ddy * ddy;
            if (dd < bd) { bd = dd; bu = cum[q] + tt * Math.sqrt(ll); bv = (sx * ddy - sy * ddx) / Math.sqrt(ll); }
          }
          var ut = bu / Lt, lw = larg * Math.sin(Math.PI * Math.min(1, ut * 1.15)) * (.8 + .3 * fbm(N, ut * 4, 0, 2));
          if (Math.abs(bv) > lw) continue; i = y * W + x;
          var poils = fbm(N2, bu * .025, bv * .55, 3) + .35 * (1 - ut) - .1, sec = sst(-.05, .25, poils);
          add(i, sec * opP * (1 + .5 * g[i]) * sst(lw, lw * .6, Math.abs(bv)));
        }
      } else if (kind === 'eclaboussures') {
        var ex = w * (.1 + r() * .8), ey = h * (.15 + r() * .7), nb = 5 + Math.floor(r() * 9), opE = .22 + r() * .16;
        for (var e2 = 0; e2 < nb; e2++) {
          var a2 = r() * TAU, dist2 = r() * r() * Math.min(w, h) * .3, rr2 = (e2 ? .4 + r() * 1.4 : 1.6 + r() * 1.8);
          var gx = ex + Math.cos(a2) * dist2, gy = ey + Math.sin(a2) * dist2;
          for (y = Math.max(0, Math.floor((gy - rr2 * 2) * s)); y < Math.min(H, (gy + rr2 * 2) * s); y++) for (x = Math.max(0, Math.floor((gx - rr2 * 2) * s)); x < Math.min(W, (gx + rr2 * 2) * s); x++) {
            var dd2 = Math.hypot(x / s - gx, y / s - gy) / rr2 + .35 * fbm(N, x / s * .9, y / s * .9, 2);
            if (dd2 < 1.15) add(y * W + x, opE * sst(1.1, .8, dd2) * (1 + .3 * g[y * W + x]));
          }
        }
      } else if (kind === 'rayures') {
        var nr = 2 + Math.floor(r() * 4);
        for (var k2 = 0; k2 < nr; k2++) {
          var ra = (r() - .5) * 1.2 + (r() < .5 ? 0 : Math.PI / 2), rl = Math.min(w, h) * (.3 + r() * .6), rx0 = r() * w, ry0 = r() * h, opR = .05 + r() * .06;
          for (var st = 0; st < rl * s; st++) {
            var tx = rx0 + Math.cos(ra) * st / s + Math.sin(ra) * 3 * fbm(N, st / s * .02, k2, 1), ty = ry0 + Math.sin(ra) * st / s;
            var X2 = Math.round(tx * s), Y2 = Math.round(ty * s); if (X2 < 0 || Y2 < 0 || X2 >= W || Y2 >= H) continue;
            if (fbm(N2, st / s * .08, k2 * 3, 2) > -.1) add(Y2 * W + X2, opR * (.7 + .6 * r()));
          }
        }
      } else if (kind === 'pli') {
        var vert = r() < .5, pos = (vert ? w : h) * (.3 + r() * .4), opL = .06 + r() * .04;
        for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
          var dl = Math.abs((vert ? x / s : y / s) - pos - 1.5 * fbm(N, (vert ? y : x) / s * .02, 0, 2)); if (dl > 2.5) continue;
          i = y * W + x; var cass = fbm(N2, (vert ? y : x) / s * .12, 0, 3);
          add(i, opL * Math.exp(-dl * 1.6) * (1 + .4 * g[i]) + (cass > .32 && dl < 1.2 ? .35 * sst(.32, .45, cass) : 0));
        }
      } else {
        for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
          var bx = x / s, by = y / s, db = Math.min(bx, by, w - bx, h - by) + 4 * fbm(N, bx * .05, by * .05, 3);
          if (db > 18) continue; i = y * W + x;
          add(i, Math.exp(-Math.max(0, db) / 5.5) * (.07 + .07 * fbm(N2, bx * .06, by * .06, 4)) * (1 + .4 * g[i]));
        }
      }
    });
    /* un voile de grain sur tout, très léger : le papier a vécu */
    for (var z = 0; z < W * H; z++) A[z] = Math.max(0, A[z] + .012 + .012 * g[z] + .01 * fbm(Nm, (z % W) / s * .02, Math.floor(z / W) / s * .02, 2));
  }

  var MATIERES = { grain: matGrain, aquarelle: matAquarelle, sale: matSale }, CACHE_MAT = {};
  /* L'image d'un fond de matière, en adresse data: (WebP, sinon PNG). null hors navigateur. */
  function matiere(kind, w, h, seed, theme, s, q, o) {
    if (!MATIERES[kind] || typeof document === 'undefined') return null;
    s = s || 2;
    var T = THEMES[theme] || THEMES.papier, key = [kind, w, h, seed, T.ink, s, q, o ? o.cle || JSON.stringify(o) : ''].join('|');
    if (CACHE_MAT[key]) return CACHE_MAT[key];
    var W = Math.round(w * s), H = Math.round(h * s), A = new Float32Array(W * H);
    MATIERES[kind](A, W, H, s, seed, w, h, o);
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), c = rgbOf(T.ink);
    for (var i = 0; i < W * H; i++) { var o = i * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = Math.round(Math.max(0, Math.min(1, A[i])) * 255); }
    ctx.putImageData(im, 0, 0);
    var url = cv.toDataURL('image/webp', q || .9);
    if (url.indexOf('data:image/webp') !== 0) url = cv.toDataURL('image/png');
    return (CACHE_MAT[key] = url);
  }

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
      /* les fonds de matière : une image à poser sous les calques (null pour les autres) */
      img: matiere(look.fond, w, h, seed, theme),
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
    if (kind === 'cafe' || kind === 'hachures') return autocollantDetail(pen, kind, seed);
    pen.fs(handCircle(20, 20, 18, seed + 5, .8, 1.0), 'paper', .9);
    var parts = [];
    if (kind === 'oeil') parts = [[[[6, 20], [13, 13.5], [20, 12], [27, 13.5], [34, 20]], true], [[[6, 20], [13, 26.5], [20, 28], [27, 26.5], [34, 20]], true]];
    if (kind === 'cle') { var c = []; for (var k = 0; k <= 14; k++) { var a = k / 14 * Math.PI * 2.1; c.push([12 + Math.cos(a) * 5.5, 20 + Math.sin(a) * 5.5]); } parts = [[c, true], [[[17.5, 20], [34, 20]], false], [[[29, 20], [29, 25]], false], [[[33, 20], [33, 24]], false]]; }
    if (kind === 'etoile') { var p = []; for (var i = 0; i <= 10; i++) { var b = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 5.5 : 12.5; p.push([20 + Math.cos(b) * rad, 20 + Math.sin(b) * rad]); } parts = [[p, false]]; }
    for (var pass = 0; pass < 2; pass++) parts.forEach(function (pt) { pen.s(jitterLine(pt[0], seed + pass * 31 + pt[0].length, pass ? .7 : .35, pt[1]), pass ? .8 : 1.7, pass ? .35 : 1); });
    if (kind === 'oeil') pen.dot(20, 20, 3.6);
  }
  /* Les détails devenus autocollants, dans la même boîte de 40 : la trace d'une tasse, un coin hachuré. */
  function autocollantDetail(pen, kind, seed) {
    if (kind === 'cafe') {
      var r = rng(seed + 99), rad = 14.5 + r() * 2.5, cx = 20 + (r() - .5) * 2, cy = 20 + (r() - .5) * 2;
      [[handCircle(cx, cy, rad, seed + 100, 1.2, 1), 3.4, .07], [handCircle(cx, cy, rad - 1.1, seed + 101, .9, .82), .7, .22], [handCircle(cx + 1, cy + .5, rad * .7, seed + 102, 1.4, .5), .4, .12]]
        .forEach(function (it) { pen.items.push({ d: it[0], fill: 'none', stroke: pen.col, sw: it[1], op: it[2], dash: 'none', tf: pen.tf }); });
      for (var i = 0; i < 4; i++) { var a = r() * 6.28, dd = rad + 3 + r() * 6; pen.f(circleD(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd, .35 + r() * .9), .2); }
    } else {
      var Lg = 34, step = 4.2, k0 = Math.floor(Lg / step);
      for (var j = 0; j < k0; j++) pen.items.push({ d: handLine(40 - Lg + j * step, 3, 37, Lg - j * step + 3, seed + 60 + j, { amp: .3, bow: .4, over: .8 }), fill: 'none', stroke: pen.col, sw: .7, op: .6, dash: 'none', tf: pen.tf });
    }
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
  /* la finesse des tracés : 1 à l'écran ; plus grand pour un export plus léger (moins de points, même dessin) */
  var DETAIL = 1;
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
    var sp = crSample(wobble(pts, seed, o), Math.max(0.4, o.w * 0.5) * DETAIL), n2 = noise1(seed + 5), pf = o.pfreq || 0.7 / (o.step || 22);
    var cum = [0]; for (var i = 1; i < sp.length; i++) cum.push(cum[i - 1] + dist(sp[i - 1], sp[i]));
    var L = cum[cum.length - 1] || 1, left = [], right = [], ang = [];
    sp.forEach(function (p, i) {
      var a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)], th = Math.atan2(b[1] - a[1], b[0] - a[0]), t = cum[i] / L;
      var tin = o.taper[0] > 0 ? sstep(t / o.taper[0]) : 1, tout = o.taper[1] > 0 ? sstep((1 - t) / o.taper[1]) : 1;
      var w = o.w * Math.max(o.tip, Math.min(tin, tout)) * Math.max(o.pmin == null ? 0.2 : o.pmin, 1 + o.pressure * n2(cum[i] * pf)) / 2;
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

  /* ═════════════════════ Les autocollants ═════════════════════
     Quatre familles : formes géométriques, traits, taches, illustrations. Chaque autocollant a sa boîte (w × h),
     se dessine à l'encre du thème, et son tirage décide de son trait. E.autocollant(id, tirage, theme) rend
     { w, h, layers, img } : des calques vectoriels, ou une image de matière (taches, formes à l'aquarelle). */
  function coeurPts(cx, cy, k) {
    var o = []; for (var i = 0; i < 90; i++) { var t = i / 90 * TAU; o.push([cx + k * 16 * Math.pow(Math.sin(t), 3), cy - k * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); }
    return o;
  }
  var FORME_PTS = {
    rond: function () { return Formes.cercle(50, 50, 40); },
    carre: function () { return Formes.rect(13, 13, 74, 74); },
    coeur: function () { return coeurPts(50, 47, 2.45); },
    etoile: function () { return Formes.etoile(50, 54, 45, 19, 5); }
  };
  var ANGLEUX = { carre: true, etoile: true };
  /* les trois contours de post-it, à l'échelle d'un autocollant */
  var STYLE_AUTO = {
    trait: { amp: 1.1, bow: 1.4, over: 4, step: 12, passes: [[1.35, .92], [.6, .3]] },
    encre: { amp: 1.1, bow: 1.4, over: 4, step: 12, passes: [[1.5, .95], [.95, .5], [.7, .26], [.8, .36]], echo: [3, 4], echoW: 1, echoOp: .18 },
    pointille: { amp: 1.1, bow: 1.4, over: 4, step: 12, passes: [[1.7, .85, '0.4 5.4'], [.6, .14]] }
  };
  function autoForme(pen, forme, rendu, seed) {
    var pts = FORME_PTS[forme]();
    if (rendu === 'plein') pen.remplir(pts, { seed: seed, amp: 1.1, step: 9 });
    else pen.trait(pts, Object.assign({ closed: true, sharp: !!ANGLEUX[forme], seed: seed }, STYLE_AUTO[rendu]));
  }
  /* un trait de chaque contour, de gauche à droite */
  function autoTrait(pen, type, seed) {
    var a = [12, 14], b = [188, 14], L = { amp: 1.6, bow: 2.4, over: 5 }, r = rng(hash('trait-auto' + seed));
    var ligne = function (sd, o, w, op, dash) { pen.s(handLine(a[0], a[1], b[0], b[1], sd, o), w, op, dash); };
    if (type === 'trait') { ligne(seed, L, 1.35, .92); ligne(seed + 7, L, .6, .3); }
    else if (type === 'encre') { pen.at('translate(4 5)', function () { ligne(seed + 40, L, 1, .18); }); ligne(seed, L, 1.5, .95); ligne(seed + 7, L, .95, .5); ligne(seed + 19, L, .8, .36); ligne(seed + 13, L, .7, .26); }
    else if (type === 'pointille') { ligne(seed, L, 1.7, .85, '0.4 5.4'); ligne(seed + 7, L, .6, .14); }
    else if (type === 'onde') ondeCote(pen, a, b, seed, r);
    else if (type === 'ruban') rubanCote(pen, a, b, seed, 0, r);
    else if (type === 'aiguille') { var B = { amp: 1.4, bow: 2.2, over: 5 }, A = { amp: .7, bow: 1, over: 12 }; pen.at('translate(3 4)', function () { ligne(seed + 40, B, .8, .13); }); ligne(seed + 13, B, .6, .2); ligne(seed + 7, B, .8, .38); ligne(seed, A, 1.2, .95); }
  }

  /* ——— les illustrations, à la plume ——— */
  function illuOeil(pen, seed) {
    var r = rng(hash('oeil' + seed)), F = Formes, j = function (v) { return v + (r() - .5) * 3; };
    var haut = F.bezier([j(14), j(62)], [j(36), j(28)], [j(84), j(28)], [j(106), j(60)], 30), bas = F.bezier([j(16), j(63)], [j(40), j(88)], [j(80), j(90)], [j(104), j(61)], 30);
    pen.plume(haut, { seed: seed + 1, w: 3.4, taper: [.12, .25], pressure: .3, amp: .5, step: 14 });
    pen.plume(bas, { seed: seed + 2, w: 2.2, taper: [.25, .3], pressure: .3, amp: .5, step: 14 });
    var cx = 60 + (r() - .5) * 4, cy = 59;
    for (var k = 0; k < 18; k++) { var a = k / 18 * TAU + r() * .2, r0 = 9.5, r1 = 15.5 - r() * 2; pen.s(handLine(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, seed + 20 + k, { amp: .15, bow: .2, over: .3 }), .5, .55); }
    pen.cercle(cx, cy, 16.5, { seed: seed + 4, amp: .7, bow: .9, over: 2, step: 8, passes: [[1.2, .92], [.5, .3]] });
    pen.tache(cx, cy, 8, { seed: seed + 5, gouttes: 0, agitation: .08 });
    pen.gomme(function () { pen.dot(cx - 3.5, cy - 3.5, 2.4); });
  }
  function illuCle(pen, seed) {
    var r = rng(hash('cle' + seed));
    pen.at('rotate(' + (-32 + (r() - .5) * 10) + ' 60 60)', function () {
      pen.cercle(30, 60, 17, { seed: seed + 1, amp: .8, bow: 1, over: 2.5, step: 8, passes: [[1.5, .95], [.6, .3]] });
      for (var k = 0; k < 3; k++) { var a = -Math.PI / 2 + k * TAU / 3; pen.cercle(30 + Math.cos(a) * 6.5, 60 + Math.sin(a) * 6.5, 5, { seed: seed + 10 + k, amp: .35, bow: .4, over: 1.2, step: 5, passes: [[.9, .9]] }); }
      pen.dot(30, 60, 1.4);
      pen.plume([[47, 60], [76, 60 + (r() - .5) * 1.5], [106, 60]], { seed: seed + 2, w: 3.4, taper: [.04, .06], tip: .5, pressure: .2, amp: .4, step: 14 });
      pen.trait([[52, 54], [52, 66]], { seed: seed + 3, amp: .3, bow: .4, over: 1, step: 6, passes: [[1.3, .9]] });
      pen.trait([[56.5, 55], [56.5, 65]], { seed: seed + 4, amp: .3, bow: .4, over: 1, step: 6, passes: [[1.1, .85]] });
      pen.trait([[104, 60], [104, 76], [97, 76], [97, 69], [91, 69], [91, 74], [85, 74], [85, 61]], { seed: seed + 5, sharp: true, amp: .3, bow: .4, over: 1.2, step: 6, passes: [[1.4, .92], [.5, .3]] });
      pen.hachures(Formes.rect(86, 62, 17, 13), { seed: seed + 6, gap: 2.6, w: .45, op: .45, amp: .15, bow: .2, over: .4 });
    });
  }
  function illuCoeurs(pen, seed) {
    var r = rng(hash('coeurs' + seed)), cx = 44 + (r() - .5) * 6, cy = 64 + (r() - .5) * 6;
    var grand = coeurPts(cx, cy, 1.45);
    pen.trait(grand, { closed: true, seed: seed + 1, amp: .9, bow: 1.2, over: 3, step: 10, passes: [[1.5, .95], [.6, .3]] });
    var moyen = Formes.tourner(coeurPts(88, 38, .82), .3 + (r() - .5) * .2, 88, 38);
    pen.hachures(moyen, { seed: seed + 2, angle: -Math.PI / 4, gap: 2.8, w: .55, op: .6, amp: .2, bow: .3, over: .6 });
    pen.trait(moyen, { closed: true, seed: seed + 3, amp: .5, bow: .7, over: 2, step: 8, passes: [[1.1, .9]] });
    var petit = Formes.tourner(coeurPts(92, 86, .5), -.35 + (r() - .5) * .2, 92, 86);
    pen.remplir(petit, { seed: seed + 4, amp: .5, step: 6 });
  }
  function illuEtincelles(pen, seed) {
    var r = rng(hash('etincelles' + seed)), F = Formes;
    var grande = F.etoile(48 + (r() - .5) * 4, 62, 32, 6.5, 4, -Math.PI / 2);
    pen.remplir(grande, { seed: seed + 1, amp: .5, step: 6 });
    var moyenne = F.etoile(90, 30, 15, 3.2, 4, -Math.PI / 2);
    pen.trait(moyenne, { closed: true, sharp: true, seed: seed + 2, amp: .3, bow: .4, over: 1.4, step: 6, passes: [[1.2, .92], [.5, .3]] });
    pen.remplir(F.etoile(92, 90, 9, 2, 4, -Math.PI / 2 + .2), { seed: seed + 3, amp: .3, step: 4 });
    for (var k = 0; k < 7; k++) { var a = r() * TAU, d = 38 + r() * 16; pen.dot(52 + Math.cos(a) * d, 60 + Math.sin(a) * d * .8, .6 + r() * 1.2); }
    var cr = [[20, 24], [104, 60], [24, 104]];
    cr.forEach(function (c, i) { var k = 3 + r() * 2; pen.s(handLine(c[0] - k, c[1], c[0] + k, c[1], seed + 10 + i, { amp: .2, bow: .3, over: .4 }) + ' ' + handLine(c[0], c[1] - k, c[0], c[1] + k, seed + 20 + i, { amp: .2, bow: .3, over: .4 }), .8, .8); });
  }

  /* ——— les taches : de la matière, calculée au pixel (boîte de 120) ——— */
  function ajoute(A, i, a) { A[i] = 1 - (1 - A[i]) * (1 - Math.max(0, Math.min(1, a))); }
  /* Café : 1 un anneau entier ; 2 un anneau ouvert qui a coulé ; 3 la tasse posée deux fois */
  function matCafe(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('cafe' + seed + '-' + v)), g = grainField(W, H, r), N = perlin(seed + 41), N2 = perlin(seed + 42);
    var anneaux = v === 3 ? [[54, 56, 33], [67, 65, 33]] : [[60, 60, 36]], debut = r() * TAU, ouvert = 1.25 * Math.PI + r() * .5, op = .3 + r() * .1;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var px = x / s, py = y / s, i = y * W + x, a = 0;
      anneaux.forEach(function (c, k) {
        var dx = px - c[0], dy = py - c[1], d = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
        var R = c[2] * (1 + .045 * fbm(N, Math.cos(an) * 1.3 + k * 5, Math.sin(an) * 1.3, 3)), e = d - R;
        if (Math.abs(e) > 9 && e > 0) return;
        var m = 1;
        if (v === 2) { var da = ((an - debut) % TAU + TAU) % TAU; m = sst(0, .3, da) * sst(ouvert, ouvert - .5, da); }
        var maree = Math.exp(-Math.abs(e + .3) / .6), bande = sst(-5.5, -2, e) * sst(.8, -.6, e), dedans = sst(.5, -.5, e) * (.5 + .5 * fbm(N2, px * .05, py * .05, 3));
        a += m * (op * (.8 * maree + .22 * bande) + .025 * dedans) * (1 + .35 * g[i]) * (k ? .8 : 1);
      });
      A[i] = a;
    }
    if (v === 2) { var bx = 60 + Math.cos(debut - .4) * 36, by = 60 + Math.sin(debut - .4) * 36; goutte(A, W, H, s, bx, Math.min(by, 95), 2.6, .35, perlin(seed + 43), g); }
    var nd = 2 + Math.floor(r() * 4);
    for (var k = 0; k < nd; k++) { var a2 = r() * TAU, dd = 42 + r() * 12; goutte(A, W, H, s, 60 + Math.cos(a2) * dd, 60 + Math.sin(a2) * dd, .6 + r() * 1.4, .3, perlin(seed + 50 + k), g); }
  }
  /* une goutte : bord irrégulier, intérieur léger, ligne de marée */
  function goutte(A, W, H, s, cx, cy, R, op, N, g, etire) {
    etire = etire || 0;
    var x0 = Math.max(0, Math.floor((cx - R * 2) * s)), x1 = Math.min(W, Math.ceil((cx + R * 2) * s)), y0 = Math.max(0, Math.floor((cy - R * 2) * s)), y1 = Math.min(H, Math.ceil((cy + R * 2 + etire) * s));
    for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) {
      var px = x / s, py = y / s, dy = py - cy, dyy = dy > 0 && etire ? dy * R / (R + etire) : dy, d = Math.hypot(px - cx, dyy) / R, an = Math.atan2(dyy, px - cx);
      var e = (d - 1 - .14 * fbm(N, Math.cos(an) * 1.6, Math.sin(an) * 1.6, 3)) * R;
      if (e > 1.5) continue;
      ajoute(A, y * W + x, sst(.6, -.6, e) * op * (.55 + .2 * fbm(N, px * .2, py * .2, 2)) * (1 + .3 * g[y * W + x]) + Math.exp(-Math.abs(e) / .5) * op * .7);
    }
  }
  /* Gouttes d'eau tombées : 1 une grosse goutte et sa couronne ; 2 trois gouttes en chemin ; 3 une goutte qui a coulé */
  function matGouttes(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('gouttes' + seed + '-' + v)), g = grainField(W, H, r), N = function (k) { return perlin(seed + 60 + k); }, op = .2 + r() * .08;
    if (v === 1) {
      goutte(A, W, H, s, 58, 60, 17, op, N(0), g);
      var nc = 10 + Math.floor(r() * 8);
      for (var k = 0; k < nc; k++) { var a = r() * TAU, d = 22 + r() * 18, rr = .6 + r() * 2.2 * (1 - (d - 22) / 18); goutte(A, W, H, s, 58 + Math.cos(a) * d, 60 + Math.sin(a) * d, rr, op * 1.4, N(k + 1), g); }
    } else if (v === 2) {
      var ang = (r() - .5) * .6 + .7;
      [[0, 11], [1, 7.5], [2, 4.5]].forEach(function (q) { var t = q[0]; goutte(A, W, H, s, 30 + t * 30 * Math.cos(ang) + (r() - .5) * 6, 30 + t * 30 * Math.sin(ang) + (r() - .5) * 6, q[1], op, N(t), g); for (var e = 0; e < 3; e++) { var b = r() * TAU; goutte(A, W, H, s, 30 + t * 30 * Math.cos(ang) + Math.cos(b) * q[1] * 1.6, 30 + t * 30 * Math.sin(ang) + Math.sin(b) * q[1] * 1.6, .5 + r(), op * 1.3, N(10 + t * 3 + e), g); } });
    } else {
      /* une seule forme : la goutte, puis la coulure qui s'affine en ondulant, et sa perle au bout */
      var Nn = N(0), x0 = 56 + (r() - .5) * 8, ond = (r() - .5) * 6, pts = [];
      for (var t = 0; t <= 24; t++) { var u = t / 24; pts.push([x0 + ond * Math.sin(u * 3.2) + (r() - .5) * .8, 30 + u * 62, u < .12 ? 13 - u * 20 : Math.max(3.2, 10.6 * Math.pow(1 - u, 1.1) + 1.6) + 2.4 * sst(.8, .97, u)]); }
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        var px = x / s, py = y / s, e = 1e9;
        for (var q = 0; q < pts.length; q++) e = Math.min(e, Math.hypot(px - pts[q][0], py - pts[q][1]) - pts[q][2]);
        e += 1.6 * fbm(Nn, px * .12, py * .12, 3);
        if (e > 1.5) continue;
        ajoute(A, y * W + x, sst(.6, -.6, e) * op * (.55 + .25 * fbm(Nn, px * .2 + 9, py * .2, 2) + .25 * (py - 30) / 62) * (1 + .3 * g[y * W + x]) + Math.exp(-Math.abs(e) / .5) * op * .7);
      }
    }
  }
  /* Coup de pinceau : 1 une courbe large et sèche ; 2 un coup court et appuyé qui s'effiloche ; 3 un cercle presque fermé */
  function matPinceau(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('pinceau' + seed + '-' + v)), g = grainField(W, H, r), N = perlin(seed + 71), N2 = perlin(seed + 72);
    var path, larg, sec;
    if (v === 1) { path = Formes.bezier([10, 78 + (r() - .5) * 10], [40, 20 + r() * 20], [80, 100 - r() * 20], [110, 40 + (r() - .5) * 14], 70); larg = 9; sec = -.08; }
    else if (v === 2) { path = Formes.bezier([18, 62], [40, 56 + (r() - .5) * 8], [70, 60 + (r() - .5) * 8], [104, 58], 60); larg = 13; sec = -.15; }
    else { var a0 = r() * TAU; path = Formes.arc(60, 60, 38, a0, a0 + TAU * .88, 90); larg = 7; sec = .18; }
    var cum = [0]; for (var q = 1; q < path.length; q++) cum.push(cum[q - 1] + dist(path[q - 1], path[q]));
    var Lt = cum[cum.length - 1], op = .5 + r() * .15;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var px = x / s, py = y / s, bd = 1e9, bu = 0, bv = 0;
      for (q = 0; q < path.length - 1; q++) {
        var A0 = path[q], B0 = path[q + 1], sx = B0[0] - A0[0], sy = B0[1] - A0[1], ll = sx * sx + sy * sy || 1, tt = Math.max(0, Math.min(1, ((px - A0[0]) * sx + (py - A0[1]) * sy) / ll));
        var ddx = px - A0[0] - sx * tt, ddy = py - A0[1] - sy * tt, dd = ddx * ddx + ddy * ddy;
        if (dd < bd) { bd = dd; bu = cum[q] + tt * Math.sqrt(ll); bv = (sx * ddy - sy * ddx) / Math.sqrt(ll); }
      }
      if (bd > (larg + 3) * (larg + 3)) continue;
      /* 1 et 2 : le pinceau se pose déjà ouvert, et chaque poil commence à sa place : le départ s'effiloche */
      var ut = bu / Lt, frange = v < 3, prof = v === 2 ? 1.05 - .3 * ut : (frange ? .78 + .22 * Math.sin(Math.PI * Math.min(1, ut * 1.1 + .05)) - .55 * sst(.75, 1, ut) : Math.sin(Math.PI * Math.min(1, ut * 1.1 + .05)));
      var lw = larg * (frange ? .9 : Math.min(1, ut * 6 + .3)) * prof * (.85 + .25 * fbm(N, ut * 5, 0, 2));
      if (Math.abs(bv) > lw) continue;
      var debut = frange ? Lt * (.01 + .1 * (.5 + .5 * fbm(N, bv * .45, 7.3, 2)) + .05 * Math.max(0, fbm(N2, bv * 1.7, 3.1, 2))) : 0;
      if (bu < debut) continue;
      var poils = fbm(N2, bu * .03, bv * .6, 3) + .3 - sec - (v === 2 ? .75 * ut * ut : .25 * ut) - (frange ? .6 * (1 - sst(debut, debut + Lt * .16, bu)) : 0), dry = sst(-.1, .2, poils);
      ajoute(A, y * W + x, dry * op * (1 + .45 * g[y * W + x]) * sst(lw, lw * .55, Math.abs(bv)));
    }
  }
  /* Empreinte de doigt : 1 nette ; 2 partielle, penchée ; 3 qui a glissé */
  function matEmpreinte(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('empreinte' + seed + '-' + v)), g = grainField(W, H, r), N = perlin(seed + 81), N2 = perlin(seed + 82), N3 = perlin(seed + 83);
    var ang = v === 2 ? .55 + (r() - .5) * .3 : (r() - .5) * .3, cx = 60, cy = 60, rx = 25, ry = 34, ca = Math.cos(ang), sa = Math.sin(ang), op = .38 + r() * .1;
    var glisse = v === 3 ? 5 : 1, gx = Math.cos(ang + 1.2) * 2.2, gy = Math.sin(ang + 1.2) * 2.2, coeur = [(r() - .5) * .3, -.1 + (r() - .5) * .2];
    var crete = function (px, py) {
      var dx = px - cx, dy = py - cy, u = (dx * ca + dy * sa) / rx, vv = (-dx * sa + dy * ca) / ry;
      var ell = Math.hypot(u, vv), cu = u - coeur[0], cv = vv - coeur[1];
      var phase = Math.hypot(cu * 1.1, cv * .9) * 9.5 + .55 * fbm(N2, u * 1.8, vv * 1.8, 3) + .18 * Math.atan2(cv, cu) / Math.PI;
      var ridge = sst(.35, .8, .5 + .5 * Math.cos(TAU * phase)) * sst(-.25, -.05, fbm(N3, u * 14, vv * 14, 2) + .35);
      var masque = sst(1.02, .78, ell + .1 * fbm(N, u * 2, vv * 2, 3)) * sst(-.45, .1, fbm(N, u * 1.4 + 7, vv * 1.4, 3) + .25);
      if (v === 2) masque *= sst(-.15, .25, u * .7 + vv * .7 + .3);
      return ridge * masque;
    };
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var px = x / s, py = y / s, a = 0;
      for (var k = 0; k < glisse; k++) a += crete(px - gx * k, py - gy * k) * (glisse > 1 ? (1 - k / glisse) * .55 : 1);
      A[y * W + x] = Math.max(0, a * op * (1 + .3 * g[y * W + x]));
    }
  }
  MATIERES.cafe = matCafe; MATIERES.gouttes = matGouttes; MATIERES.pinceau = matPinceau; MATIERES.empreinte = matEmpreinte;


  /* ——— formes en plus ——— */
  FORME_PTS.triangle = function () { return [[50, 8], [92, 86], [8, 86]]; };
  FORME_PTS.losange = function () { return [[50, 5], [86, 50], [50, 95], [14, 50]]; };
  FORME_PTS.goutte = function () { var o = []; for (var i = 0; i < 90; i++) { var t = i / 90 * TAU; o.push([50 + 34 * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.1), 52 - 44 * Math.cos(t)]); } return o; };
  FORME_PTS.coche = function () { return [[10, 52], [22, 41], [40, 60], [79, 14], [91, 25], [41, 85]]; };
  FORME_PTS.croix = function () {
    var P = [[-7, -42], [7, -42], [7, -7], [42, -7], [42, 7], [7, 7], [7, 42], [-7, 42], [-7, 7], [-42, 7], [-42, -7], [-7, -7]], c = Math.SQRT1_2;
    return P.map(function (p) { return [50 + (p[0] - p[1]) * c, 50 + (p[0] + p[1]) * c]; });
  };
  ANGLEUX.triangle = true; ANGLEUX.losange = true;
  /* Grain dans une forme : une poussière de crayon, plus dense au cœur, qui s'éclaircit vers le bord. */
  function matFormeGrain(A, W, H, s, seed, w, h, o) {
    var r = rng(hash('formegrain' + seed)), g = grainField(W, H, r), N = perlin(seed + 91), N2 = perlin(seed + 92);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var px = x / s, py = y / s, d = distPoly(o.pts, px, py) + 1.8 * fbm(N, px * .09, py * .09, 3);
      if (d < -1) continue;
      var dens = sst(-.8, 1.6, d) * (.55 + .3 * sst(0, 14, d) + .2 * fbm(N2, px * .04, py * .04, 3)), v = dens + .9 * g[y * W + x] - .5;
      A[y * W + x] = Math.max(0, Math.min(.85, sst(.0, .45, v) * .8));
    }
  }
  MATIERES.formegrain = matFormeGrain;
  function autoFormeHachures(pen, forme, seed) {
    var pts = FORME_PTS[forme](), fin = forme === 'coche' || forme === 'croix';
    hachuresMain(pen, pts, { seed: seed, angle: Math.PI / 4 + (rng(seed)() - .5) * .3, gap: fin ? 3.2 : 4, w: .9, op: .85 });
  }

  /* ——— un chemin quelconque : rééchantillonné, avec ses normales ——— */
  function echantillonne(pts, pas) {
    var out = [], s0 = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], l = dist(a, b), m = Math.max(1, Math.ceil(l / pas));
      for (var j = 0; j < m; j++) out.push({ x: a[0] + (b[0] - a[0]) * j / m, y: a[1] + (b[1] - a[1]) * j / m, s: s0 + l * j / m });
      s0 += l;
    }
    var z = pts[pts.length - 1]; out.push({ x: z[0], y: z[1], s: s0 });
    out.forEach(function (q, i) { var p = out[Math.max(0, i - 1)], n = out[Math.min(out.length - 1, i + 1)], dx = n.x - p.x, dy = n.y - p.y, l = Math.hypot(dx, dy) || 1; q.nx = -dy / l; q.ny = dx / l; });
    return { pts: out, L: s0 || 1 };
  }
  function decale(E, off) { return E.pts.map(function (q) { var v = off(q.s / E.L, q.s); return [q.x + q.nx * v, q.y + q.ny * v]; }); }
  /* l'onde, le long de n'importe quel chemin */
  function ondeChemin(pen, pts, sd, r, o) {
    o = o || {}; var E = echantillonne(pts, 2), O = { amp: .4, bow: .6, over: 3, step: 8 };
    var amp = o.amp || 3.6 + r() * 1.6, per = o.per || 17 + r() * 8, ph = r() * TAU;
    var vague = function (A, P, PH) { return decale(E, function (t, s) { return A * Math.pow(Math.sin(Math.PI * t), .9) * Math.sin(TAU * s / P + PH); }); };
    pen.s(handPath(vague(amp, per, ph), sd, O), 1.3, .92);
    var PASS = [[.85, .42], [.65, .24], [.55, .16]];
    for (var k = 1; k <= 2; k++) pen.s(handPath(vague(amp * (1 + .22 * k * (r() - .35)), per * (1 + (r() - .5) * .06), ph + (r() - .5) * .5 * k), sd + 7 * k, O), PASS[k - 1][0], PASS[k - 1][1]);
  }
  /* le ruban, le long de n'importe quel chemin */
  function rubanChemin(pen, pts, sd, r, o) {
    o = o || {}; var E = echantillonne(pts, 3), O = { amp: .3, bow: .6, over: 2, step: 12 }, OPS = [.16, .24, .32], L = E.L;
    for (var q = 0; q < 2; q++) {
      var nc = noise1(sd + 1000 + 13 * q), nw = noise1(sd + 2000 + 13 * q), f1 = 1 / (30 + r() * 30), f2 = 1 / (18 + r() * 20), o1 = r() * 60, o2 = r() * 60;
      var W = (o.W || 6) * (.6 + r() * .6), D = (o.D || 3.5) * (.5 + r() * .9), n = 11 + Math.floor(r() * 6);
      for (var k = 0; k < n; k++) {
        var s0 = -Math.cos(Math.PI * k / (n - 1)), bord = k === 0 || k === n - 1;
        var fil = decale(E, function (t, s) { return Math.pow(Math.sin(Math.PI * t), .5) * (D * nc(o1 + s * f1) + s0 * W * nw(o2 + s * f2)); });
        pen.s(handPath(fil, sd + 7 * q + k, O), bord ? .45 : .3, bord ? .6 : OPS[Math.floor(r() * 3)]);
      }
    }
  }
  /* un chemin dans le style d'un contour de post-it */
  function cheminStyle(pen, pts, style, sd, r) {
    if (style === 'onde') return ondeChemin(pen, pts, sd, r);
    if (style === 'ruban') return rubanChemin(pen, pts, sd, r);
    if (style === 'aiguille') {
      var B = { amp: 1.1, bow: 1.6, over: 4, step: 12 };
      pen.at('translate(3 4)', function () { pen.trait(pts, Object.assign({ seed: sd + 40, passes: [[.8, .13]] }, B)); });
      pen.trait(pts, Object.assign({ seed: sd + 13, passes: [[.6, .2], [.8, .38]] }, B));
      return pen.trait(pts, { seed: sd, amp: .45, bow: .7, over: 10, step: 12, passes: [[1.2, .95]] });
    }
    pen.trait(pts, Object.assign({ seed: sd }, STYLE_AUTO[style]));
  }
  /* la pointe d'une flèche en (x, y), dans la direction th */
  function tete(pen, x, y, th, style, sd) {
    var l = 13, a = .48, P = [[x - Math.cos(th - a) * l, y - Math.sin(th - a) * l], [x, y], [x - Math.cos(th + a) * l, y - Math.sin(th + a) * l]];
    var o = { seed: sd, amp: .35, bow: .5, over: 1.2, step: 6 };
    if (style === 'encre') { pen.trait(P, Object.assign(o, { passes: [[1.5, .95], [.9, .45], [.7, .26]] })); return; }
    if (style === 'pointille') { pen.trait(P, Object.assign(o, { passes: [[1.7, .85, '0.4 4.6'], [.6, .14]] })); return; }
    if (style === 'ruban') { for (var k = 0; k < 4; k++) pen.trait(P.map(function (p, i) { return [p[0] + (k - 1.5) * .9 * (i === 1 ? 0 : 1), p[1] + (k - 1.5) * .9]; }), Object.assign({}, o, { seed: sd + k, passes: [[.35, .5]] })); return; }
    if (style === 'aiguille') { pen.trait(P, Object.assign(o, { over: 4, passes: [[1.2, .95], [.6, .3]] })); return; }
    pen.trait(P, Object.assign(o, { passes: [[1.35, .92], [.6, .3]] }));
  }
  function angleFin(pts, debut) { var a = debut ? pts[1] : pts[pts.length - 2], b = debut ? pts[0] : pts[pts.length - 1]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  var miroir = function (pts) { return pts.map(function (p) { return [120 - p[0], p[1]]; }); };
  var FLECHES = {
    droite: { nom: '→', f: function () { return [{ pts: [[14, 60], [106, 60]], fin: true }]; } },
    double: { nom: '↔', f: function () { return [{ pts: [[14, 60], [106, 60]], fin: true, debut: true }]; } },
    crochet: { nom: '↪', f: function () { return [{ pts: Formes.arc(34, 52, 13, -Math.PI / 2, -1.5 * Math.PI, 14).concat([[106, 65]]), fin: true }]; } },
    crochet_g: { nom: '↩', f: function () { return [{ pts: miroir(Formes.arc(34, 52, 13, -Math.PI / 2, -1.5 * Math.PI, 14).concat([[106, 65]])), fin: true }]; } },
    coude: { nom: '↰', f: function () { return [{ pts: [[84, 108], [84, 54]].concat(Formes.arc(70, 52, 14, 0, -Math.PI / 2, 8)).concat([[16, 38]]), fin: true }]; } },
    coude_d: { nom: '↱', f: function () { return [{ pts: miroir([[84, 108], [84, 54]].concat(Formes.arc(70, 52, 14, 0, -Math.PI / 2, 8)).concat([[16, 38]])), fin: true }]; } },
    aller_retour: { nom: '⇄', f: function () { return [{ pts: [[16, 44], [104, 44]], fin: true }, { pts: [[104, 76], [16, 76]], fin: true }]; } },
    boucle: { nom: '↻', f: function () { var a0 = -Math.PI / 2 + .55; return [{ pts: Formes.arc(60, 62, 38, a0, a0 + TAU - 1.1, 60), fin: true }]; } },
    serpent: { nom: '⇜', f: function () { return [{ pts: Formes.vague(106, 20, 60, 7, 22, 0, function (t) { return Math.sin(Math.PI * Math.min(1, t * 1.15)); }), fin: true }]; } }
  };
  function autoFleche(pen, f, style, sd) {
    var r = rng(hash('fleche' + sd));
    FLECHES[f].f().forEach(function (c, i) {
      cheminStyle(pen, c.pts, style, sd + 101 * i, r);
      if (c.fin) { var z = c.pts[c.pts.length - 1]; tete(pen, z[0], z[1], angleFin(c.pts), style, sd + 101 * i + 50); }
      if (c.debut) tete(pen, c.pts[0][0], c.pts[0][1], angleFin(c.pts, true), style, sd + 101 * i + 60);
    });
  }

  /* ——— taches en plus : une union de disques, au bord passé au bruit ——— */
  function disques(A, W, H, s, C, N, g, o) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    C.forEach(function (c) { x0 = Math.min(x0, c[0] - c[2]); y0 = Math.min(y0, c[1] - c[2]); x1 = Math.max(x1, c[0] + c[2]); y1 = Math.max(y1, c[1] + c[2]); });
    var PL = o.polys || []; PL.forEach(function (P) { P.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }); });
    var m = (o.rug || 1) * 2 + 3;
    for (var y = Math.max(0, Math.floor((y0 - m) * s)); y < Math.min(H, (y1 + m) * s); y++) for (var x = Math.max(0, Math.floor((x0 - m) * s)); x < Math.min(W, (x1 + m) * s); x++) {
      var px = x / s, py = y / s, e = 1e9;
      for (var k = 0; k < C.length; k++) { var dd = Math.hypot(px - C[k][0], py - C[k][1]) - C[k][2]; if (dd < e) e = dd; }
      for (k = 0; k < PL.length; k++) { var dp = -distPoly(PL[k], px, py); if (dp < e) e = dp; }
      e += (o.rug || 1) * fbm(N, px * (o.freq || .14), py * (o.freq || .14), 3);
      if (e > 1.5) continue;
      ajoute(A, y * W + x, sst(.6, -.6, e) * o.op * (o.fond == null ? 1 : o.fond) * (1 + (o.gr || .2) * g[y * W + x]) + Math.exp(-Math.abs(e) / (o.marée || .6)) * o.op * (o.bord || 0));
    }
  }
  function rayon(C, x, y, a, l, r0, r1, n) { n = Math.max(n, Math.ceil(l / .8)); for (var k = 0; k <= n; k++) { var t = k / n; C.push([x + Math.cos(a) * l * t, y + Math.sin(a) * l * t, r0 + (r1 - r0) * t]); } }
  /* Tache d'encre, d'après de vraies éclaboussures : un cœur plein au bord déchiqueté, des pointes fines qui s'effilent,
     une pluie de petits éclats allongés (pas des points ronds), quelques grosses gouttes au loin.
     1 éclaboussure ronde ; 2 projetée, qui gicle loin tout autour ; 3 qui a coulé, en longues traînées fines. */
  function tampon(A, W, H, s, x, y, rad, op) {
    var R = rad * s, cx = x * s, cy = y * s;
    for (var yy = Math.max(0, Math.floor(cy - R - 1)); yy < Math.min(H, cy + R + 1); yy++) for (var xx = Math.max(0, Math.floor(cx - R - 1)); xx < Math.min(W, cx + R + 1); xx++) {
      var a = op * sst(R + .7, R - .7, Math.hypot(xx - cx, yy - cy)), i = yy * W + xx; if (a > A[i]) A[i] = a;
    }
  }
  /* un trait d'encre qui s'effile, de r0 à r1, en suivant pts */
  function filet(A, W, H, s, pts, r0, r1, op, ondule) {
    var E = echantillonne(pts, .25), n = noise1(hash('filet' + pts[0][0] + ',' + pts[0][1]));
    E.pts.forEach(function (q) { var t = q.s / E.L, rr = r0 + (r1 - r0) * t; if (ondule) rr *= 1 + ondule * n(q.s * .35); tampon(A, W, H, s, q.x, q.y, Math.max(.18, rr), op); });
  }
  function matEncre(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('encre-tache' + seed + '-' + v)), g = grainField(W, H, r), N = perlin(seed + 111), k, j;
    var cx = 60 + (r() - .5) * 8, cy = v === 3 ? 34 : 60 + (r() - .5) * 8, R = v === 1 ? 19 : v === 2 ? 14 : 12;
    /* le cœur : une forme molle au bord finement déchiqueté */
    disques(A, W, H, s, [], N, g, { op: 1, rug: v === 2 ? 1.6 : 1.3, freq: .32, bord: 0, gr: .0001, polys: [blobPts(cx, cy, R, R * (v === 3 ? 1.1 : .92), r() * 3, seed, .2)] });
    if (v !== 3) for (k = 0; k < 3; k++) { var a0 = r() * TAU; disques(A, W, H, s, [[cx + Math.cos(a0) * R * .85, cy + Math.sin(a0) * R * .85, R * (.25 + r() * .2)]], N, g, { op: 1, rug: .8, freq: .3, bord: 0, gr: .0001 }); }
    /* les pointes : courtes et nombreuses autour du cœur, quelques longues */
    var np = v === 1 ? 26 : v === 2 ? 46 : 16;
    for (k = 0; k < np; k++) {
      var a = r() * TAU; if (v === 3 && Math.sin(a) > .3) continue;
      var d0 = R * (.75 + r() * .2), L = (v === 2 ? 5 + Math.pow(r(), 2.4) * 40 : 3 + r() * r() * 18) * (r() < .1 ? 1.6 : 1), cour = (r() - .5) * .25;
      var p0 = [cx + Math.cos(a) * d0, cy + Math.sin(a) * d0], pm = [cx + Math.cos(a + cour * .5) * (d0 + L * .5), cy + Math.sin(a + cour * .5) * (d0 + L * .5)], p1 = [cx + Math.cos(a + cour) * (d0 + L), cy + Math.sin(a + cour) * (d0 + L)];
      filet(A, W, H, s, [p0, pm, p1], (v === 2 ? .45 + r() * .8 : .7 + r() * 1.1), .12 + r() * .2, 1);
      if (r() < .35) tampon(A, W, H, s, p1[0] + Math.cos(a) * (1.5 + r() * 3), p1[1] + Math.sin(a) * (1.5 + r() * 3), .5 + r() * 1.1, .95);
    }
    /* la pluie d'éclats : de petits traits orientés vers le centre, plus fins et plus rares en s'éloignant */
    var ne = v === 2 ? 140 : v === 1 ? 60 : 30;
    for (k = 0; k < ne; k++) {
      var b = r() * TAU, dd = R * (1.3 + Math.pow(r(), 1.6) * (v === 2 ? 2.9 : 2.1)), l = (.5 + r() * 2.6) * (v === 2 ? 1.4 : 1), x = cx + Math.cos(b) * dd, y = cy + Math.sin(b) * dd;
      if (x < 2 || y < 2 || x > 118 || y > 118) continue;
      if (r() < .5) filet(A, W, H, s, [[x, y], [x + Math.cos(b) * l, y + Math.sin(b) * l]], .35 + r() * .35, .15, .9);
      else tampon(A, W, H, s, x, y, .25 + r() * r() * 1.1, .9);
    }
    /* quelques grosses gouttes au loin, parfois allongées */
    var ng = 2 + Math.floor(r() * 3);
    for (k = 0; k < ng; k++) { var c = r() * TAU, d2 = R * (1.9 + r() * 1.3), gx = cx + Math.cos(c) * d2, gy = cy + Math.sin(c) * d2, gr = 1.2 + r() * 2; if (gx < 4 || gy < 4 || gx > 116 || gy > 116) continue; if (r() < .5) tampon(A, W, H, s, gx, gy, gr, .95); else filet(A, W, H, s, [[gx - Math.cos(c) * gr * 1.5, gy - Math.sin(c) * gr * 1.5], [gx + Math.cos(c) * gr, gy + Math.sin(c) * gr]], gr * .5, gr, .95); }
    /* 3 : de longues traînées fines qui descendent, ondulent, s'interrompent, finissent en goutte */
    if (v === 3) {
      var nd = 2 + Math.floor(r() * 3);
      for (k = 0; k < nd; k++) {
        var x0 = cx + (k - (nd - 1) / 2) * 5.5 + (r() - .5) * 3, L2 = 34 + r() * 52, y0 = cy + R * .6, pts = [], pas = 10;
        for (j = 0; j <= pas; j++) pts.push([x0 + (r() - .5) * 1.2 + Math.sin(j * .7 + k) * .6, y0 + L2 * j / pas]);
        var coupe = r() < .4 ? .55 + r() * .25 : 2;
        filet(A, W, H, s, pts.filter(function (p, i) { return i / pas < coupe; }), 1.3 + r() * .6, .45 + r() * .3, 1, .35);
        if (coupe < 1) filet(A, W, H, s, pts.filter(function (p, i) { return i / pas > coupe + .06; }), .6, .45, 1, .3);
        tampon(A, W, H, s, pts[pas][0], pts[pas][1] + 1, 1.2 + r() * .8, 1);
      }
    }
  }
  /* Trace de verre : un anneau d'eau, plus fin et plus clair que le café */
  function matVerre(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('verre' + seed + '-' + v)), g = grainField(W, H, r), N = perlin(seed + 121);
    var A2 = v === 2 ? [[52, 54, 30], [70, 68, 30]] : [[60, 60, 34]];
    if (v === 3) A2.push([60, 60, 31.5]);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var px = x / s, py = y / s, a = 0;
      A2.forEach(function (c, k) {
        var dx = px - c[0], dy = py - c[1], an = Math.atan2(dy, dx), e = Math.hypot(dx, dy) - c[2] * (1 + .03 * fbm(N, Math.cos(an) * 1.4 + k * 3, Math.sin(an) * 1.4, 3));
        if (Math.abs(e) > 4) return;
        var trou = v === 3 && k === 1 ? sst(-.2, .3, fbm(N, Math.cos(an) * 2 + 9, Math.sin(an) * 2, 2)) : 1;
        a += (Math.exp(-Math.abs(e + .2) / .38) * .3 + Math.exp(-Math.abs(e + 1.6) / .5) * .06) * trou * (1 + .3 * g[y * W + x]) * (k === 1 && v === 3 ? .6 : 1);
      });
      A[y * W + x] = a;
    }
  }
  /* Auréole de pluie : 1 une grande auréole ; 2 trois qui se chevauchent ; 3 une pluie de petites */
  function matPluie(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('pluie' + seed + '-' + v)), g = grainField(W, H, r), n = v === 1 ? 1 : v === 2 ? 3 : 9;
    for (var k = 0; k < n; k++) {
      var R = v === 1 ? 34 : v === 2 ? 17 + r() * 8 : 4 + r() * 8, cx = v === 1 ? 60 : R + 6 + r() * (108 - 2 * R), cy = v === 1 ? 60 : R + 6 + r() * (108 - 2 * R);
      disques(A, W, H, s, [[cx, cy, R]], perlin(seed + 130 + k), g, { op: .26, fond: .16, bord: .9, rug: R * .14, freq: .9 / R, gr: .35, marée: .5 });
    }
  }
  /* Goutte de cire : 1 une goutte ; 2 qui a coulé ; 3 quelques éclats */
  function matCire(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('cire' + seed + '-' + v)), g = grainField(W, H, r), N = perlin(seed + 141), C = [], P = [], k;
    /* une goutte : une forme molle, jamais un rond ; une coulure : une traînée qui s'affine en ondulant */
    var goutte = function (cx, cy, R, j) { P.push(blobPts(cx, cy, R * (1 + (r() - .5) * .25), R * (1 + (r() - .5) * .25), r() * 3, seed + 31 * j, .17)); };
    var coulure = function (x, y, L, r0, j) { var n = Math.ceil(L / .7), ph = r() * 6; for (var i = 0; i <= n; i++) { var t = i / n; C.push([x + 1.6 * Math.sin(t * 2.6 + ph), y + L * t, r0 * (1 - .4 * t) * (1 + .18 * Math.sin(t * 7 + ph + j))]); } C.push([x + 1.6 * Math.sin(2.6 + ph), y + L + 1, r0 * .95]); };
    if (v === 1) { goutte(60, 58, 21, 0); var a = r() * TAU; goutte(60 + Math.cos(a) * 24, 58 + Math.sin(a) * 22, 5 + r() * 2, 1); }
    else if (v === 2) { goutte(58, 38, 18, 0); for (k = 0; k < 2; k++) coulure(48 + k * 17 + (r() - .5) * 4, 46, 26 + r() * 30, 4.2, k); }
    else for (k = 0; k < 5; k++) goutte(18 + r() * 84, 18 + r() * 84, 4 + r() * 9, k);
    disques(A, W, H, s, C, N, g, { op: .9, rug: .8, freq: .09, bord: .06, gr: .06, polys: P });
  }
  /* Frottis de fusain : 1 une tache estompée ; 2 un coup appuyé ; 3 frotté au doigt, qui s'efface */
  function matFusain(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('fusain' + seed + '-' + v)), g = grainField(W, H, r), N = perlin(seed + 151), N2 = perlin(seed + 152), ang = (r() - .5) * .6 + (v === 2 ? -.35 : 0), ca = Math.cos(ang), sa = Math.sin(ang);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var px = x / s - 60, py = y / s - 60, u = px * ca + py * sa, vv = -px * sa + py * ca, m;
      if (v === 1) m = sst(1.05, .45, Math.hypot(u / 40, vv / 28) + .3 * fbm(N, u * .04, vv * .04, 3));
      else if (v === 2) m = sst(1, .55, Math.abs(vv + 5 * Math.sin(u * .05)) / (11 + 4 * fbm(N, u * .03, 0, 2))) * sst(-52, -36, u + 8 * fbm(N, vv * .1, 3, 2)) * sst(52, 30, u + 10 * fbm(N, vv * .1, 7, 2));
      else m = sst(1, .4, Math.abs(vv) / 30 + .2 * fbm(N, u * .05, vv * .05, 2)) * sst(50, -40, u) * sst(-56, -40, u);
      if (m <= 0) continue;
      var fibre = fbm(N2, u * .035, vv * .7, 3), dens = m * (v === 3 ? .5 + .5 * sst(40, -45, u) : 1);
      A[y * W + x] = Math.max(0, Math.min(.9, sst(.1, .55, dens * (.75 + .5 * fibre) + .55 * g[y * W + x] - .2) * .7 * dens + .05 * dens));
    }
  }
  /* un trait de crayon, tamponné grain par grain */
  function crayon(A, W, H, s, pts, op, g, rad, pres) {
    var E = echantillonne(pts, .35); rad = (rad || .55) * s;
    E.pts.forEach(function (q) {
      var cx = q.x * s, cy = q.y * s, kp = pres ? pres(q.s) : 1;
      for (var y = Math.max(0, Math.floor(cy - rad - 1)); y < Math.min(H, cy + rad + 1); y++) for (var x = Math.max(0, Math.floor(cx - rad - 1)); x < Math.min(W, cx + rad + 1); x++) {
        var d = Math.hypot(x - cx, y - cy); if (d > rad) continue; var i = y * W + x;
        A[i] = Math.max(A[i], op * kp * Math.max(0, .55 + .9 * g[i]) * (1 - d / rad * .5));
      }
    });
  }
  /* Crayon : 1 des hachures ; 2 un gribouillis ; 3 des lignes d'écriture. La mine appuie et relâche. */
  function matGomme(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('gomme' + seed + '-' + v)), g = grainField(W, H, r), k, op = .74, n1 = noise1(hash('crayon' + seed + '-' + v));
    var trait = function (pts, rad, j) { crayon(A, W, H, s, pts, op, g, rad, function (d) { return .5 + .5 * Math.max(0, Math.min(1, .55 + n1(j * 7.3 + d * .07))); }); };
    if (v === 1) for (k = 0; k < 15; k++) { var t0 = 14 + k * 4.4 + (r() - .5) * 1.8, x0 = t0 - 2 + (r() - .5) * 3, y0 = 96 - r() * 10, x1 = t0 + 22 + r() * 9, y1 = 24 + r() * 12, b = (r() - .5) * 5; trait(B([x0, y0], [x0 + (x1 - x0) * .33 + b, y0 + (y1 - y0) * .33], [x0 + (x1 - x0) * .66 + b, y0 + (y1 - y0) * .66], [x1, y1], 14), .6 + r() * .15, k); }
    else if (v === 2) { var p = [], a = 0, cx = 60, cy = 60; for (k = 0; k < 220; k++) { a += .3 + r() * .14; var rr = 14 + 22 * Math.abs(Math.sin(k * .07)) + r() * 5; cx += (r() - .5) * 1.8; cy += (r() - .5) * 1.8; p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .8]); } trait(p, .55, 1); }
    else for (k = 0; k < 5; k++) { var q = [], y0b = 26 + k * 17 + (r() - .5) * 2, x1b = 96 - r() * 30, pente = (r() - .5) * .06; for (var x = 14; x < x1b; x += 1.1) q.push([x, y0b + (x - 14) * pente + 3.2 * Math.sin(x * .55 + k) * Math.abs(Math.sin(x * .13 + k * 2)) + (r() - .5) * .7]); trait(q, .45, k + 3); }
  }
  MATIERES.encre = matEncre; MATIERES.verre = matVerre; MATIERES.pluie = matPluie; MATIERES.cire = matCire; MATIERES.fusain = matFusain; MATIERES.gomme = matGomme;
  /* Hachures : 1 un coin ; 2 un bloc croisé ; 3 un zigzag rapide */
  function autoHachures(pen, v, seed) {
    var r = rng(hash('hach' + seed + '-' + v));
    /* le coin : un tout petit trait près de la pointe, puis des traits qui s'allongent */
    if (v === 1) hachuresMain(pen, [[120, 0], [120, 92], [28, 0]], { seed: seed, gap: 5, w: 1, op: .85, angle: Math.PI / 4 });
    else if (v === 2) hachuresMain(pen, blobPts(60, 60, 40, 32, (r() - .5) * .5, seed, .18), { seed: seed, gap: 4.6, w: .85, op: .8, croise: true });
    else { var z = [], y = 22; for (var k = 0; k < 17; k++) { z.push([24 + (r() - .5) * 7, y]); z.push([96 + (r() - .5) * 7, y + 2.6 + (r() - .5)]); y += 4.6 + (r() - .5) * 1.2; } pen.plume(z, { seed: seed, w: 1.1, taper: [.02, .08], tip: .3, pressure: .45, amp: .7, bow: 1, step: 10 }); }
  }

  /* ——— illustrations en plus : tout à la plume, dans une boîte de 120 ——— */
  var IL = { amp: .6, bow: .8, over: 2, step: 9, passes: [[1.3, .95], [.5, .3]] }, ILF = { amp: .35, bow: .5, over: 1, step: 6, passes: [[.7, .75]] };
  function il(pen, pts, sd, o) { return pen.trait(pts, Object.assign({ seed: sd }, IL, o)); }
  function ilf(pen, pts, sd, o) { return pen.trait(pts, Object.assign({ seed: sd }, ILF, o)); }
  /* une pièce : une forme pleine couleur papier au bord tracé (elle cache ce qui est derrière) */
  function piece(pen, pts, sd, w) { pen.fs(fillPath(pts, sd, { amp: .45, step: 7 }), 'paper', w || 1.3); }
  function capsule(x0, y0, x1, y1, rr) {
    var a = Math.atan2(y1 - y0, x1 - x0), o = [];
    for (var i = 0; i <= 10; i++) { var t = a - Math.PI / 2 + Math.PI * i / 10; o.push([x1 + Math.cos(t) * rr, y1 + Math.sin(t) * rr]); }
    for (i = 0; i <= 10; i++) { var u = a + Math.PI / 2 + Math.PI * i / 10; o.push([x0 + Math.cos(u) * rr, y0 + Math.sin(u) * rr]); }
    return o;
  }
  var B = function (a, b, c, d, n) { return Formes.bezier(a, b, c, d, n || 16); };

  function illuPlume(pen, sd) {
    var r = rng(hash('plume' + sd)), axe = B([30, 106], [44, 70], [70, 34], [98, 10], 40), E = echantillonne(axe, 2.5), L = E.L, gauche = [], droite = [];
    E.pts.forEach(function (q) { var t = q.s / L, wg = t < .3 ? 0 : 14 * Math.pow(Math.sin(Math.PI * (t - .3) / .72), .8) * (1 + .1 * Math.sin(t * 30)), wd = t < .25 ? 0 : 10 * Math.pow(Math.sin(Math.PI * (t - .25) / .77), .9); gauche.push([q.x + q.nx * wg, q.y + q.ny * wg, t]); droite.push([q.x - q.nx * wd, q.y - q.ny * wd, t]); });
    il(pen, gauche.filter(function (p) { return p[2] > .28; }).map(function (p) { return [p[0], p[1]]; }), sd + 1);
    il(pen, droite.filter(function (p) { return p[2] > .23; }).map(function (p) { return [p[0], p[1]]; }), sd + 2);
    for (var k = 4; k < E.pts.length - 2; k += 2) { var q = E.pts[k], gq = gauche[k + 1] || gauche[k], dq = droite[k + 1] || droite[k]; if (q.s / L > .32) ilf(pen, [[q.x, q.y], [gq[0], gq[1]]], sd + 10 + k, { passes: [[.45, .5]] }); if (q.s / L > .27) ilf(pen, [[q.x, q.y], [dq[0], dq[1]]], sd + 300 + k, { passes: [[.45, .5]] }); }
    pen.plume(axe, { seed: sd + 3, w: 2.2, taper: [.02, .5], pressure: .2, amp: .2, step: 10 });
    /* la pointe : taillée en biseau, avec sa fente */
    var dx = -.362, dy = .932, nx = .932, ny = .362, bx = 31.1, by = 103.2, tx = 26.7, ty = 114.4;
    pen.remplir([[bx + nx * 2.4, by + ny * 2.4], [(bx + tx) / 2 + nx * 1.5, (by + ty) / 2 + ny * 1.5], [tx, ty], [(bx + tx) / 2 - nx * 1.1, (by + ty) / 2 - ny * 1.1], [bx - nx * 2.4, by - ny * 2.4]], { seed: sd + 4, amp: .15, step: 2 });
    pen.gomme(function () { pen.s(handLine(tx - dx * 1.5, ty - dy * 1.5, bx + dx * 1, by + dy * 1, sd + 5, { amp: .05, bow: .1, over: 0 }), .55, 1); pen.dot(bx + dx * 1.2, by + dy * 1.2, .8); });
    for (var c = 0; c < 2; c++) { var cq = gauche[Math.floor(gauche.length * (.5 + c * .2))]; pen.gomme(function () { pen.s(handLine(cq[0], cq[1], cq[0] - 6, cq[1] + 4, sd + 500 + c, { amp: .2, bow: .3, over: .3 }), 1.4, 1); }); }
  }
  function illuPapier(pen, sd) {
    var r = rng(hash('papier' + sd));
    pen.at('rotate(' + (-6 + (r() - .5) * 6) + ' 60 60)', function () {
      piece(pen, [[24, 12], [96, 12], [96, 88], [78, 108], [24, 108]], sd + 1);
      il(pen, [[96, 88], [80, 92], [78, 108]], sd + 2, { passes: [[1.1, .9]] });
      pen.hachures([[96, 88], [80, 92], [78, 108]], { seed: sd + 3, gap: 2.6, w: .45, op: .55 });
      for (var k = 0; k < 7; k++) ilf(pen, [[33, 28 + k * 10], [k === 6 ? 62 : 86 - r() * 16, 28 + k * 10]], sd + 10 + k, { passes: [[.55, .55]] });
    });
  }
  function illuEnveloppe(pen, sd) {
    var r = rng(hash('enveloppe' + sd));
    pen.at('rotate(' + (r() - .5) * 8 + ' 60 60)', function () {
      piece(pen, Formes.rect(14, 30, 92, 62), sd + 1);
      il(pen, [[14, 30], [60, 66], [106, 30]], sd + 2);
      ilf(pen, [[14, 92], [50, 60]], sd + 3); ilf(pen, [[106, 92], [70, 60]], sd + 4);
      pen.tache(60, 66, 7, { seed: sd + 5, gouttes: 0, agitation: .12 });
      pen.gomme(function () { pen.s(handCircle(60, 66, 3.4, sd + 6, .2, 1.05), .8, 1); });
    });
  }
  function livreFerme(pen, x, y, w, h, sd, motif) {
    piece(pen, [[x + 6, y - 6], [x + w + 6, y - 6], [x + w + 6, y + h - 6], [x + w, y + h], [x, y + h], [x, y]], sd);
    for (var k = 1; k < 4; k++) ilf(pen, [[x + w + 1, y - 1 + k * 1.2 + h * 0], [x + w + 1, y + h - 1]].map(function (p, i) { return [p[0] + k * 1.3, p[1] - k * 1.3 + (i ? 0 : 0)]; }), sd + k, { passes: [[.4, .5]] });
    piece(pen, Formes.rect(x, y, w, h), sd + 9);
    ilf(pen, [[x + 6, y], [x + 6, y + h]], sd + 10);
    if (motif) motif(x, y, w, h);
  }
  function illuLivre(pen, sd) {
    var r = rng(hash('livre' + sd));
    livreFerme(pen, 26, 20, 62, 84, sd, function (x, y, w, h) {
      pen.cercle(x + w / 2 + 3, y + 34, 12, { seed: sd + 20, amp: .4, bow: .5, over: 1.5, step: 6, passes: [[.9, .9]] });
      pen.remplir(Formes.etoile(x + w / 2 + 3, y + 34, 6, 2.4, 4), { seed: sd + 21, amp: .2, step: 3 });
      ilf(pen, [[x + 16, y + 62], [x + w - 10, y + 62]], sd + 22); ilf(pen, [[x + 20, y + 68], [x + w - 14, y + 68]], sd + 23);
    });
    pen.remplir([[74, 104], [80, 104], [80, 116], [77, 112], [74, 116]], { seed: sd + 30, amp: .2, step: 3 });
  }
  function illuPile(pen, sd) {
    var r = rng(hash('pile' + sd)), y = 104, L = [[86, 18], [72, 16], [80, 20], [64, 14]];
    L.forEach(function (b, k) {
      var w = b[0], h = b[1], x = 60 - w / 2 + (r() - .5) * 10; y -= h;
      pen.at('rotate(' + (r() - .5) * 5 + ' 60 ' + (y + h / 2) + ')', function () {
        piece(pen, Formes.rrect(x, y, w, h, 3), sd + 10 * k);
        ilf(pen, [[x + 10, y + 1], [x + 10, y + h - 1]], sd + 10 * k + 1); ilf(pen, [[x + 14, y + 1], [x + 14, y + h - 1]], sd + 10 * k + 2);
        ilf(pen, [[x + w - 10, y + 1], [x + w - 10, y + h - 1]], sd + 10 * k + 3);
        if (k % 2) pen.hachures(Formes.rect(x + 10, y + 1, 4, h - 2), { seed: sd + 10 * k + 4, gap: 1.6, w: .4, op: .6 });
      });
    });
  }
  function illuLivreOuvert(pen, sd) {
    var r = rng(hash('ouvert' + sd)), g = B([10, 40], [30, 30], [50, 32], [60, 42]), d = B([60, 42], [70, 32], [90, 30], [110, 40]);
    piece(pen, [[5, 38], [30, 34], [60, 44], [90, 34], [115, 38], [115, 97], [60, 104], [5, 97]], sd + 6);
    for (var c = 0; c < 2; c++) { ilf(pen, [[8, 95 - c * 1.6], [60, 101 - c * 1.6], [112, 95 - c * 1.6]], sd + 7 + c, { passes: [[.45, .6]] }); }
    piece(pen, g.concat([[60, 96], [10, 92]]), sd + 1); piece(pen, d.concat([[110, 92], [60, 96]]), sd + 2);
    il(pen, [[60, 42], [60, 96]], sd + 3, { passes: [[.9, .9]] });
    for (var k = 0; k < 6; k++) { var yy = 46 + k * 8; ilf(pen, [[18, yy - 2 + k * .3], [52 - r() * 8, yy + 1]], sd + 10 + k, { passes: [[.45, .55]] }); ilf(pen, [[68, yy + 1], [102 - r() * 8, yy - 2 + k * .3]], sd + 30 + k, { passes: [[.45, .55]] }); }
  }
  function illuSablier(pen, sd) {
    var r = rng(hash('sablier' + sd)), verre = [[38, 22]].concat(B([38, 22], [38, 46], [56, 52], [56, 60]).slice(1), B([56, 60], [56, 68], [38, 74], [38, 98]).slice(1), [[82, 98]], B([82, 98], [82, 74], [64, 68], [64, 60]).slice(1), B([64, 60], [64, 52], [82, 46], [82, 22]).slice(1));
    il(pen, verre, sd + 1, { closed: true });
    pen.remplir([[60, 74], [76, 94], [44, 94]], { seed: sd + 2, amp: .4, step: 4 });
    pen.remplir([[47, 40], [73, 40], [60, 55]], { seed: sd + 3, amp: .4, step: 4 });
    ilf(pen, [[60, 56], [60, 76]], sd + 4, { passes: [[.5, .8, '1 2']] });
    piece(pen, Formes.rrect(28, 12, 64, 10, 3), sd + 5); piece(pen, Formes.rrect(28, 98, 64, 10, 3), sd + 6);
    il(pen, [[32, 22], [32, 98]], sd + 7, { passes: [[1.1, .9]] }); il(pen, [[88, 22], [88, 98]], sd + 8, { passes: [[1.1, .9]] });
  }
  function illuAmpoule(pen, sd) {
    var r = rng(hash('ampoule' + sd)), verre = [];
    for (var i = 0; i <= 40; i++) { var t = Math.PI * .78 + i / 40 * (2 * Math.PI - 1.56); verre.push([60 + Math.cos(t) * 30, 46 + Math.sin(t) * 30]); }
    il(pen, [[48, 82]].concat(B([48, 82], [48, 74], [40, 70], [38, 66]).slice(1), verre.slice(4, -4), B([82, 66], [80, 70], [72, 74], [72, 82]).slice(1)), sd + 1);
    for (var k = 0; k < 3; k++) il(pen, [[48, 84 + k * 6], [72, 84 + k * 6 + 1]], sd + 10 + k, { passes: [[1.1, .9]] });
    il(pen, [[52, 102], [60, 106], [68, 102]], sd + 14, { passes: [[1.1, .9]] });
    ilf(pen, [[52, 82], [55, 56], [58, 50], [61, 56], [64, 50], [67, 56], [70, 82]], sd + 15, { passes: [[.7, .8]] });
    for (k = 0; k < 7; k++) { var a = -Math.PI / 2 + (k - 3) * .42, r0 = 38, r1 = 46 + r() * 3; ilf(pen, [[60 + Math.cos(a) * r0, 46 + Math.sin(a) * r0], [60 + Math.cos(a) * r1, 46 + Math.sin(a) * r1]], sd + 20 + k, { passes: [[.9, .85]] }); }
    pen.gomme(function () { pen.s(handPath(Formes.arc(60, 46, 22, Math.PI * 1.1, Math.PI * 1.4, 8), sd + 30, { amp: .2, bow: .2, step: 4 }), 2, 1); });
  }
  function nuagePts(cx, cy, k) {
    var bosses = [[-34, 8, 14], [-18, -6, 18], [6, -14, 22], [30, -2, 16], [40, 12, 11]], o = [];
    bosses.forEach(function (b, i) { var a0 = i === 0 ? Math.PI * .5 : Math.PI * 1.05, a1 = i === bosses.length - 1 ? Math.PI * 2.5 : Math.PI * 1.95; for (var j = 0; j <= 10; j++) { var t = a0 + (a1 - a0) * j / 10; o.push([cx + (b[0] + Math.cos(t) * b[2]) * k, cy + (b[1] + Math.sin(t) * b[2]) * k]); } });
    return o.filter(function (p) { return p[1] <= cy + 23 * k; }).concat([[cx + 40 * k, cy + 23 * k], [cx - 34 * k, cy + 22 * k]]);
  }
  function illuNuage(pen, sd) {
    il(pen, nuagePts(60, 58, 1.15), sd + 1, { closed: true });
  }
  function illuLune(pen, sd) {
    var r = rng(hash('lune' + sd)), N = 240, ext = [], inn = [];
    for (var i = 0; i < N; i++) { var t = i / N * TAU, x = 54 + Math.cos(t) * 40, y = 60 + Math.sin(t) * 40; ext.push([x, y, Math.hypot(x - 74, y - 48) > 33]); }
    for (i = 0; i < N; i++) { var u = i / N * TAU, xx = 74 + Math.cos(u) * 33, yy = 48 + Math.sin(u) * 33; inn.push([xx, yy, Math.hypot(xx - 54, yy - 60) < 40]); }
    var tourne = function (L) { var k = L.findIndex(function (p, j) { return p[2] && !L[(j - 1 + L.length) % L.length][2]; }); return L.slice(k).concat(L.slice(0, k)).filter(function (p) { return p[2]; }).map(function (p) { return [p[0], p[1]]; }); };
    var arcExt = tourne(ext), arcInn = tourne(inn), fin = arcExt[arcExt.length - 1];
    if (dist(arcInn[0], fin) > dist(arcInn[arcInn.length - 1], fin)) arcInn.reverse();
    pen.remplir(arcExt.concat(arcInn), { seed: sd + 1, amp: .5, step: 6 });
    [[96, 20, 5], [104, 74, 3.5], [88, 102, 2.6]].forEach(function (st, k) { pen.remplir(Formes.etoile(st[0], st[1], st[2], st[2] * .35, 4), { seed: sd + 10 + k, amp: .15, step: 2 }); });
    for (var k = 0; k < 4; k++) pen.dot(88 + r() * 26, 32 + r() * 70, .6 + r() * .7);
  }
  function illuArbre(pen, sd) {
    var r = rng(hash('arbre' + sd));
    pen.plume([[58, 114], [59, 90], [57, 64]], { seed: sd + 1, w: 7, taper: [0, .4], tip: .4, pressure: .2, amp: .5, step: 10 });
    pen.plume([[58, 80], [46, 66], [36, 58]], { seed: sd + 2, w: 3, taper: [0, .8], amp: .4, step: 8 });
    pen.plume([[59, 74], [72, 62], [84, 56]], { seed: sd + 3, w: 3, taper: [0, .8], amp: .4, step: 8 });
    var bosses = []; for (var k = 0; k < 9; k++) { var a = k / 9 * TAU + r() * .3; bosses.push([60 + Math.cos(a) * 30, 44 + Math.sin(a) * 24]); }
    var cour = []; bosses.forEach(function (b, i) { var a = Math.atan2(b[1] - 44, b[0] - 60); for (var j = 0; j <= 6; j++) { var t = a - .9 + 1.8 * j / 6; cour.push([b[0] + Math.cos(t) * 13, b[1] + Math.sin(t) * 13]); } });
    il(pen, cour, sd + 4, { closed: true, amp: .8 });
    for (k = 0; k < 26; k++) { var x = 36 + r() * 48, y = 26 + r() * 36; if (Math.hypot((x - 60) / 30, (y - 44) / 24) < .9) ilf(pen, [[x, y], [x + 2.5 + r() * 2, y + 1.5 - r() * 3]], sd + 20 + k, { passes: [[.6, .7]] }); }
    il(pen, [[30, 114], [90, 114]], sd + 5, { passes: [[.8, .7]] });
  }
  function petale(cx, cy, a, l, wd) { var o = []; for (var i = 0; i <= 16; i++) { var t = i / 16 * TAU, x = (Math.cos(t) + 1) / 2 * l, y = Math.sin(t) * wd * Math.sin(Math.PI * (Math.cos(t) + 1) / 2); o.push([cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]); } return o; }
  function feuille(pen, x, y, a, l, wd, sd, plein) { var P = petale(x, y, a, l, wd); if (plein) pen.remplir(P, { seed: sd, amp: .3, step: 4 }); else { il(pen, P, sd, { closed: true, passes: [[1, .9]] }); ilf(pen, [[x, y], [x + Math.cos(a) * l * .8, y + Math.sin(a) * l * .8]], sd + 1, { passes: [[.5, .6]] }); } }
  function illuMarguerite(pen, sd) {
    var r = rng(hash('marguerite' + sd));
    pen.plume(B([60, 116], [62, 94], [56, 76], [60, 56]), { seed: sd + 1, w: 2.2, taper: [0, .2], amp: .3, step: 10 });
    feuille(pen, 60, 92, -.5, 22, 6, sd + 2);
    var n = 13; for (var k = 0; k < n; k++) { var a = k / n * TAU + r() * .1; il(pen, petale(60 + Math.cos(a) * 7, 40 + Math.sin(a) * 7, a, 18 + r() * 4, 4.6), sd + 10 + k, { closed: true, passes: [[1, .9]] }); }
    piece(pen, Formes.cercle(60, 40, 8), sd + 30);
    pen.pointilles(Formes.cercle(60, 40, 7), { seed: sd + 31, gap: 1.8, r: [.3, .6] });
  }
  function illuTulipe(pen, sd) {
    var r = rng(hash('tulipe' + sd));
    pen.plume(B([60, 116], [58, 96], [62, 74], [60, 58]), { seed: sd + 1, w: 2.2, taper: [0, .2], amp: .3, step: 10 });
    il(pen, B([60, 116], [44, 100], [36, 84], [40, 60]).concat(B([40, 60], [48, 78], [54, 96], [60, 112]).slice(1)), sd + 2, { closed: true, passes: [[1, .9]] });
    il(pen, B([61, 116], [76, 102], [86, 86], [82, 70]).concat(B([82, 70], [74, 86], [68, 100], [61, 112]).slice(1)), sd + 3, { closed: true, passes: [[1, .9]] });
    var cup = [[42, 30], [50, 40], [60, 24], [70, 40], [78, 30]].concat(B([78, 30], [82, 50], [74, 62], [60, 62]).slice(1), B([60, 62], [46, 62], [38, 50], [42, 30]).slice(1, -1));
    piece(pen, cup, sd + 4);
    ilf(pen, B([60, 24], [56, 40], [56, 52], [60, 62]), sd + 5);
    pen.hachures(cup.filter(function (p) { return p[0] >= 60; }).concat([[60, 62], [60, 30]]), { seed: sd + 6, gap: 2.8, w: .45, op: .55, angle: Math.PI / 3 });
  }
  function illuLavande(pen, sd) {
    var r = rng(hash('lavande' + sd));
    [-1, 0, 1].forEach(function (k) {
      var x0 = 60 + k * 4, x1 = 60 + k * 22, tige = B([x0, 116], [x0, 90], [x1 * .5 + x0 * .5, 60], [x1, 36]);
      pen.plume(tige, { seed: sd + 10 * (k + 2), w: 1.6, taper: [0, .3], amp: .3, step: 10 });
      var E = echantillonne(tige, 1.5);
      for (var j = 0; j < 9; j++) { var q = E.pts[Math.floor(E.pts.length * (.6 + j * .044))] || E.pts[E.pts.length - 1]; [-1, 1].forEach(function (c) { var a = Math.atan2(-q.ny, -q.nx) * 0 + (c < 0 ? Math.PI : 0); pen.remplir(petale(q.x, q.y, Math.atan2(q.ny, q.nx) + (c < 0 ? Math.PI : 0) - .5 * c * 0, 4.5 - j * .25, 1.8), { seed: sd + 100 + j * 3 + c + 10 * k, amp: .1, step: 2 }); }); }
    });
    il(pen, [[46, 98], [58, 92], [74, 96]], sd + 5, { passes: [[1.2, .9]] });
  }
  function illuPlantePot(pen, sd) {
    var r = rng(hash('plante' + sd));
    [[-2.2, 34], [-1.7, 40], [-1.3, 30], [-.9, 36], [-2.6, 28]].forEach(function (f, k) { feuille(pen, 60 + (r() - .5) * 4, 64, f[0] + (r() - .5) * .15, f[1], 7 + r() * 2, sd + 10 * k, k % 2 === 1); });
    piece(pen, [[34, 64], [86, 64], [86, 72], [34, 72]], sd + 1);
    piece(pen, [[38, 72], [82, 72], [76, 110], [44, 110]], sd + 2);
    pen.hachures([[64, 72], [82, 72], [76, 110], [62, 110]], { seed: sd + 3, gap: 2.8, w: .45, op: .55 });
  }
  function illuFougere(pen, sd) {
    var r = rng(hash('fougere' + sd)), tige = B([40, 114], [46, 80], [60, 44], [92, 14], 30), E = echantillonne(tige, 1);
    pen.plume(tige, { seed: sd + 1, w: 1.8, taper: [0, .5], amp: .3, step: 10 });
    for (var j = 0; j < 15; j++) { var t = .12 + j * .058, q = E.pts[Math.floor(E.pts.length * t)], l = 18 * Math.sin(Math.PI * (1 - t) * .9) + 4, a = Math.atan2(q.ny, q.nx); [1, -1].forEach(function (c) { var aa = a + (c > 0 ? 0 : Math.PI) + c * .5 * 0 - .5 * c * -1 * 0; il(pen, petale(q.x, q.y, (c > 0 ? a : a + Math.PI) - c * .55 * -1 + (c > 0 ? -.55 : .55), l, 2.4), sd + 10 + j * 2 + (c > 0 ? 0 : 1), { closed: true, passes: [[.8, .85]], amp: .2, step: 4 }); }); }
  }
  /* guirlandes : 200 × 80 */
  function fil(pen, sd) { var P = B([8, 18], [60, 58], [140, 58], [192, 18], 40); il(pen, P, sd, { passes: [[.9, .85]] }); return echantillonne(P, 1); }
  function illuFanions(pen, sd) {
    var r = rng(hash('fanions' + sd)), E = fil(pen, sd + 1), n = 7;
    for (var k = 0; k < n; k++) { var q = E.pts[Math.floor(E.pts.length * (k + .5) / n)], x = q.x, y = q.y, P = [[x - 10, y - 1], [x + 10, y + 1], [x + (r() - .5) * 3, y + 22]]; piece(pen, P, sd + 10 + k); if (k % 3 === 1) pen.hachures(P, { seed: sd + 30 + k, gap: 2.6, w: .45, op: .6 }); if (k % 3 === 2) pen.remplir(P, { seed: sd + 50 + k, amp: .3, step: 4 }); }
  }
  function illuGuirlandeFeuilles(pen, sd) {
    var r = rng(hash('gfeuilles' + sd)), E = fil(pen, sd + 1);
    for (var k = 0; k < 16; k++) { var q = E.pts[Math.floor(E.pts.length * (k + .5) / 16)], c = k % 2 ? 1 : -1; feuille(pen, q.x, q.y, Math.atan2(q.ny, q.nx) * c + (c < 0 ? Math.PI : 0) + (r() - .5) * .5, 11 + r() * 3, 3.4, sd + 10 + k, k % 3 === 0); }
  }
  function illuGuirlandeEtoiles(pen, sd) {
    var r = rng(hash('getoiles' + sd)), E = fil(pen, sd + 1), n = 9;
    for (var k = 0; k < n; k++) { var q = E.pts[Math.floor(E.pts.length * (k + .5) / n)], l = 6 + r() * 6, y = q.y + l; ilf(pen, [[q.x, q.y], [q.x, y]], sd + 10 + k); var S = Formes.etoile(q.x, y + 5, 6, 2.6, 5, -Math.PI / 2 + (r() - .5) * .4); if (k % 2) pen.remplir(S, { seed: sd + 30 + k, amp: .2, step: 3 }); else il(pen, S, sd + 30 + k, { closed: true, sharp: true, amp: .2, bow: .3, over: .8, step: 4, passes: [[.9, .9]] }); }
  }

  /* ——— les mains : des pièces superposées, de l'arrière vers l'avant ——— */
  function poignet(pen, sd) { piece(pen, [[44, 96], [76, 96], [78, 120], [42, 120]], sd); ilf(pen, [[45, 108], [75, 108]], sd + 1, { passes: [[.5, .5]] }); }
  function plies(pen, sd, ys, x0, x1) { ys.forEach(function (y, k) { piece(pen, capsule(x0 + (k % 2) * 1.5, y, x1 - (k % 2) * 2, y + 1, 5.2), sd + k); }); }
  function illuPouce(pen, sd, bas) {
    pen.at(bas ? 'rotate(180 60 62)' : 'translate(0 0)', function () {
      poignet(pen, sd);
      piece(pen, capsule(50, 54, 44, 18, 7.2), sd + 2);
      piece(pen, Formes.rrect(40, 48, 42, 50, 11), sd + 3);
      plies(pen, sd + 10, [57, 68, 79, 89], 48, 86);
      ilf(pen, [[46, 40], [52, 42]], sd + 30, { passes: [[.6, .6]] });
    });
  }
  function illuV(pen, sd) {
    poignet(pen, sd);
    piece(pen, capsule(50, 60, 34, 14, 6.6), sd + 2); piece(pen, capsule(64, 60, 76, 12, 6.6), sd + 3);
    piece(pen, Formes.rrect(38, 54, 46, 44, 12), sd + 4);
    plies(pen, sd + 10, [64, 75], 58, 84);
    piece(pen, capsule(36, 86, 64, 76, 6.4), sd + 20);
  }
  function illuDoigt(pen, sd) {
    poignet(pen, sd);
    piece(pen, capsule(60, 60, 61, 10, 6.6), sd + 2);
    piece(pen, Formes.rrect(38, 52, 46, 46, 12), sd + 4);
    plies(pen, sd + 10, [58, 69, 80], 42, 84);
    piece(pen, capsule(34, 88, 60, 80, 6.4), sd + 20);
  }
  function illuOk(pen, sd) {
    poignet(pen, sd);
    piece(pen, capsule(62, 58, 62, 14, 6.2), sd + 2); piece(pen, capsule(72, 60, 80, 20, 6), sd + 3); piece(pen, capsule(80, 66, 92, 32, 5.4), sd + 4);
    piece(pen, Formes.rrect(46, 52, 42, 46, 12), sd + 5);
    piece(pen, Formes.cercle(40, 58, 16), sd + 6); piece(pen, Formes.cercle(40, 57, 6.4), sd + 7);
    ilf(pen, [[30, 68], [36, 64]], sd + 8, { passes: [[.6, .6]] });
  }
  function illuCoeurMains(pen, sd) {
    [[-1, 36], [1, 84]].forEach(function (c, k) { piece(pen, Formes.tourner(Formes.rrect(c[1] - 15, 66, 30, 54, 12), c[0] * -.42, c[1], 92), sd + k); ilf(pen, [[c[1] - 10 + c[0] * 4, 110], [c[1] + 8 + c[0] * 4, 108]], sd + 5 + k, { passes: [[.5, .5]] }); });
    piece(pen, coeurPts(60, 50, 2.45), sd + 3); piece(pen, coeurPts(60, 48, 1.35), sd + 4);
    [[30, 24, 37, 31], [43, 13, 47, 23], [90, 24, 83, 31], [77, 13, 73, 23]].forEach(function (l, k) { ilf(pen, [[l[0], l[1]], [l[2], l[3]]], sd + 10 + k, { passes: [[.7, .7]] }); });
    ilf(pen, [[60, 74], [60, 92]], sd + 20, { passes: [[.8, .8]] });
  }
  function illuCoeurDoigts(pen, sd) {
    poignet(pen, sd);
    piece(pen, capsule(54, 62, 66, 34, 6.2), sd + 2);
    piece(pen, Formes.rrect(40, 56, 44, 42, 12), sd + 3);
    plies(pen, sd + 10, [64, 75, 86], 46, 84);
    piece(pen, capsule(72, 64, 58, 32, 6.6), sd + 20);
    pen.remplir(coeurPts(62, 14, .5), { seed: sd + 30, amp: .3, step: 3 });
    [[48, 12, 44, 8], [76, 12, 80, 8], [62, 2, 62, -2]].forEach(function (l, k) { ilf(pen, [[l[0], l[1]], [l[2], l[3]]], sd + 40 + k, { passes: [[.7, .8]] }); });
  }

  /* ——— v4 : hachures à la main, nouveaux nuage, guirlandes, plantes, essais de mains ——— */
  /* Des hachures tracées à la main, comme les lignes d'écolier : chaque trait est un geste de plume qui appuie
     et relâche, s'arrête un peu avant ou un peu après le bord, penche un peu, et parfois la main se lève en route. */
  function hachuresMain(pen, poly, o) {
    o = Object.assign({ angle: Math.PI / 4, gap: 4, w: .9, op: .8 }, o);
    var sd = o.seed, r = rng(hash('hm' + sd)), angles = [o.angle].concat(o.croise ? [o.angle - Math.PI / 2 + (r() - .5) * .2] : []);
    angles.forEach(function (ang, ai) {
      hatchSegs(poly, ang, o.gap, r() * .6).forEach(function (sg, j) {
        var l = dist(sg[0], sg[1]); if (l < 1.2) return;
        var ux = (sg[1][0] - sg[0][0]) / l, uy = (sg[1][1] - sg[0][1]) / l, m0 = Math.min(2.6, l * .18);
        var d0 = (r() - .4) * m0, d1 = (r() - .4) * m0, a = [sg[0][0] + ux * d0, sg[0][1] + uy * d0], b = [sg[1][0] - ux * d1, sg[1][1] - uy * d1];
        var tilt = (r() - .5) * Math.min(1.4, l * .05), mid = [(a[0] + b[0]) / 2 - uy * tilt, (a[1] + b[1]) / 2 + ux * tilt];
        var bouts = l > 26 && r() < .18 ? [[a, mixPt(a, b, .42 + r() * .1)], [mixPt(a, b, .53 + r() * .08), b]] : [[a, mid, b]];
        bouts.forEach(function (m, k) {
          pen.plume(m, { seed: sd + 1000 * ai + 7 * j + k, w: o.w * (.75 + r() * .45), taper: [.06 + r() * .12, .12 + r() * .18], tip: .3, pressure: .45, amp: .4, bow: .7, over: 0, step: 14, op: OPQ(o.op * (.78 + r() * .26)) });
        });
      });
    });
  }

  /* un nuage doux : des bosses qui se recouvrent, des volutes dedans */
  function illuNuageDoux(pen, sd) {
    /* des bosses tracées une à une ; chacune se prolonge un peu sous la suivante, comme quand on dessine un nuage à la main */
    var r = rng(hash('nuagedoux' + sd)), cx = 60, cy = 62, Bo = [[-42, 12, 10], [-27, 1, 15], [-4, -12, 21], [21, -5, 17], [40, 8, 11]], o = [];
    Bo.forEach(function (b, i) { var a0 = i === 0 ? Math.PI * .55 : Math.PI * 1.08, a1 = i === Bo.length - 1 ? Math.PI * 2.45 : Math.PI * 1.92; for (var j = 0; j <= 14; j++) { var t = a0 + (a1 - a0) * j / 14; o.push([cx + b[0] + Math.cos(t) * b[2], cy + b[1] + Math.sin(t) * b[2]]); } });
    var bas = B([cx + 40 + 11 * Math.cos(Math.PI * 2.45), cy + 8 + 11 * Math.sin(Math.PI * 2.45)], [cx + 14, cy + 25], [cx - 16, cy + 21], [cx - 42 + 10 * Math.cos(Math.PI * .55), cy + 12 + 10 * Math.sin(Math.PI * .55)], 20);
    pen.plume(o, { seed: sd + 1, w: 1.8, taper: [.02, .02], tip: .5, pressure: .3, amp: .3, step: 8 });
    pen.plume(bas, { seed: sd + 2, w: 1.4, taper: [.1, .1], tip: .4, pressure: .3, amp: .4, step: 10 });
    for (var i = 0; i < Bo.length - 1; i++) { var b = Bo[i], a0 = Math.PI * 1.92, arc = Formes.arc(cx + b[0], cy + b[1], b[2], a0, a0 + .5 + r() * .25, 8); pen.plume(arc, { seed: sd + 10 + i, w: 1.2, taper: [0, .9], amp: .15, step: 4 }); }
    [[-4, -12, 21], [-27, 1, 15]].forEach(function (b, k) { pen.plume(Formes.arc(cx + b[0] + 3, cy + b[1] + 4, b[2] * .55, Math.PI * 1.15, Math.PI * 1.5, 8), { seed: sd + 20 + k, w: .8, taper: [.3, .5], amp: .1, step: 4 }); });
  }
  /* guirlandes : boules, petites ampoules */
  function illuGuirlandeBoules(pen, sd) {
    var r = rng(hash('gboules' + sd)), E = fil(pen, sd + 1), n = 10;
    for (var k = 0; k < n; k++) {
      var q = E.pts[Math.floor(E.pts.length * (k + .5) / n)], l = 4 + r() * 7, y = q.y + l, R = 4.6 + r() * 1.8, cy = y + R;
      ilf(pen, [[q.x, q.y], [q.x, y]], sd + 10 + k);
      var Cc = Formes.cercle(q.x, cy, R), m = k % 3;
      if (m === 0) pen.remplir(Cc, { seed: sd + 30 + k, amp: .2, step: 3 });
      else { il(pen, Cc, sd + 30 + k, { closed: true, amp: .25, bow: .3, over: .8, step: 4, passes: [[.9, .9]] }); if (m === 1) hachuresMain(pen, Formes.cercle(q.x, cy, R - .8), { seed: sd + 50 + k, gap: 1.9, w: .5, op: .7 }); }
    }
  }
  function illuGuirlandeAmpoules(pen, sd) {
    var r = rng(hash('gampoules' + sd)), E = fil(pen, sd + 1), n = 11;
    for (var k = 0; k < n; k++) {
      var q = E.pts[Math.floor(E.pts.length * (k + .5) / n)], a = (r() - .5) * .5, l = 2.5 + r() * 3, x = q.x + Math.sin(a) * l, y = q.y + Math.cos(a) * l;
      ilf(pen, [[q.x, q.y], [x, y]], sd + 10 + k, { passes: [[.5, .8]] });
      pen.at('rotate(' + (-a * 57.3) + ' ' + x + ' ' + y + ')', function () {
        pen.remplir(Formes.rect(x - 1.5, y, 3, 2.6), { seed: sd + 20 + k, amp: .05, step: 2 });
        var bulbe = FORME_PTS.goutte().map(function (p) { return [x + (p[0] - 50) * .1, y + 2 + (p[1] - 8) * .11]; });
        il(pen, bulbe, sd + 40 + k, { closed: true, amp: .12, bow: .2, over: .4, step: 2.5, passes: [[.7, .9]] });
        /* la lumière : de petits rayons autour */
        var by = y + 7.5;
        for (var j = 0; j < 5; j++) { var b = Math.PI / 2 + (j - 2) * .62, r0 = 6.2, r1 = 8.6 + r() * 1.4; ilf(pen, [[x + Math.cos(b) * r0, by + Math.sin(b) * r0], [x + Math.cos(b) * r1, by + Math.sin(b) * r1]], sd + 60 + 5 * k + j, { passes: [[.45, .75]] }); }
      });
    }
  }
  /* ——— plantes ——— */
  function pot(pen, x, y, w, h, sd, motif) {
    var P = [[x, y], [x + w, y], [x + w - w * .12, y + h], [x + w * .12, y + h]];
    piece(pen, P, sd);
    if (motif === 'bord') ilf(pen, [[x + 1, y + 5], [x + w - 1, y + 5]], sd + 1);
    if (motif === 'rayures') for (var k = 1; k < 5; k++) ilf(pen, [[x + w * k / 5, y + 1], [x + w * .12 + (w * .76) * k / 5, y + h - 1]], sd + 2 + k, { passes: [[.55, .7]] });
    if (motif === 'ombre') hachuresMain(pen, [[x + w * .62, y], [x + w, y], [x + w - w * .12, y + h], [x + w * .56, y + h]], { seed: sd + 9, gap: 2.6, w: .55, op: .6 });
  }
  function feuillePointue(pen, base, a, l, wd, sd, o) {
    o = o || {}; var P = petale(base[0], base[1], a, l, wd);
    if (o.plein) pen.remplir(P, { seed: sd, amp: .25, step: 4 });
    else { il(pen, P, sd, { closed: true, amp: .3, bow: .4, over: 1.2, step: 5, passes: [[.95, .9]] }); if (o.nervure !== false) ilf(pen, [base, [base[0] + Math.cos(a) * l * .85, base[1] + Math.sin(a) * l * .85]], sd + 1, { passes: [[.45, .6]] }); }
    return P;
  }
  /* Collier de perles, dans un pot suspendu : rien que des chapelets de petites perles qui débordent et tombent */
  function illuSuspendue(pen, sd) {
    var r = rng(hash('perles' + sd));
    pen.cercle(60, 6, 2.8, { seed: sd + 1, amp: .15, bow: .2, over: .5, step: 3, passes: [[.9, .9]] });
    [[44, 34], [60, 36], [76, 34]].forEach(function (b, k) { il(pen, [[60, 9], b], sd + 2 + k, { passes: [[.65, .85]], amp: .25 }); });
    var perle = function (x, y, rr, j) { if (j % 5 === 0) pen.remplir(Formes.cercle(x, y, rr), { seed: sd + 500 + j, amp: .1, step: 1.5 }); else { pen.fs(fillPath(Formes.cercle(x, y, rr), sd + 500 + j, { amp: .12, step: 1.5 }), 'paper', .75); if (j % 3 === 0) pen.dot(x + rr * .3, y - rr * .2, .35); } };
    /* le dôme de perles qui déborde du pot */
    var j = 0; for (var k = 0; k < 16; k++) { var a = Math.PI + (k + .5) / 16 * Math.PI, rr = 9 + (k % 3) * 2.2; perle(60 + Math.cos(a) * rr * 1.5, 36 + Math.sin(a) * rr * .55, 2.1, j++); }
    piece(pen, B([42, 35], [43, 52], [77, 52], [78, 35]).concat([[42, 35]]), sd + 30);
    hachuresMain(pen, [[66, 35], [78, 35], [74, 46], [68, 50]], { seed: sd + 31, gap: 2.3, w: .45, op: .55 });
    /* les chapelets */
    [[44, -1, 64], [49, -.5, 78], [55, -.15, 54], [63, .2, 82], [70, .55, 70], [76, 1, 58]].forEach(function (c, i) {
      var x0 = c[0], L = c[2], fil0 = B([x0, 31], [x0 + c[1] * 7, 34], [x0 + c[1] * 13 + (r() - .5) * 6, 36 + L * .5], [x0 + c[1] * 12 + (r() - .5) * 8, 36 + L]);
      ilf(pen, fil0, sd + 40 + i, { passes: [[.4, .6]] });
      var E = echantillonne(fil0, .5), n = Math.floor(E.L / 4.4);
      for (var t = 0; t <= n; t++) { var q = E.pts[Math.min(E.pts.length - 1, Math.round(t * 4.4 / .5))], rr = 2.2 - .5 * t / n; perle(q.x + (t % 2 ? .6 : -.6), q.y, rr, j++); }
    });
  }
  function illuSansevieria(pen, sd) {
    var r = rng(hash('sansevieria' + sd)), F = [[-1.85, 70, 9], [-1.62, 84, 10], [-1.35, 74, 9], [-2.15, 50, 8], [-1.1, 54, 8]];
    F.forEach(function (f, k) {
      var base = [60 + (k - 2) * 5, 84], P = feuillePointue(pen, base, f[0] + (r() - .5) * .08, f[1], f[2], sd + 10 * k, { nervure: false });
      var ca = Math.cos(f[0]), sa = Math.sin(f[0]);
      for (var j = 1; j < 7; j++) { var t = j / 7.5, cx = base[0] + ca * f[1] * t, cy = base[1] + sa * f[1] * t, wd = f[2] * Math.sin(Math.PI * t) * .8; ilf(pen, [[cx - sa * wd, cy + ca * wd], [cx + ca * 2.5, cy + sa * 2.5], [cx + sa * wd, cy - ca * wd]], sd + 100 + 10 * k + j, { passes: [[.55, .7]], amp: .2 }); }
    });
    pot(pen, 40, 82, 40, 30, sd + 200, 'bord');
  }
  /* une feuille de monstera : un cœur plein, découpé par des fentes couleur papier depuis le bord jusqu'à la nervure */
  function feuilleMonstera(pen, base, a, R, sd) {
    var r = rng(hash('monstera' + sd)), k = R / 16, rot = a - Math.PI / 2, ca = Math.cos(rot), sa = Math.sin(rot), cx = base[0] + Math.cos(a) * R * .55, cy = base[1] + Math.sin(a) * R * .55;
    var T = function (x, y) { return [cx + x * ca - y * sa, cy + x * sa + y * ca]; };
    var P = coeurPts(0, 0, k).map(function (p) { return T(p[0], p[1] - 2 * k); });
    pen.remplir(P, { seed: sd, amp: .3, step: 5 });
    pen.gomme(function () {
      pen.plume([T(0, -8 * k), T(0, 13 * k)], { seed: sd + 1, w: .9, taper: [.1, .5], amp: .1, step: 6 });
      [-1, 1].forEach(function (c) { for (var j = 0; j < 3; j++) { var y0 = -4 * k + j * 5 * k + (r() - .5) * k, x1 = c * (13 - j * 2.5) * k; pen.plume([T(c * 2 * k, y0), T(x1 * .6, y0 + 2 * k), T(x1 * 1.1, y0 + 4.5 * k)], { seed: sd + 10 + j + (c + 1) * 5, w: 2.4 * k, taper: [.4, 0], tip: .5, amp: .2, step: 5 }); } });
      pen.dot(T(-6 * k, 4 * k)[0], T(-6 * k, 4 * k)[1], 1.3 * k); pen.dot(T(6.5 * k, 7 * k)[0], T(6.5 * k, 7 * k)[1], 1.2 * k);
    });
  }
  function illuMonstera(pen, sd) {
    [[B([58, 86], [54, 70], [44, 56], [38, 48]), -2.3, 19], [B([62, 86], [66, 68], [76, 50], [80, 42]), -.85, 21], [B([60, 86], [60, 76], [61, 66], [62, 58]), -1.5, 14]].forEach(function (f, k) {
      pen.plume(f[0], { seed: sd + 10 + k, w: 1.4, taper: [0, .3], amp: .3, step: 8 });
      feuilleMonstera(pen, f[0][f[0].length - 1], f[1], f[2], sd + 20 + k);
    });
    pot(pen, 40, 84, 40, 28, sd + 50, 'ombre');
  }
  /* Pothos retombant : un seul pied, posé ; ses tiges passent par-dessus le bord et tombent, les feuilles rapetissent vers le bout */
  function feuillePothos(pen, x, y, ang, k, sd, plein) {
    /* une feuille ovale, la base doucement échancrée, la pointe fine */
    var L = 30 * k, w = L * .5, droite = B([0, 0], [w * .95, -L * .18], [w * 1.15, L * .55], [0, L], 14), gauche = B([0, L], [-w * 1.15, L * .55], [-w * .95, -L * .18], [0, 0], 14).slice(1, -1);
    var c = Math.cos(ang - Math.PI / 2), sn = Math.sin(ang - Math.PI / 2), T = function (p) { return [x + p[0] * c - p[1] * sn, y + p[0] * sn + p[1] * c]; }, P = droite.concat(gauche).map(T);
    if (plein) { pen.remplir(P, { seed: sd, amp: .15, step: 2.5 }); return; }
    pen.fs(fillPath(P, sd, { amp: .2, step: 2.5 }), 'paper', .85);
    ilf(pen, B([0, L * .05], [L * .04, L * .35], [L * .02, L * .6], [0, L * .82], 8).map(T), sd + 1, { passes: [[.4, .55]] });
  }
  function illuPothos(pen, sd) {
    /* un seul pied, dans la terre du pot : ses tiges montent, passent par-dessus le bord, puis tombent */
    var r = rng(hash('pothos' + sd)), feuilles = [];
    var tiges = [[-1, 26, 86, 0], [-1, 20, 64, 1], [1, 28, 92, 2], [1, 20, 60, 3], [-1, 30, 46, 4]];
    tiges.forEach(function (t) {
      var c = t[0], x0 = 60 + c * (2 + t[3]), bord = [60 + c * (20 + t[3] * .6), 28 - t[3] * .4], dehors = [60 + c * (t[1] + 2), 34];
      var monte = B([x0, 36], [x0 + c * 3, 20 - t[3]], [bord[0] - c * 8, 17 - t[3] * .5], bord, 14);
      var tombe = B(bord, [dehors[0] + c * 4, 30], [60 + c * (t[1] + 6), 34 + t[2] * .45], [60 + c * (t[1] + 2 + (r() - .5) * 8), 34 + t[2]], 24).slice(1);
      var tige = monte.concat(tombe);
      pen.plume(tige, { seed: sd + 10 + t[3], w: 1.05, taper: [0, .6], amp: .3, step: 8 });
      var E = echantillonne(tombe, 1), n = 3 + Math.floor(t[2] / 24);
      for (var i = 1; i <= n; i++) { var q = E.pts[Math.min(E.pts.length - 1, Math.floor(E.pts.length * (i - .4) / n))], cote = i % 2 ? 1 : -1, ang = Math.atan2(q.ny * cote, q.nx * cote) * .55 + Math.PI / 2 * .45 + (r() - .5) * .4, k = .48 - .2 * i / n; feuilles.push([q.x + Math.cos(ang) * 1.5, q.y + Math.sin(ang) * 1.5, ang, k, sd + 100 + 20 * t[3] + i, (i + t[3]) % 5 === 0]); }
    });
    /* le cœur du pied : quelques feuilles qui sortent de la terre */
    [[-2.2, .42, 52], [-.9, .44, 66], [-1.6, .4, 59]].forEach(function (f, i) { feuillePothos(pen, f[2], 34, f[0], f[1], sd + 90 + i, i === 1); });
    piece(pen, [[42, 30], [78, 30], [74, 56], [46, 56]], sd + 80);
    ilf(pen, [[43, 35], [77, 35]], sd + 81);
    feuilles.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (f) { feuillePothos(pen, f[0], f[1], f[2], f[3], f[4], f[5]); });
  }
  function illuSucculente(pen, sd) {
    var r = rng(hash('succulente' + sd)), cx = 60, cy = 74;
    [[9, 34, 8.5, 0], [7, 25, 7.5, .22], [5, 16, 6, .05]].forEach(function (rg, k) {
      for (var i = 0; i < rg[0]; i++) {
        var a = Math.PI * 1.04 + (i + .5) / rg[0] * Math.PI * .92 + rg[3] * (i % 2 ? 1 : -1) * .3, P = petale(cx, cy - k * 4, a, rg[1], rg[2]);
        piece(pen, P, sd + 10 * k + i);
        ilf(pen, [[cx + Math.cos(a) * rg[1] * .35, cy - k * 4 + Math.sin(a) * rg[1] * .35], [cx + Math.cos(a) * rg[1] * .8, cy - k * 4 + Math.sin(a) * rg[1] * .8]], sd + 100 + 10 * k + i, { passes: [[.45, .55]] });
      }
    });
    pot(pen, 40, 74, 40, 30, sd + 200, 'rayures');
  }
  function illuEucalyptus(pen, sd) {
    var r = rng(hash('eucalyptus' + sd)), tige = B([62, 116], [58, 84], [66, 44], [56, 8], 30), E = echantillonne(tige, 1);
    pen.plume(tige, { seed: sd + 1, w: 1.5, taper: [0, .6], amp: .3, step: 10 });
    for (var i = 0; i < 9; i++) { var t = .12 + i * .1, q = E.pts[Math.floor(E.pts.length * t)], s2 = i % 2 ? 1 : -1, R = 9.5 - i * .7, d = R + 1.5; pen.remplir(blobPts(q.x + q.nx * s2 * d, q.y + q.ny * s2 * d, R, R * .9, r() * 3, sd + 10 + i, .06), { seed: sd + 30 + i, amp: .2, step: 4 }); ilf(pen, [[q.x, q.y], [q.x + q.nx * s2 * 2, q.y + q.ny * s2 * 2]], sd + 50 + i); }
  }
  function illuBranche(pen, sd) {
    var r = rng(hash('branche' + sd)), tige = B([58, 116], [62, 86], [56, 46], [62, 10], 30), E = echantillonne(tige, 1);
    pen.plume(tige, { seed: sd + 1, w: 1.5, taper: [0, .7], amp: .3, step: 10 });
    for (var i = 0; i < 11; i++) { var t = .14 + i * .075, q = E.pts[Math.floor(E.pts.length * t)], s2 = i % 2 ? 1 : -1, ang = Math.atan2(q.ny * s2, q.nx * s2) - .55 * 1, l = 17 - i * .9; feuillePointue(pen, [q.x, q.y], Math.atan2(q.ny, q.nx) + (s2 < 0 ? Math.PI : 0) + (s2 < 0 ? .6 : -.6), l, l * .3, sd + 10 + 3 * i, { plein: true }); }
    feuillePointue(pen, E.pts[E.pts.length - 1] && [E.pts[E.pts.length - 1].x, E.pts[E.pts.length - 1].y], -Math.PI / 2 + .2, 10, 3, sd + 90, { plein: true });
  }
  function illuOmbelle(pen, sd) {
    var r = rng(hash('ombelle' + sd));
    [[60, 30, 22, 1.5], [36, 62, 12, 1.1]].forEach(function (u, k) {
      var tige = k ? B([56, 116], [52, 96], [42, 78], [u[0], u[1]]) : B([60, 116], [62, 84], [58, 56], [u[0], u[1]]);
      pen.plume(tige, { seed: sd + 10 + k, w: u[3], taper: [0, .3], amp: .3, step: 10 });
      var n = k ? 8 : 12;
      for (var i = 0; i < n; i++) {
        var a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.4, l = u[2] * (.8 + r() * .3), x = u[0] + Math.cos(a) * l, y = u[1] + Math.sin(a) * l * .7;
        ilf(pen, [[u[0], u[1]], [x, y]], sd + 30 + 20 * k + i, { passes: [[.55, .85]] });
        for (var j = 0; j < 5; j++) { var b = -Math.PI / 2 + (j / 4 - .5) * 2.2, rr = 3 + r() * 2; ilf(pen, [[x, y], [x + Math.cos(b) * rr, y + Math.sin(b) * rr]], sd + 200 + 50 * k + 5 * i + j, { passes: [[.4, .8]] }); pen.dot(x + Math.cos(b) * rr, y + Math.sin(b) * rr, .65); }
      }
    });
    feuillePointue(pen, [61, 92], -.4, 14, 2.4, sd + 400, { plein: true });
  }
  function illuHerbes(pen, sd) {
    var r = rng(hash('herbes' + sd));
    for (var k = 0; k < 13; k++) { var x0 = 50 + (r() - .5) * 18, a = -Math.PI / 2 + (r() - .5) * 1.3, l = 50 + r() * 50, cx = x0 + Math.cos(a) * l * .5 + (r() - .5) * 12, x1 = x0 + Math.cos(a) * l, y1 = 112 + Math.sin(a) * l; pen.plume(B([x0, 112], [cx, 112 - l * .45], [x1 + (r() - .5) * 6, y1 + 20], [x1, y1]), { seed: sd + k, w: 1.6 + r() * .8, taper: [0, .95], tip: .05, pressure: .2, amp: .3, step: 12 }); }
    for (k = 0; k < 3; k++) { var x = 46 + k * 12, top = 20 + r() * 14; pen.plume(B([x, 112], [x + 2, 80], [x + 6, 50], [x + 4, top]), { seed: sd + 50 + k, w: 1, taper: [0, .3], amp: .2, step: 10 }); for (var j = 0; j < 7; j++) { var yy = top + j * 3.4; [-1, 1].forEach(function (c) { pen.remplir(petale(x + 4 - .2 * j, yy, -Math.PI / 2 + c * .6, 5, 1.6), { seed: sd + 100 + 20 * k + j + (c + 1) * 5, amp: .1, step: 2 }); }); } }
  }

  /* ——— mains, d'après les références : un trait noir fin, et un second trait léger qui le suit en dérivant ———
     Chaque trait reste ouvert (on ne referme pas la main), les bouts s'effacent. */
  function ligneMain(pen, pts, sd, w) {
    var r = rng(hash('main' + sd)), fin = w && w < .7;
    pen.plume(pts, { seed: sd, w: w || .95, taper: [.1, .18], tip: .25, pressure: .3, amp: .15, step: 6 });
    if (fin) return;
    var dx = (r() - .5) * 3, dy = (r() - .5) * 3, a = Math.floor(pts.length * r() * .25), b = pts.length - Math.floor(pts.length * r() * .2);
    pen.at('translate(' + dx.toFixed(2) + ' ' + dy.toFixed(2) + ')', function () {
      pen.plume(pts.slice(a, Math.max(a + 2, b)), { seed: sd + 77, w: .6, taper: [.25, .25], tip: .2, pressure: .45, amp: 1.1, bow: 1.4, over: 2, step: 9, op: .4 });
    });
  }
  function mainTraits(pen, S, sd, F) { S.forEach(function (t, k) { ligneMain(pen, t, sd + k); }); (F || []).forEach(function (t, k) { ligneMain(pen, t, sd + 40 + k, .5); }); }
  /* le poing vu de profil, pouce en l'air */
  function illuMainPouce(pen, sd) {
    mainTraits(pen, [
      [[46, 118], [45, 106], [44, 94], [44, 80], [45, 66], [46, 54], [45, 42], [45, 30], [46, 20], [48, 13], [52, 10], [56, 12], [57, 18], [57, 28], [58, 38], [60, 46], [64, 50]],
      [[63, 50], [72, 48], [80, 49], [86, 52], [88, 57], [86, 62], [80, 64], [70, 63], [64, 61]],
      [[66, 64], [78, 65], [86, 67], [89, 72], [87, 77], [80, 79], [70, 78]],
      [[68, 80], [78, 81], [84, 83], [85, 88], [81, 91], [72, 91]],
      [[68, 92], [75, 93], [78, 96], [76, 100], [70, 101], [63, 100], [60, 104], [58, 111], [58, 118]]
    ], sd, [[[49, 15], [52, 13.5], [54.5, 15.5]], [[52, 50], [58, 54]], [[48, 70], [52, 74]]]);
  }
  /* paume face à nous : index et majeur levés, l'annulaire et l'auriculaire repliés sous le pouce */
  function illuMainV(pen, sd) {
    mainTraits(pen, [
      [[50, 118], [48, 108], [44, 98], [42, 88], [42, 78], [44, 68], [42, 56], [40, 44], [38, 32], [37, 24], [38, 19], [41, 17], [44, 18], [46, 23], [48, 34], [51, 46], [54, 58], [55.5, 60.5], [57, 58], [59, 46], [62, 34], [65, 23], [67, 17], [70, 15], [73, 17], [73, 22], [72, 34], [70, 46], [68, 58], [68, 62]],
      [[68, 62], [74, 60], [79, 62], [80, 67], [78, 72], [73, 74]],
      [[78, 70], [82, 70], [85, 73], [85, 78], [82, 82], [78, 83]],
      [[84, 80], [84, 90], [81, 101], [77, 110], [75, 118]],
      [[42, 86], [50, 82], [60, 80], [68, 79], [73, 81], [73, 85], [69, 87], [60, 88], [50, 91]]
    ], sd, [[[39, 36], [45, 35]], [[65, 35], [71, 36]], [[54, 101], [66, 98]]]);
  }
  /* paume face à nous : le majeur levé, les autres repliés */
  function illuMainDoigt(pen, sd) {
    mainTraits(pen, [
      [[50, 118], [48, 108], [44, 98], [42, 88], [42, 78], [43, 70], [44, 65], [48, 61], [53, 61], [56, 64], [56, 69], [53, 72], [48, 73]],
      [[56, 63], [57, 50], [58, 36], [59, 24], [61, 16], [64, 13], [67, 15], [68, 22], [68, 36], [68, 50], [67, 61]],
      [[67, 61], [72, 59], [77, 61], [78, 66], [75, 70], [70, 71]],
      [[76, 67], [81, 68], [83, 72], [82, 77], [78, 79]],
      [[83, 77], [83, 89], [80, 101], [76, 110], [74, 118]],
      [[42, 84], [52, 80], [62, 80], [70, 82], [73, 86], [69, 89], [58, 90], [48, 93]]
    ], sd, [[[59, 36], [66, 37]], [[60, 24], [66, 25]], [[54, 102], [66, 99]]]);
  }
  /* paume face à nous : le pouce et l'index se touchent en rond, les trois autres doigts levés et un peu ouverts */
  function illuMainOk(pen, sd) {
    var d = Math.PI / 180, A = function (r, a0, a1) { return Formes.arc(37, 55, r, a0 * d, a1 * d, 14); };
    mainTraits(pen, [
      /* l'index : le haut de l'anneau, du bord de la paume jusqu'à son bout, contre le pouce */
      [[52, 64], [52, 58]].concat(A(15, -8, -192)),
      [[46, 66], [46, 60]].concat(A(7.5, -12, -200)),
      /* le pouce : le bas de l'anneau, depuis la paume */
      [[50, 118], [48, 106], [42, 96], [34, 86]].concat(A(15, 120, 172)),
      A(7.5, 175, 70).concat([[44, 70], [47, 74]]),
      [[53, 62], [53, 48], [54, 34], [55, 22], [57, 16], [60, 15], [63, 17], [64, 24], [64, 36], [64, 48], [63, 60]],
      [[64, 60], [65, 46], [67, 34], [69, 27], [72, 25], [74, 28], [74, 38], [73, 50], [72, 61]],
      [[73, 62], [75, 50], [77, 42], [80, 37], [83, 37], [84, 41], [82, 53], [80, 65], [81, 78], [79, 92], [75, 104], [73, 118]]
    ], sd, [[[54, 30], [62, 31]], [[66, 38], [73, 39]], [[52, 100], [66, 97]], [[22, 52], [23.5, 57]]]);
  }
  /* deux mains vues de dos : les doigts repliés font le haut du cœur, les pouces la pointe */
  function illuMainsCoeur(pen, sd) {
    var demi = function (m) {
      var M = function (P) { return P.map(function (p) { return [m ? 120 - p[0] : p[0], p[1]]; }); };
      return [
        M([[59, 37], [53, 27], [43, 22], [33, 25], [27, 35], [27, 47], [31, 57], [37, 64], [37, 76], [32, 92], [26, 106], [22, 118]]),
        M([[58, 43], [51, 35], [43, 33], [37, 38], [36, 47], [40, 56], [46, 64], [53, 74], [58, 83], [60, 89]]),
        M([[39, 70], [45, 79], [52, 88], [58, 94], [60, 95]]),
        M([[39, 74], [38, 88], [36, 104], [34, 118]])
      ];
    };
    mainTraits(pen, demi(false).concat(demi(true)), sd, [[[47, 22], [46, 30]], [[37, 25], [38, 33]], [[29, 33], [34, 38]], [[73, 22], [74, 30]], [[83, 25], [82, 33]], [[91, 33], [86, 38]]]);
  }
  /* le petit cœur : l'index et le pouce se croisent au bout, les autres doigts repliés */
  function illuMainCoeurDoigts(pen, sd) {
    mainTraits(pen, [
      [[46, 118], [45, 104], [44, 90], [45, 76], [47, 64], [46, 52], [44, 40], [44, 31], [46, 25], [50, 23], [53, 26], [53, 34], [55, 46], [58, 56]],
      [[71, 58], [66, 47], [60, 38], [54, 32], [51, 29], [52, 26], [55, 27], [61, 33], [68, 42], [74, 52], [76, 57]],
      [[60, 58], [72, 58], [80, 61], [82, 66], [78, 70], [68, 69]],
      [[66, 72], [76, 73], [81, 77], [79, 82], [70, 82]],
      [[66, 85], [73, 86], [76, 90], [73, 94], [65, 94], [60, 100], [58, 110], [58, 118]]
    ], sd, [[[47, 30], [51, 29]], [[48, 70], [52, 74]]]);
    pen.remplir(coeurPts(42, 10, .42), { seed: sd + 90, amp: .2, step: 2.5 });
    [[[32, 8], [29, 5]], [[52, 8], [55, 5]], [[42, 1], [42, -3]]].forEach(function (t, k) { ligneMain(pen, t, sd + 95 + k, .5); });
  }


  /* ═════════════════════ Ornements : d'après la planche de recherche (1, 2, 5, 8, 9, 11, 12) ═════════════════════ */
  var angDiff = function (a, b) { return ((a - b) % TAU + 3 * Math.PI) % TAU - Math.PI; };
  /* 1 · Anneaux sonores : des bandes d'anneaux en traits très fins, qui se déchirent par endroits comme un son */
  function ornAnneaux(pen, sd, v) {
    var r = rng(hash('ornanneaux' + sd + '-' + v)), c = 80, N = Math.round(280 / DETAIL), bursts = [], nb = v === 2 ? 2 : v === 1 ? 4 : 3;
    for (var k = 0; k < nb; k++) bursts.push([r() * TAU, .2 + r() * .4, (v === 2 ? 10 : 4) + r() * 6]);
    var bands = v === 3 ? [[36, 7], [50, 9], [61, 5]] : [[28, 6], [40, 8], [52, 10], [63, 7]], a0 = v === 3 ? r() * TAU : 0, span = v === 3 ? TAU * .8 : TAU;
    bands.forEach(function (b, bi) {
      for (var j = 0; j < b[1]; j++) {
        var n1 = noise1(hash('an' + sd + v + bi + '-' + j)), n2 = noise1(hash('aj' + sd + v + bi + '-' + j)), rr = b[0] + (j - b[1] / 2) * 1.05 + (r() - .5) * .8, pts = [];
        for (var i = 0; i <= N; i++) {
          var a = a0 + span * i / N, d = 1.3 * n1(i * .06);
          bursts.forEach(function (bu) { var da = angDiff(a, bu[0]); if (Math.abs(da) < bu[1]) d += bu[2] * Math.pow(Math.cos(da / bu[1] * Math.PI / 2), 2) * (.35 + .65 * Math.abs(n2(i * .9))) * (bi + 1) / bands.length; });
          pts.push([c + Math.cos(a) * (rr + d), c + Math.sin(a) * (rr + d)]);
        }
        var op = OPQ(.25 + r() * .6), w = .3 + r() * .35;
        if (v === 3) pen.plume(pts, { seed: sd + 31 * bi + j, w: w * 2.2, taper: [.18, .18], tip: .05, amp: 0, step: 3, op: op });
        else pen.s(curve(pts.slice(0, -1), true), w, op);
      }
    });
  }
  /* 2 · Cercles liés : des cercles fins qui se croisent ; là où ils se croisent, un nœud */
  function ornCercles(pen, sd, v) {
    var r = rng(hash('orncercles' + sd + '-' + v)), C = [], k;
    if (v === 1) for (k = 0; k < 8; k++) { var a = r() * TAU, d = r() * 34; C.push([80 + Math.cos(a) * d, 80 + Math.sin(a) * d, 15 + r() * 15]); }
    else if (v === 2) for (k = 0; k < 7; k++) C.push([26 + k * 18 + (r() - .5) * 6, 134 - k * 18 + (r() - .5) * 6, 13 + r() * 9]);
    else { for (k = 0; k < 4; k++) C.push([40 + r() * 80, 40 + r() * 80, 26 + r() * 18]); for (k = 0; k < 3; k++) C.push([30 + r() * 100, 30 + r() * 100, 8 + r() * 6]); }
    C.forEach(function (c, i) {
      var part = r() < .3, a0 = r() * TAU, P = part ? Formes.arc(c[0], c[1], c[2], a0, a0 + TAU * (.55 + r() * .3), 60) : Formes.cercle(c[0], c[1], c[2], a0);
      pen.s(handPath(P, sd + i, { amp: .25, bow: .3, over: part ? 1 : 0, step: 6, closed: !part }), .55, .85);
      if (r() < .5) pen.at('translate(' + ((r() - .5) * 3).toFixed(2) + ' ' + ((r() - .5) * 3).toFixed(2) + ')', function () { pen.s(handPath(Formes.arc(c[0], c[1], c[2] * (1 + (r() - .5) * .06), a0 + 1, a0 + 1 + TAU * (.3 + r() * .4), 40), sd + 100 + i, { amp: .4, bow: .4, step: 6 }), .45, .25); });
    });
    for (var i = 0; i < C.length; i++) for (var j = i + 1; j < C.length; j++) {
      var A = C[i], Bc = C[j], dd = dist(A, Bc); if (dd > A[2] + Bc[2] || dd < Math.abs(A[2] - Bc[2]) || dd < 1) continue;
      var aa = (A[2] * A[2] - Bc[2] * Bc[2] + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, A[2] * A[2] - aa * aa)), ux = (Bc[0] - A[0]) / dd, uy = (Bc[1] - A[1]) / dd;
      [1, -1].forEach(function (sg) { var x = A[0] + ux * aa - uy * hh * sg, y = A[1] + uy * aa + ux * hh * sg; if (x < 4 || y < 4 || x > 156 || y > 156) return; pen.remplir(Formes.ellipse(x, y, 2.4, 1.1, Math.atan2(uy, ux) + Math.PI / 2), { seed: sd + 300 + i * 20 + j, amp: .08, step: 1.5 }); });
    }
  }
  /* 9 · Sceau technique : des arcs concentriques, des points en traînée, une longue pointe, des coulures */
  function ornSceau(pen, sd, v) {
    var r = rng(hash('ornsceau' + sd + '-' + v));
    function sceau(cx, cy, k, s0) {
      [14, 20, 27, 33, 40, 48].forEach(function (R, i) {
        R *= k; var n = 1 + Math.floor(r() * 3);
        for (var j = 0; j < n; j++) {
          var a0 = r() * TAU, sp = .6 + r() * 2.2, P = Formes.arc(cx, cy, R, a0, a0 + sp, Math.max(8, Math.round(sp * R / 3))), t = r();
          if (t < .25) pen.plume(P, { seed: s0 + i * 10 + j, w: 2.6 * k, taper: [.05, .05], tip: .8, amp: .1, step: 4 });
          else if (t < .45) pen.s(handPath(P, s0 + i * 10 + j, { amp: .15, step: 4 }), .9, .9, '.6 3');
          else pen.s(handPath(P, s0 + i * 10 + j, { amp: .2, bow: .2, over: .6, step: 4 }), .6 + r() * .5, .85);
        }
      });
      pen.dot(cx, cy, 1.6 * k);
      for (var q = 0; q < 3; q++) { var b = r() * TAU, R2 = (30 + r() * 15) * k; pen.remplir(Formes.tourner(Formes.rect(cx + Math.cos(b) * R2 - 1.6, cy + Math.sin(b) * R2 - 1.6, 3.2, 3.2), b, cx + Math.cos(b) * R2, cy + Math.sin(b) * R2), { seed: s0 + 200 + q, amp: .05, step: 1.5 }); }
      var tb = -Math.PI / 2 + (r() - .5) * 1.4; pen.trainee([cx + Math.cos(tb) * 50 * k, cy + Math.sin(tb) * 50 * k], [cx + Math.cos(tb) * 72 * k, cy + Math.sin(tb) * 72 * k], { n: 6, r0: 2.2 * k, r1: .6, seed: s0 + 300 });
    }
    if (v === 1) { sceau(80, 80, 1, sd); var a = -Math.PI / 4 + (r() - .5) * .3; pen.plume([[80 - Math.cos(a) * 30, 80 - Math.sin(a) * 30], [80 + Math.cos(a) * 76, 80 + Math.sin(a) * 76]], { seed: sd + 900, w: 1.4, taper: [.3, .6], tip: .05, amp: .1, step: 10 }); }
    else if (v === 2) { sceau(78, 64, .95, sd); pen.plume([[84, 2], [83, 60], [84, 150]], { seed: sd + 900, w: 1.6, taper: [.3, .5], tip: .05, amp: .15, step: 10 }); pen.coulure(66, 104, 40, { seed: sd + 901, w: 2 }); pen.coulure(96, 100, 28, { seed: sd + 902, w: 1.5, goutte: true }); }
    else { sceau(58, 98, .7, sd); sceau(104, 52, .62, sd + 500); pen.plume([[40, 150], [128, 16]], { seed: sd + 900, w: 1, taper: [.4, .4], tip: .05, amp: .1, step: 10 }); }
  }
  /* 11 · Encre dans l'eau : des volutes denses qui roulent, et leurs filaments */
  function matEau(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('eau' + seed + '-' + v)), g = grainField(W, H, r), N1 = perlin(seed + 221), N2 = perlin(seed + 222), N3 = perlin(seed + 223), N4 = perlin(seed + 224), N5 = perlin(seed + 225);
    var cw = function (px, py) { return [px + 30 * fbm(N1, px * .014, py * .014, 3), py + 30 * fbm(N1, px * .014 + 5, py * .014 + 9, 3)]; };
    var masque = function (q) {
      if (v === 2) return sst(1.15, .35, Math.hypot((q[0] - w / 2) / 50, (q[1] - h * .48) / 58) + .35 * fbm(N2, q[0] * .03, q[1] * .03, 3));
      var m = 0, cols = v === 3 ? [[-1, .6], [1, 1.4]] : [[0, 1]];
      cols.forEach(function (c) { var cx = w / 2 + c[0] * 26 + 20 * fbm(N5, q[1] * .012 + c[1] * 4, c[1], 2), larg = 6 + q[1] * (v === 3 ? .13 : .2); m = Math.max(m, sst(1.1, .35, Math.abs(q[0] - cx) / larg + .4 * fbm(N2, q[0] * .03, q[1] * .03, 3)) * sst(0, 20, q[1])); });
      return m;
    };
    var F = grille(W, H, s, 2, function (px, py) {
      var q = cw(px, py), m = masque(q), D = fbm(N3, q[0] * .028, q[1] * .028, 5), rid = 1 - Math.abs(fbm(N4, q[0] * .05, q[1] * .05, 4)) * 10;
      var D2 = fbm(N5, q[0] * .06, q[1] * .06, 3), coeur = sst(.25, .62, D + m - .52 + .2 * D2) * .9, volute = sst(.45, .9, 1 - Math.abs(D * 2.2 + D2)) * m * .45, voile = (.1 + .22 * sst(-.2, .4, D2)) * sst(-.4, .25, D) * m, dense = Math.max(coeur, volute);
      return Math.min(.97, dense + voile * (1 - dense));
    });
    var M = grille(W, H, s, 2, function (px, py) { return masque(cw(px, py)); });
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = y * W + x, m2 = M(x, y), f = 0;
      if (m2 > .02) { var q = cw(x / s, y / s), rid = 1 - Math.abs(fbm(N4, q[0] * .05, q[1] * .05, 4)) * 10; f = sst(.8, 1, rid) * sst(.02, .4, m2) * .75; }
      var b = F(x, y); A[i] = Math.max(0, Math.max(b, f * (1 - b)) * (1 + .15 * g[i]));
    }
  }
  MATIERES.eau = matEau;
  /* ——— ornements, deuxième passage, d'après une étude des images ——— */
  /* 2 · Cercles liés : comme des bulles de savon. Seuls les arcs au cœur de l'amas sont nets ; à chaque croisement,
     le trait s'épaissit en une petite toile aux bords creusés (un minimum lissé des distances aux cercles) ;
     hors de l'amas, les arcs s'affinent et s'effacent ; derrière, des cercles fantômes flous. */
  function matLiens(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('liens3' + seed + '-' + v)), C = [], G = [], k, i, j;
    var amas = v === 1 ? [[74, 72, 30]] : v === 2 ? [[48, 112, 20], [80, 80, 22], [112, 48, 20]] : [[52, 56, 24], [110, 108, 20]];
    var dansAmas = function (x, y, f) { return amas.some(function (a) { return Math.hypot(x - a[0], y - a[1]) < a[2] * (f || 1.25); }); };
    /* des petits et moyens cercles dans l'amas, quelques grands qui le traversent */
    amas.forEach(function (a) {
      var n = v === 1 ? 8 : 5, essai = 0;
      for (k = 0; k < n && essai < 200; essai++) { var b = r() * TAU, d = a[2] * (.25 + .75 * Math.sqrt(r())), R = a[2] * (r() < .55 ? .24 + r() * .2 : .42 + r() * .3), cx = a[0] + Math.cos(b) * d, cy = a[1] + Math.sin(b) * d; if (C.some(function (c2) { return Math.hypot(c2[0] - cx, c2[1] - cy) < (c2[2] + R) * .55; })) continue; C.push([cx, cy, R]); k++; }
      for (k = 0; k < (v === 1 ? 3 : 1); k++) { var b2 = r() * TAU, R2 = 34 + r() * 22, P = [a[0] + (r() - .5) * a[2] * .8, a[1] + (r() - .5) * a[2] * .8]; C.push([P[0] + Math.cos(b2) * R2, P[1] + Math.sin(b2) * R2, R2]); }
    });
    /* les croisements de chaque cercle, s'ils tombent dans l'amas */
    var J = C.map(function () { return []; }), pts = [];
    for (i = 0; i < C.length; i++) for (j = i + 1; j < C.length; j++) {
      var A1 = C[i], B1 = C[j], dd = dist(A1, B1); if (dd > A1[2] + B1[2] || dd < Math.abs(A1[2] - B1[2]) || dd < .5) continue;
      var aa = (A1[2] * A1[2] - B1[2] * B1[2] + dd * dd) / (2 * dd), hh = Math.sqrt(Math.max(0, A1[2] * A1[2] - aa * aa)), ux = (B1[0] - A1[0]) / dd, uy = (B1[1] - A1[1]) / dd;
      [1, -1].forEach(function (sg) { var x = A1[0] + ux * aa - uy * hh * sg, y = A1[1] + uy * aa + ux * hh * sg; if (!dansAmas(x, y)) return; J[i].push(Math.atan2(y - A1[1], x - A1[0])); J[j].push(Math.atan2(y - B1[1], x - B1[0])); pts.push([x, y]); });
    }
    /* chaque cercle : jusqu'où ses arcs survivent après le dernier croisement */
    var cell = C.map(function (c) { return 16 + r() * 22; }), fade = C.map(function (c) { return (c[2] > 30 ? 14 + r() * 34 : 4 + r() * 10) * (r() < .25 ? 2.2 : 1); });
    /* les fantômes : les mêmes cercles, décalés vers l'arrière, flous */
    var gdx = 10 + r() * 8, gdy = (r() - .5) * 10;
    C.forEach(function (c) { if (r() < .75) G.push([c[0] + gdx + (r() - .5) * 4, c[1] + gdy + (r() - .5) * 4, c[2] * (.95 + r() * .1)]); });
    var gpts = pts.map(function (q) { return [q[0] + gdx, q[1] + gdy]; });
    var kk = .6;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var px = x / s, py = y / s, e = 0;
      for (k = 0; k < C.length; k++) {
        var c = C[k], dx = px - c[0], dy = py - c[1], rr = Math.hypot(dx, dy), d = Math.abs(rr - c[2]); if (d > 6) continue;
        var vis = 0;
        if (J[k].length) {
          /* entre deux croisements assez proches, l'arc est entier (il ferme une cellule) ; sinon il s'efface en s'éloignant du croisement */
          var an = Math.atan2(dy, dx), av = 9, ap = 9;
          for (var q = 0; q < J[k].length; q++) { var da = angDiff(J[k][q], an); if (da >= 0) av = Math.min(av, da); else ap = Math.min(ap, -da); }
          if (J[k].length > 1 && (av + ap) * c[2] < cell[k]) vis = 1; else vis = sst(fade[k], 0, Math.min(av, ap) * c[2]);
        }
        var hw = .44 * Math.pow(vis, .7) - .03; if (hw <= 0) continue;
        e += Math.exp(-(d - hw) / kk);
      }
      var line = e > 0 ? sst(.35, -.35, -kk * Math.log(e)) : 0;
      A[y * W + x] = line;
    }
  }
  /* 5 · Lavis : des dizaines de voiles translucides qui suivent un même courant et se superposent ; chacun a un
     bord fin et froissé ; là où les voiles se resserrent, l'encre fonce en nœuds. */
  function matLavis(A, W, H, s, seed, w, h, o) {
    var v = o.version, r = rng(hash('voiles3' + seed + '-' + v)), N1 = perlin(seed + 241), ph = r() * 6, L = 34;
    var spine = function (x) {
      var t = x / w;
      if (v === 1) return h * .5 + h * .16 * Math.sin(t * TAU * .85 + ph) + h * .08 * fbm(N1, x * .012, 3, 2);
      if (v === 2) return h * (.66 - .4 * t) + h * .08 * Math.sin(t * TAU * 1.2 + ph);
      return h * .7 - h * .36 * Math.sin(Math.PI * t) + h * .06 * fbm(N1, x * .015, 5, 2);
    };
    /* les nœuds : quelques endroits où tous les voiles se resserrent */
    var noeuds = []; for (var k = 0; k < 3; k++) noeuds.push([w * (.12 + .32 * k + (r() - .5) * .14), 10 + r() * 14]);
    var pince = function (x) { var p = 1; noeuds.forEach(function (n) { p *= 1 - .75 * Math.exp(-Math.pow((x - n[0]) / n[1], 2)); }); return p; };
    var lay = [];
    for (var l = 0; l < L; l++) {
      var brin = l >= 26, xa = r() < .55 ? -10 : r() * w * .55, xb = r() < .55 ? w + 10 : xa + w * (.3 + r() * .6);
      if (v === 2) { xa = -10; xb = r() < .6 ? w + 10 : w * (.45 + r() * .5); }
      lay.push({ n: noise1(hash('lv3' + seed + v + l)), P: perlin(hash('lp3' + seed + v + l)), Q: perlin(hash('lq3' + seed + v + l)), xa: xa, xb: xb,
        spread: brin ? 7 + r() * 10 : 10 + r() * 18, t: brin ? .5 + r() * 1.1 : 6 + r() * 22, f: .008 + r() * .008,
        pente: (r() - .5) * (brin ? .42 : .5), fill: brin ? .45 : .025 + r() * .035, edge: brin ? 0 : .16 + r() * .26, rug: brin ? 1 : 1.2 + r() * 1.8 });
    }
    var TOP = new Float32Array(W * L), BOT = new Float32Array(W * L);
    for (var X = 0; X < W; X++) {
      var x = X / s, sp = spine(x), pz = pince(x);
      lay.forEach(function (la, i) {
        var fd = sst(la.xa, la.xa + 14, x) * sst(la.xb, la.xb - 14, x), c = sp + la.spread * pz * la.n(x * la.f * 5), th = la.t * (.35 + .65 * pz) * fd;
        if (v === 2) {
          /* en éventail : tous les voiles naissent d'un même nœud, à gauche, et s'ouvrent vers la droite */
          var ouv = sst(14, w, x), dep = sst(10, 30, x);
          fd = dep * sst(la.xb, la.xb - 14, x); c = h * .62 - h * .22 * Math.sin(Math.PI * ouv * .9) + (x - 16) * la.pente * (.6 + .4 * ouv) + la.spread * .7 * ouv * la.n(x * la.f * 5); th = la.t * (.12 + .88 * ouv) * fd;
        }
        /* les bords froissés : un bruit fractal, plus fort pour les grands voiles */
        var bt = la.rug * (fbm(la.P, x * .07, 0, 2) + .55 * fbm(la.P, x * .3, 5, 3)), bb = la.rug * (fbm(la.Q, x * .07, 0, 2) + .55 * fbm(la.Q, x * .3, 5, 3));
        TOP[i * W + X] = Math.max(3, c - th / 2 + bt); BOT[i * W + X] = Math.min(h - 3, c + th / 2 + bb);
      });
    }
    for (var Y = 0; Y < H; Y++) for (X = 0; X < W; X++) {
      var y = Y / s, a = 0;
      for (var i = 0; i < L; i++) {
        var t0 = TOP[i * W + X], b0 = BOT[i * W + X]; if (b0 - t0 < .02) continue;
        var la = lay[i], f = y > t0 && y < b0 ? la.fill : 0;
        if (la.edge) { var de = Math.min(Math.abs(y - t0), Math.abs(y - b0)) * s; f = 1 - (1 - f) * (1 - la.edge * Math.max(0, 1 - de / 1.1)); }
        a = 1 - (1 - a) * (1 - f);
      }
      A[Y * W + X] = Math.min(.94, a);
    }
  }
  /* 8 · Réseau : comme une carte routière. Des villes, reliées à leurs voisines par des routes fines qui serpentent ;
     les routes les plus empruntées entre les grandes villes deviennent des axes plus épais ; autour des grandes villes,
     un fouillis de petites rues fait une tache d'encre. */
  function ornReseau(pen, sd, v) {
    var r = rng(hash('reseau2' + sd + '-' + v)), Wb = 110, Hb = 200, sil;
    if (v === 1) sil = blobPts(55, 100, 40, 92, .05, sd, .22);
    else if (v === 2) sil = blobPts(55, 100, 50, 62, r(), sd, .28);
    else sil = blobPts(55, 100, 34, 94, -.15, sd + 7, .35);
    var hubs = [], pts = [], k, i, j;
    while (hubs.length < (v === 2 ? 3 : 4)) { var hx = 10 + r() * 90, hy = 12 + r() * 176; if (Formes.dedans(sil, hx, hy) && hubs.every(function (q) { return dist(q, [hx, hy]) > 40; })) hubs.push([hx, hy]); }
    hubs.forEach(function (q) { pts.push(q); });
    var essai = 0;
    while (pts.length < 150 && essai++ < 6000) {
      var x = 2 + r() * 106, y = 2 + r() * 196; if (!Formes.dedans(sil, x, y)) continue;
      var near = Math.min.apply(null, hubs.map(function (q) { return dist(q, [x, y]); }));
      if (r() > .35 + .65 * Math.exp(-near / 30)) continue;
      if (pts.some(function (q) { return dist(q, [x, y]) < 5; })) continue;
      pts.push([x, y]);
    }
    /* chaque ville vers ses voisines les plus proches */
    var E = {}, adj = pts.map(function () { return []; });
    pts.forEach(function (p, a) {
      var d = pts.map(function (q, b) { return [dist(p, q), b]; }).filter(function (q) { return q[1] !== a; }).sort(function (u, w) { return u[0] - w[0]; });
      for (var n = 0; n < 3; n++) { var b = d[n][1], key = Math.min(a, b) + '-' + Math.max(a, b); if (d[n][0] > 32 || E[key]) continue; E[key] = { a: a, b: b, u: 0 }; adj[a].push([b, d[n][0], key]); adj[b].push([a, d[n][0], key]); }
    });
    /* les axes : les plus courts chemins entre les grandes villes */
    var chemin = function (src, dst) {
      var D = pts.map(function () { return 1e9; }), P = pts.map(function () { return null; }), seen = {}; D[src] = 0;
      for (var it = 0; it < pts.length; it++) {
        var u = -1; for (var q = 0; q < pts.length; q++) if (!seen[q] && (u < 0 || D[q] < D[u])) u = q;
        if (u < 0 || D[u] >= 1e9) break; seen[u] = 1; if (u === dst) break;
        adj[u].forEach(function (e) { var nd = D[u] + e[1] * (1 - .35 * Math.min(1, E[e[2]].u / 3)); if (nd < D[e[0]]) { D[e[0]] = nd; P[e[0]] = [u, e[2]]; } });
      }
      for (var c = dst; P[c]; c = P[c][0]) E[P[c][1]].u += 1;
    };
    for (i = 0; i < hubs.length; i++) for (j = i + 1; j < hubs.length; j++) chemin(i, j);
    for (k = 0; k < 8; k++) chemin(Math.floor(r() * hubs.length), hubs.length + Math.floor(r() * (pts.length - hubs.length)));
    /* une route qui serpente un peu */
    var route = function (a, b, sk, amp) {
      var l = dist(a, b), n = Math.max(3, Math.round(l / 1.6)), nz = noise1(sk), bow = (rng(sk)() - .5) * l * .12, out = [];
      for (var t = 0; t <= n; t++) { var u = t / n, off = amp * nz(u * l * .35) * Math.sin(Math.PI * u) * 1.6 + bow * Math.sin(Math.PI * u); out.push([a[0] + (b[0] - a[0]) * u - (b[1] - a[1]) / l * off, a[1] + (b[1] - a[1]) * u + (b[0] - a[0]) / l * off]); }
      return curve(out);
    };
    var S = [[], [], [], []];
    Object.keys(E).forEach(function (key, n) { var e = E[key], cl = e.u >= 4 ? 3 : e.u >= 2 ? 2 : e.u >= 1 ? 1 : 0; S[cl].push(route(pts[e.a], pts[e.b], hash(sd + key), cl ? .6 : 1)); });
    /* des chemins de traverse qui ne mènent nulle part */
    for (k = 0; k < 60; k++) { var p0 = pts[Math.floor(r() * pts.length)], a0 = r() * TAU, l0 = 4 + r() * 12, p1 = [p0[0] + Math.cos(a0) * l0, p0[1] + Math.sin(a0) * l0]; if (Formes.dedans(sil, p1[0], p1[1])) S[0].push(route(p0, p1, hash(sd + 'c' + k), 1)); }
    /* le fouillis des grandes villes */
    hubs.forEach(function (q, h) {
      var n = h === 0 ? 90 : 40, R = h === 0 ? 8 : 5;
      for (k = 0; k < n; k++) { var b = r() * TAU, d = R * Math.sqrt(r()), c = [q[0] + Math.cos(b) * d, q[1] + Math.sin(b) * d], b2 = r() * TAU, l = 1.5 + r() * 4; S[k % 3 === 0 ? 1 : 0].push(route(c, [c[0] + Math.cos(b2) * l, c[1] + Math.sin(b2) * l], hash(sd + 'h' + h + '-' + k), .6)); }
      if (h === 0) pen.tache(q[0], q[1], 3.2, { seed: sd + 900, gouttes: 0, agitation: .3, op: .85 });
    });
    var ST = [[.28, .38], [.42, .6], [.62, .82], [.95, .95]];
    S.forEach(function (L, c) { if (L.length) pen.s(L.join(' '), ST[c][0], ST[c][1]); });
  }
  MATIERES.liens = matLiens; MATIERES.lavis = matLavis;


  /* ——— le catalogue ——— */
  var AUTOS = {}, AUTO_ORDRE = [];
  function auto(id, famille, nom, w, h, rendu, groupe) { AUTOS[id] = { id: id, famille: famille, groupe: groupe || famille, nom: nom, w: w, h: h, rendu: rendu }; AUTO_ORDRE.push(id); }
  var NOMS_FORMES = { rond: 'Rond', carre: 'Carré', triangle: 'Triangle', losange: 'Losange', goutte: 'Goutte', coeur: 'Cœur', etoile: 'Étoile', coche: 'Coche ✓', croix: 'Croix ✕' };
  var NOMS_RENDUS = { trait: 'Trait', encre: 'Encre', pointille: 'Pointillé', plein: 'Plein', aquarelle: 'Aquarelle', hachures: 'Hachures' };
  Object.keys(NOMS_FORMES).forEach(function (f) {
    Object.keys(NOMS_RENDUS).forEach(function (rd) {
      var rendu = rd === 'aquarelle' ? { matiere: 'aquarelle', o: function () { return { pts: FORME_PTS[f](), seuil: f === 'coche' || f === 'croix' ? .5 : .08, force: f === 'coche' || f === 'croix' ? 2.6 : 2, cle: 'forme-' + f }; } }
        : rd === 'grain' ? { matiere: 'formegrain', o: function () { return { pts: FORME_PTS[f](), cle: 'grain-' + f }; } }
        : rd === 'hachures' ? { dessin: function (pen, sd) { autoFormeHachures(pen, f, sd); } }
        : { dessin: function (pen, sd) { autoForme(pen, f, rd, sd); } };
      auto('forme-' + f + '-' + rd, 'formes', NOMS_FORMES[f] + ' · ' + NOMS_RENDUS[rd], 100, 100, rendu);
    });
  });
  var STYLES_FLECHE = { trait: 'Trait', encre: 'Encre', pointille: 'Pointillé', onde: 'Onde', ruban: 'Ruban', aiguille: 'Aiguille' };
  Object.keys(FLECHES).forEach(function (f) { Object.keys(STYLES_FLECHE).forEach(function (st) { auto('fleche-' + f + '-' + st, 'fleches', FLECHES[f].nom + ' · ' + STYLES_FLECHE[st], 120, 120, { dessin: function (pen, sd) { autoFleche(pen, f, st, sd); } }); }); });
  Object.keys(STYLES_FLECHE).forEach(function (t) { auto('trait-' + t, 'traits', STYLES_FLECHE[t], 200, 28, { dessin: function (pen, sd) { autoTrait(pen, t, sd); } }); });
  var NOMS_TACHES = {
    cafe: ['Café', 'anneau', 'ouvert, qui a coulé', 'posé deux fois'], pinceau: ['Coup de pinceau', 'courbe sèche', 'court, qui s’effiloche', 'cercle presque fermé'],
    gouttes: ['Gouttes tombées', 'grosse goutte et couronne', 'trois gouttes en chemin', 'goutte qui a coulé'], empreinte: ['Empreinte de doigt', 'nette', 'partielle, penchée', 'qui a glissé'],
    encre: ['Tache d’encre', 'ronde, avec ses gouttes', 'projetée, en étoile', 'qui a coulé'], verre: ['Trace de verre', 'un anneau', 'posé deux fois', 'reposé, un peu à côté'],
    pluie: ['Auréole de pluie', 'une grande', 'trois qui se chevauchent', 'une pluie de petites'], cire: ['Goutte de cire', 'une goutte', 'qui a coulé', 'quelques éclats'],
    fusain: ['Frottis de fusain', 'estompé', 'un coup appuyé', 'frotté au doigt'], gomme: ['Crayon', 'des hachures', 'un gribouillis', 'des lignes d’écriture'],
    hachures: ['Hachures', 'un coin', 'un bloc croisé', 'un zigzag rapide']
  };
  Object.keys(NOMS_TACHES).forEach(function (t) { [1, 2, 3].forEach(function (v) {
    var rendu = t === 'hachures' ? { dessin: function (pen, sd) { autoHachures(pen, v, sd); } } : { matiere: t, o: function () { return { version: v }; } };
    auto('tache-' + t + '-' + v, 'taches', NOMS_TACHES[t][0] + ' · ' + NOMS_TACHES[t][v], 120, 120, rendu);
  }); });
  [['oeil', 'Œil', illuOeil], ['cle', 'Clé', illuCle], ['coeurs', 'Trois cœurs', illuCoeurs], ['etincelles', 'Étincelles', illuEtincelles],
   ['plume', 'Plume d’écriture', illuPlume], ['papier', 'Papier', illuPapier], ['enveloppe', 'Enveloppe', illuEnveloppe], ['livre', 'Livre', illuLivre],
   ['pile', 'Pile de livres', illuPile], ['livre-ouvert', 'Livre ouvert', illuLivreOuvert], ['sablier', 'Sablier', illuSablier], ['ampoule', 'Ampoule', illuAmpoule],
   ['nuage', 'Nuage', illuNuage], ['nuage-doux', 'Nuage doux', illuNuageDoux], ['lune', 'Lune', illuLune], ['marguerite', 'Marguerite', illuMarguerite],
   ['tulipe', 'Tulipe', illuTulipe], ['lavande', 'Lavande', illuLavande], ['plante', 'Plante en pot', illuPlantePot], ['fougere', 'Fougère', illuFougere],
   ['suspendue', 'Collier de perles', illuSuspendue], ['sansevieria', 'Sansevieria', illuSansevieria], ['monstera', 'Monstera', illuMonstera], ['pothos', 'Pothos retombant', illuPothos],
   ['succulente', 'Succulente', illuSucculente], ['eucalyptus', 'Eucalyptus', illuEucalyptus], ['branche', 'Branche', illuBranche], ['ombelle', 'Ombelle', illuOmbelle], ['herbes', 'Herbes folles', illuHerbes]
  ].forEach(function (q) { auto('illu-' + q[0], 'illustrations', q[1], 120, 120, { dessin: q[2] }); });
  [['etoiles', 'Guirlande d’étoiles', illuGuirlandeEtoiles], ['boules', 'Guirlande de boules', illuGuirlandeBoules], ['ampoules', 'Guirlande d’ampoules', illuGuirlandeAmpoules]]
    .forEach(function (q) { auto('guirlande-' + q[0], 'illustrations', q[1], 200, 80, { dessin: q[2] }, 'guirlandes'); });
  var ORN = [
    ['anneaux', 'Anneaux sonores', ['complets', 'éclatés', 'ouverts'], 160, 160, function (p, sd, v) { ornAnneaux(p, sd, v); }],
    ['cercles', 'Cercles liés', ['en grappe', 'en chaîne', 'en deux amas'], 160, 160, 'liens'],
    ['lavis', 'Voiles', ['en vague', 'en éventail', 'en arche'], 220, 110, 'lavis'],
    ['reseau', 'Réseau', ['en long', 'en île', 'en presqu’île'], 110, 200, function (p, sd, v) { ornReseau(p, sd, v); }],
    ['sceau', 'Sceau technique', ['centré', 'avec coulures', 'double'], 160, 160, function (p, sd, v) { ornSceau(p, sd, v); }],
    ['eau', 'Encre dans l’eau', ['qui tombe', 'qui éclot', 'deux volutes'], 150, 180, 'eau']
  ];
  ORN.forEach(function (q) { [1, 2, 3].forEach(function (v) {
    var rendu = typeof q[5] === 'string' ? { matiere: q[5], o: function () { return { version: v }; } } : { dessin: function (pen, sd) { q[5](pen, sd, v); } };
    auto('orn-' + q[0] + '-' + v, 'ornements', q[1] + ' · ' + q[2][v - 1], q[3], q[4], rendu);
  }); });
  var FAMILLES = { formes: 'Formes géométriques', fleches: 'Flèches', traits: 'Traits', taches: 'Taches', illustrations: 'Illustrations', ornements: 'Ornements' };
  /* Un autocollant : { id, nom, famille, w, h, layers, img } — img est une image de matière (navigateur seulement). */
  function autocollant(id, tirage, theme) {
    var A = AUTOS[id]; if (!A) return null;
    var sd = hash(id + '|' + tirage), out = { id: id, nom: A.nom, famille: A.famille, w: A.w, h: A.h, layers: [], img: null };
    if (A.rendu.dessin) { var pen = new Pen(sd); A.rendu.dessin(pen, sd); out.layers = pen.layers(theme || 'papier', { fusion: 'suite' }); }
    else out.img = matiere(A.rendu.matiere, A.w, A.h, sd % 100000, theme, 2, .9, A.rendu.o());
    return out;
  }

  /* ═════════════════════ Le sceau d'un livre ═════════════════════
     livre = { chapitres: [noeud] } ; noeud = { id, pages: [{ postits }], sous: [noeud] } */
  function sceauLivre(pen, livre, o) {
    /* Le sceau d'un livre, d'après les images 1, 13 et 14 de la planche de recherche.
       — un anneau par chapitre, le premier au centre ; l'espace qui suit un anneau dépend du nombre de pages
         du chapitre (6 + 4 × √pages, 30 au plus) ; tracé comme à la plume, l'anneau gonfle en fuseau là où ses post-it partent (image 13)
         et devient presque invisible ailleurs ;
       — un trait par post-it, qui part de l'anneau de son chapitre vers l'extérieur et s'arrête sur l'anneau
         suivant (pour le dernier chapitre, sur un anneau invisible) ; ceux d'une même page sont côte à côte,
         en éventail depuis leur fuseau (images 13 et 14) ; la largeur du post-it donne l'épaisseur du trait
         (1 très fin, 2 normal, 3 un peu plus épais) ;
       — les sous-chapitres : des fils transparents qui suivent le chapitre et ondulent, d'autant plus qu'il
         y a de sous-chapitres. o.faisceau : 'voile' (adopté : un voile de fils, image 1) ou 'fils'.
       o.decentre (0 à 1, adopté : 1) : les anneaux ne partagent plus tout à fait le même centre.
       Tout est fixé par le tirage : un même livre donne toujours le même sceau.
       livre = { chapitres: [noeud] } ; noeud = { pages: [page], sous: [noeud] } ;
       page = { postits: n, largeurs: [1|2|3, …] } ou { postits: [{ largeur }, …] } */
    o = Object.assign({ cx: 0, cy: 0, seed: 1, r0: 16, decentre: 1, faisceau: 'voile' }, o);
    var C = o.couches || { anneaux: 1, postits: 1, sous: 1 }, nCh = livre.chapitres.length;
    var toutesPages = function (n, out) { (n.pages || []).forEach(function (p) { out.push(p); }); (n.sous || []).forEach(function (s2) { toutesPages(s2, out); }); return out; };
    var nbSous = function (n) { var k = 0; (n.sous || []).forEach(function (s2) { k += 1 + nbSous(s2); }); return k; };
    var largeurs = function (p) {
      if (Array.isArray(p.postits)) return p.postits.map(function (x) { return (x && x.largeur) || 1; });
      var out = []; for (var i = 0; i < (p.postits || 0); i++) out.push((p.largeurs && p.largeurs[i]) || 1); return out;
    };
    var EPAIS = { 1: .2, 2: .45, 3: .8 };
    /* un bruit qui fait le tour sans couture : K ondulations par tour */
    var tourne = function (n, K, ang, off) { var t = ((ang / TAU) % 1 + 1) % 1, v = n(t * K + (off || 0)) * (1 - t) + n((t - 1) * K + (off || 0)) * t; return v / Math.sqrt((1 - t) * (1 - t) + t * t); };
    /* la forme de chaque anneau : son rayon (selon les pages des chapitres qui le précèdent), son centre,
       son tremblé. Le dernier reste invisible : il borne les post-it du dernier chapitre. */
    var A = [], Rk = o.r0;
    for (var ka = 0; ka <= nCh; ka++) (function (k) {
      var sd = hash('sceau-ch' + o.seed + '-' + k), r = rng(sd), R = Rk + (r() - .5) * 1.5, n1 = noise1(sd + 3), n2 = noise1(sd + 4);
      var da = r() * TAU, dm = o.decentre * Math.min(4.5, 1.2 + R * .035) * (.5 + r() * .5), cx = o.cx + Math.cos(da) * dm, cy = o.cy + Math.sin(da) * dm;
      var G = { sd: sd, r: r, R: R, cx: cx, cy: cy };
      G.at = function (ang) { return R + 1.1 * tourne(n1, 10, ang, 7) + .35 * tourne(n2, Math.round(R * .75), ang); };
      G.pt = function (ang, rad) { return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]; };
      /* là où un rayon parti d'un autre centre rencontre cet anneau */
      G.touche = function (x0, y0, ang) {
        var ux = Math.cos(ang), uy = Math.sin(ang), vx = x0 - cx, vy = y0 - cy, b = vx * ux + vy * uy, rho = G.at(ang);
        var t = -b + Math.sqrt(Math.max(0, b * b - (vx * vx + vy * vy) + rho * rho)); return [x0 + ux * t, y0 + uy * t];
      };
      A.push(G);
      if (k < nCh) Rk += Math.min(30, 6 + 4 * Math.sqrt(toutesPages(livre.chapitres[k], []).length));
    })(ka);
    livre.chapitres.forEach(function (ch, k) {
      var G = A[k], sd = G.sd, r = G.r, R = G.R, suivant = A[k + 1];
      /* 1. placer les post-it : une page = des traits côte à côte, du vide entre les pages */
      var P = toutesPages(ch, []).map(largeurs).filter(function (l) { return l.length; }), blocs = [], besoin = 0;
      P.forEach(function (l) { l.forEach(function (w) { besoin += (EPAIS[w] || .2) + .6; }); });
      if (P.length) {
        var trous = P.map(function () { return 5 + r() * r() * 40; });
        trous.forEach(function (t) { besoin += t; });
        var k2 = Math.min(1, TAU * .97 * R / besoin), a = r() * TAU;
        P.forEach(function (l, pi) {
          var angs = [];
          l.forEach(function (w) { var e = (EPAIS[w] || .2) + .6; a += e / 2 * k2 / R; angs.push({ a: a, w: EPAIS[w] || .2 }); a += e / 2 * k2 / R; });
          var c = (angs[0].a + angs[angs.length - 1].a) / 2;
          blocs.push({ angs: angs, c: c, demi: (angs[angs.length - 1].a - angs[0].a) / 2, n: l.length });
          a += trous[pi] * k2 / R;
        });
      }
      /* l'épaisseur de l'anneau : une pression de plume qui va du presque rien au plein,
         et un fuseau autour de chaque page (plus elle a de post-it, plus il est gros) */
      var np = noise1(sd + 9), epais = function (ang) {
        var v = Math.max(0, tourne(np, 14, ang, 3)); var w = .1 + 1.5 * v * v;
        if (C.postits) blocs.forEach(function (b) {
          var d = Math.abs(angDiff(ang, b.c)) * R, L = b.demi * R + 4 + Math.sqrt(b.n) * 2.2;
          if (d < L) w += Math.min(3.4, .7 + Math.sqrt(b.n) * .55) * Math.pow(1 - d / L, 1.7);
        });
        return w;
      };
      /* 2. les sous-chapitres */
      var ns = nbSous(ch);
      if (C.sous && ns) {
        var nb = noise1(sd + 80), nw = noise1(sd + 81), m = Math.max(140, Math.round(R * 7)), gap = suivant.R - R;
        if (o.faisceau === 'voile') {
          /* un voile de fils très fins qui ondulent ensemble et s'écartent par bouffées (image 1) */
          var N = Math.min(24, 8 + 3 * ns), agitV = (3 + Math.min(ns, 8) * 2) * 1.3, K = Math.max(6, Math.round(R * .3)), ouv = Math.min(gap * .45, 3 + ns * .9); var nr2 = noise1(sd + 82), Kr = Math.round(R * 1.5);
          for (var j = 0; j < N; j++) {
            var f = j / (N - 1), q = [];
            for (var i = 0; i < m; i++) {
              var ang = TAU * i / m, env = Math.pow(Math.max(0, tourne(nb, 7, ang, 1)), 1.2) * agitV;
              var onde = tourne(nw, K, ang, f * .3), dep = Math.min(gap * .85, f * ouv + env * f * (1 + .6 * onde + .55 * tourne(nr2, Kr, ang, f * .12)));
              q.push(G.pt(ang, G.at(ang) - .3 + dep));
            }
            pen.s(polyD(q, true), .3, OPQ(.3 + .06 * r()));
          }
        } else {
          var fils = 3 + 2 * Math.min(ns, 6), agit = 1 + Math.min(ns, 8) * 1.1;
          for (var j2 = 0; j2 < fils; j2++) {
            var q2 = [], base = (j2 - (fils - 1) / 2) * .6, part = .55 + .45 * (j2 / Math.max(1, fils - 1)), ph = r() * .6;
            for (var i2 = 0; i2 < m; i2++) {
              var ang2 = TAU * i2 / m, env2 = Math.pow(Math.max(0, tourne(nb, 15, ang2, 1)), 1.6) * agit;
              var onde2 = .5 + .5 * tourne(nw, Math.round(R * 1.3), ang2, j2 * .22 + ph), dep2 = Math.min(gap * .75, env2 * part * (.4 + 1.6 * onde2));
              q2.push(G.pt(ang2, G.at(ang2) + base + dep2));
            }
            pen.s(polyD(q2, true), .28, OPQ(.14 + .16 * r()));
          }
        }
      }
      /* 3. les post-it : un trait chacun, de l'anneau du chapitre jusqu'à l'anneau suivant */
      if (C.postits && blocs.length) {
        var parW = {};
        blocs.forEach(function (b, bi) {
          b.angs.forEach(function (x, t) {
            var a0 = b.c + (x.a - b.c) * .55, p0 = G.pt(a0, G.at(a0)), p1 = suivant.touche(p0[0], p0[1], x.a);
            (parW[x.w] = parW[x.w] || []).push(handLine(p0[0], p0[1], p1[0], p1[1], sd + 300 + bi * 97 + t, { amp: .12, bow: .25, over: 0 }));
          });
        });
        Object.keys(parW).forEach(function (w) { pen.s(parW[w].join(' '), +w, .92); });
      }
      /* 4. l'anneau du chapitre, posé par-dessus : une forme pleine d'épaisseur variable */
      if (C.anneaux) {
        var M = Math.max(160, Math.round(R * 9)), ext = [], int = [];
        for (var i3 = 0; i3 < M; i3++) { var a3 = TAU * i3 / M, rr = G.at(a3), w = epais(a3) / 2; ext.push(G.pt(a3, rr + w)); int.unshift(G.pt(a3, rr - w)); }
        pen.f(polyD(ext, true) + polyD(int, true));
        /* un fil d'encre qui suit le geste, pour que l'anneau ne disparaisse jamais tout à fait */
        var fil = []; for (var i4 = 0; i4 < M; i4 += 2) fil.push(G.pt(TAU * i4 / M, G.at(TAU * i4 / M)));
        pen.s(polyD(fil, true), .22, .55);
      }
    });
    return { rayon: A[nCh].R + 2 };
  }
  /* Le rayon d'un sceau (jusqu'à l'anneau invisible), sans le dessiner : pour réserver sa place. */
  function sceauRayon(livre, o) {
    var R = (o && o.r0) || 16, pages = function (n) { var k = (n.pages || []).length; (n.sous || []).forEach(function (s2) { k += pages(s2); }); return k; };
    livre.chapitres.forEach(function (ch) { R += Math.min(30, 6 + 4 * Math.sqrt(pages(ch))); });
    return R + 2;
  }
  /* Un livre d'exemple, fabriqué par le tirage : nChap chapitres, une profondeur, des pages, des liens, un brouillon. */
  function livreExemple(spec) {
    var r = rng(hash('livre' + spec.seed)), id = 0, tous = [];
    var noeud = function (d) {
      var n = { id: 'n' + (id++), pages: [], sous: [] }, np = Math.max(0, Math.round((spec.pages || 3) * (.4 + r() * 1.2)));
      for (var i = 0; i < np; i++) {
        var nbp = Math.round(r() * r() * (spec.postits || 8)), lg = [];
        for (var q = 0; q < nbp; q++) { var x = r(); lg.push(x < .6 ? 1 : x < .88 ? 2 : 3); }
        n.pages.push({ postits: nbp, largeurs: lg, recent: 0 });
      }
      if (d < (spec.profondeur || 1) && r() < .75) { var ns = 1 + Math.floor(r() * 3); for (var j = 0; j < ns; j++) n.sous.push(noeud(d + 1)); }
      tous.push(n); return n;
    };
    var livre = { chapitres: [], liens: [], brouillon: spec.brouillon || 0 };
    for (var c = 0; c < spec.chapitres; c++) livre.chapitres.push(noeud(0));
    for (var l = 0; l < (spec.liens || 0); l++) { var A = tous[Math.floor(r() * tous.length)], B2 = tous[Math.floor(r() * tous.length)]; if (A !== B2) livre.liens.push([A.id, B2.id]); }
    /* la vie : quelques zones touchées récemment */
    var toutesPages = []; tous.forEach(function (n) { n.pages.forEach(function (p) { toutesPages.push(p); }); });
    var zones = spec.zones || 0;
    for (var z = 0; z < zones && toutesPages.length; z++) { var k = Math.floor(r() * toutesPages.length); for (var m = -2; m <= 2; m++) { var p = toutesPages[(k + m + toutesPages.length) % toutesPages.length]; p.recent = Math.max(p.recent, (spec.vie == null ? 1 : spec.vie) * (1 - Math.abs(m) * .22)); } }
    return livre;
  }

  /* ═════════════════════ La gravure ═════════════════════
     Le dessin au burin (images 17) : le gris ne vient pas de l'encre diluée mais de lignes parallèles
     qui suivent la forme, et dont l'épaisseur gonfle dans l'ombre et s'éteint dans la lumière.
     - ruban(pts, ws) : une taille (un trait gravé), d'épaisseur variable, coupée là où elle s'éteint ;
     - profil(clés) : une courbe douce t → valeur, depuis des clés [t, v] ;
     - Corps(axe, haut, bas) : un volume le long d'un axe ; P(t, u) donne le point à la position t (0 à 1) de l'axe,
       à la hauteur u (-1 dessous, 0 sur l'axe, 1 dessus) ;
     - pen.graver(C, o) : les tailles qui suivent le corps, l'épaisseur donnée par o.ton(t, u) ;
     - pen.bord(C, o) : le contour, plus appuyé du côté de l'ombre. */
  function profil(K) {
    return function (t) {
      if (t <= K[0][0]) return K[0][1];
      for (var i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) {
        var a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], s = (t - b[0]) / (c[0] - b[0] || 1);
        var m1 = (c[1] - a[1]) / ((c[0] - a[0]) || 1) * (c[0] - b[0]), m2 = (d[1] - b[1]) / ((d[0] - b[0]) || 1) * (c[0] - b[0]);
        var s2 = s * s, s3 = s2 * s;
        return (2 * s3 - 3 * s2 + 1) * b[1] + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * c[1] + (s3 - s2) * m2;
      }
      return K[K.length - 1][1];
    };
  }
  function ruban(pts, ws, wmin) {
    wmin = wmin == null ? .12 : wmin;
    var out = [], run = [];
    var flush = function () {
      if (run.length >= 2) {
        var L = [], R = [];
        run.forEach(function (q, i) {
          var a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = q[2] / 2;
          L.push([q[0] - dy / l * h, q[1] + dx / l * h]); R.push([q[0] + dy / l * h, q[1] - dx / l * h]);
        });
        var A = run[0], B = run[1], Y = run[run.length - 2], Z = run[run.length - 1], la = dist(A, B) || 1, lz = dist(Y, Z) || 1;
        var t0 = [A[0] - (B[0] - A[0]) / la * A[2] * .9, A[1] - (B[1] - A[1]) / la * A[2] * .9], t1 = [Z[0] + (Z[0] - Y[0]) / lz * Z[2] * .9, Z[1] + (Z[1] - Y[1]) / lz * Z[2] * .9];
        out.push(polyD(orient(L.concat([t1], R.reverse(), [t0])), true));
      }
      run = [];
    };
    for (var i = 0; i < pts.length; i++) { if (ws[i] >= wmin) run.push([pts[i][0], pts[i][1], ws[i]]); else flush(); }
    flush();
    return out;
  }
  Pen.prototype.ruban = function (pts, ws, o) { var d = ruban(pts, ws, o && o.wmin); if (d.length) this.f(d.join(' '), o && o.op != null ? o.op : 1); return this; };
  function Corps(axe, haut, bas, o) {
    o = o || {}; var eps = 1e-3;
    var C = {
      axe: axe, haut: haut, bas: bas || haut,
      P: function (t, u) {
        var p = axe(t), a = axe(Math.max(0, t - eps)), b = axe(Math.min(1, t + eps)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        var h = u >= 0 ? u * C.haut(t) : u * C.bas(t);
        return [p[0] + dy / l * h, p[1] - dx / l * h];
      },
      bordPts: function (n) {
        n = n || 120; var H = [], B = [];
        for (var i = 0; i <= n; i++) { var t = i / n; H.push(C.P(t, 1)); B.push(C.P(t, -1)); }
        return H.concat(B.reverse());
      }
    };
    return C;
  }
  /* o : n (nombre de tailles), t0, t1, u0, u1, ton(t, u) → 0..1, w (épaisseur au plus noir), pas (en t), tremble, wmin */
  Pen.prototype.graver = function (C, o) {
    o = Object.assign({ n: 30, t0: 0, t1: 1, u0: -1, u1: 1, w: 1.6, pas: 1 / 140, tremble: .35, wmin: .14, op: 1 }, o);
    var sd = this._sd(o), self = this, d = [], ep = function (t) { return C.haut(t) + C.bas(t); }, epMax = 0;
    for (var t = o.t0; t <= o.t1 + 1e-9; t += o.pas) epMax = Math.max(epMax, ep(t));
    for (var k = 0; k < o.n; k++) {
      var u = o.u0 + (o.u1 - o.u0) * (k + .5) / o.n, nz = noise1(sd + 13 * k), pts = [], ws = [];
      for (t = o.t0; t <= o.t1 + 1e-9; t += o.pas) {
        var p = C.P(t, u + nz(t * 9) * o.tremble / o.n), v = Math.max(0, Math.min(1, o.ton(t, u)));
        pts.push(p); ws.push(o.w * v * Math.pow(ep(t) / epMax, .85));
      }
      d = d.concat(ruban(pts, ws, o.wmin));
    }
    if (d.length) this.f(d.join(' '), o.op);
    return this;
  };
  /* Hachures en travers (deuxième taille), là où le ton dépasse o.seuil. */
  Pen.prototype.graverTravers = function (C, o) {
    o = Object.assign({ n: 80, t0: 0, t1: 1, u0: -1, u1: 1, w: .7, seuil: .7, pas: 1 / 40 }, o);
    var d = [];
    for (var k = 0; k < o.n; k++) {
      var t = o.t0 + (o.t1 - o.t0) * (k + .5) / o.n, pts = [], ws = [];
      for (var u = o.u0; u <= o.u1 + 1e-9; u += o.pas) { pts.push(C.P(t, u)); var v = o.ton(t, u); ws.push(v > o.seuil ? o.w * Math.min(1, (v - o.seuil) / (1 - o.seuil) * 1.6) : 0); }
      d = d.concat(ruban(pts, ws, .1));
    }
    if (d.length) this.f(d.join(' '), o.op == null ? 1 : o.op);
    return this;
  };
  /* Le contour : une taille le long du bord, w(t, côté) ; côté 1 dessus, -1 dessous. */
  Pen.prototype.bord = function (C, o) {
    o = Object.assign({ w: function (t, s) { return s > 0 ? 1 : 1.7; }, t0: 0, t1: 1, n: 160, cotes: [1, -1] }, o);
    var self = this;
    o.cotes.forEach(function (s) {
      var pts = [], ws = [];
      for (var i = 0; i <= o.n; i++) { var t = o.t0 + (o.t1 - o.t0) * i / o.n; pts.push(C.P(t, s)); ws.push(o.w(t, s)); }
      self.ruban(pts, ws);
    });
    return this;
  };
  /* Une forme fermée réservée au papier (pour qu'une nageoire passe devant le corps). */
  Pen.prototype.reserve = function (pts) { var self = this; this.gomme(function () { self.f(pts.length < 16 ? polyD(orient(pts), true) : curve(orient(pts), true), 1); }); return this; };
  function bosse(t, c, l) { var x = (t - c) / l; return Math.exp(-x * x); }

  /* ——— La baleine (une baleine à bosse, de profil, tête à gauche) ———
     o : x, y (le bout du rostre), L (longueur sans la queue), angle (radians), seed */
  function baleine(pen, o) {
    o = Object.assign({ x: 0, y: 0, L: 400, angle: 0, seed: 1 }, o);
    var L = o.L, H = L * .16, sd = o.seed, r = rng(sd), N2 = perlin(sd), ca = Math.cos(o.angle), sa = Math.sin(o.angle);
    var X = function (p) { return [o.x + p[0] * ca - p[1] * sa, o.y + p[0] * sa + p[1] * ca]; };
    var spine = function (t) { return X([L * t, -L * .05 * Math.sin(Math.PI * t * .95) + L * .035 * t * t]); };
    var haut = profil([[0, .03], [.02, .28], [.08, .48], [.18, .64], [.32, .75], [.46, .74], [.6, .62], [.72, .48], [.83, .33], [.92, .22], [1, .16]]);
    var bas = profil([[0, .03], [.02, .34], [.08, .66], [.18, .92], [.3, 1], [.42, .94], [.55, .72], [.68, .5], [.8, .32], [.9, .2], [1, .15]]);
    var C = Corps(spine, function (t) { return H * (haut(t) + .1 * bosse(t, .655, .03) + .05 * bosse(t, .69, .02)); }, function (t) { return H * bas(t); });
    /* le ton : dos sombre et marbré, une bande de lumière sur le flanc, ventre clair rayé de sillons */
    var ton = function (t, u) {
      var marbre = .5 + .5 * fbm(N2, t * 14, u * 3, 3), lim = -.12 + .22 * (marbre - .5) - .1 * bosse(t, .3, .2);
      if (u > lim) {
        var v = .62 + .3 * Math.max(0, u) - .42 * Math.exp(-Math.pow((u - .45) / .16, 2)) + .25 * (marbre - .5);
        return Math.min(1, v + .3 * sstep((u - .9) / .1)) * (1 - .25 * sstep((t - .92) / .08));
      }
      var sillons = u < lim - .08 ? (.24 + .1 * sstep((-u - .85) / .15)) * (1 - sstep((t - .42) / .12)) * sstep(t / .03) : 0;
      return Math.max(sillons, .17 + .4 * sstep((-u - .74) / .22) + .12 * sstep((u - lim + .1) / .1));
    };
    pen.graver(C, { n: 46, ton: ton, w: 2.4, pas: 1 / 160, wmin: .09, seed: sd + 1 });
    pen.graverTravers(C, { n: 120, ton: ton, seuil: .78, w: .55, u0: -.3, seed: sd + 2 });
    pen.bord(C, { w: function (t, s) { return (s > 0 ? 1.1 : 1.9) * (.55 + .45 * sstep(t / .04)) * (1 - .3 * sstep((t - .9) / .1)); } });
    /* le bout du rostre : refermer le contour */
    pen.ruban([C.P(0, 1), C.P(0, .5), C.P(0, 0), C.P(0, -.5), C.P(0, -1)], [1, 1.3, 1.5, 1.6, 1.8]);
    /* la bouche, l'œil, les tubercules */
    var bouche = []; for (var i = 0; i <= 30; i++) { var tb = .005 + .2 * i / 30; bouche.push(C.P(tb, -.08 - .32 * Math.pow(i / 30, 1.6))); }
    pen.ruban(bouche, bouche.map(function (p, i) { return 1.7 * Math.sin(Math.PI * (.08 + .9 * i / 30)); }));
    var oe = C.P(.215, -.2);
    pen.f(curve(orient(Formes.ellipse(oe[0], oe[1], L * .011, L * .0065, o.angle - .2)), true), 1);
    pen.gomme(function () { pen.dot(oe[0] - L * .003, oe[1] - L * .002, L * .0022); });
    pen.ruban([C.P(.195, -.11), C.P(.215, -.08), C.P(.24, -.12)], [.2, .8, .2]);
    for (var k = 0; k < 16; k++) { var tk = .015 + r() * .13, uk = .25 + r() * .6, pk = C.P(tk, uk); pen.fs(handCircle(pk[0], pk[1], L * (.0035 + r() * .003), sd + 300 + k, .2, 1.05), 'paper', .6); }
    for (k = 0; k < 9; k++) { var pb = C.P(.03 + r() * .05, -.35 - r() * .4); pen.fs(handCircle(pb[0], pb[1], L * (.002 + r() * .003), sd + 400 + k, .2, 1.05), 'paper', .5); }
    /* la nageoire pectorale : longue, festonnée, qui passe devant le ventre */
    var b0 = C.P(.25, -.55), ang = o.angle + .95, Lf = L * .36;
    var fAxe = function (t) { var c = Math.cos(ang - .35 * t), s = Math.sin(ang - .35 * t); return [b0[0] + c * Lf * t, b0[1] + s * Lf * t]; };
    var fH = function (t) { return L * .045 * (1 - Math.pow(t, 1.4)) * (1 + .2 * Math.abs(Math.sin(t * 22))) + .6; };
    var fB = function (t) { return L * .03 * (1 - Math.pow(t, 1.1)) + .5; };
    var Fn = Corps(fAxe, fH, fB);
    pen.reserve(Fn.bordPts(80));
    pen.graver(Fn, { n: 14, ton: function (t, u) { return .25 + .5 * sstep((-u + .2) / .8) + .25 * sstep((t - .7) / .3); }, w: 1.1, pas: 1 / 90, seed: sd + 5 });
    pen.bord(Fn, { w: function (t, s) { return (s > 0 ? 1 : 1.5) * (1 - .6 * t); } });
    for (k = 0; k < 6; k++) { var pf = Fn.P(.08 + k * .13, 1); pen.fs(handCircle(pf[0], pf[1], L * .004, sd + 500 + k, .2, 1.05), 'paper', .5); }
    /* la queue : deux lobes vus un peu de dessus, bord de fuite dentelé */
    var q0 = spine(1), q1 = spine(.98), qa = Math.atan2(q0[1] - q1[1], q0[0] - q1[0]), Q = function (x, y) { return [q0[0] + x * Math.cos(qa) - y * Math.sin(qa), q0[1] + x * Math.sin(qa) + y * Math.cos(qa)]; };
    [-1, 1].forEach(function (s, li) {
      var k = s < 0 ? 1.12 : .9; /* le lobe du dessus est un peu plus près de nous */
      var bordAtt = Formes.bezier([0, 0], [L * .02, s * L * .06 * k], [L * .07, s * L * .14 * k], [L * .16, s * L * .17 * k], 20);
      var fuite = []; for (var i = 0; i <= 20; i++) { var t = i / 20, x = L * (.16 - .09 * t - .055 * t * t), y = s * L * .17 * k * (1 - t) * (1 - .2 * t * (1 - t)); fuite.push([x + Math.sin(t * 34) * L * .003 * (1 - t), y]); }
      var lobe = bordAtt.concat(fuite.slice(1)).map(function (p) { return Q(p[0], p[1]); });
      pen.reserve(lobe);
      var Lb = Corps(function (t) { return Q(L * (.03 + .1 * t * t + .015 * t), s * L * .16 * k * t); }, function (t) { return L * .026 * (1 - t * .8); });
      pen.graver(Lb, { n: 8, ton: function (t, u) { return .25 + .6 * sstep((u * -s + .2) / .9); }, w: 1.2, pas: 1 / 50, seed: sd + 9 + li });
      pen.ruban(bordAtt.map(function (p) { return Q(p[0], p[1]); }), bordAtt.map(function (p, i) { return 1.7 * (1 - .65 * i / 20); }));
      pen.ruban(fuite.map(function (p) { return Q(p[0], p[1]); }), fuite.map(function (p, i) { return .5 + .8 * i / 20; }));
    });
  }

  /* ——— Dessins abstraits (provisoires pour le menu, et à garder dans la banque) ——— */
  /* La rose des vents : huit pointes, chacune moitié pleine, moitié gravée ; un anneau gradué. */
  function rose(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 80, seed: 1, rot: 0 }, o);
    var R = o.R, cx = o.x, cy = o.y, sd = o.seed, F = Formes;
    var P = function (a, d) { return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; };
    [[R * 1.04, R * .36, R * .34], [R * .9, R * .45, R * .36], [R * 1.16, R * .62, R * .36]].forEach(function (c, i) { pen.cercle(cx, cy, c[0], { style: 'fin', seed: sd + 11 + i, epaisseur: i === 1 ? 1.4 : .9 }); });
    var ticks = []; for (var k = 0; k < 64; k++) { var a = o.rot + k / 64 * TAU, l = k % 8 === 0 ? .09 : k % 2 ? .035 : .055; ticks.push(handLine.apply(null, P(a, R * .9).concat(P(a, R * (.9 + l)), [sd + 40 + k, { amp: .1, bow: .1, over: .2 }]))); }
    pen.s(ticks.join(' '), .6, .9);
    [[0, 1], [1, .58]].forEach(function (g) {
      for (var q = 0; q < 4; q++) {
        var a = o.rot - Math.PI / 2 + q * Math.PI / 2 + g[0] * Math.PI / 4, L = R * g[1], w = R * (g[0] ? .1 : .13);
        var tip = P(a, L), gch = P(a - Math.PI / 2, w), drt = P(a + Math.PI / 2, w), c0 = [cx, cy];
        pen.remplir([c0, tip, gch], { style: 'icone', seed: sd + 60 + q + g[0] * 4 });
        var half = [c0, tip, drt]; pen.reserve(half); pen.hachures(half, { angle: a + .5, gap: R * .028, w: .45, op: .8, seed: sd + 70 + q });
        pen.forme(half, { style: 'icone', seed: sd + 80 + q + g[0] * 4, epaisseur: .8 });
      }
    });
    pen.noeud(cx, cy, R * .05, { forme: 'double', w: .9 });
  }
  /* La galaxie : des bras en spirale faits de poussière d'encre, un cœur dense, quelques étoiles. */
  function galaxie(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 90, seed: 1, incl: .48, rot: -.45, bras: 2 }, o);
    var r = rng(o.seed), d = [], ca = Math.cos(o.rot), sa = Math.sin(o.rot);
    var put = function (x, y, rad) { var X = x * ca - y * o.incl * sa, Y = x * sa + y * o.incl * ca; d.push(circleD(o.x + X, o.y + Y, rad)); };
    for (var b = 0; b < o.bras; b++) for (var i = 0; i < 1500; i++) {
      var t = Math.pow(r(), .8), th = b * TAU / o.bras + t * 3.2 * Math.PI * .5 + (r() - .5) * .5 * (1 - t * .5), rr = o.R * (.08 + .92 * t), sp = o.R * (.05 + .1 * t) * (r() - .5) * 2;
      put(Math.cos(th) * rr + sp * Math.cos(th + 1.3), Math.sin(th) * rr + sp * Math.sin(th + 1.3), .25 + .55 * Math.pow(r(), 3) * (1 - t * .6));
    }
    for (i = 0; i < 700; i++) { var g = Math.pow(r(), 2.2) * o.R * .22, a = r() * TAU; put(Math.cos(a) * g, Math.sin(a) * g, .3 + .5 * r()); }
    for (i = 0; i < 260; i++) { a = r() * TAU; g = o.R * (.3 + 1.1 * r()); put(Math.cos(a) * g, Math.sin(a) * g * 1.4, .2 + .35 * r()); }
    pen.f(d.join(' '), 1);
    pen.tache(o.x, o.y, o.R * .07, { gouttes: 0, agitation: .1, seed: o.seed + 3 });
    for (i = 0; i < 4; i++) { var sx = o.x + (r() - .5) * o.R * 2.2, sy = o.y + (r() - .5) * o.R * 1.4, s = 2 + r() * 3; pen.s(handLine(sx - s, sy, sx + s, sy, o.seed + 9 + i, { amp: .05, bow: 0, over: 0 }) + ' ' + handLine(sx, sy - s, sx, sy + s, o.seed + 19 + i, { amp: .05, bow: 0, over: 0 }), .6, .9); }
  }
  /* Une sphère gravée (des méridiens qui s'épaississent dans l'ombre), ses orbites en pointillé et ses lunes. */
  function orbites(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 60, seed: 1 }, o);
    var R = o.R, sd = o.seed, r = rng(sd);
    [[2.1, .42, -.35], [1.6, .3, .25], [2.5, .55, -.12]].forEach(function (e, i) {
      pen.s(curve(Formes.ellipse(o.x, o.y, R * e[0], R * e[0] * e[1], e[2], 0, 90), true), .6, .75, i === 1 ? '1.5 3' : 'none');
    });
    var S = Corps(function (t) { return [o.x, o.y - R + 2 * R * t]; }, function (t) { return R * Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))); });
    pen.reserve(Formes.cercle(o.x, o.y, R));
    pen.graver(S, { n: 34, w: 1.9, pas: 1 / 90, tremble: .2, seed: sd + 2, ton: function (t, u) { return .1 + .85 * sstep((u * .8 + (t - .5) * .7 + .1) / .9); } });
    pen.cercle(o.x, o.y, R, { style: 'fin', seed: sd + 3, epaisseur: 1.3 });
    [[2.1, .42, -.35, .3], [2.5, .55, -.12, 2.4], [1.6, .3, .25, 4.1]].forEach(function (e, i) {
      var a = e[3], px = Math.cos(a) * R * e[0], py = Math.sin(a) * R * e[0] * e[1], X = o.x + px * Math.cos(e[2]) - py * Math.sin(e[2]), Y = o.y + px * Math.sin(e[2]) + py * Math.cos(e[2]);
      pen.noeud(X, Y, 2.6 + i, { forme: i === 1 ? 'plein' : 'double', w: .8 });
    });
  }
  /* Une tache d'encre qui a coulé, ses éclaboussures (le brouillon). */
  function encrier(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 50, seed: 1 }, o);
    var r = rng(o.seed);
    pen.tache(o.x, o.y, o.R * .55, { seed: o.seed, gouttes: 0, agitation: .26 });
    pen.gomme(function () { pen.f(curve(orient(Formes.arc(o.x - o.R * .12, o.y - o.R * .1, o.R * .3, Math.PI * 1.05, Math.PI * 1.45, 12).concat(Formes.arc(o.x - o.R * .1, o.y - o.R * .08, o.R * .24, Math.PI * 1.42, Math.PI * 1.08, 12))), true), .9); });
    for (var i = 0; i < 2; i++) pen.coulure(o.x + (i ? .22 : -.15) * o.R, o.y + o.R * .4, o.R * (.5 + r() * .5), { w: 2.4 + r() * 1.6, goutte: true, seed: o.seed + 5 + i });
    pen.eclaboussures(o.x, o.y, o.R * .7, { n: 22, loin: 1.6, taille: .7, seed: o.seed + 9 });
    pen.trainee([o.x + o.R * .6, o.y - o.R * .3], [o.x + o.R * 1.5, o.y - o.R * .75], { n: 6, r0: .5, r1: 2.2, seed: o.seed + 11 });
  }

  /* ——— L'espace ——— */
  /* Une sphère gravée, éclairée en haut à gauche. o.lignes : 'meridiens' (tailles verticales) ou 'paralleles' (horizontales) ;
     o.ton(x, y, z, lambert) pour moduler (bandes, taches) ; o.n, o.w. */
  var LUMIERE = (function () { var l = [-.55, -.6, .58], k = Math.hypot(l[0], l[1], l[2]); return [l[0] / k, l[1] / k, l[2] / k]; })();
  function sphere(pen, cx, cy, R, o) {
    o = Object.assign({ lignes: 'meridiens', n: Math.round(R * .55), w: Math.min(2.4, R * .035), seed: 1, ombre: 1, bord: true }, o);
    var par = o.lignes === 'paralleles', C;
    if (par) C = Corps(function (t) { return [cx - R + 2 * R * t, cy]; }, function () { return R; });
    else C = Corps(function (t) { return [cx, cy - R + 2 * R * t]; }, function (t) { return R * Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))); });
    var ton = function (t, u) {
      var s = Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2))), x, y;
      if (par) { x = 2 * t - 1; y = -u; if (x * x + y * y > 1) return 0; } else { y = 2 * t - 1; x = u * s; }
      var z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), lam = Math.max(0, x * LUMIERE[0] + y * LUMIERE[1] + z * LUMIERE[2]);
      var v = Math.pow(1 - lam, 1.3) * o.ombre;
      return o.ton ? o.ton(x, y, z, lam, v) : v;
    };
    pen.reserve(Formes.cercle(cx, cy, R));
    pen.graver(C, { n: o.n, w: o.w, pas: 1 / Math.max(60, R * 1.4), tremble: .25, wmin: .1, seed: o.seed, ton: ton });
    if (o.bord) pen.ruban(Formes.cercle(cx, cy, R, -2.4).concat([Formes.cercle(cx, cy, R, -2.4)[0]]), Formes.cercle(cx, cy, R, -2.4).concat([0]).map(function (p, i, A) { var a = -2.4 + i / (A.length - 1) * TAU; return .5 + .9 * Math.max(0, Math.cos(a - .8)); }));
    return C;
  }
  function etoiles(pen, x0, y0, w, h, n, sd) {
    var r = rng(sd), d = [];
    for (var i = 0; i < n; i++) { var x = x0 + r() * w, y = y0 + r() * h, s = r(); d.push(circleD(x, y, .25 + .6 * s * s)); if (s > .93) { var l = 2 + 3 * r(); pen.s(handLine(x - l, y, x + l, y, sd + i, { amp: 0, bow: 0, over: 0 }) + ' ' + handLine(x, y - l, x, y + l, sd + i + 1, { amp: 0, bow: 0, over: 0 }), .45, .9); } }
    pen.f(d.join(' '), 1);
  }
  function soleil(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 50, seed: 1 }, o);
    var R = o.R, r = rng(o.seed), cx = o.x, cy = o.y;
    /* la couronne : des rayons droits et des rayons ondulés, en alternance */
    for (var k = 0; k < 32; k++) {
      var a = k / 32 * TAU + .05, long = k % 2 ? 1.45 + .15 * r() : 1.9 + .25 * r(), pts = [];
      for (var j = 0; j <= 14; j++) { var t = j / 14, d = R * (1.08 + (long - 1.08) * t), off = k % 2 ? Math.sin(t * 9) * R * .035 * t : 0; pts.push([cx + Math.cos(a) * d - Math.sin(a) * off, cy + Math.sin(a) * d + Math.cos(a) * off]); }
      pen.ruban(pts, pts.map(function (p, j) { return (k % 2 ? 1.6 : 2.6) * Math.pow(1 - j / 14, 1.2) * (R / 50); }));
    }
    for (k = 0; k < 64; k++) { var b = (k + .5) / 64 * TAU, l0 = R * 1.1, l1 = R * (1.25 + .12 * r()); pen.s(handLine(cx + Math.cos(b) * l0, cy + Math.sin(b) * l0, cx + Math.cos(b) * l1, cy + Math.sin(b) * l1, o.seed + 50 + k, { amp: .1, bow: .1, over: 0 }), .45, .7); }
    /* le disque : assombri vers le bord, quelques taches */
    sphere(pen, cx, cy, R, { lignes: 'paralleles', seed: o.seed + 2, n: Math.round(R * .5), ton: function (x, y, z, lam) { return .12 + .55 * Math.pow(1 - z, 1.6); } });
  }
  function trouNoir(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 30, seed: 1, incl: .3 }, o);
    var R = o.R, cx = o.x, cy = o.y, r = rng(o.seed), q = o.incl;
    var anneau = function (rr, w0, devant) {
      var pts = [], ws = [];
      for (var j = 0; j <= 160; j++) { var a = j / 160 * TAU; if ((Math.sin(a) > 0) !== devant) { if (pts.length) { pen.ruban(pts, ws); pts = []; ws = []; } continue; } pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * q]); ws.push(w0 * (.35 + .65 * (.5 - .5 * Math.cos(a)))); }
      if (pts.length) pen.ruban(pts, ws);
    };
    /* le disque d'accrétion, derrière */
    for (var k = 0; k < 26; k++) anneau(R * (1.5 + k * .1 + .03 * r()), (1.5 - k * .045) * (R / 30), false);
    /* le disque replié par la gravité, au-dessus et au-dessous de l'horizon */
    for (k = 0; k < 16; k++) {
      var rr = R * (1.12 + k * .05), pts = [], ws = [];
      for (var j = 0; j <= 80; j++) { var a = Math.PI + j / 80 * Math.PI, f = 1 + .25 * Math.sin(j / 80 * Math.PI); pts.push([cx + Math.cos(a) * rr * f, cy + Math.sin(a) * rr * .98]); ws.push((1.2 - k * .06) * Math.sin(j / 80 * Math.PI) * (R / 30)); }
      pen.ruban(pts, ws);
      var pb = pts.map(function (p) { return [p[0], 2 * cy - p[1] * 1 + 0]; }).map(function (p) { return [p[0], cy + (p[1] - cy) * .45]; });
      pen.ruban(pb, ws.map(function (w) { return w * .5; }));
    }
    /* l'horizon, à l'inverse : un disque de papier, un trait fin pour son bord, et l'anneau de photons en encre épaisse */
    pen.reserve(Formes.cercle(cx, cy, R * 1.2));
    var an = [], aw = [], N1 = noise1(o.seed + 7);
    for (var j2 = 0; j2 <= 200; j2++) { var b = j2 / 200 * TAU; an.push([cx + Math.cos(b) * R * 1.1, cy + Math.sin(b) * R * 1.1]); aw.push(R * (.1 + .08 * (.5 - .5 * Math.cos(b)) + .02 * N1(b * 4))); }
    pen.ruban(an, aw);
    [1.24, 1.3, 1.38].forEach(function (f, i) { pen.s(curve(Formes.cercle(cx, cy, R * f, r() * TAU), true), .45, .8 - i * .2); });
    pen.s(curve(Formes.cercle(cx, cy, R * .97, r() * TAU), true), .55, .9);
    pen.s(curve(Formes.cercle(cx, cy, R * .9, r() * TAU), true), .35, .5, '1 2.5');
    /* le disque, devant */
    for (k = 0; k < 26; k++) anneau(R * (1.5 + k * .1 + .03 * r()), (1.5 - k * .045) * (R / 30), true);
    /* la poussière qui tombe en spirale */
    var d = []; for (k = 0; k < 500; k++) { var t = r(), th = t * 4 * Math.PI + r() * .4, rad = R * (1.6 + 2.4 * (1 - t)); d.push(circleD(cx + Math.cos(th) * rad, cy + Math.sin(th) * rad * (q * 1.6), .25 + .5 * r() * r())); }
    pen.f(d.join(' '), 1);
  }
  function planeteAnneaux(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 40, seed: 1, incl: .3, rot: -.32 }, o);
    var R = o.R, cx = o.x, cy = o.y, q = o.incl, ca = Math.cos(o.rot), sa = Math.sin(o.rot);
    var P = function (a, rr) { var x = Math.cos(a) * rr, y = Math.sin(a) * rr * q; return [cx + x * ca - y * sa, cy + x * sa + y * ca]; };
    var anneaux = function (devant) {
      for (var k = 0; k < 30; k++) {
        var rr = R * (1.35 + k * .035) + (k > 17 ? R * .1 : 0), w = (k > 17 ? .9 : 1.4) * (.5 + .5 * Math.sin(k * 1.7) * Math.sin(k * .5)) * (R / 40) + .2, pts = [], ws = [];
        for (var j = 0; j <= 120; j++) { var a = j / 120 * TAU; if ((Math.sin(a) > 0) !== devant) { if (pts.length > 1) pen.ruban(pts, ws); pts = []; ws = []; continue; } pts.push(P(a, rr)); ws.push(w * (.55 + .45 * (.5 + .5 * Math.sin(a + .6)))); }
        if (pts.length > 1) pen.ruban(pts, ws);
      }
    };
    anneaux(false);
    sphere(pen, cx, cy, R, { lignes: 'paralleles', seed: o.seed + 1, ton: function (x, y, z, lam, v) { return v * .95 + .12 * (.5 + .5 * Math.sin(y * 13)); } });
    /* l'ombre des anneaux sur la planète */
    var om = []; for (var j = 0; j <= 30; j++) { var a = Math.PI * .1 + j / 30 * Math.PI * .8, p = P(a, R * 1.02); om.push([p[0], p[1] - R * .06]); }
    pen.ruban(om, om.map(function (p, i) { return 2.2 * Math.sin(Math.PI * i / 30) * (R / 40); }), { op: .9 });
    var front = []; for (j = 0; j <= 60; j++) front.push(P(j / 60 * Math.PI, R * 1.33));
    var back = []; for (j = 60; j >= 0; j--) back.push(P(j / 60 * Math.PI, R * 2.5));
    pen.reserve(front.concat(back));
    anneaux(true);
  }
  function geante(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 50, seed: 1 }, o);
    var R = o.R, N2 = perlin(o.seed);
    sphere(pen, o.x, o.y, R, { lignes: 'paralleles', seed: o.seed + 1, n: Math.round(R * .7), w: Math.min(2.2, R * .04),
      ton: function (x, y, z, lam, v) { var b = .5 + .5 * Math.sin(y * 9 + 1.3 * fbm(N2, x * 2, y * 6, 2)); var tache = Math.exp(-Math.pow((x + .25) / .16, 2) - Math.pow((y - .35) / .07, 2)); return Math.min(1, v * .7 + .6 * b * b * (.35 + .65 * lam) + .5 * tache); } });
    var tx = o.x - R * .25, ty = o.y + R * .35;
    pen.s(curve(Formes.ellipse(tx, ty, R * .19, R * .085, -.05), true), .7, 1);
    pen.s(curve(Formes.ellipse(tx, ty, R * .11, R * .045, -.05), true), .5, .8);
  }
  function lune(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 50, seed: 1 }, o);
    var R = o.R, cx = o.x, cy = o.y, r = rng(o.seed), N2 = perlin(o.seed + 3);
    pen.reserve(Formes.cercle(cx, cy, R));
    var d = [], gap = Math.max(1.6, R * .03);
    for (var yy = cy - R; yy <= cy + R; yy += gap) for (var xx = cx - R; xx <= cx + R; xx += gap) {
      var px = xx + (r() - .5) * gap, py = yy + (r() - .5) * gap, x = (px - cx) / R, y = (py - cy) / R, zz = 1 - x * x - y * y; if (zz <= 0) continue;
      var z = Math.sqrt(zz), lam = Math.max(0, x * LUMIERE[0] + y * LUMIERE[1] + z * LUMIERE[2]), v = Math.min(1, Math.pow(1 - lam, 1.4) + .35 * Math.max(0, fbm(N2, x * 2.2, y * 2.2, 3)) + .25 * Math.pow(1 - z, 3));
      if (r() < v * .95) d.push(circleD(px, py, gap * (.22 + .3 * v)));
    }
    pen.f(d.join(' '), 1);
    pen.s(curve(Formes.cercle(cx, cy, R), true), .7, .9);
    for (var k = 0; k < 11; k++) {
      var a = r() * TAU, d = R * Math.sqrt(r()) * .8, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, rad = R * (.05 + .1 * r() * r()), fl = Math.sqrt(Math.max(.15, 1 - Math.pow(d / R, 2)));
      var ang = Math.atan2(y - cy, x - cx);
      pen.reserve(Formes.ellipse(x, y, rad, rad * fl, ang + Math.PI / 2));
      var arc = []; for (var j = 0; j <= 20; j++) { var b = Math.PI * .1 + j / 20 * Math.PI * .9 - .5; arc.push([x + Math.cos(b) * rad * Math.cos(ang + Math.PI / 2) - Math.sin(b) * rad * fl * Math.sin(ang + Math.PI / 2), y + Math.cos(b) * rad * Math.sin(ang + Math.PI / 2) + Math.sin(b) * rad * fl * Math.cos(ang + Math.PI / 2)]); }
      pen.s(curve(Formes.ellipse(x, y, rad, rad * fl, ang + Math.PI / 2), true), .45, .9);
      pen.ruban(arc, arc.map(function (p, i) { return 1.6 * Math.sin(Math.PI * i / 20) * (rad / 6); }));
    }
  }
  function constellation(pen, o) {
    o = Object.assign({ x: 0, y: 0, R: 80, seed: 1, n: 9 }, o);
    var r = rng(o.seed), P = [];
    for (var i = 0; i < o.n; i++) { var a = r() * TAU, d = o.R * (.15 + .85 * Math.sqrt(r())); P.push([o.x + Math.cos(a) * d, o.y + Math.sin(a) * d * .8]); }
    P.sort(function (a, b) { return a[0] - b[0]; });
    for (i = 1; i < P.length; i++) { var j = i - 1; regle(pen, P[j][0], P[j][1], P[i][0], P[i][1], o.seed + i, .55, .85); if (r() < .3 && i > 1) regle(pen, P[i - 2][0], P[i - 2][1], P[i][0], P[i][1], o.seed + 40 + i, .45, .6, '1.5 2.5'); }
    P.forEach(function (p, k) { var s = r(); if (s > .6) { pen.noeud(p[0], p[1], 3.2, { forme: 'double', w: .8 }); var l = 7 + 4 * r(); regle(pen, p[0] - l, p[1], p[0] + l, p[1], o.seed + 70 + k, .4, .7); regle(pen, p[0], p[1] - l, p[0], p[1] + l, o.seed + 80 + k, .4, .7); } else pen.dot(p[0], p[1], 1.4 + 1.6 * s); });
    pen.s(curve(Formes.arc(o.x, o.y, o.R * 1.12, .4, 4.6, 80)), .5, .7, '1.5 3');
    etoiles(pen, o.x - o.R * 1.2, o.y - o.R, o.R * 2.4, o.R * 2, 60, o.seed + 9);
  }

  /* ——— Les animaux ——— */
  function chemin(fn, n) { var P = []; for (var i = 0; i <= n; i++) P.push(fn(i / n)); return P; }
  function meduse(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 200, seed: 1 }, o);
    var S = o.S, cx = o.x, top = o.y - S * .42, rim = top + S * .3, Rw = S * .25, r = rng(o.seed), N1 = noise1(o.seed + 3);
    /* les tentacules, derrière */
    for (var k = 0; k < 18; k++) {
      var x0 = cx + (k / 17 * 2 - 1) * Rw * .95, len = S * (.45 + .4 * r()), ph = r() * 6, amp = S * (.015 + .025 * r());
      var P = chemin(function (t) { return [x0 + Math.sin(t * 7 + ph) * amp * (.3 + t) + (x0 - cx) * .25 * t, rim + S * .02 + len * t]; }, 40);
      pen.ruban(P, P.map(function (p, i) { return .7 * (1 - i / 40) + .1; }));
    }
    /* les bras de la bouche : des rubans froncés */
    for (k = 0; k < 4; k++) {
      var xa = cx + (k - 1.5) * Rw * .22, ph2 = r() * 6, len2 = S * (.38 + .2 * r());
      var A = Corps(function (t) { return [xa + Math.sin(t * 5 + ph2) * S * .035 * (.4 + t), rim + len2 * t]; }, function (t) { return S * (.028 + .018 * Math.abs(Math.sin(t * 19 + ph2))) * (1 - .6 * t); });
      pen.reserve(A.bordPts(60));
      pen.graver(A, { n: 5, w: 1, pas: 1 / 70, ton: function (t, u) { return .35 + .5 * Math.abs(u); }, seed: o.seed + 10 + k });
      pen.bord(A, { n: 70, w: function (t, s) { return (s > 0 ? .5 : .8) * (1 - .5 * t); } });
    }
    /* l'ombrelle : un dôme gravé, plus sombre vers les bords */
    var B = Corps(function (t) { return [cx, top + (rim - top) * t]; }, function (t) { return Rw * Math.pow(Math.sin(Math.min(1, t * 1.05) * Math.PI / 2), .55); });
    pen.reserve(B.bordPts(60).concat(Formes.ellipse(cx, rim, Rw, S * .05, 0, 0, 40).filter(function (p) { return p[1] > rim; })));
    pen.graver(B, { n: 26, w: 1.3, pas: 1 / 60, tremble: .3, ton: function (t, u) { return .12 + .75 * Math.pow(Math.abs(u), 2.2) + .2 * t * t + .1 * N1(u * 8); }, seed: o.seed + 1 });
    pen.bord(B, { w: function (t, s) { return 1.1 + .4 * t; } });
    /* le bord festonné et l'ouverture */
    var bord = chemin(function (t) { var a = Math.PI * t; return [cx + Math.cos(a) * Rw, rim + Math.sin(a) * S * .05 + Math.abs(Math.sin(t * Math.PI * 9)) * S * .012]; }, 90);
    pen.ruban(bord, bord.map(function () { return 1.2; }));
    pen.s(curve(Formes.arc(cx, rim, Rw * .98, Math.PI, TAU, 40).map(function (p) { return [p[0], rim + (p[1] - rim) * .05 * S / Rw]; })), .5, .6, '1.5 2');
    /* les quatre anneaux de la gonade, sous le dôme */
    for (k = 0; k < 4; k++) { var gx = cx + (k - 1.5) * Rw * .32, gy = top + (rim - top) * .62; pen.s(handCircle(gx, gy, Rw * .1, o.seed + 30 + k, .3, 1.05), .6, .7); }
    var d = []; for (k = 0; k < 40; k++) d.push(circleD(cx + (r() - .5) * S * .9, o.y + (r() - .5) * S, .3 + .6 * r() * r())); pen.f(d.join(' '), 1);
  }
  function poulpe(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 200, seed: 1 }, o);
    var S = o.S, cx = o.x, cy = o.y - S * .1, r = rng(o.seed);
    var bras = function (k, devant) {
      var th = Math.PI / 2 + (k - 3.5) / 3.5 * 1.35, c = (k % 2 ? 1 : -1) * (k < 4 ? -1 : 1), L = S * (.48 + .1 * r());
      var axe = function (t) { var ph = th + c * (t * 1.1 + 4.2 * Math.pow(t, 3)), rr = L * (.12 + t * (1 - .35 * t * t)); return [cx + Math.cos(ph) * rr, cy + S * .08 + Math.sin(ph) * rr * .85]; };
      var A = Corps(axe, function (t) { return S * .05 * Math.pow(1 - t, .9) + .4; });
      pen.reserve(A.bordPts(80));
      pen.graver(A, { n: 6, w: 1.2, pas: 1 / 90, tremble: .25, ton: function (t, u) { return (devant ? .25 : .5) + .5 * sstep((c * u + .1) / .8); }, seed: o.seed + 20 + k });
      pen.bord(A, { n: 90, w: function (t, s) { return (s === c ? 1.3 : .7) * (1 - .6 * t); } });
      for (var j = 2; j < 22; j++) { var t = j / 26, p = A.P(t, -c * .55), rad = S * .011 * (1 - t) + .4; pen.fs(handCircle(p[0], p[1], rad, o.seed + 100 + k * 30 + j, .1, 1.03), 'paper', .5); }
    };
    [0, 7, 1, 6].forEach(function (k) { bras(k, false); });
    /* le manteau */
    var M = Corps(function (t) { return [cx + Math.sin(t * 2) * S * .03, cy - S * .42 + S * .44 * t]; }, profil([[0, .5], [.12, S * .12], [.4, S * .17], [.7, S * .16], [.9, S * .12], [1, S * .1]]));
    pen.reserve(M.bordPts(60));
    pen.graver(M, { n: 22, w: 1.4, pas: 1 / 60, ton: function (t, u) { return .2 + .65 * sstep((u + .2) / 1.1) + .15 * t; }, seed: o.seed + 2 });
    pen.bord(M, { w: function (t, s) { return s > 0 ? 1.5 : .9; } });
    for (var j = 0; j < 9; j++) { var p = M.P(.15 + .7 * r(), (r() - .5) * 1.4); pen.s(handCircle(p[0], p[1], S * (.008 + .01 * r()), o.seed + 60 + j, .2, 1.05), .5, .8); }
    [-1, 1].forEach(function (s) { var e = [cx + s * S * .1, cy + S * .02]; pen.fs(handCircle(e[0], e[1], S * .028, o.seed + 70 + s, .2, 1.03), 'paper', 1); pen.f(curve(Formes.ellipse(e[0], e[1], S * .02, S * .007, 0), true), 1); });
    [2, 5, 3, 4].forEach(function (k) { bras(k, true); });
  }
  /* un oiseau en vol, de loin : deux ailes en M, la phase dit si elles montent ou descendent */
  function oiselet(pen, x, y, s, cap, phase) {
    var h = s * .55 * Math.sin(phase), c = Math.cos(cap), sn = Math.sin(cap);
    var P = [[-s, -h], [-s * .5, -h * .3 - s * .18], [0, 0], [s * .5, -h * .3 - s * .18], [s, -h]].map(function (p) { return [x + p[0] * c - p[1] * sn, y + p[0] * sn + p[1] * c]; });
    var Q = crSample(P, Math.max(.3, s * .15));
    pen.ruban(Q, Q.map(function (p, i) { var t = i / (Q.length - 1); return Math.max(.25, s * .28 * Math.pow(Math.sin(Math.PI * t), .7)); }));
    pen.dot(P[2][0], P[2][1], s * .16);
  }
  function nuee(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1, n: 190 }, o);
    var S = o.S, r = rng(o.seed), B = [];
    for (var i = 0; i < o.n; i++) {
      var t = r(), bx = o.x + (t - .5) * S * 1.05, by = o.y + Math.sin(t * Math.PI * 1.6 + .5) * S * .22 + (r() - .5) * S * .2 * (.4 + Math.sin(t * Math.PI)), z = r();
      B.push([bx, by, 1.4 + 5 * z * z, -.25 + (r() - .5) * .5 + Math.cos(t * Math.PI * 1.6 + .5) * .35, r() * TAU]);
    }
    B.sort(function (a, b) { return a[2] - b[2]; }).forEach(function (b) { oiselet(pen, b[0], b[1], b[2], b[3], b[4]); });
    oiselet(pen, o.x + S * .32, o.y - S * .3, 13, -.35, 1.1); oiselet(pen, o.x + S * .4, o.y - S * .22, 9, -.3, -.5);
  }
  function poisson(pen, x, y, l, cap, ink) {
    var c = Math.cos(cap), s = Math.sin(cap), h = l * .17;
    var T = function (u, v) { return [x + u * c - v * s, y + u * s + v * c]; };
    var corps = chemin(function (t) { var a = t * TAU, u = Math.cos(a) * l * .5, v = Math.sin(a) * h * (1 - .35 * (u / l + .5)); return T(u, v); }, 18);
    var queue = [T(-l * .45, 0), T(-l * .72, -h * 1.2), T(-l * .64, 0), T(-l * .72, h * 1.2)];
    pen.f(polyD(orient(corps), true) + ' ' + polyD(orient(queue), true), ink);
    if (l > 9) pen.gomme(function () { pen.ruban([T(l * .28, -h * .1), T(0, h * .05), T(-l * .3, h * .1)], [.1, l * .025, .1]); pen.dot.apply(pen, T(l * .3, -h * .3).concat([l * .03])); });
  }
  function banc(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1, n: 170 }, o);
    var S = o.S, r = rng(o.seed), F = [];
    for (var i = 0; i < o.n * .7; i++) {
      var a = r() * TAU, rr = S * (.27 + .16 * (r() - .5) + .05 * Math.sin(a * 3)), z = Math.sin(a);
      var px = o.x + Math.cos(a) * rr + (r() - .5) * S * .06, py = o.y + Math.sin(a) * rr * .62 + (r() - .5) * S * .16 + S * .1 * Math.cos(a * 2) * .5;
      F.push([px, py, (6 + 7 * (z + 1) / 2 + 3 * r()) * S / 220, a + Math.PI / 2 + (r() - .5) * .25, z]);
    }
    F.sort(function (p, q) { return p[4] - q[4]; }).forEach(function (f) { var cap = Math.atan2(Math.cos(f[3] - Math.PI / 2) * .5, -Math.sin(f[3] - Math.PI / 2)); poisson(pen, f[0], f[1], f[2], Math.atan2(Math.sin(f[3]) * .5, Math.cos(f[3])), 1); });
  }


  /* ——— Les livres ———
     Une projection cavalière (la profondeur part en haut à droite), un trait tremblé, des ombres en hachures croisées. */
  var MAIN = { amp: .45, bow: .7, over: 1.4, step: 9, passes: [[.85, .95], [.35, .35]] };
  function trace(pen, pts, o) { pen.trait(pts, Object.assign({}, MAIN, o)); }
  function boucle(pen, pts, o) { pen.trait(pts, Object.assign({ closed: true, sharp: true }, MAIN, o)); }
  function ombre(pen, poly, o) { pen.hachures(poly, Object.assign({ angle: .7, gap: 2.1, w: .5, op: .9, croise: false, amp: .25, bow: .3, over: .6 }, o)); }
  function Cav(ox, oy, k, ang) { var c = Math.cos(ang || .6) * (k || .55), s = Math.sin(ang || .6) * (k || .55); return function (x, y, z) { return [ox + x + z * c, oy + y - z * s]; }; }
  function ecritureFine(pen, ligne, n, sd) {
    var r = rng(sd), d = [];
    for (var i = 0; i < n; i++) {
      var f = (i + .5) / n, fin = i === n - 1 ? .55 + .3 * r() : 1, t = 0;
      while (t < fin - .03) { var mot = .04 + .08 * r(), pts = [], ph = r() * 6; for (var q = 0; q <= 1; q += .04) { var p = ligne(f, t + mot * q), a = q * 26 + ph; pts.push([p[0] + Math.cos(a) * .35, p[1] - Math.abs(Math.sin(a)) * .9]); } d.push(polyD(pts)); t += mot + .018 + .01 * r(); }
    }
    pen.s(d.join(' '), .35, .75);
  }
  /* un livre couché : largeur w (le dos, vers la droite), épaisseur h, profondeur d ; vu de face (le dos) et de dessus */
  function livreCouche(pen, P, w, h, d, sd, o) {
    o = o || {}; var r = rng(sd), b = h * .14;
    var A = P(0, 0, 0), B = P(w, 0, 0), C = P(w, h, 0), D = P(0, h, 0), A2 = P(0, 0, d), B2 = P(w, 0, d), C2 = P(w, h, d);
    var bomb = function (p, q, f) { return mixPt(p, q, .5).map(function (v, i) { return v + (i ? 0 : 0); }); };
    /* le dos, bombé : on le gonfle un peu vers l'avant */
    var dos = []; for (var j = 0; j <= 16; j++) { var t = j / 16; dos.push([A[0] - Math.sin(Math.PI * t) * h * .08, A[1] + h * t]); }
    var dosD = dos.map(function (p) { return [p[0] + w, p[1]]; });
    var face = dos.concat(dosD.slice().reverse()), dessus = [A, A2, B2, B], bout = [B, B2, C2, C];
    [dessus, bout, face].forEach(function (q) { pen.reserve(q); });
    /* la tranche des pages (le bout droit) : des lignes fines, entre deux plats */
    for (var k = 1; k < 9; k++) { var f = b / h + (1 - 2 * b / h) * k / 9; trace(pen, [mixPt(B, C, f), mixPt(B2, C2, f)], { seed: sd + k, passes: [[.3, .7]], amp: .15 }); }
    ombre(pen, [mixPt(B, C, .55), mixPt(B2, C2, .55), C2, C], { gap: 1.7, seed: sd + 20 });
    /* le dos : ombré en cylindre, des nerfs, une étiquette */
    var DC = { haut: function () { return 1; }, bas: function () { return 1; }, P: function (t, u) { var p = dos[Math.round((1 - (u + 1) / 2) * 16)]; return [p[0] + w * t, p[1]]; } };
    pen.graver(DC, { n: Math.max(6, Math.round(h / 1.8)), w: 1.15, pas: 1 / 60, tremble: .3, seed: sd + 30, ton: function (t, u) { return .3 + .6 * Math.pow(Math.abs(u), 2) + (u < 0 ? .15 : 0); } });
    [.12, .2, .8, .88].forEach(function (f, i) { var p = dos.map(function (q) { return [q[0] + w * f, q[1]]; }); pen.ruban(p, p.map(function (q, m) { return 1.4 * Math.sin(Math.PI * m / 16) + .2; })); });
    var lx = .36 + .08 * r(), lw = .22, et = [[A[0] + w * lx, A[1] + h * .3], [A[0] + w * (lx + lw), A[1] + h * .3], [A[0] + w * (lx + lw), A[1] + h * .7], [A[0] + w * lx, A[1] + h * .7]];
    pen.reserve(et); boucle(pen, et, { seed: sd + 40, passes: [[.6, .9]] });
    ecritureFine(pen, function (f2, t) { return [et[0][0] + 2 + (et[1][0] - et[0][0] - 4) * t, et[0][1] + 2 + (et[3][1] - et[0][1] - 4) * f2]; }, 1, sd + 41);
    /* le plat du dessus (seulement si on le voit) */
    if (o.dessus) {
      pen.hachures(dessus, { angle: -.15, gap: 2.6, w: .4, op: .6, seed: sd + 50 });
      var m = .12; boucle(pen, [mixPt(mixPt(A, A2, m), mixPt(B, B2, m), m), mixPt(mixPt(A, A2, m), mixPt(B, B2, m), 1 - m), mixPt(mixPt(A, A2, 1 - m), mixPt(B, B2, 1 - m), 1 - m), mixPt(mixPt(A, A2, 1 - m), mixPt(B, B2, 1 - m), m)], { seed: sd + 51, passes: [[.6, .8]] });
    }
    [dessus, bout].forEach(function (q, i) { boucle(pen, q, { seed: sd + 60 + i }); });
    trace(pen, face.slice(0, 17), { seed: sd + 62 }); trace(pen, [face[0], face[33]], { seed: sd + 63 }); trace(pen, [face[16], face[17]], { seed: sd + 64, epaisseur: 1.4 });
  }
  function pileLivres(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 200, seed: 1, n: 5 }, o);
    var S = o.S, r = rng(o.seed), y = o.y + S * .3, L = [];
    for (var i = 0; i < o.n; i++) { var w = S * (.5 + .16 * r()), h = S * (.065 + .04 * r()), d = S * (.36 + .1 * r()); y -= h; L.push([o.x - S * .38 + (r() - .5) * S * .1, y, w, h, d]); }
    /* l'ombre portée au sol */
    trace(pen, [[o.x - S * .48, o.y + S * .3], [o.x + S * .5, o.y + S * .3]], { seed: o.seed + 2, passes: [[.6, .7]] });
    L.forEach(function (b, i) { livreCouche(pen, Cav(b[0], b[1], .5, .55), b[2], b[3], b[4] * .55, o.seed + i * 17, { dessus: i === L.length - 1 }); });
    /* un signet qui dépasse */
    var t = L[2], sx = t[0] + t[2] * .7, sy = t[1] + t[3]; pen.ruban(chemin(function (u) { return [sx + Math.sin(u * 3) * 3, sy + S * .12 * u]; }, 12), chemin(function () { return 0; }, 12).map(function () { return S * .016; }));
  }
  function manuscrit(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, cy = o.y + S * .02, r = rng(o.seed), e = S * .05;
    var page = function (s) {
      var haut = function (t) { return [cx + s * S * .45 * t, cy - S * .15 - S * .08 * Math.sin(Math.PI * Math.min(1, t * 1.35)) + S * .06 * t * t]; };
      var bas = function (t) { return [cx + s * S * .45 * t, cy + S * .14 - S * .035 * Math.sin(Math.PI * Math.min(1, t * 1.35)) + S * .04 * t * t]; };
      /* l'épaisseur des pages, sur le bord extérieur et dessous */
      var ext = [haut(1), bas(1)], plat = [[ext[0][0] + s * e * .5, ext[0][1] + e * .6], [ext[1][0] + s * e * .5, ext[1][1] + e * .9]];
      var bloc = chemin(bas, 30).concat([plat[1]], chemin(function (t) { var p = bas(1 - t); return [p[0] + s * e * .5 * (1 - t), p[1] + e * .9 * (1 - t) + e * .25]; }, 30));
      pen.reserve(bloc);
      for (var k = 1; k < 7; k++) trace(pen, chemin(function (t) { var p = bas(t); return [p[0] + s * e * .5 * t * k / 7, p[1] + e * (.15 + .75 * t) * k / 7 + e * .04 * k]; }, 24), { seed: o.seed + k * 3 + (s > 0 ? 50 : 0), passes: [[.3, .7]], amp: .2 });
      pen.reserve(ext.concat(plat.slice().reverse()));
      for (k = 1; k < 6; k++) trace(pen, [mixPt(ext[0], plat[0], k / 6), mixPt(ext[1], plat[1], k / 6)], { seed: o.seed + 70 + k, passes: [[.3, .7]], amp: .15 });
      boucle(pen, ext.concat(plat.slice().reverse()), { seed: o.seed + 80 + s });
      var poly = chemin(haut, 30).concat(chemin(bas, 30).reverse());
      pen.reserve(poly);
      /* l'ombre du pli, en hachures croisées, qui s'éteint vers le dehors */
      var pli = chemin(function (t) { return haut(t * .14); }, 6).concat(chemin(function (t) { return bas(.14 - t * .14); }, 6));
      ombre(pen, pli, { croise: true, gap: 1.8, angle: s > 0 ? .9 : -.9, seed: o.seed + 90 + s });
      ecritureFine(pen, function (f, t) { return mixPt(haut(.16 + .72 * t), bas(.16 + .72 * t), .1 + .8 * f); }, 16, o.seed + (s > 0 ? 7 : 8));
      trace(pen, chemin(haut, 30), { seed: o.seed + 100 + s }); trace(pen, chemin(bas, 30), { seed: o.seed + 102 + s, passes: [[.6, .8]] });
      return { haut: haut, bas: bas };
    };
    /* l'ombre sous le livre */
    var G = page(-1); page(1);
    trace(pen, [[cx, cy - S * .15], [cx, cy + S * .14]], { seed: o.seed + 4, epaisseur: 1.2 });
    /* une lettrine : un carré d'encre, une volute en réserve */
    var l = mixPt(G.haut(.86), G.bas(.86), .1), q = S * .045;
    pen.f(polyD([[l[0], l[1]], [l[0] + q, l[1] + q * .12], [l[0] + q, l[1] + q * 1.12], [l[0], l[1] + q]], true), 1);
    pen.gomme(function () { var sp = Formes.spirale(l[0] + q * .5, l[1] + q * .6, q * .04, q * .34, 1.7, 0); pen.ruban(sp, sp.map(function (p, i) { return .25 + .7 * i / sp.length; })); });
    /* le signet, fourchu au bout */
    var sg = chemin(function (t) { return [cx + S * .015 + Math.sin(t * 4) * S * .015, cy + S * .14 + S * .2 * t]; }, 20);
    pen.ruban(sg, sg.map(function () { return S * .014; }));
    var fin = sg[20]; pen.f(polyD([[fin[0] - S * .007, fin[1]], [fin[0] + S * .007, fin[1]], [fin[0] + S * .007, fin[1] + S * .02], [fin[0], fin[1] + S * .012], [fin[0] - S * .007, fin[1] + S * .02]], true), 1);
  }
  function etagere(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 240, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), x = o.x - S * .47, base = o.y + S * .18, fin = o.x + S * .47, k = 0;
    var debout = function (x0, w, h, pench, sd) {
      var c = Math.cos(pench), s = Math.sin(pench), T = function (u, v) { return [x0 + u * c + v * s, base - v * c + u * s * 0 + (pench > 0 ? u * Math.sin(pench) * 0 : 0)]; };
      var arrondi = function (t) { return h + Math.sin(Math.PI * t) * w * .12; };
      var poly = chemin(function (t) { return T(w * t, arrondi(t)); }, 12).concat([T(w, 0), T(0, 0)]);
      pen.reserve(poly);
      var Cy = { haut: function () { return 1; }, bas: function () { return 1; }, P: function (t, u) { var uu = (u + 1) / 2; return T(w * uu, arrondi(uu) * t); } };
      pen.graver(Cy, { n: Math.max(5, Math.round(w / 1.5)), w: 1.15, pas: 1 / 60, tremble: .25, seed: sd, ton: function (t, u) { return .2 + .7 * Math.pow(Math.abs(u), 2.2) + (u > 0 ? .15 : 0); } });
      [.07, .11, .82, .86].forEach(function (f, i) { pen.ruban(chemin(function (t) { return T(w * t, arrondi(t) * f + Math.sin(Math.PI * t) * 1.2); }, 8), chemin(function (t) { return 0; }, 8).map(function () { return i % 2 ? .6 : 1.3; })); });
      if (r() < .7) { var t0 = .45 + .12 * r(), et = [T(w * .18, arrondi(.5) * t0), T(w * .82, arrondi(.5) * t0), T(w * .82, arrondi(.5) * (t0 + .14)), T(w * .18, arrondi(.5) * (t0 + .14))]; pen.reserve(et); boucle(pen, et, { seed: sd + 5, passes: [[.5, .9]] }); }
      else pen.noeud(T(w / 2, h * .55)[0], T(w / 2, h * .55)[1], Math.min(w * .2, 2.4), { forme: 'double', w: .6 });
      boucle(pen, poly, { seed: sd + 9 });
    };
    while (x < fin - S * .05) {
      var w = S * (.04 + .04 * r()), h = S * (.2 + .17 * r()), sd = o.seed + 31 * k;
      if (x + w > fin) break;
      if (k === 4) { /* une petite pile couchée */
        for (var j = 0; j < 3; j++) { var hh = S * (.035 + .015 * r()), ww = S * (.13 + .03 * r()); livreCouche(pen, Cav(x, base - hh * (j + 1) - j * .5, .4, .5), ww, hh, S * .06, sd + j, { dessus: j === 2 }); }
        x += S * .17; k++; continue;
      }
      var pench = k === 7 ? -.22 : 0;
      debout(x + (pench ? h * Math.sin(-pench) : 0), w, h, pench, sd);
      x += w + S * .003 + (pench ? h * Math.sin(-pench) * .9 : 0); k++;
    }
    /* la planche, son ombre et ses consoles */
    var P = [[o.x - S * .52, base], [o.x + S * .52, base], [o.x + S * .52, base + S * .035], [o.x - S * .52, base + S * .035]];
    pen.reserve(P);
    for (j = 0; j < 4; j++) trace(pen, chemin(function (t) { return [P[0][0] + S * 1.04 * t, base + S * .007 * (j + 1) + Math.sin(t * 13 + j) * .6]; }, 30), { seed: o.seed + 400 + j, passes: [[.35, .7]], amp: .2 });
    boucle(pen, P, { seed: o.seed + 410 });
    [-.38, .38].forEach(function (f, i) { var bx = o.x + S * f; trace(pen, [[bx, base + S * .035], [bx, base + S * .13]], { seed: o.seed + 420 + i, epaisseur: 1.5 }); trace(pen, [[bx, base + S * .12], [bx + (f < 0 ? 1 : -1) * S * .07, base + S * .036]], { seed: o.seed + 430 + i, epaisseur: 1.3 }); });
  }
  function parchemin(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, top = o.y - S * .34, r = rng(o.seed), W = S * .3, N1 = noise1(o.seed + 2), H = S * .62;
    var gauche = function (t) { return [cx - W + Math.sin(t * 3.2) * S * .01, top + S * .03 + H * t]; };
    var droite = function (t) { return [cx + W + Math.sin(t * 3.2 + 1) * S * .01 + N1(t * 30) * S * .006, top + S * .03 + H * t + S * .02 * t]; };
    /* la feuille, son bas qui se recourbe vers nous */
    var feuille = chemin(gauche, 30).concat(chemin(function (t) { var a = gauche(1), b = droite(1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(Math.PI * t) * S * .015]; }, 20), chemin(droite, 30).reverse());
    pen.reserve(feuille);
    var C = { haut: function () { return 1; }, bas: function () { return 1; }, P: function (t, u) { return mixPt(gauche(t), droite(t), (1 - u) / 2); } };
    pen.graver(C, { n: 18, w: .9, pas: 1 / 70, seed: o.seed + 1, ton: function (t, u) { return .55 * Math.pow(Math.abs(u), 7) + .5 * Math.pow(t, 12) + .25 * Math.pow(1 - t, 14); } });
    ecritureFine(pen, function (f, t) { return mixPt(gauche(.08 + .8 * f), droite(.08 + .8 * f), .1 + .8 * t); }, 18, o.seed + 3);
    trace(pen, chemin(gauche, 30), { seed: o.seed + 4 }); trace(pen, chemin(droite, 30), { seed: o.seed + 5 });
    /* le bas, roulé en volute */
    var b0 = gauche(1), b1 = droite(1), R2 = S * .035;
    var rouleBas = Corps(function (t) { return mixPt([b0[0] - S * .01, b0[1] + R2 * .6], [b1[0] + S * .01, b1[1] + R2 * .6], t); }, function () { return R2; });
    pen.reserve(rouleBas.bordPts(30));
    pen.graver(rouleBas, { n: 9, w: 1.1, pas: 1 / 60, seed: o.seed + 6, ton: function (t, u) { return .15 + .75 * sstep((-u + .1) / .9); } });
    pen.bord(rouleBas, { w: function (t, s) { return s < 0 ? 1.3 : .8; } });
    var sp = Formes.spirale(b1[0] + S * .012, b1[1] + R2 * .6, R2 * .1, R2 * .95, 2.2, 0); pen.ruban(sp, sp.map(function (p, i) { return .3 + .6 * i / sp.length; }));
    /* le haut : un bâton tourné, avec ses pommeaux */
    var bt = top + S * .02, Rb = S * .03;
    var baton = Corps(function (t) { return [cx - W * 1.22 + 2.44 * W * t, bt]; }, function (t) { var e = Math.min(t, 1 - t) / .08; return Rb * (e < 1 ? .6 + .7 * Math.abs(Math.sin(e * Math.PI)) : 1); });
    pen.reserve(baton.bordPts(60));
    pen.graver(baton, { n: 9, w: 1.2, pas: 1 / 90, seed: o.seed + 7, ton: function (t, u) { return .2 + .7 * sstep((-u + .1) / .9); } });
    pen.bord(baton, { n: 90, w: function (t, s) { return s < 0 ? 1.3 : .8; } });
  }
  function grimoire(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), w = S * .5, h = S * .66, d = S * .14, P = Cav(o.x - S * .3, o.y - S * .3, .6, .55), b = S * .012;
    /* debout : le plat avant, la tranche des pages à droite, la tête en haut */
    var F = [P(0, 0, 0), P(w, 0, 0), P(w, h, 0), P(0, h, 0)];
    var tranche = [P(w - b, b, 0), P(w - b, b, d), P(w - b, h - b, d), P(w - b, h - b, 0)], tete = [P(b, b, 0), P(b, b, d), P(w - b, b, d), P(w - b, b, 0)];
    var plat2 = [P(w, 0, d), P(w, h, d), P(w - b, h, d), P(w - b, 0, d)];
    [tranche, tete].forEach(function (q, i) { pen.reserve(q); for (var k = 1; k < 10; k++) trace(pen, i ? [mixPt(q[0], q[3], k / 10), mixPt(q[1], q[2], k / 10)] : [mixPt(q[0], q[1], k / 10), mixPt(q[3], q[2], k / 10)], { seed: o.seed + i * 20 + k, passes: [[.3, .7]], amp: .15 }); boucle(pen, q, { seed: o.seed + 40 + i }); });
    ombre(pen, [mixPt(tranche[0], tranche[3], .6), mixPt(tranche[1], tranche[2], .6), tranche[2], tranche[3]], { gap: 1.6, seed: o.seed + 45 });
    pen.reserve(plat2); boucle(pen, plat2, { seed: o.seed + 46 });
    /* le plat avant : cuir grainé (hachures croisées + pointillé), filets, coins de métal, médaillon */
    pen.reserve(F);
    pen.hachures(F, { angle: .45, gap: 3.4, w: .45, op: .8, seed: o.seed + 50 });
    boucle(pen, F, { seed: o.seed + 52, epaisseur: 1.5 });
    var Q = function (u, v) { return P(w * u, h * v, 0); };
    [[.08, 1.2]].forEach(function (m) { pen.gomme(function () { pen.s(polyD([Q(m[0], m[0] * .75), Q(1 - m[0], m[0] * .75), Q(1 - m[0], 1 - m[0] * .75), Q(m[0], 1 - m[0] * .75)], true), m[1], 1); }); });
    [[0, 0, 1, 1], [1, 0, -1, 1], [1, 1, -1, -1], [0, 1, 1, -1]].forEach(function (c, k) {
      var tri = [Q(c[0], c[1]), Q(c[0] + c[2] * .2, c[1]), Q(c[0], c[1] + c[3] * .15)];
      pen.reserve(tri); boucle(pen, tri, { seed: o.seed + 70 + k });
      var rv = Q(c[0] + c[2] * .055, c[1] + c[3] * .045); pen.noeud(rv[0], rv[1], S * .007, { forme: 'double', w: .5 });
    });
    var m = Q(.5, .48), mr = S * .1;
    pen.reserve(Formes.cercle(m[0], m[1], mr * 1.15));
    pen.cercle(m[0], m[1], mr * 1.15, { style: 'fin', seed: o.seed + 80, epaisseur: 1.1 });
    /* un œil, au centre du médaillon */
    var oh = Formes.bezier([m[0] - mr * .8, m[1]], [m[0] - mr * .3, m[1] - mr * .55], [m[0] + mr * .3, m[1] - mr * .55], [m[0] + mr * .8, m[1]], 20), ob = Formes.bezier([m[0] - mr * .8, m[1]], [m[0] - mr * .3, m[1] + mr * .5], [m[0] + mr * .3, m[1] + mr * .5], [m[0] + mr * .8, m[1]], 20);
    pen.ruban(oh, oh.map(function (p, i) { return 1.6 * Math.sin(Math.PI * i / 20) + .2; })); pen.ruban(ob, ob.map(function (p, i) { return 1 * Math.sin(Math.PI * i / 20) + .2; }));
    pen.tache(m[0], m[1], mr * .26, { gouttes: 0, agitation: .05, seed: o.seed + 82 }); pen.gomme(function () { pen.dot(m[0] - mr * .08, m[1] - mr * .08, mr * .07); });
    /* les fermoirs, qui passent sur la tranche */
    [.28, .72].forEach(function (v, k) {
      var a0 = Q(.84, v - .035), a1 = P(w + b, h * (v - .035), d * .7), a2 = P(w + b, h * (v + .035), d * .7), a3 = Q(.84, v + .035), st = [a0, a1, a2, a3];
      pen.reserve(st); ombre(pen, st, { angle: .2, gap: 1.6, seed: o.seed + 90 + k }); boucle(pen, st, { seed: o.seed + 92 + k });
      var bo = Q(.86, v); pen.noeud(bo[0], bo[1], S * .012, { forme: 'double', w: .7 });
    });
  }

  /* ——— D'après les images 3 et 15 ——— */
  function montagne(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 240, seed: 1 }, o);
    var S = o.S, N2 = perlin(o.seed), r = rng(o.seed + 1), d = [], lignes = [];
    var NZ = 34, NX = 70, base = o.y + S * .3;
    for (var iz = 0; iz < NZ; iz++) {
      var z = iz / (NZ - 1), row = [];
      for (var ix = 0; ix < NX; ix++) {
        var x = ix / (NX - 1) * 2 - 1, pic = Math.exp(-(x * x) / .12 - Math.pow(z - .45, 2) / .1), h = pic * (.7 + .5 * fbm(N2, x * 3, z * 3, 4)) + .12 * Math.max(0, fbm(N2, x * 6 + 9, z * 6, 3));
        var sx = o.x + x * S * (.5 + .1 * z), sy = base - (1 - z) * S * .22 - h * S * .55 + z * S * .02;
        row.push([sx, sy]);
        if (r() < .55 + .4 * h) d.push(circleD(sx + (r() - .5) * 1.2, sy + (r() - .5) * 1.2, .3 + .5 * z * r() + .4 * h * r()));
      }
      lignes.push(polyD(row));
    }
    pen.s(lignes.join(' '), .35, .55);
    pen.f(d.join(' '), 1);
    /* une onde de données dessous, et des repères */
    var onde = chemin(function (t) { return [o.x - S * .5 + S * t, o.y + S * .4 - S * .05 * Math.abs(fbm(N2, t * 8, 3.3, 3)) * 3]; }, 120);
    pen.s(polyD(onde), .6, .9);
    for (var k = 0; k < 40; k++) { var bx = o.x - S * .5 + S * k / 39, bh = S * (.01 + .05 * Math.abs(fbm(N2, k * .3, 7, 2)) * 2); pen.s(handLine(bx, o.y + S * .5, bx, o.y + S * .5 - bh, o.seed + k, { amp: 0, bow: 0, over: 0 }), .6, .9); }
    [[o.x - S * .5, o.y - S * .42], [o.x + S * .5, o.y - S * .42]].forEach(function (p, i) { regle(pen, p[0], p[1], p[0] + (i ? -1 : 1) * S * .1, p[1], o.seed + 60 + i, .5); regle(pen, p[0], p[1], p[0], p[1] + S * .1, o.seed + 70 + i, .5); });
  }
  /* une petite silhouette au crayon gras : une pose parmi quatre (debout, en marche, qui tire un fil, penchée) ; rend la main qui tient */
  function silhouette(pen, x, y, h, sd) {
    var r = rng(hash('silhouette' + sd)), pose = Math.floor(r() * 4), dir = r() < .5 ? -1 : 1, pench = pose === 3 ? .3 * dir : (r() - .5) * .1;
    var T = function (u, v) { return [x + (u + v * Math.sin(pench)) * h * dir, y - v * h * Math.cos(pench)]; }; /* u : de côté, v : en hauteur */
    var hanche = T(0, .47), cou = T(0, .82), tete = T(.01, .91);
    /* les jambes */
    var ecart = pose === 1 ? .19 : .05;
    [[-1, ecart], [1, pose === 1 ? -.13 : -.02]].forEach(function (L, k) {
      var genou = [hanche[0] + (L[1] * .6 + .01 * k) * h * dir, y - h * .24], pied = [x + L[1] * h * dir, y];
      pen.ruban([[hanche[0] + L[0] * h * .03, hanche[1]], genou, pied], [h * .085, h * .06, h * .045]);
      pen.ruban([pied, [pied[0] + h * .06 * dir, pied[1] + h * .005]], [h * .045, h * .03]);
    });
    /* le tronc : épaules plus larges que la taille */
    var tr = [T(-.11, .8), T(.11, .8), T(.075, .6), T(.065, .46), T(-.065, .46), T(-.075, .6)];
    pen.f(curve(orient(tr), true), 1);
    pen.f(curve(orient(Formes.ellipse(tete[0], tete[1], h * .055, h * .07, pench)), true), 1);
    pen.ruban([cou, T(0, .86)], [h * .05, h * .045]);
    /* les bras */
    var main = null;
    [-1, 1].forEach(function (s) {
      var ep = T(s * .1, .78), coude, m;
      if (pose === 2 && s === 1) { coude = T(.26, .73); m = T(.46, .78); main = m; }
      else if (pose === 3 && s === 1) { coude = T(.14, .62); m = T(.2, .5); main = m; }
      else { coude = T(s * .14, .6); m = T(s * .15 + (pose === 1 ? s * .05 : 0), .44); if (!main && s === 1) main = m; }
      pen.ruban([ep, coude, m], [h * .06, h * .048, h * .036]);
    });
    /* le grain du crayon : quelques griffures de papier dans le noir, et l'ombre aux pieds */
    pen.gomme(function () { for (var k = 0; k < 2; k++) { var a = T(-.03 + .05 * k, .76), b = T(.01 + .04 * k, .52); pen.ruban([a, b], [.1, .3]); } });
    for (var k = 0; k < 5; k++) pen.ruban([[x - h * .02 * dir + k * h * .03 * dir, y + h * .02], [x + h * .1 * dir + k * h * .03 * dir, y + h * .005]], [.2, .5]);
    return main;
  }
  function fils(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 240, seed: 1, n: 12 }, o);
    var S = o.S, r = rng(o.seed), P = [];
    for (var i = 0; i < o.n; i++) { var col = i % 3, ligne = Math.floor(i / 3); P.push([o.x + (col - 1) * S * .3 + (r() - .5) * S * .18, o.y - S * .32 + ligne * S * .23 + (r() - .5) * S * .1, S * (.11 + .04 * r())]); }
    /* les mains, d'abord (pour y accrocher les fils), sans dessiner */
    var ghost = new Pen(1), mains = P.map(function (p, k) { return silhouette(ghost, p[0], p[1], p[2], o.seed + 100 + k); });
    /* de longs fils qui serpentent d'une main à l'autre, ou partent ailleurs */
    for (i = 0; i < 34; i++) {
      var a = mains[Math.floor(r() * mains.length)], b = r() < .65 ? mains[Math.floor(r() * mains.length)] : [o.x + (r() - .5) * S * .9, o.y + (r() < .5 ? -1 : 1) * S * (.38 + .08 * r())];
      if (a === b) continue;
      var pts = [a]; for (var k = 1; k < 4; k++) { var m = mixPt(a, b, k / 4); pts.push([Math.max(o.x - S * .48, Math.min(o.x + S * .48, m[0] + (r() - .5) * S * .22)), Math.max(o.y - S * .48, Math.min(o.y + S * .48, m[1] + (r() - .5) * S * .16))]); } pts.push(b);
      var L = crSample(pts, 2), w = r() < .3 ? .35 : .55;
      pen.s(polyD(L), w, .8, r() < .18 ? '.5 2.2' : 'none');
    }
    P.forEach(function (p, k) { silhouette(pen, p[0], p[1], p[2], o.seed + 100 + k); });
  }


  /* ——— Les instruments ——— */
  /* un anneau en 3D, projeté : normale donnée par deux angles ; renvoie les points avec leur profondeur */
  function anneau3d(cx, cy, R, rx, rz, tilt, n) {
    var out = [], cA = Math.cos(rx), sA = Math.sin(rx), cZ = Math.cos(rz), sZ = Math.sin(rz), cT = Math.cos(tilt), sT = Math.sin(tilt);
    for (var i = 0; i <= (n || 120); i++) {
      var a = i / (n || 120) * TAU, x = Math.cos(a) * R, y = Math.sin(a) * R, z = 0;
      var y1 = y * cA - z * sA, z1 = y * sA + z * cA; var x2 = x * cZ - y1 * sZ, y2 = x * sZ + y1 * cZ;
      var y3 = y2 * cT - z1 * sT, z3 = y2 * sT + z1 * cT;
      out.push([cx + x2, cy + y3, z3 / R]);
    }
    return out;
  }
  function anneauGrave(pen, P, w, cote) {
    var front = [], back = [];
    var flush = function (arr, devant) { if (arr.length > 1) { pen.ruban(arr.map(function (p) { return [p[0], p[1]]; }), arr.map(function (p) { return w * (devant ? 1 : .45) * (.6 + .4 * Math.abs(p[2])); })); } };
    var cur = [], dev = P[0][2] * (cote || 1) > 0;
    P.forEach(function (p) { var d = p[2] * (cote || 1) > 0; if (d !== dev) { flush(cur, dev); cur = [cur[cur.length - 1] || p]; dev = d; } cur.push(p); });
    flush(cur, dev);
  }
  function pied(pen, cx, y0, y1, l, sd) {
    var C = Corps(function (t) { return [cx, y0 + (y1 - y0) * t]; }, profil([[0, l * .12], [.15, l * .2], [.3, l * .1], [.55, l * .14], [.75, l * .1], [.88, l * .35], [1, l * .5]]));
    pen.reserve(C.bordPts(60));
    pen.graver(C, { n: 9, w: 1.1, pas: 1 / 60, seed: sd, ton: function (t, u) { return .2 + .7 * sstep((u + .1) / .9); } });
    pen.bord(C, { w: function (t, s) { return s > 0 ? 1.2 : .7; } });
  }
  function armillaire(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, cy = o.y - S * .1, R = S * .3, tilt = -.3, l = S * .028;
    /* le pied tourné, sur son socle */
    balustre(pen, cx, cy + R * .95, o.y + S * .4, S * .12, o.seed + 1, [[0, S * .02], [.12, S * .03], [.25, S * .018], [.45, S * .04], [.62, S * .02], [.78, S * .028], [.88, S * .06], [.94, S * .1], [1, S * .12]]);
    var so = [[cx - S * .2, o.y + S * .4], [cx + S * .2, o.y + S * .4], [cx + S * .2, o.y + S * .44], [cx - S * .2, o.y + S * .44]];
    pen.reserve(so); pen.hachures(so, { angle: 0, gap: 1.5, w: .6, seed: o.seed + 2 }); trace(pen, so.concat([so[0]]), { seed: o.seed + 3 });
    var A = [[Math.PI / 2, 0, 1, true], [Math.PI / 2 + .41, 0, .97, true], [0, 0, 1.06, true], [0, Math.PI / 2, .95, false], [Math.PI / 2, 0, .55, false], [Math.PI / 2, 0, -.55, false]];
    var anneaux = [[Math.PI / 2, 0, R * 1.08, l * 1.3, true], [Math.PI / 2 - .41, 0, R, l, true], [0, 0, R * 1.04, l, true], [0, Math.PI / 2, R * .97, l * .8, false], [Math.PI / 2 - .9, 0, R * .8, l * .6, false], [Math.PI / 2 + .9, 0, R * .8, l * .6, false]];
    anneaux.forEach(function (a, i) { bandeAnneau(pen, cx, cy, a[2], a[3], a[0], a[1], tilt, false, { seed: o.seed + 10 * i }); });
    /* l'axe du monde et la Terre */
    var ax0 = [cx - Math.sin(.41) * R * 1.25, cy - Math.cos(.41) * R * 1.25], ax1 = [cx + Math.sin(.41) * R * 1.1, cy + Math.cos(.41) * R * 1.1];
    pen.ruban([ax0, ax1], [1.6, 1.6]);
    sphere(pen, cx, cy, R * .2, { lignes: 'paralleles', seed: o.seed + 4, n: 14, w: 1.2 });
    anneaux.forEach(function (a, i) { bandeAnneau(pen, cx, cy, a[2], a[3], a[0], a[1], tilt, true, { graduee: a[4], seed: o.seed + 10 * i }); });
    pen.noeud(ax0[0], ax0[1], 3, { forme: 'double', w: .8 });
  }
  function astrolabe(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, cy = o.y + S * .06, R = S * .36, r = rng(o.seed);
    /* le trône et l'anneau de suspension */
    var tr = [[cx - R * .25, cy - R * .92], [cx - R * .14, cy - R * 1.18], [cx, cy - R * 1.24], [cx + R * .14, cy - R * 1.18], [cx + R * .25, cy - R * .92]];
    pen.reserve(tr.concat([[cx, cy - R * .8]])); ombre(pen, tr.concat([[cx, cy - R * .8]]), { gap: 1.6, angle: .6, seed: o.seed + 1 }); trace(pen, tr, { seed: o.seed + 2 });
    pen.s(handCircle(cx, cy - R * 1.36, R * .12, o.seed + 3, .3, 1.02), 1.6, 1);
    /* la mère : un disque gravé, son limbe gradué */
    pen.reserve(Formes.cercle(cx, cy, R));
    var D = Corps(function (t) { return [cx - R + 2 * R * t, cy]; }, function () { return R; });
    pen.graver(D, { n: 40, w: .7, pas: 1 / 90, seed: o.seed + 4, ton: function (t, u) { var x = 2 * t - 1, y = -u; var d = Math.hypot(x, y); return d > .96 ? 0 : d > .8 ? .2 : .15 + .25 * sstep((x + y + .4) / 1.2); } });
    [1, .96, .8, .78].forEach(function (f, i) { pen.cercle(cx, cy, R * f, { style: 'fin', seed: o.seed + 10 + i, epaisseur: i ? .6 : 1.6 }); });
    for (var k = 0; k < 120; k++) { var a = k / 120 * TAU, l = k % 10 === 0 ? .14 : k % 5 === 0 ? .1 : .05; pen.ruban([[cx + Math.cos(a) * R * .96, cy + Math.sin(a) * R * .96], [cx + Math.cos(a) * R * (.96 - l * .8), cy + Math.sin(a) * R * (.96 - l * .8)]], [.5, .3]); }
    /* le tympan : des almucantars, cercles décentrés */
    for (k = 0; k < 7; k++) { var rr = R * (.15 + k * .09), dy = -R * (.25 - k * .02); pen.s(curve(Formes.cercle(cx, cy + dy, rr, 0), true), .4, .7, k % 2 ? '1.5 2' : 'none'); }
    /* l'araignée : l'écliptique décentré et des pointes d'étoiles */
    pen.s(curve(Formes.cercle(cx + R * .12, cy - R * .1, R * .52, 0), true), 1.3, 1);
    pen.s(curve(Formes.cercle(cx + R * .12, cy - R * .1, R * .46, 0), true), .5, 1);
    for (k = 0; k < 11; k++) { var b = r() * TAU, d1 = R * (.3 + .4 * r()), p = [cx + Math.cos(b) * d1, cy + Math.sin(b) * d1], q = [cx + Math.cos(b) * (d1 - R * .1), cy + Math.sin(b) * (d1 - R * .1)]; var mq = mixPt(q, p, .5), cb = R * .04; pen.plume([q, [mq[0] - Math.sin(b) * cb, mq[1] + Math.cos(b) * cb], p], { w: 4.2, taper: [.3, .85], tip: .05, seed: o.seed + 30 + k }); pen.noeud(p[0], p[1], 1.6, { forme: 'double', w: .5 }); }
    /* l'alidade, en travers */
    var A0 = [cx - R * .95, cy + R * .3], A1 = [cx + R * .95, cy - R * .3], dir = [A1[0] - A0[0], A1[1] - A0[1]], L = Math.hypot(dir[0], dir[1]), nx = -dir[1] / L, ny = dir[0] / L, e = R * .04;
    var bar = [[A0[0] + nx * e, A0[1] + ny * e], [A1[0] + nx * e, A1[1] + ny * e], [A1[0] - nx * e, A1[1] - ny * e], [A0[0] - nx * e, A0[1] - ny * e]];
    pen.reserve(bar); ombre(pen, bar, { gap: 1.4, angle: Math.atan2(dir[1], dir[0]) + .9, seed: o.seed + 50 }); trace(pen, bar.concat([bar[0]]), { seed: o.seed + 51 });
    pen.noeud(cx, cy, R * .05, { forme: 'double', w: .9 });
  }
  function sablier(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, r = rng(o.seed), Rp = S * .27, q = .3, ep = S * .045, top = o.y - S * .38, bot = o.y + S * .34;
    var plateau = function (y, dessus) {
      var E = Formes.ellipse(cx, y, Rp, Rp * q, 0, 0, 60), cote = chemin(function (t) { var a = Math.PI * t; return [cx + Math.cos(a) * Rp, y + Math.sin(a) * Rp * q]; }, 30);
      var flanc = cote.concat(cote.slice().reverse().map(function (p) { return [p[0], p[1] + ep]; }));
      pen.reserve(flanc); pen.reserve(E);
      var Fl = { haut: function () { return 1; }, bas: function () { return 1; }, P: function (t, u) { var a = Math.PI * t, p = [cx + Math.cos(a) * Rp, y + Math.sin(a) * Rp * q]; return [p[0], p[1] + ep * (1 - u) / 2]; } };
      pen.graver(Fl, { n: 6, w: 1.2, pas: 1 / 80, seed: o.seed + y, ton: function (t, u) { return .35 + .5 * Math.pow(Math.abs(2 * t - 1), 1.5) + .2 * (1 - t); } });
      if (dessus) pen.hachures(E, { angle: .15, gap: 2.4, w: .45, op: .7, seed: o.seed + 9 });
      pen.s(curve(E, true), 1, 1); pen.ruban(cote.map(function (p) { return [p[0], p[1] + ep]; }), cote.map(function () { return 1.2; }));
      [-1, 1].forEach(function (s) { pen.ruban([[cx + s * Rp, y], [cx + s * Rp, y + ep]], [1, 1]); });
    };
    var cols = [[Math.PI * 1.5, false], [Math.PI * .8, true], [Math.PI * .2, true]];
    var colX = function (a) { return [cx + Math.cos(a) * Rp * .82, Math.sin(a) * Rp * q * .82]; };
    plateau(bot, true);
    /* la colonne du fond, puis le verre, puis les colonnes de devant */
    var cb = colX(cols[0][0]); balustre(pen, cb[0], top + ep + cb[1], bot + cb[1], S * .038, o.seed + 20);
    var h0 = top + ep + S * .015, h1 = bot - S * .012, Wd = S * .17;
    var verre = function (t) { var u = 2 * t - 1; return Wd * (.1 + .9 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.abs(u)) * .5 + .03), .8)) * (Math.abs(u) > .92 ? 1 - (Math.abs(u) - .92) * 5 : 1); };
    var G = Corps(function (t) { return [cx, h0 + (h1 - h0) * t]; }, verre);
    pen.reserve(G.bordPts(100));
    /* le sable : un reste en haut (surface creusée), le filet, le tas en bas */
    var d = [], mid = (h0 + h1) / 2;
    for (var k = 0; k < 4200; k++) {
      var y = h0 + (h1 - h0) * r(), t = (y - h0) / (h1 - h0), w = verre(t), x = cx + (r() * 2 - 1) * w * .95, ax = Math.abs(x - cx) / Wd;
      var haut = t > .3 + .06 * (1 - ax * ax) && t < .49, tas = t > .62 + .3 * ax * ax - .02;
      if ((haut || tas) && r() < .85) d.push(circleD(x, y, .3 + .35 * r()));
    }
    pen.f(d.join(' '), 1);
    pen.ruban([[cx, mid - S * .02], [cx, h1 - S * .2]], [.5, .7]);
    pen.graver(G, { n: 14, w: .8, pas: 1 / 90, seed: o.seed + 3, ton: function (t, u) { return .55 * Math.pow(Math.max(0, u), 5); } });
    pen.gomme(function () { [-.6, -.48].forEach(function (u2, i) { pen.ruban(chemin(function (t) { return G.P(.1 + .3 * t + (i ? .5 : 0), u2); }, 12), chemin(function () { return 1; }, 12).map(function (v, j) { return 1.4 * Math.sin(Math.PI * j / 12); })); }); });
    pen.bord(G, { n: 120, w: function (t, s) { return s > 0 ? 1.1 : .7; } });
    cols.slice(1).forEach(function (c, i) { var p = colX(c[0]); balustre(pen, p[0], top + ep + p[1], bot + p[1], S * .045, o.seed + 30 + i); });
    plateau(top, true);
  }
  function lanterne(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, r = rng(o.seed), P = Cav(0, 0, .5, .5), W = S * .26, D = S * .2;
    var Q = function (x, y, z) { var p = P(x - W / 2, y, z - D / 2); return [cx + p[0], o.y + p[1]]; };
    var y0 = -S * .16, y1 = S * .26;
    /* la flamme, sa lueur, la bougie (vues à travers la vitre) */
    var f = Q(W / 2, y1 - S * .21, D / 2);
    for (var k = 0; k < 48; k++) { var a = k / 48 * TAU, l0 = S * .045, l1 = S * (.08 + .05 * r()); pen.ruban([[f[0] + Math.cos(a) * l0, f[1] + Math.sin(a) * l0], [f[0] + Math.cos(a) * l1, f[1] + Math.sin(a) * l1]], [.45, .05]); }
    var fl = [[f[0], f[1] - S * .065], [f[0] + S * .02, f[1] - S * .012], [f[0], f[1] + S * .014], [f[0] - S * .02, f[1] - S * .012]];
    pen.s(curve(fl, true), 1.1, 1); pen.f(curve(Formes.ellipse(f[0], f[1] - S * .004, S * .006, S * .016, 0), true), 1);
    var bx = Q(W * .41, y1 - S * .19, D / 2), bw = W * .18, bh = S * .17;
    var bougie = Corps(function (t) { return [bx[0] + bw / 2, bx[1] + bh * t]; }, function () { return bw / 2; });
    pen.reserve(bougie.bordPts(20)); pen.graver(bougie, { n: 6, w: 1, pas: 1 / 30, seed: o.seed + 1, ton: function (t, u) { return .15 + .7 * sstep((u + .1) / .9); } }); pen.bord(bougie, { w: function () { return .8; } });
    pen.coulure(bx[0] + bw * .2, bx[1] + 1, S * .05, { w: 1.6, goutte: true, seed: o.seed + 2 });
    /* la face de côté, dans l'ombre ; les vitres en losanges plombés devant */
    var cote2 = [Q(W, y0, 0), Q(W, y0, D), Q(W, y1, D), Q(W, y1, 0)];
    pen.hachures(cote2, { angle: 1.25, gap: 2.2, w: .45, seed: o.seed + 3 });
    var fr = function (u, v) { return Q(W * u, y0 + (y1 - y0) * v, 0); };
    for (k = 1; k < 8; k++) { var c1 = -1 + k * .25, c2 = k * .25;
      trace(pen, [fr(Math.max(c1, 0), Math.max(-c1, 0)), fr(Math.min(1, 1 + c1), Math.min(1, 1 - c1))], { seed: o.seed + 10 + k, passes: [[.45, .85]], amp: .1 });
      trace(pen, [fr(Math.max(0, c2 - 1), Math.min(1, c2)), fr(Math.min(1, c2), Math.max(0, c2 - 1))], { seed: o.seed + 30 + k, passes: [[.45, .85]], amp: .1 }); }
    /* les montants, gravés */
    [[0, 0], [W, 0], [W, D]].forEach(function (c, i) { var a = Q(c[0], y0, c[1]), b = Q(c[0], y1, c[1]); var M = Corps(function (t) { return mixPt(a, b, t); }, function () { return S * .012; }); pen.reserve(M.bordPts(10)); pen.graver(M, { n: 3, w: 1, pas: 1 / 30, seed: o.seed + 60 + i, ton: function (t, u) { return .3 + .6 * sstep(u); } }); pen.bord(M, { w: function () { return .8; } }); for (var j = 1; j < 6; j++) { var rv = mixPt(a, b, j / 6); pen.noeud(rv[0], rv[1], 1, { forme: 'plein' }); } });
    /* le chapeau : une coupole ajourée, l'anneau */
    var haut = [Q(0, y0, 0), Q(W, y0, 0), Q(W, y0, D), Q(0, y0, D)], c0 = Q(W / 2, y0, D / 2), Rh = S * .17;
    var dome = chemin(function (t) { var a = Math.PI + t * Math.PI; return [c0[0] + Math.cos(a) * Rh, c0[1] - S * .02 + Math.sin(a) * S * .14]; }, 40);
    pen.reserve(dome.concat([[c0[0] + Rh, c0[1]], [c0[0] - Rh, c0[1]]]));
    var Dm = Corps(function (t) { return [c0[0], c0[1] - S * .16 + S * .14 * t]; }, function (t) { return Rh * Math.sqrt(Math.max(0, 1 - Math.pow(1 - t, 2))); });
    pen.graver(Dm, { n: 18, w: 1.1, pas: 1 / 50, seed: o.seed + 70, ton: function (t, u) { return .25 + .6 * sstep((u + .2) / .8); } });
    for (k = 0; k < 7; k++) { var hp = Dm.P(.55, -.75 + k * .25); pen.fs(handCircle(hp[0], hp[1], S * .008, o.seed + 80 + k, .1, 1.03), 'paper', .7); }
    trace(pen, dome, { seed: o.seed + 71, epaisseur: 1.2 });
    var bord2 = Formes.ellipse(c0[0], c0[1], Rh * 1.05, S * .03, 0, 0, 40); pen.reserve(bord2); pen.hachures(bord2, { angle: 0, gap: 1.4, w: .5, seed: o.seed + 72 }); pen.s(curve(bord2, true), 1.1, 1);
    var an = [c0[0], c0[1] - S * .2]; pen.ruban(chemin(function (t) { var a = Math.PI + t * Math.PI * 2; return [an[0] + Math.cos(a) * S * .045, an[1] - S * .01 + Math.sin(a) * S * .035]; }, 40), chemin(function () { return 0; }, 40).map(function () { return S * .012; }));
    /* le socle */
    var so = [Q(-S * .015, y1, -S * .015), Q(W + S * .015, y1, -S * .015), Q(W + S * .015, y1 + S * .04, -S * .015), Q(-S * .015, y1 + S * .04, -S * .015)];
    pen.reserve(so); pen.hachures(so, { angle: 0, gap: 1.5, w: .55, seed: o.seed + 90 }); trace(pen, so.concat([so[0]]), { seed: o.seed + 91, epaisseur: 1.2 });
    [0, 1].forEach(function (i) { var pd = Q(i ? W : 0, y1 + S * .04, -S * .015); pen.f(curve(Formes.ellipse(pd[0], pd[1] + S * .012, S * .018, S * .012, 0), true), 1); });
  }
  function longueVue(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, ang = -.38, c = Math.cos(ang), s = Math.sin(ang), piv = [o.x, o.y - S * .02];
    /* le trépied : trois jambes tournées, des pieds de griffe */
    [[-.3, .44, 0], [.28, .44, 1], [.04, .38, 2]].forEach(function (p) {
      var b = [o.x + p[0] * S, o.y + p[1] * S], L = Corps(function (t) { return mixPt([piv[0], piv[1] + S * .1], b, t); }, function (t) { return S * (.016 - .008 * t) * (1 + .4 * Math.exp(-Math.pow((t - .12) / .05, 2))); });
      pen.reserve(L.bordPts(30)); pen.graver(L, { n: 4, w: 1.1, pas: 1 / 40, seed: o.seed + p[2], ton: function (t, u) { return .3 + .6 * sstep((u + .1) / .9); } }); pen.bord(L, { w: function (t, sd) { return sd > 0 ? 1.1 : .7; } });
    });
    var col = Corps(function (t) { return [piv[0], piv[1] + S * .015 + S * .1 * t]; }, function (t) { return S * (.018 + .01 * Math.abs(Math.sin(t * 9))); });
    pen.reserve(col.bordPts(30)); pen.graver(col, { n: 5, w: 1, pas: 1 / 40, seed: o.seed + 4, ton: function (t, u) { return .3 + .6 * sstep(u); } }); pen.bord(col, { w: function () { return .9; } });
    /* l'arc de hauteur, gradué */
    var arc = Formes.arc(piv[0], piv[1], S * .09, Math.PI * .95, Math.PI * 1.45, 30); pen.ruban(arc, arc.map(function () { return 1.2; }));
    for (var k = 0; k <= 10; k++) { var a = Math.PI * (.95 + .5 * k / 10); pen.ruban([[piv[0] + Math.cos(a) * S * .09, piv[1] + Math.sin(a) * S * .09], [piv[0] + Math.cos(a) * S * (.09 - (k % 5 ? .012 : .022)), piv[1] + Math.sin(a) * S * (.09 - (k % 5 ? .012 : .022))]], [.5, .3]); }
    /* le tube : laiton gravé, une bande de lumière, des bagues perlées */
    var seg = [[-.44, -.22, .038], [-.22, .02, .05], [.02, .44, .066]];
    seg.forEach(function (g, i) {
      var C = Corps(function (t) { var u = (g[0] + (g[1] - g[0]) * t) * S; return [piv[0] + u * c, piv[1] + u * s - S * .03]; }, function (t) { return S * g[2] * (1 + .05 * t); });
      pen.reserve(C.bordPts(40));
      pen.graver(C, { n: 16, w: 1.4, pas: 1 / 60, tremble: .15, seed: o.seed + 10 + i, ton: function (t, u) { return .12 + .85 * sstep((-u + .1) / .9) - .55 * Math.exp(-Math.pow((u - .42) / .12, 2)); } });
      pen.bord(C, { w: function (t, sd) { return sd < 0 ? 1.5 : .8; } });
      [.015, .985].forEach(function (t, j) {
        var B = Corps(function (v) { return C.P(t + (j ? -1 : 1) * .02 * v, 0); }, function () { return S * g[2] * 1.18; });
        var a2 = C.P(t, 1.18), b2 = C.P(t, -1.18), a3 = C.P(t + (j ? -.03 : .03), 1.18), b3 = C.P(t + (j ? -.03 : .03), -1.18);
        pen.reserve([a2, b2, b3, a3]); pen.hachures([a2, b2, b3, a3], { angle: ang + Math.PI / 2, gap: 1.2, w: .5, seed: o.seed + 20 + i * 2 + j }); trace(pen, [a2, b2, b3, a3, a2], { seed: o.seed + 30 + i * 2 + j, passes: [[.8, 1]] });
        for (var q = 0; q < 7; q++) { var pq = mixPt(a2, b2, (q + .5) / 7); pen.noeud(pq[0], pq[1], .9, { forme: 'creux', w: .4 }); }
      });
    });
    /* l'objectif (avec un reflet) et l'oculaire */
    var obj = [piv[0] + .44 * S * c, piv[1] + .44 * S * s - S * .03], E = Formes.ellipse(obj[0], obj[1], S * .028, S * .078, ang);
    pen.reserve(E); pen.s(curve(E, true), 1.4, 1);
    var E2 = Formes.ellipse(obj[0] + 1, obj[1], S * .018, S * .055, ang); pen.hachures(E2, { angle: .6, gap: 1.3, w: .45, seed: o.seed + 40 }); pen.s(curve(E2, true), .6, 1);
    pen.gomme(function () { pen.ruban(Formes.arc(obj[0], obj[1], S * .035, -2.4, -1.6, 8).map(function (p) { return [obj[0] + (p[0] - obj[0]) * .5, p[1]]; }), [1, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 1]); });
    var ocu = [piv[0] - .44 * S * c, piv[1] - .44 * S * s - S * .03], Oc = Corps(function (t) { return [ocu[0] - S * .05 * c * t, ocu[1] - S * .05 * s * t]; }, function (t) { return S * (.03 - .008 * t); });
    pen.reserve(Oc.bordPts(20)); pen.hachures(Oc.bordPts(20), { angle: ang + 1.2, gap: 1.3, w: .5, seed: o.seed + 41 }); pen.bord(Oc, { w: function () { return 1; } });
    pen.noeud(piv[0], piv[1], S * .016, { forme: 'double', w: 1 });
  }
  function cle(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, ang = -.75, c = Math.cos(ang), s = Math.sin(ang), T = function (u, v) { return [o.x + (u * c - v * s) * S, o.y + (u * s + v * c) * S]; };
    /* l'anneau, et son trèfle ajouré */
    var ctr = T(-.33, 0), RA = .085 * S;
    var A = Corps(function (t) { var a = t * TAU; return [ctr[0] + Math.cos(a) * RA, ctr[1] + Math.sin(a) * RA]; }, function () { return S * .02; });
    pen.reserve(A.bordPts(80)); pen.graver(A, { n: 5, w: 1.1, pas: 1 / 120, seed: o.seed + 1, ton: function (t, u) { return .25 + .65 * sstep((Math.cos(t * TAU - .8) + 1) / 2 - .2); } }); pen.bord(A, { n: 120, w: function () { return .9; } });
    for (var k = 0; k < 3; k++) { var a = ang + Math.PI + (k - 1) * 2.1, p = [ctr[0] + Math.cos(a) * RA * .38, ctr[1] + Math.sin(a) * RA * .38]; pen.s(handCircle(p[0], p[1], RA * .32, o.seed + 10 + k, .2, 1.03), 1.1, 1); }
    pen.noeud(ctr[0], ctr[1], RA * .1, { forme: 'plein' });
    /* la tige, ses bagues, le panneton */
    var tige = Corps(function (t) { return T(-.245 + .595 * t, 0); }, function (t) { return S * (.02 + .012 * Math.exp(-Math.pow((t - .06) / .03, 2)) + .01 * Math.exp(-Math.pow((t - .14) / .02, 2))); });
    pen.reserve(tige.bordPts(60)); pen.graver(tige, { n: 6, w: 1.2, pas: 1 / 80, seed: o.seed + 5, ton: function (t, u) { return .25 + .65 * sstep((-u + .1) / .9); } }); pen.bord(tige, { n: 90, w: function (t, sd) { return sd < 0 ? 1.3 : .8; } });
    var pan = [T(.2, .02), T(.33, .02), T(.33, .12), T(.3, .12), T(.3, .08), T(.27, .08), T(.27, .13), T(.24, .13), T(.24, .08), T(.2, .08)];
    pen.reserve(pan); ombre(pen, pan, { croise: true, gap: 1.3, seed: o.seed + 6 }); trace(pen, pan.concat([pan[0]]), { seed: o.seed + 7 });
    pen.noeud(T(.35, 0)[0], T(.35, 0)[1], S * .012, { forme: 'plein' });
  }

  /* ——— Le ciel ——— */
  function luneStipple(pen, cx, cy, R, phase, sd) {
    /* phase de 0 (nouvelle) à 1 (pleine) puis 2 ; la partie éclairée reste papier, l'ombre est pointillée */
    var r = rng(sd), d = [], gap = Math.max(1.1, R * .07), k = Math.cos(phase * Math.PI), droite = phase < 1;
    for (var y = -R; y <= R; y += gap) for (var x = -R; x <= R; x += gap) {
      var px = x + (r() - .5) * gap, py = y + (r() - .5) * gap; if (px * px + py * py > R * R) continue;
      var w = Math.sqrt(R * R - py * py), term = k * w, eclaire = droite ? px > term : px < -term;
      var dens = eclaire ? .04 : .85; if (r() < dens) d.push(circleD(cx + px, cy + py, gap * (.25 + .2 * r())));
    }
    pen.f(d.join(' '), 1); pen.s(curve(Formes.cercle(cx, cy, R), true), .5, .9);
  }
  function phases(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1, n: 8 }, o);
    var S = o.S, R = S * .055;
    pen.s(curve(Formes.arc(o.x, o.y + S * .2, S * .42, Math.PI * 1.08, Math.PI * 1.92, 60)), .5, .7, '1.5 3');
    for (var i = 0; i < o.n; i++) { var a = Math.PI * (1.1 + .8 * i / (o.n - 1)), p = [o.x + Math.cos(a) * S * .42, o.y + S * .2 + Math.sin(a) * S * .42]; luneStipple(pen, p[0], p[1], R, (i + .5) / o.n * 2, o.seed + i); }
    luneStipple(pen, o.x, o.y + S * .12, S * .13, .72, o.seed + 40);
    regle(pen, o.x - S * .2, o.y + S * .32, o.x + S * .2, o.y + S * .32, o.seed + 41, .5);
    carreau(pen, o.x, o.y + S * .32, 3.4);
  }
  function eclipse(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, R = S * .17, r = rng(o.seed), N1 = noise1(o.seed);
    /* la couronne : des filets qui partent du bord, plus longs aux pôles et à l'équateur */
    for (var k = 0; k < 260; k++) {
      var a = r() * TAU, lon = R * (.15 + .9 * Math.pow(r(), 2) * (.6 + .5 * Math.abs(Math.cos(2 * a)) + .3 * N1(a * 3))), pts = [];
      for (var j = 0; j <= 12; j++) { var t = j / 12, d = R * 1.04 + lon * t, b = a + .08 * t * Math.sin(a * 3); pts.push([o.x + Math.cos(b) * d, o.y + Math.sin(b) * d]); }
      pen.ruban(pts, pts.map(function (p, i) { return .7 * (1 - i / 12) + .05; }));
    }
    pen.dot(o.x, o.y, R, 1);
    pen.gomme(function () { pen.s(curve(Formes.cercle(o.x, o.y, R * 1.025), true), .8, 1); });
    /* le diamant : la dernière perle de soleil */
    var dm = [o.x + Math.cos(-.75) * R * 1.03, o.y + Math.sin(-.75) * R * 1.03];
    pen.gomme(function () { pen.dot(dm[0], dm[1], R * .07); });
    for (k = 0; k < 4; k++) { var b = k * Math.PI / 2 + .2; pen.ruban([[dm[0] + Math.cos(b) * R * .1, dm[1] + Math.sin(b) * R * .1], [dm[0] + Math.cos(b) * R * .35, dm[1] + Math.sin(b) * R * .35]], [.8, .05]); }
    etoiles(pen, o.x - S * .48, o.y - S * .48, S * .96, S * .96, 40, o.seed + 5);
  }

  /* ——— La mer ——— */
  function vague(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), N1 = noise1(o.seed + 3), mer = .2;
    var X = function (p) { return [o.x + p[0] * S, o.y + p[1] * S]; };
    var regul = function (K, n) { var P = crSample(K.map(X), .5), L = [0]; for (var i = 1; i < P.length; i++) L.push(L[i - 1] + dist(P[i - 1], P[i])); var out = [], j = 1; for (var k = 0; k <= n; k++) { var s = L[L.length - 1] * k / n; while (j < L.length - 1 && L[j] < s) j++; var t = (s - L[j - 1]) / ((L[j] - L[j - 1]) || 1); out.push(mixPt(P[j - 1], P[j], t)); } return out; };
    var M = 160;
    var Dos = regul([[-.5, mer], [-.32, mer - .05], [-.14, mer - .15], [.0, -.12], [.08, -.25], [.18, -.31], [.27, -.28], [.32, -.19], [.31, -.1], [.27, -.05]], M);
    var Face = regul([[.48, mer], [.36, mer - .03], [.25, .1], [.18, .01], [.15, -.08], [.17, -.15], [.21, -.18], [.25, -.16], [.27, -.11], [.27, -.05]], M);
    /* la mer derrière la vague */
    for (var k = 0; k < 6; k++) { var yy = mer - .1 + k * .02, P0 = chemin(function (t) { return X([-.5 + .4 * t, yy + Math.sin(t * 16 + k) * .004]); }, 30); pen.ruban(P0, P0.map(function (p, i) { return .4 + .4 * Math.abs(Math.sin(i * .4 + k)); })); }
    pen.reserve(Dos.concat(Face.slice().reverse()));
    /* les tailles, de la face (v = 0) au dos (v = 1) */
    var N = 30;
    for (var i = 1; i < N; i++) {
      var v = i / N, pts = [], ws = [];
      for (var j = 0; j <= M; j++) {
        var t = j / M, p = mixPt(Face[j], Dos[j], v);
        pts.push([p[0] + N1(i * 2.3 + t * 5) * .6, p[1]]);
        var ombreFace = Math.exp(-v * 5) * sstep((t - .1) / .4), levre = sstep((t - .72) / .2) * (1 - v * .6), clair = Math.exp(-Math.pow((v - .55) / .18, 2)) * sstep((t - .2) / .3) * (1 - sstep((t - .85) / .1));
        ws.push(Math.max(0, (.55 + 1.3 * ombreFace + .8 * levre - .5 * clair) * (1 - sstep((t - .96) / .04))));
      }
      pen.ruban(pts, ws);
    }
    pen.ruban(Dos, Dos.map(function (p, i) { return .8 + .6 * (i / M); })); pen.ruban(Face, Face.map(function (p, i) { return 1.2 + .6 * Math.sin(Math.PI * i / M); }));
    /* le creux du rouleau, sous la lèvre */
    var creux = Face.slice(Math.round(M * .5));
    pen.hachures(creux, { angle: .9, gap: 1.3, w: .55, croise: true, seed: o.seed + 1 });
    /* l'écume : des griffes sur la crête et la lèvre, de l'embrun au-dessus */
    for (k = 0; k < 20; k++) {
      var t2 = .5 + .45 * k / 19, a = Dos[Math.round(t2 * M)], b = Dos[Math.min(M, Math.round(t2 * M) + 2)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, L = S * (.02 + .025 * r());
      var g = crSample([a, [a[0] + nx * L * .8 + dx / l * L * .15, a[1] + ny * L * .8 + dy / l * L * .15], [a[0] + nx * L * .6 + dx / l * L * .75, a[1] + ny * L * .6 + dy / l * L * .75], [a[0] + nx * L * .25 + dx / l * L * .6, a[1] + ny * L * .25 + dy / l * L * .6]], .7);
      pen.ruban(g, g.map(function (pt, q) { return 1.7 * Math.sin(Math.PI * Math.min(1, q / g.length * 1.25)) + .15; }));
    }
    var d = []; for (k = 0; k < 240; k++) { var tt = .45 + .5 * r(), pp = Dos[Math.round(tt * M)], an = -Math.PI / 2 + (r() - .3) * 1.6, dd = S * .09 * Math.pow(r(), 1.4); d.push(circleD(pp[0] + Math.cos(an) * dd, pp[1] + Math.sin(an) * dd, .3 + .9 * r() * r())); }
    /* la dentelle d'écume au pied de la face, et le bouillon sous la lèvre */
    for (k = 0; k < 40; k++) { var f2 = Face[Math.round(M * (.02 + .3 * r()))], R2 = S * (.006 + .01 * r()); d.push(circleD(f2[0] + (r() - .5) * S * .03, f2[1] - r() * S * .03, .3 + .5 * r())); if (r() < .5) pen.s(curve(Formes.arc(f2[0], f2[1] - r() * S * .02, R2, Math.PI, TAU, 8)), .6, 1); }
    pen.f(d.join(' '), 1);
    /* la mer devant */
    for (k = 0; k < 6; k++) { var y3 = mer + .015 + k * .022, P3 = chemin(function (t) { return X([-.5 + 1 * t, y3 + Math.sin(t * 16 + k * 2) * .005 * (1 + k * .3)]); }, 50); pen.ruban(P3, P3.map(function (p2, q) { return (.45 + .6 * Math.abs(Math.sin(q * .25 + k))) * (1 + k * .12); })); }
  }

  /* ——— Instruments, deuxième main ——— */
  /* une bande annulaire en 3D (deux bords, du papier entre, gravée derrière, graduée devant) */
  function phare(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, top = o.y - S * .2, bas = o.y + S * .26, r = rng(o.seed);
    /* les faisceaux, de part et d'autre */
    [-1, 1].forEach(function (s) { for (var k = 0; k < 14; k++) { var a = (s > 0 ? -.08 : Math.PI + .08) + (k - 7) * .012, L = S * (.4 + .06 * r()); pen.ruban([[cx, top - S * .07], [cx + Math.cos(a) * L, top - S * .07 + Math.sin(a) * L]], [1, .05]); } });
    /* la tour : un tronc de cône rayé */
    var T = Corps(function (t) { return [cx, top + (bas - top) * t]; }, function (t) { return S * (.05 + .035 * t); });
    pen.reserve(T.bordPts(40));
    pen.graver(T, { n: 12, w: 1.3, pas: 1 / 60, seed: o.seed + 1, ton: function (t, u) { var bande = Math.floor(t * 5) % 2; return (bande ? .55 : .15) + .4 * sstep((u + .1) / .9); } });
    pen.bord(T, { w: function (t, s) { return s > 0 ? 1.3 : .8; } });
    /* la galerie, la lanterne, le dôme */
    var g = [[cx - S * .075, top], [cx + S * .075, top], [cx + S * .075, top - S * .012], [cx - S * .075, top - S * .012]]; pen.reserve(g); trace(pen, g.concat([g[0]]), { seed: o.seed + 2, epaisseur: 1.3 });
    for (var k = 0; k < 7; k++) trace(pen, [[cx - S * .07 + k * S * .023, top - S * .012], [cx - S * .07 + k * S * .023, top - S * .04]], { seed: o.seed + 3 + k, passes: [[.5, .9]] });
    trace(pen, [[cx - S * .075, top - S * .04], [cx + S * .075, top - S * .04]], { seed: o.seed + 12 });
    var lan = [[cx - S * .035, top - S * .04], [cx + S * .035, top - S * .04], [cx + S * .035, top - S * .1], [cx - S * .035, top - S * .1]]; pen.reserve(lan); trace(pen, lan.concat([lan[0]]), { seed: o.seed + 13 });
    pen.dot(cx, top - S * .07, S * .012);
    var dome = Formes.arc(cx, top - S * .1, S * .04, Math.PI, TAU, 16); pen.reserve(dome.concat([[cx + S * .04, top - S * .1]])); ombre(pen, dome, { gap: 1.5, seed: o.seed + 14 }); trace(pen, dome, { seed: o.seed + 15 });
    /* le rocher */
    var roc = [[cx - S * .3, bas + S * .08], [cx - S * .2, bas - S * .01], [cx - S * .08, bas - S * .02], [cx + S * .1, bas - S * .015], [cx + S * .22, bas + S * .02], [cx + S * .34, bas + S * .09]];
    pen.reserve(roc.concat([[cx + S * .34, bas + S * .12], [cx - S * .3, bas + S * .12]]));
    pen.hachures(roc.concat([[cx + S * .34, bas + S * .12], [cx - S * .3, bas + S * .12]]), { angle: -.6, gap: 2, w: .55, croise: true, seed: o.seed + 16 });
    trace(pen, roc, { seed: o.seed + 17, epaisseur: 1.3 });
    /* la brume : des bandes de pointillé et des traits très pâles */
    for (k = 0; k < 4; k++) { var yb = bas - S * .15 + k * S * .07; pen.pointilles(Formes.ellipse(cx + (k % 2 ? 1 : -1) * S * .12, yb, S * .38, S * .025, 0), { gap: 2.2, r: [.2, .5], densite: .4, op: .9, seed: o.seed + 20 + k }); pen.s(polyD(chemin(function (t) { return [cx - S * .48 + S * .96 * t, yb + Math.sin(t * 9 + k) * 2]; }, 40)), .4, .45); }
  }
  function ancre(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, X = function (u, v) { return [cx + u * S, o.y + v * S]; };
    var grave = function (C, n, sd, nb) { pen.reserve(C.bordPts(nb || 60)); pen.graver(C, { n: n, w: 1.25, pas: 1 / 90, tremble: .25, seed: sd, ton: function (t, u) { return .2 + .7 * sstep((u + .15) / .85); } }); pen.bord(C, { n: 90, w: function (t, s) { return s > 0 ? 1.4 : .8; } }); };
    /* les bras, en arc, et leurs pattes larges en fer de bêche */
    var arcC = X(0, -.06), Ra = .34 * S;
    [-1, 1].forEach(function (s) {
      var bras = Corps(function (t) { var a = Math.PI / 2 - s * t * 1.05; return [arcC[0] + Math.cos(a) * Ra, arcC[1] + Math.sin(a) * Ra]; }, function (t) { return S * (.03 - .01 * t); });
      grave(bras, 7, o.seed + 5 + s);
      var A = bras.P(.62, 0), T0 = bras.P(1, 0), T1 = bras.P(.98, 0), tg = [T0[0] - T1[0], T0[1] - T1[1]], l = Math.hypot(tg[0], tg[1]); tg = [tg[0] / l, tg[1] / l]; var nm = [-tg[1], tg[0]];
      var pointe = [T0[0] + tg[0] * S * .07, T0[1] + tg[1] * S * .07], lg = S * .065;
      var patte = [A, [A[0] + nm[0] * lg * .5 + tg[0] * S * .03, A[1] + nm[1] * lg * .5 + tg[1] * S * .03], [T0[0] + nm[0] * lg, T0[1] + nm[1] * lg], pointe, [T0[0] - nm[0] * lg, T0[1] - nm[1] * lg], [A[0] - nm[0] * lg * .5 + tg[0] * S * .03, A[1] - nm[1] * lg * .5 + tg[1] * S * .03]];
      pen.reserve(patte);
      pen.hachures(patte, { angle: Math.atan2(tg[1], tg[0]) + .7, gap: 1.6, w: .55, seed: o.seed + 8 + s });
      pen.hachures([A, patte[1], patte[2], pointe], { angle: Math.atan2(tg[1], tg[0]) - .7, gap: 1.6, w: .5, seed: o.seed + 9 + s });
      trace(pen, patte.concat([patte[0]]), { seed: o.seed + 10 + s, epaisseur: 1.3 }); trace(pen, [A, pointe], { seed: o.seed + 12 + s, passes: [[.7, .9]] });
    });
    /* la verge et le diamant en bas */
    grave(Corps(function (t) { return X(0, -.36 + .64 * t); }, function (t) { return S * (.026 + .01 * t); }), 7, o.seed + 1);
    pen.noeud(X(0, .28)[0], X(0, .28)[1], S * .03, { forme: 'double', w: 1.1 });
    /* le jas : une barre de bois, ses deux boules */
    grave(Corps(function (t) { return X(-.27 + .54 * t, -.28); }, function (t) { return S * (.02 + .008 * Math.sin(Math.PI * t)); }), 6, o.seed + 2);
    [-1, 1].forEach(function (s) { var b = X(s * .29, -.28); pen.reserve(Formes.cercle(b[0], b[1], S * .03)); sphere(pen, b[0], b[1], S * .03, { n: 6, w: 1, seed: o.seed + 3 + s }); });
    /* l'organeau, épais */
    var org = X(0, -.42), Ro = S * .055, Org = Corps(function (t) { var a = t * TAU; return [org[0] + Math.cos(a) * Ro, org[1] + Math.sin(a) * Ro]; }, function () { return S * .014; });
    grave(Org, 4, o.seed + 4, 80);
    /* le cordage : passe dans l'organeau, fait deux tours autour de la verge, retombe en boucle */
    var C = [];
    for (var i = 0; i <= 50; i++) { var t = i / 50, a = Math.PI + t * Math.PI; C.push([org[0] + Math.cos(a) * Ro * .95, org[1] + Math.sin(a) * Ro * .95, Math.sin(a) > 0 ? 1 : -1]); }
    for (i = 0; i <= 160; i++) { var u = i / 160, y = o.y + (-.34 + .4 * u) * S, ang = u * 2.5 * TAU; C.push([cx + Math.cos(ang) * S * .055, y, Math.sin(ang)]); }
    var fin = C[C.length - 1];
    for (i = 1; i <= 50; i++) { var v = i / 50; C.push([fin[0] + Math.sin(v * 2.6) * S * .16, fin[1] + v * S * .1 + Math.sin(v * 3.2) * S * .06, 1]); }
    corde(pen, C, S * .032, o.seed + 20);
  }
  function nautile(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x + S * .04, cy = o.y + S * .02, b = .17, a0 = S * .006;
    var spi = function (th) { var rr = a0 * Math.exp(b * th); return [cx + Math.cos(th) * rr, cy + Math.sin(th) * rr]; };
    var thMax = Math.log(S * .42 / a0) / b, N = 30, pasL = TAU * 1.9 / N;
    pen.reserve(chemin(function (t) { return spi(thMax - TAU + TAU * t); }, 80).concat(chemin(function (t) { return spi(thMax - TAU * t - TAU); }, 80)));
    /* chaque loge : son ombre en hachures fines contre la cloison suivante */
    var cloison = function (th) { var p = spi(th), q = spi(th - TAU), m = mixPt(p, q, .5), dx = q[0] - p[0], dy = q[1] - p[1]; return crSample([p, [m[0] - dy * .24, m[1] + dx * .24], q], 1); };
    for (var k = 4; k < N; k++) {
      var th0 = thMax - TAU * .06 - (N - k) * pasL, c0 = cloison(th0), c1 = cloison(th0 + pasL);
      for (var h = 1; h <= 6; h++) { var f = h / 7, L2 = c1.map(function (p, i) { var q = c0[Math.round(i / (c1.length - 1) * (c0.length - 1))]; return mixPt(p, q, f * .45); }); pen.ruban(L2, L2.map(function (p, i) { return (.15 + .45 * (1 - f)) * Math.sin(Math.PI * i / (L2.length - 1)) * (.5 + k / N); })); }
      pen.ruban(c0, c0.map(function (p, i, A) { return (.5 + 1.3 * k / N) * (1 - .35 * Math.sin(Math.PI * i / A.length)); }));
      /* le siphon : un petit tube qui traverse les cloisons */
      if (k > 6) { var sp = mixPt(spi(th0), spi(th0 - TAU), .7), sp2 = mixPt(spi(th0 + pasL), spi(th0 + pasL - TAU), .7); pen.ruban([sp, sp2], [.5 + k / N, .5 + k / N], { op: .9 }); pen.noeud(sp[0], sp[1], .8 + 1.6 * k / N, { forme: 'creux', w: .5 }); }
    }
    /* la paroi : double, épaisse dehors */
    var ext = chemin(function (t) { return spi(thMax * t); }, 300);
    pen.ruban(ext, ext.map(function (p, i) { return .3 + 3 * Math.pow(i / 300, 1.4); }));
    var int2 = chemin(function (t) { var p = spi(thMax * t), rr = Math.hypot(p[0] - cx, p[1] - cy); return [cx + (p[0] - cx) * (1 - .045), cy + (p[1] - cy) * (1 - .045)]; }, 300);
    pen.ruban(int2.slice(120), int2.slice(120).map(function () { return .45; }));
    /* l'ouverture : les stries de croissance de la dernière loge */
    for (k = 0; k < 22; k++) { var t = thMax - TAU * (.01 + .05 * k / 22), p2 = spi(t), q2 = spi(t - TAU); pen.ruban([mixPt(p2, q2, .02), mixPt(p2, q2, .14 + .1 * (k % 3 === 0))], [.7, .1]); }
    trace(pen, [spi(thMax), spi(thMax - TAU)], { seed: o.seed + 1, epaisseur: 1.6 });
    pen.dot(cx, cy, S * .008);
  }

  /* ——— Le végétal ——— */
  function branche(pen, p, ang, L, w, prof, r, sens) {
    if (prof <= 0 || L < 2) return;
    var q = [p[0] + Math.cos(ang) * L, p[1] + Math.sin(ang) * L], m = [mixPt(p, q, .5)[0] + (r() - .5) * L * .15, mixPt(p, q, .5)[1] + (r() - .5) * L * .15];
    pen.ruban(crSample([p, m, q], 1), crSample([p, m, q], 1).map(function (pt, i, A) { return w * (1 - .3 * i / A.length); }));
    var n = prof > 3 ? 2 : 2 + (r() < .4 ? 1 : 0);
    for (var k = 0; k < n; k++) branche(pen, q, ang + (k - (n - 1) / 2) * (.45 + .25 * r()) + (r() - .5) * .3 + sens * .05, L * (.68 + .12 * r()), w * .68, prof - 1, r, sens);
  }
  function arbre(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), sol = o.y + S * .13, feuillage = [];
    var membre = function (p, ang, L, rad, prof, haut) {
      var bend = (r() - .5) * .5, q = [p[0] + Math.cos(ang) * L, p[1] + Math.sin(ang) * L];
      var C = Corps(function (t) { var b = Math.sin(Math.PI * t) * bend * L * .25; return [p[0] + (q[0] - p[0]) * t - Math.sin(ang) * b, p[1] + (q[1] - p[1]) * t + Math.cos(ang) * b]; }, function (t) { return rad * (1 - .4 * t) + .3; });
      if (rad > 1.2) { pen.reserve(C.bordPts(30)); pen.graver(C, { n: Math.max(2, Math.round(rad / 1.1)), w: 1.1, pas: 1 / 30, tremble: .5, seed: o.seed + prof * 17 + Math.round(L), ton: function (t, u) { return .3 + .6 * sstep((u * (haut ? 1 : -1) + .1) / .9); } }); pen.bord(C, { n: 30, w: function (t, s) { return s > 0 ? 1.1 : .7; } }); }
      else pen.ruban(chemin(function (t) { return C.P(t, 0); }, 8), chemin(function (t) { return rad * (1 - .5 * t) * 1.6 + .25; }, 8));
      if (prof <= 0) { if (haut) feuillage.push(q); else { for (var k = 0; k < 4; k++) { var a = ang + (r() - .5) * 1.6, l = L * (.3 + .4 * r()); pen.ruban([q, [q[0] + Math.cos(a) * l, q[1] + Math.sin(a) * l]], [.4, .1]); } } return; }
      var n = 2 + (r() < .45 ? 1 : 0);
      for (k = 0; k < n; k++) { var da = (k - (n - 1) / 2) * (haut ? .55 : .7) + (r() - .5) * .35; membre(q, ang + da + (haut ? 0 : (ang > Math.PI / 2 ? .15 : -.15)), L * (.66 + .14 * r()), rad * .62, prof - 1, haut); }
    };
    /* les racines, sous la terre, puis la terre elle-même */
    [[Math.PI / 2 - .9, .17], [Math.PI / 2 - .3, .2], [Math.PI / 2 + .35, .19], [Math.PI / 2 + .95, .17]].forEach(function (a) { membre([o.x, sol], a[0], S * a[1] * .55, S * .022, 4, false); });
    pen.pointilles([[o.x - S * .48, sol + 2], [o.x + S * .48, sol + 2], [o.x + S * .48, sol + S * .34], [o.x - S * .48, sol + S * .34]], { gap: 3.4, r: [.2, .5], densite: .28, seed: o.seed + 4 });
    for (var k = 0; k < 9; k++) { var px = o.x + (r() - .5) * S * .9, py = sol + S * (.05 + .25 * r()); pen.s(curve(Formes.ellipse(px, py, S * (.008 + .01 * r()), S * (.005 + .006 * r()), r()), true), .6, .9); }
    trace(pen, [[o.x - S * .48, sol], [o.x + S * .48, sol]], { seed: o.seed + 3, epaisseur: 1.3 });
    /* le tronc, évasé au pied, et la ramure */
    var T = Corps(function (t) { return [o.x + Math.sin(t * 2.5) * S * .012, sol + S * .01 - S * .22 * t]; }, function (t) { return S * (.04 - .012 * t) * (1 + .7 * Math.exp(-t * 9)); });
    membre([o.x, sol - S * .2], -Math.PI / 2 - .45, S * .13, S * .02, 4, true);
    membre([o.x, sol - S * .2], -Math.PI / 2 + .45, S * .13, S * .02, 4, true);
    membre([o.x, sol - S * .2], -Math.PI / 2, S * .14, S * .022, 4, true);
    pen.reserve(T.bordPts(40)); pen.graver(T, { n: 12, w: 1.3, pas: 1 / 50, tremble: .6, seed: o.seed + 2, ton: function (t, u) { return .3 + .6 * sstep((u + .1) / .9); } }); pen.bord(T, { w: function (t, s) { return s > 0 ? 1.5 : .9; } });
    /* le feuillage : des touffes de petites feuilles gravées, plus denses dans l'ombre */
    var d = [];
    feuillage.forEach(function (q, i) {
      for (var k = 0; k < 26; k++) { var a = r() * TAU, rr = S * .04 * Math.sqrt(r()), x = q[0] + Math.cos(a) * rr, y = q[1] + Math.sin(a) * rr * .8, s = S * .009 * (.7 + .6 * r()), b = r() * TAU, sombre = (Math.cos(a) + Math.sin(a)) > .2;
        d.push(polyD(chemin(function (t) { var c = b + t * Math.PI * 1.2; return [x + Math.cos(c) * s, y + Math.sin(c) * s * .6]; }, 6)));
        if (sombre && r() < .6) d.push(polyD([[x - s * .6, y + s * .2], [x + s * .4, y + s * .5]])); }
    });
    pen.s(d.join(' '), .55, .95);
  }
  function fougere(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed);
    var crosse = function (bx, by, H, tours, sens, sd, ep) {
      var top = [bx + sens * S * .02, by - H], R0 = H * .22, b = .22;
      var axe = function (t) {
        if (t < .55) { var u = t / .55; return [bx + sens * S * .02 * Math.sin(u * 2), by - H * u]; }
        var w = (t - .55) / .45, th = w * tours * TAU, rr = R0 * Math.exp(-b * th);
        return [top[0] + sens * (R0 - Math.cos(th) * rr), top[1] - Math.sin(th) * rr * sens * sens];
      };
      var C = Corps(axe, function (t) { return S * ep * (1 - .75 * t); });
      pen.reserve(C.bordPts(120)); pen.graver(C, { n: 5, w: 1.1, pas: 1 / 160, seed: sd, ton: function (t, u) { return .3 + .6 * sstep((u * sens + .1) / .9); } }); pen.bord(C, { n: 160, w: function (t, s) { return (s === sens ? 1.2 : .7) * (1 - .4 * t); } });
      /* les folioles enroulées, comme de petits grains le long de la crosse */
      for (var k = 0; k < 26; k++) { var t = .35 + .62 * k / 26, s = k % 2 ? 1 : -1, p = C.P(t, s * 1.3), rad = S * .012 * (1 - t * .7); pen.s(handCircle(p[0], p[1], rad, sd + 50 + k, .15, 1.04), .7, 1); pen.f(curve(Formes.arc(p[0], p[1], rad * .6, 0, Math.PI, 8)), .5); }
    };
    crosse(o.x - S * .05, o.y + S * .42, S * .62, 1.3, 1, o.seed + 1, .022);
    crosse(o.x + S * .13, o.y + S * .42, S * .42, 1.5, -1, o.seed + 2, .017);
    crosse(o.x - S * .2, o.y + S * .42, S * .3, 1.6, -1, o.seed + 3, .013);
    trace(pen, [[o.x - S * .35, o.y + S * .43], [o.x + S * .32, o.y + S * .43]], { seed: o.seed + 4 });
  }
  function champignon(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), sol = o.y + S * .02;
    /* le mycélium : des filaments qui se ramifient sous la terre */
    var fil = function (p, ang, L, prof) { if (prof <= 0) return; var pts = [p], a = ang; for (var k = 0; k < 10; k++) { a += (r() - .5) * .6; var q = pts[pts.length - 1]; pts.push([q[0] + Math.cos(a) * L / 10, q[1] + Math.sin(a) * L / 10]); } pen.s(polyD(pts), .4, .85); if (r() < .3) pen.dot(pts[10][0], pts[10][1], .9); for (var j = 0; j < 2; j++) if (r() < .75) fil(pts[4 + Math.floor(r() * 6)], a + (r() - .5) * 1.6, L * .7, prof - 1); };
    [[-.15, .04], [.12, .04], [0, .04]].forEach(function (c, i) { for (var k = 0; k < 5; k++) fil([o.x + c[0] * S, sol + S * .02], Math.PI / 2 + (k - 2) * .55, S * .17, 4); });
    trace(pen, [[o.x - S * .48, sol], [o.x + S * .48, sol]], { seed: o.seed + 1, epaisseur: 1.2 });
    /* trois champignons : un pied, un chapeau gravé, des lamelles dessous */
    [[-.15, .34, .17], [.12, .24, .12], [.0, .14, .07]].forEach(function (c, i) {
      var x = o.x + c[0] * S, H = c[1] * S, R = c[2] * S, sd = o.seed + 10 * i;
      var pied2 = Corps(function (t) { return [x + Math.sin(t * 2) * R * .08, sol - H * t]; }, function (t) { return R * (.2 + .06 * Math.exp(-t * 6)); });
      pen.reserve(pied2.bordPts(30)); pen.graver(pied2, { n: 5, w: 1, pas: 1 / 40, seed: sd, ton: function (t, u) { return .15 + .6 * sstep((u + .2) / .8); } }); pen.bord(pied2, { w: function () { return .9; } });
      var cy = sol - H, chap = chemin(function (t) { var a = Math.PI + t * Math.PI; return [x + Math.cos(a) * R, cy + Math.sin(a) * R * .75]; }, 30), lam = chemin(function (t) { return [x + R - 2 * R * t, cy + Math.sin(Math.PI * t) * R * .12]; }, 20);
      var poly = chap.concat(lam);
      pen.reserve(poly);
      var Cc = Corps(function (t) { return [x, cy - R * .75 + R * .75 * t]; }, function (t) { return R * Math.sqrt(Math.max(0, 1 - Math.pow(1 - t, 2))); });
      pen.graver(Cc, { n: Math.round(R / 1.6), w: 1.3, pas: 1 / 40, seed: sd + 1, ton: function (t, u) { return .2 + .7 * sstep((u + .1) / .9) + .15 * t; } });
      for (var k = 1; k < 12; k++) { var a = lam[Math.round(k / 12 * 20)]; pen.ruban([a, [x + (a[0] - x) * .2, cy + R * .1]], [.5, .2]); }
      trace(pen, chap, { seed: sd + 2, epaisseur: 1.2 }); trace(pen, lam, { seed: sd + 3 });
      for (k = 0; k < 4; k++) { var pp = Cc.P(.3 + .4 * r(), (r() - .5) * 1.4); pen.s(handCircle(pp[0], pp[1], R * .07, sd + 20 + k, .2, 1.05), .6, 1); }
    });
  }

  /* ——— Les signes ——— */
  function labyrinthe(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1, n: 5 }, o);
    var S = o.S, r = rng(o.seed), R0 = S * .07, dr = (S * .44 - R0) / o.n, murs = [], seg = [];
    /* un vrai labyrinthe circulaire : un arbre couvrant sur les cellules (anneau, secteur) */
    var cells = [], idx = function (i, j) { return i + ',' + j; }, secteurs = function (i) { return Math.max(6, Math.round(TAU * (R0 + dr * (i + .5)) / (dr * 1.1))); };
    var vu = {}, pile = [[0, 0]], ouvert = {}; vu[idx(0, 0)] = 1;
    while (pile.length) {
      var c = pile[pile.length - 1], i = c[0], j = c[1], n = secteurs(i), vs = [];
      var a0 = j / n, a1 = (j + 1) / n;
      vs.push([i, (j + 1) % n], [i, (j - 1 + n) % n]);
      if (i + 1 < o.n) { var n2 = secteurs(i + 1); for (var k = 0; k < n2; k++) { var b0 = k / n2, b1 = (k + 1) / n2; if (b1 > a0 && b0 < a1) vs.push([i + 1, k]); } }
      if (i > 0) { var n0 = secteurs(i - 1); for (k = 0; k < n0; k++) { b0 = k / n0; b1 = (k + 1) / n0; if (b1 > a0 && b0 < a1) vs.push([i - 1, k]); } }
      vs = vs.filter(function (v) { return !vu[idx(v[0], v[1])]; });
      if (!vs.length) { pile.pop(); continue; }
      var v = vs[Math.floor(r() * vs.length)]; vu[idx(v[0], v[1])] = 1; ouvert[idx(i, j) + '>' + idx(v[0], v[1])] = ouvert[idx(v[0], v[1]) + '>' + idx(i, j)] = 1; pile.push(v);
    }
    var P = function (rr, a) { return [o.x + Math.cos(a * TAU - Math.PI / 2) * rr, o.y + Math.sin(a * TAU - Math.PI / 2) * rr]; };
    for (var ii = 0; ii <= o.n; ii++) {
      var rr = R0 + dr * ii, nIn = ii < o.n ? secteurs(ii) : 0, nOut = ii > 0 ? secteurs(ii - 1) : 0;
      /* l'arc entre l'anneau ii-1 et ii : ouvert si un passage relie deux cellules qui se touchent là */
      var N = Math.max(nIn, nOut, 1) * 6;
      for (var q = 0; q < N; q++) {
        var a = (q + .5) / N, cin = Math.floor(a * nIn), cout = Math.floor(a * nOut), passe = ii > 0 && ii < o.n && ouvert[idx(ii - 1, cout) + '>' + idx(ii, cin)];
        if (ii === o.n && a > .97) passe = true;
        if (!passe) seg.push([rr, q / N, (q + 1) / N]);
      }
      if (ii < o.n) for (var jj = 0; jj < nIn; jj++) if (!ouvert[idx(ii, jj) + '>' + idx(ii, (jj + nIn - 1) % nIn)]) murs.push([rr, rr + dr, jj / nIn]);
    }
    /* on fusionne les petits arcs consécutifs */
    var arcs = [], cur = null;
    seg.forEach(function (s2) { if (cur && cur[0] === s2[0] && Math.abs(cur[2] - s2[1]) < 1e-9) cur[2] = s2[2]; else { cur = s2.slice(); arcs.push(cur); } });
    arcs.forEach(function (a, k) { trace(pen, chemin(function (t) { return P(a[0], a[1] + (a[2] - a[1]) * t); }, Math.max(2, Math.round((a[2] - a[1]) * 80))), { seed: o.seed + k, epaisseur: 2.4, over: .5 }); });
    murs.forEach(function (m, k) { trace(pen, [P(m[0], m[2]), P(m[1], m[2])], { seed: o.seed + 500 + k, epaisseur: 2.4, over: .4 }); });
    pen.noeud(o.x, o.y, R0 * .35, { forme: 'double', w: .8 });
  }
  function noeudMarin(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, R = S * .125, w = S * .075, P = [];
    for (var i = 0; i <= 600; i++) { var t = i / 600 * TAU; P.push([o.x + R * (Math.sin(t) + 2 * Math.sin(2 * t)), o.y + R * (Math.cos(t) - 2 * Math.cos(2 * t)) - R * .25, -Math.sin(3 * t)]); }
    corde(pen, P, w, o.seed);
  }

  /* ——— Esthétique scientifique (d'après l'image 3) ——— */
  function lorenz(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, x = .1, y = 0, z = 0, dt = .006, P = [], d = [];
    for (var i = 0; i < 9000; i++) { var dx = 10 * (y - x), dy = x * (28 - z) - y, dz = x * y - 8 / 3 * z; x += dx * dt; y += dy * dt; z += dz * dt; if (i > 200) P.push([o.x + x * S * .017, o.y + S * .4 - z * S * .016, y]); }
    pen.s(polyD(P), .3, .5);
    for (i = 0; i < P.length; i += 3) { var s = .25 + .5 * (P[i][2] + 25) / 50; d.push(circleD(P[i][0], P[i][1], Math.max(.2, s))); }
    pen.f(d.join(' '), 1);
    regle(pen, o.x - S * .45, o.y + S * .44, o.x + S * .45, o.y + S * .44, o.seed + 1, .5); regle(pen, o.x - S * .45, o.y - S * .44, o.x - S * .45, o.y + S * .44, o.seed + 2, .5);
    for (i = 0; i <= 10; i++) { regle(pen, o.x - S * .45 + i * S * .09, o.y + S * .44, o.x - S * .45 + i * S * .09, o.y + S * .44 - (i % 5 ? 3 : 6), o.seed + 10 + i, .5); regle(pen, o.x - S * .45, o.y - S * .44 + i * S * .088, o.x - S * .45 + (i % 5 ? 3 : 6), o.y - S * .44 + i * S * .088, o.seed + 30 + i, .5); }
  }
  function phyllotaxie(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1, n: 720 }, o);
    var S = o.S, ga = Math.PI * (3 - Math.sqrt(5)), k = S * .42 / Math.sqrt(o.n), d = [];
    for (var i = 1; i <= o.n; i++) { var a = i * ga, rr = k * Math.sqrt(i), x = o.x + Math.cos(a) * rr, y = o.y + Math.sin(a) * rr, s = k * .32 * (.5 + .6 * Math.sqrt(i / o.n)); d.push(circleD(x, y, s)); }
    pen.f(d.join(' '), 1);
    for (var sp = 0; sp < 13; sp++) { var pts = []; for (i = sp + 1; i <= o.n; i += 13) { var a2 = i * ga, r2 = k * Math.sqrt(i); pts.push([o.x + Math.cos(a2) * r2, o.y + Math.sin(a2) * r2]); } pen.s(polyD(pts), .3, .45); }
    pen.s(curve(Formes.cercle(o.x, o.y, S * .45), true), .45, .6, '1.5 3');
  }
  function courbesNiveau(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, N2 = perlin(o.seed), G = 70, H = [], x0 = o.x - S * .47, y0 = o.y - S * .47, cs = S * .94 / G;
    for (var j = 0; j <= G; j++) { H.push([]); for (var i = 0; i <= G; i++) { var u = i / G - .5, v = j / G - .5; H[j].push(fbm(N2, u * 3.2, v * 3.2, 4) + 1.1 * Math.exp(-(Math.pow(u + .08, 2) + Math.pow(v - .05, 2)) * 9) - .9 * Math.pow(Math.max(Math.abs(u), Math.abs(v)) * 2, 6)); } }
    var niveaux = 16;
    for (var nv = 1; nv < niveaux; nv++) {
      var lvl = -.6 + nv * .12, segs = [];
      for (j = 0; j < G; j++) for (i = 0; i < G; i++) {
        var c = [H[j][i], H[j][i + 1], H[j + 1][i + 1], H[j + 1][i]], P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], pts = [];
        for (var e = 0; e < 4; e++) { var a = c[e], b = c[(e + 1) % 4]; if ((a < lvl) !== (b < lvl)) { var t = (lvl - a) / (b - a); pts.push([x0 + (P[e][0] + (P[(e + 1) % 4][0] - P[e][0]) * t) * cs, y0 + (P[e][1] + (P[(e + 1) % 4][1] - P[e][1]) * t) * cs]); } }
        if (pts.length >= 2) segs.push('M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1) + 'L' + pts[1][0].toFixed(1) + ' ' + pts[1][1].toFixed(1));
        if (pts.length === 4) segs.push('M' + pts[2][0].toFixed(1) + ' ' + pts[2][1].toFixed(1) + 'L' + pts[3][0].toFixed(1) + ' ' + pts[3][1].toFixed(1));
      }
      pen.s(segs.join(''), nv % 4 === 0 ? 1 : .45, nv % 4 === 0 ? 1 : .8);
    }
    /* le sommet, une mire, un cadre gradué */
    var best = [0, 0, -9]; for (j = 0; j <= G; j++) for (i = 0; i <= G; i++) if (H[j][i] > best[2]) best = [i, j, H[j][i]];
    mire(pen, x0 + best[0] * cs, y0 + best[1] * cs, 6, o.seed + 3);
    for (i = 0; i <= 20; i++) { regle(pen, x0 + i * S * .047, y0 - 2, x0 + i * S * .047, y0 - (i % 5 ? 4 : 8), o.seed + 10 + i, .5); }
  }
  function globePoints(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, R = S * .34, rot = .5, tilt = .38, d = [], dB = [];
    for (var la = -80; la <= 80; la += 8) for (var lo = 0; lo < 360; lo += 3.2) {
      var phi = la * Math.PI / 180, th = lo * Math.PI / 180 + rot, x = Math.cos(phi) * Math.sin(th), y = Math.sin(phi), z = Math.cos(phi) * Math.cos(th);
      var y2 = y * Math.cos(tilt) - z * Math.sin(tilt), z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
      (z2 > 0 ? d : dB).push(circleD(o.x + x * R, o.y - y2 * R, z2 > 0 ? .3 + .6 * z2 : .3));
    }
    for (lo = 0; lo < 360; lo += 20) for (la = -88; la <= 88; la += 2) {
      phi = la * Math.PI / 180; th = lo * Math.PI / 180 + rot; x = Math.cos(phi) * Math.sin(th); y = Math.sin(phi); z = Math.cos(phi) * Math.cos(th);
      y2 = y * Math.cos(tilt) - z * Math.sin(tilt); z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
      (z2 > 0 ? d : dB).push(circleD(o.x + x * R, o.y - y2 * R, z2 > 0 ? .25 + .45 * z2 : .25));
    }
    pen.f(dB.join(' '), .3); pen.f(d.join(' '), 1);
    pen.s(curve(Formes.ellipse(o.x, o.y, R * 1.35, R * .32, -.25), true), .5, .7, '1.5 3');
    var sat = [o.x + R * 1.2, o.y - R * .4]; pen.noeud(sat[0], sat[1], 3, { forme: 'double', w: .7 }); regle(pen, sat[0], sat[1], sat[0] + S * .06, sat[1] - S * .1, o.seed + 1, .5); carreau(pen, sat[0] + S * .06, sat[1] - S * .1, 3);
    pen.s(curve(Formes.cercle(o.x, o.y, R), true), .5, .6);
  }
  function ondes(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1, n: 30 }, o);
    var S = o.S, N2 = perlin(o.seed), x0 = o.x - S * .42, W = S * .84;
    for (var k = 0; k < o.n; k++) {
      var y = o.y - S * .38 + k * S * .78 / o.n, pts = [];
      for (var i = 0; i <= 120; i++) { var u = i / 120, pic = Math.exp(-Math.pow((u - .5) / .16, 2)), h = pic * (.6 + .5 * Math.abs(fbm(N2, u * 14, k * .3, 4))) * S * .14 + Math.abs(fbm(N2, u * 30, k * .5 + 4, 2)) * S * .012; pts.push([x0 + W * u, y - h]); }
      pen.reserve(pts.concat([[x0 + W, y + 2], [x0, y + 2]]));
      pen.s(polyD(pts), .75, 1);
    }
  }
  function helice(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, R = S * .2, d = [], dB = [], tours = 2.2;
    for (var i = 0; i <= 260; i++) {
      var t = i / 260, y = o.y - S * .44 + S * .88 * t, a = t * tours * TAU;
      [0, Math.PI * .8].forEach(function (ph, k) { var x = o.x + Math.cos(a + ph) * R, z = Math.sin(a + ph); (z > 0 ? d : dB).push(circleD(x, y, z > 0 ? 1.6 + 2.2 * z : 1.2)); });
      if (i % 9 === 0) { var xa = o.x + Math.cos(a) * R, xb = o.x + Math.cos(a + Math.PI * .8) * R; for (var q = 1; q < 7; q++) (Math.sin(a) + Math.sin(a + Math.PI * .8) > 0 ? d : dB).push(circleD(xa + (xb - xa) * q / 7, y, 1.1)); }
    }
    pen.f(dB.join(' '), .35); pen.f(d.join(' '), 1);
    regle(pen, o.x - R * 1.6, o.y - S * .44, o.x - R * 1.6, o.y + S * .44, o.seed + 1, .5);
    for (i = 0; i <= 12; i++) regle(pen, o.x - R * 1.6, o.y - S * .44 + i * S * .88 / 12, o.x - R * 1.6 + (i % 4 ? 3 : 7), o.y - S * .44 + i * S * .88 / 12, o.seed + 10 + i, .5);
  }



  /* une corde de marin à trois torons, épaisse : le long d'un tracé [x, y, z], dessinée au peintre (le fond d'abord),
     morceau par morceau, chaque toron en biais avec son ombre */

  function corde(pen, P, w, sd, o) {
    o = o || {}; var pas = w * .5, L = [0];
    for (var i = 1; i < P.length; i++) L.push(L[i - 1] + dist(P[i - 1], P[i]));
    var tot = L[L.length - 1], n = Math.max(1, Math.floor(tot / pas)), morceaux = [];
    var at = function (s) { var k = 1; while (k < L.length - 1 && L[k] < s) k++; var t = (s - L[k - 1]) / ((L[k] - L[k - 1]) || 1); return [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * t, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * t, (P[k - 1][2] || 0) + ((P[k][2] || 0) - (P[k - 1][2] || 0)) * t]; };
    var nrm = function (s) { var a = at(Math.max(0, s - .8)), b = at(Math.min(tot, s + .8)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l, dx / l, dy / l]; };
    for (var k = 0; k < n; k++) morceaux.push(k);
    if (!o.ordre) morceaux.sort(function (a, b) { return at((a + .5) * tot / n)[2] - at((b + .5) * tot / n)[2]; });
    morceaux.forEach(function (k) {
      var s0 = k * tot / n, s1 = (k + 1) * tot / n, G = [], D = [];
      for (var j = 0; j <= 6; j++) { var s = s0 + (s1 - s0) * j / 6 + (j === 6 ? .4 : 0) - (j === 0 ? .4 : 0), p = at(Math.max(0, Math.min(tot, s))), m = nrm(s), bz = 1 + .07 * Math.sin(Math.PI * j / 6); G.push([p[0] + m[0] * w / 2 * bz, p[1] + m[1] * w / 2 * bz]); D.push([p[0] - m[0] * w / 2 * bz, p[1] - m[1] * w / 2 * bz]); }
      pen.reserve(G.concat(D.slice().reverse()));
      /* le toron : une frontière en biais, bombée, et trois hachures d'ombre juste derrière */
      var c = at(s0), m0 = nrm(s0), t = [m0[2], m0[3]], sens = 1;
      var bord = function (dec, ep) { var a = [c[0] + m0[0] * w * .5 - t[0] * w * (.35 - dec), c[1] + m0[1] * w * .5 - t[1] * w * (.35 - dec)], b = [c[0] - m0[0] * w * .5 + t[0] * w * (.35 + dec), c[1] - m0[1] * w * .5 + t[1] * w * (.35 + dec)], mid = [(a[0] + b[0]) / 2 + t[0] * w * .12, (a[1] + b[1]) / 2 + t[1] * w * .12]; return crSample([a, mid, b], .8); };
      var B0 = bord(0); pen.ruban(B0, B0.map(function (p, i) { return (.6 + 1.1 * Math.sin(Math.PI * i / (B0.length - 1))) * (w / 10); }));
      for (var h = 1; h <= 3; h++) { var Bh = bord(h * .075); pen.ruban(Bh, Bh.map(function (p, i) { var u = i / (Bh.length - 1); return (.1 + .6 * Math.sin(Math.PI * u)) * (w / 14) * (u > .4 ? 1 : .2) * (1 - h * .2); })); }
      pen.ruban(G, G.map(function () { return w / 12; })); pen.ruban(D, D.map(function () { return w / 7; }));
    });
  }



  /* ——— La vague : un rouleau qui déferle, gravé selon le mouvement de l'eau ———
     L'eau monte sur la face, passe la crête et retombe en lèvre devant le creux ; les tailles suivent ce mouvement
     (des spirales qui s'enroulent autour du tube), noires dans le creux, claires sur la crête ; l'écume en griffes. */

  function bandeAnneau(pen, cx, cy, R, l, rx, rz, tilt, devant, o) {
    o = o || {}; var A = anneau3d(cx, cy, R, rx, rz, tilt, 180), B = anneau3d(cx, cy, R - l, rx, rz, tilt, 180), runs = [], cur = [];
    for (var i = 0; i < A.length; i++) { var ok = (A[i][2] > 0) === devant; if (ok) cur.push(i); else if (cur.length) { runs.push(cur); cur = []; } }
    if (cur.length) runs.push(cur);
    runs.forEach(function (run) {
      if (run.length < 2) return;
      var ext = run.map(function (i) { return [A[i][0], A[i][1]]; }), int = run.map(function (i) { return [B[i][0], B[i][1]]; });
      var poly = ext.concat(int.slice().reverse());
      pen.reserve(poly);
      if (!devant) pen.hachures(poly, { angle: .9, gap: 1.6, w: .45, op: .9, seed: (o.seed || 1) + run[0] });
      else if (o.graduee) run.forEach(function (i, k) { if (i % 3) return; var lg = i % 15 === 0 ? 1 : .55; pen.ruban([[A[i][0], A[i][1]], mixPt([A[i][0], A[i][1]], [B[i][0], B[i][1]], lg)], [.45, .3]); });
      pen.ruban(ext, ext.map(function () { return devant ? 1.1 : .6; })); pen.ruban(int, int.map(function () { return devant ? .7 : .45; }));
    });
  }

  function balustre(pen, x, y0, y1, l, sd, profilK) {
    var C = Corps(function (t) { return [x, y0 + (y1 - y0) * t]; }, profil(profilK || [[0, l * .5], [.06, l * .5], [.1, l * .3], [.22, l * .55], [.42, l * .3], [.6, l * .38], [.8, l * .26], [.9, l * .45], [.95, l * .5], [1, l * .5]]));
    pen.reserve(C.bordPts(70));
    pen.graver(C, { n: Math.max(5, Math.round(l / 1.4)), w: 1.15, pas: 1 / 90, tremble: .2, seed: sd, ton: function (t, u) { return .15 + .75 * sstep((u + .05) / .9) + .25 * Math.exp(-Math.pow((u + .55) / .12, 2)) * 0; } });
    pen.bord(C, { n: 90, w: function (t, s) { return s > 0 ? 1.2 : .7; } });
    return C;
  }


  /* ——— La vague : une déferlante ———
     Un long dos en pente douce, une crête, une lèvre jetée en avant qui retombe, une face creuse dessous.
     Les tailles vont de la face au dos et suivent le mouvement de l'eau qui monte ; le creux du rouleau est dans l'ombre. */



  /* ——— Esthétique scientifique : des mesures ——— */

  function coteMesure(pen, a, b, sd, o) {
    /* une ligne de cote : deux petites barres aux bouts, un tiret au milieu pour la valeur */
    o = o || {}; var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * 3.5, ny = dx / l * 3.5;
    regle(pen, a[0], a[1], b[0], b[1], sd, .45, .85, o.dash);
    [a, b].forEach(function (p, i) { regle(pen, p[0] - nx, p[1] - ny, p[0] + nx, p[1] + ny, sd + 1 + i, .55, 1); });
    var m = mixPt(a, b, .5); pen.ruban([[m[0] - dx / l * 4 + nx * 1.4, m[1] - dy / l * 4 + ny * 1.4], [m[0] + dx / l * 4 + nx * 1.4, m[1] + dy / l * 4 + ny * 1.4]], [.9, .9]);
  }

  function spectre(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), x0 = o.x - S * .44, x1 = o.x + S * .44, y0 = o.y + S * .06, y1 = o.y + S * .2;
    /* le prisme et la lumière qui s'y ouvre */
    var pr = [[o.x - S * .12, o.y - S * .1], [o.x - S * .02, o.y - S * .34], [o.x + S * .08, o.y - S * .1]];
    pen.reserve(pr); pen.hachures(pr, { angle: .2, gap: 2.4, w: .45, op: .7, seed: o.seed + 1 }); trace(pen, pr.concat([pr[0]]), { seed: o.seed + 2, epaisseur: 1.3 });
    pen.ruban([[o.x - S * .46, o.y - S * .3], [o.x - S * .07, o.y - S * .21]], [1.6, 1.6]);
    for (var k = 0; k < 14; k++) { var f = k / 13, a = [o.x + S * .03, o.y - S * .2 + f * S * .03], b = [x0 + (x1 - x0) * (.12 + .76 * f), y0]; regle(pen, a[0], a[1], b[0], b[1], o.seed + 10 + k, .4, .55 + .3 * (k % 2)); }
    /* la bande : le gris par la densité des tailles, les raies sombres par-dessus */
    var B = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    for (k = 0; k <= 220; k++) { var t = k / 220, x = x0 + (x1 - x0) * t, ton = .25 + .65 * Math.pow(Math.abs(t - .5) * 2, 1.6); pen.ruban([[x, y0], [x, y1]], [ton * 1.6, ton * 1.6], { op: .9 }); }
    [[.12, 2.2], [.19, 1], [.27, 3.2], [.33, .8], [.45, 1.6], [.47, 1.2], [.58, 2.6], [.66, .9], [.73, 1.8], [.86, 2.4]].forEach(function (l) { var x = x0 + (x1 - x0) * l[0]; pen.ruban([[x, y0 - 3], [x, y1 + 3]], [l[1] * 1.4, l[1] * 1.4]); });
    trace(pen, B.concat([B[0]]), { seed: o.seed + 3, epaisseur: 1.1 });
    /* l'échelle graduée */
    regle(pen, x0, y1 + S * .05, x1, y1 + S * .05, o.seed + 4, .6);
    for (k = 0; k <= 40; k++) { var xx = x0 + (x1 - x0) * k / 40; regle(pen, xx, y1 + S * .05, xx, y1 + S * .05 + (k % 10 ? 3 : k % 5 ? 5 : 8), o.seed + 50 + k, .5); }
    coteMesure(pen, [x0 + (x1 - x0) * .27, y1 + S * .12], [x0 + (x1 - x0) * .58, y1 + S * .12], o.seed + 99);
  }

  function sismographe(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), N1 = noise1(o.seed), x0 = o.x - S * .46, x1 = o.x + S * .46;
    /* la feuille quadrillée */
    var y0 = o.y - S * .36, y1 = o.y + S * .36, d = [];
    for (var k = 0; k <= 24; k++) { var x = x0 + (x1 - x0) * k / 24; d.push(polyD([[x, y0], [x, y1]])); }
    for (k = 0; k <= 18; k++) { var y = y0 + (y1 - y0) * k / 18; d.push(polyD([[x0, y], [x1, y]])); }
    pen.s(d.join(' '), .3, .35);
    trace(pen, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], { seed: o.seed + 1, passes: [[.7, .9]] });
    /* trois tracés : le calme, la secousse, la réplique */
    [[-.24, .35, .1, .015], [0, .42, .3, .015], [.24, .6, .14, .015]].forEach(function (c, i) {
      var yc = o.y + c[0] * S, P = [];
      for (var j = 0; j <= 600; j++) { var t = j / 600, env = t < c[1] ? 0 : Math.exp(-(t - c[1]) * 7) * (1 - Math.exp(-(t - c[1]) * 80)); var a = c[3] + c[2] * env; P.push([x0 + (x1 - x0) * t, yc + (Math.sin(j * 1.9 + i) * .5 + N1(j * .7 + i * 40)) * a * S]); }
      pen.s(polyD(P), .55, 1);
      regle(pen, x0 + (x1 - x0) * c[1], yc - S * .1, x0 + (x1 - x0) * c[1], yc + S * .1, o.seed + 20 + i, .5, .8, '1.5 2');
      carreau(pen, x0 + (x1 - x0) * c[1], yc - S * .1, 3);
    });
    for (k = 0; k <= 12; k++) { var xt = x0 + (x1 - x0) * k / 12; regle(pen, xt, y1, xt, y1 + (k % 4 ? 4 : 8), o.seed + 40 + k, .5); }
  }

  function neurones(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), dt = [];
    var dendrite = function (p, a, L, prof) { if (prof <= 0) return; var pts = [p], an = a; for (var k = 0; k < 8; k++) { an += (r() - .5) * .5; var q = pts[pts.length - 1]; pts.push([q[0] + Math.cos(an) * L / 8, q[1] + Math.sin(an) * L / 8]); } pen.ruban(pts, pts.map(function (q, i) { return (prof * .35 + .2) * (1 - .5 * i / 8); })); if (r() < .7) dt.push(pts[8]); for (var j = 0; j < 2; j++) dendrite(pts[8], an + (j - .5) * (.6 + .4 * r()), L * .7, prof - 1); };
    var corps = [[-.22, -.18], [.24, -.1], [-.05, .24]];
    corps.forEach(function (c, i) {
      var p = [o.x + c[0] * S, o.y + c[1] * S];
      for (var k = 0; k < 5; k++) dendrite(p, k / 5 * TAU + r(), S * .1, 3);
      /* l'axone vers le suivant, avec sa myéline en perles */
      var q = corps[(i + 1) % 3], Q = [o.x + q[0] * S, o.y + q[1] * S], A = [p, [p[0] + (Q[0] - p[0]) * .4 + (r() - .5) * S * .15, p[1] + (Q[1] - p[1]) * .4 + (r() - .5) * S * .15], mixPt(p, Q, .85)];
      var ax = crSample(A, 1.5); pen.ruban(ax, ax.map(function () { return .7; }));
      for (k = 4; k < ax.length - 4; k += 7) { var a = ax[k], b = ax[Math.min(ax.length - 1, k + 4)]; pen.ruban([a, b], [2.6, 2.6]); }
      var tf = ax[ax.length - 1]; for (k = 0; k < 4; k++) { var an = r() * TAU; pen.ruban([tf, [tf[0] + Math.cos(an) * 6, tf[1] + Math.sin(an) * 6]], [.6, .3]); pen.dot(tf[0] + Math.cos(an) * 6, tf[1] + Math.sin(an) * 6, 1.4); }
      pen.reserve(Formes.cercle(p[0], p[1], S * .035));
      pen.pointilles(Formes.cercle(p[0], p[1], S * .035), { gap: 1.2, r: [.25, .5], densite: .8, fondu: { de: [p[0] + S * .03, p[1] + S * .03], a: [p[0] - S * .03, p[1] - S * .03] }, seed: o.seed + i });
      pen.s(curve(Formes.cercle(p[0], p[1], S * .035), true), .9, 1); pen.dot(p[0] - S * .006, p[1] - S * .006, S * .009);
    });
    var d = []; dt.forEach(function (p) { d.push(circleD(p[0], p[1], .8 + r())); }); pen.f(d.join(' '), 1);
  }

  function carteCiel(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, R = S * .42, r = rng(o.seed), cx = o.x, cy = o.y;
    [1, .96].forEach(function (f, i) { pen.s(curve(Formes.cercle(cx, cy, R * f), true), i ? .6 : 1.3, 1); });
    for (var k = 0; k < 144; k++) { var a = k / 144 * TAU, l = k % 12 === 0 ? .04 : k % 6 === 0 ? .03 : .015; regle(pen, cx + Math.cos(a) * R * .96, cy + Math.sin(a) * R * .96, cx + Math.cos(a) * R * (.96 - l), cy + Math.sin(a) * R * (.96 - l), o.seed + k, .45); }
    [.25, .5, .75].forEach(function (f, i) { pen.s(curve(Formes.cercle(cx, cy, R * .96 * f), true), .45, .7, '1.5 2.5'); });
    for (k = 0; k < 12; k++) { var b = k / 12 * TAU; regle(pen, cx, cy, cx + Math.cos(b) * R * .93, cy + Math.sin(b) * R * .93, o.seed + 200 + k, .35, .55); }
    /* l'écliptique, décentré */
    pen.s(curve(Formes.ellipse(cx + R * .12, cy - R * .08, R * .72, R * .6, .4), true), .7, .9, '4 2.5');
    /* les étoiles par magnitude, une constellation reliée */
    var d = [], E = [];
    for (k = 0; k < 160; k++) { var aa = r() * TAU, dd = R * .92 * Math.sqrt(r()), m = Math.pow(r(), 3); E.push([cx + Math.cos(aa) * dd, cy + Math.sin(aa) * dd, m]); d.push(circleD(cx + Math.cos(aa) * dd, cy + Math.sin(aa) * dd, .4 + 2.2 * m)); }
    pen.f(d.join(' '), 1);
    var C = E.filter(function (e) { return e[2] > .25; }).slice(0, 6).sort(function (a, b) { return a[0] - b[0]; });
    for (k = 1; k < C.length; k++) regle(pen, C[k - 1][0], C[k - 1][1], C[k][0], C[k][1], o.seed + 400 + k, .6, .9);
    pen.noeud(cx, cy, 2.4, { forme: 'double', w: .7 });
  }

  function orbitesMesurees(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), cx = o.x - S * .05, cy = o.y + S * .02;
    sphere(pen, cx, cy, S * .045, { lignes: 'paralleles', n: 8, w: 1.1, seed: o.seed });
    var orb = [[.12, .1], [.2, .15], [.3, .2], [.42, .3]], pl = [];
    orb.forEach(function (e, i) {
      var a = e[0] * S, ex = e[1], b = a * Math.sqrt(1 - ex * ex), c = a * ex, E = Formes.ellipse(cx + c, cy, a, b, 0, 0, 120);
      pen.s(curve(E, true), i === 3 ? .8 : .5, .85, i % 2 ? '1.5 2.5' : 'none');
      var th = .6 + i * 1.3, P = [cx + c + Math.cos(th) * a, cy + Math.sin(th) * b];
      pen.reserve(Formes.cercle(P[0], P[1], S * (.012 + .006 * i))); pen.s(curve(Formes.cercle(P[0], P[1], S * (.012 + .006 * i)), true), .9, 1); pen.dot(P[0] + 1, P[1] + 1, S * (.006 + .003 * i)); pl.push(P);
    });
    /* les mesures : un rayon coté, un angle balayé, le grand axe et ses foyers */
    var p = pl[2]; coteMesure(pen, [cx, cy], p, o.seed + 10);
    var a0 = Math.atan2(pl[3][1] - cy, pl[3][0] - cx), a1 = a0 + .7; regle(pen, cx, cy, pl[3][0], pl[3][1], o.seed + 11, .45, .8, '1.5 2');
    var arcM = Formes.arc(cx, cy, S * .09, a0, a1, 20); pen.s(curve(arcM), .6, 1); for (var k = 0; k <= 7; k++) { var aa = a0 + .7 * k / 7; regle(pen, cx + Math.cos(aa) * S * .09, cy + Math.sin(aa) * S * .09, cx + Math.cos(aa) * S * .1, cy + Math.sin(aa) * S * .1, o.seed + 20 + k, .45); }
    var A = orb[3][0] * S, c3 = A * orb[3][1]; coteMesure(pen, [cx + c3 - A, cy + S * .36], [cx + c3 + A, cy + S * .36], o.seed + 30);
    [cx, cx + 2 * c3].forEach(function (fx, i) { mire(pen, fx, cy, 4, o.seed + 40 + i); });
    regle(pen, cx + c3 - A, cy, cx + c3 - A, cy + S * .36, o.seed + 50, .4, .6, '1 2'); regle(pen, cx + c3 + A, cy, cx + c3 + A, cy + S * .36, o.seed + 51, .4, .6, '1 2');
  }

  function harmonographe(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, P = [], A = S * .38;
    for (var i = 0; i <= 5000; i++) { var t = i * .045, e = Math.exp(-t * .0045); P.push([o.x + A * e * (Math.sin(2.01 * t + .3) * .7 + Math.sin(3.003 * t) * .3), o.y + A * e * (Math.sin(3.0 * t + 1.2) * .7 + Math.sin(2.005 * t + .5) * .3)]); }
    pen.s(polyD(P), .3, .75);
    regle(pen, o.x - S * .45, o.y + S * .45, o.x + S * .45, o.y + S * .45, o.seed + 1, .5); regle(pen, o.x - S * .45, o.y - S * .45, o.x - S * .45, o.y + S * .45, o.seed + 2, .5);
    for (i = 0; i <= 18; i++) { regle(pen, o.x - S * .45 + i * S * .05, o.y + S * .45, o.x - S * .45 + i * S * .05, o.y + S * .45 - (i % 3 ? 3 : 7), o.seed + 10 + i, .45); regle(pen, o.x - S * .45, o.y - S * .45 + i * S * .05, o.x - S * .45 + (i % 3 ? 3 : 7), o.y - S * .45 + i * S * .05, o.seed + 40 + i, .45); }
    mire(pen, o.x, o.y, 6, o.seed + 3);
  }

  function coupeGeologique(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), x0 = o.x - S * .4, x1 = o.x + S * .4, faille = o.x + S * .08, N1 = noise1(o.seed);
    var couche = function (k, x, rejet) { return o.y - S * .3 + k * S * .11 + Math.sin((x - x0) / S * 4 + .5) * S * .05 + (x > faille ? rejet : 0); };
    var motifs = ['points', 'traits', 'briques', 'ondes', 'croix', 'plein'];
    for (var k = 0; k < 6; k++) {
      var haut = chemin(function (t) { var x = x0 + (x1 - x0) * t; return [x, couche(k, x, S * .06)]; }, 60), bas = chemin(function (t) { var x = x0 + (x1 - x0) * t; return [x, couche(k + 1, x, S * .06)]; }, 60);
      var poly = haut.concat(bas.reverse()), m = motifs[k];
      if (m === 'points') pen.pointilles(poly, { gap: 2.6, r: [.3, .6], densite: .7, seed: o.seed + k });
      else if (m === 'traits') pen.hachures(poly, { angle: 0, gap: 3, w: .5, seed: o.seed + k, marge: 2 });
      else if (m === 'briques') { pen.hachures(poly, { angle: 0, gap: 4, w: .5, seed: o.seed + k }); pen.hachures(poly, { angle: Math.PI / 2, gap: 7, w: .45, op: .7, seed: o.seed + k + 50 }); }
      else if (m === 'ondes') pen.hachures(poly, { angle: .3, gap: 2.4, w: .45, seed: o.seed + k, amp: 1.2, bow: 2 });
      else if (m === 'croix') pen.hachures(poly, { angle: .8, gap: 3.2, w: .45, croise: true, seed: o.seed + k });
      else pen.hachures(poly, { angle: -.6, gap: 1.4, w: .6, croise: true, seed: o.seed + k });
      pen.s(polyD(haut), .9, 1);
    }
    pen.s(polyD(chemin(function (t) { var x = x0 + (x1 - x0) * t; return [x, couche(6, x, S * .06)]; }, 60)), .9, 1);
    pen.reserve([[faille - 2, o.y - S * .45], [faille + 2, o.y - S * .45], [faille + 2 - S * .05, o.y + S * .45], [faille - 2 - S * .05, o.y + S * .45]]);
    trace(pen, [[faille, o.y - S * .42], [faille - S * .05, o.y + S * .44]], { seed: o.seed + 70, epaisseur: 1.5 });
    trace(pen, [[x0, o.y - S * .42], [x1, o.y - S * .42]], { seed: o.seed + 71, epaisseur: 1.2 });
    /* le forage et les cotes sur le côté */
    regle(pen, o.x - S * .2, o.y - S * .46, o.x - S * .2, o.y + S * .4, o.seed + 72, .6, 1, '2 2'); carreau(pen, o.x - S * .2, o.y + S * .4, 4);
    for (k = 0; k < 6; k++) coteMesure(pen, [x1 + S * .04, couche(k, x1, S * .06)], [x1 + S * .04, couche(k + 1, x1, S * .06)], o.seed + 80 + k * 3);
  }

  function epure(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, R = S * .3, cx = o.x, cy = o.y + S * .02, P = [];
    pen.cercle(cx, cy, R, { style: 'fin', seed: o.seed, epaisseur: 1.1 });
    for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + k / 5 * TAU; P.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); }
    trace(pen, P.concat([P[0]]), { seed: o.seed + 1, epaisseur: 1.1 });
    trace(pen, [P[0], P[2], P[4], P[1], P[3], P[0]], { seed: o.seed + 2, passes: [[.5, .8]] });
    /* les arcs de compas de la construction */
    P.forEach(function (p, i) { var q = P[(i + 1) % 5], l = dist(p, q), a = Math.atan2(q[1] - p[1], q[0] - p[0]); pen.s(curve(Formes.arc(p[0], p[1], l, a - .25, a + .25, 12)), .4, .7); pen.noeud(p[0], p[1], 2.2, { w: .6 }); });
    regle(pen, cx - R * 1.4, cy, cx + R * 1.4, cy, o.seed + 3, .4, .7, '4 2 1 2'); regle(pen, cx, cy - R * 1.4, cx, cy + R * 1.4, o.seed + 4, .4, .7, '4 2 1 2');
    /* un angle mesuré, et deux cotes */
    var a0 = -Math.PI / 2, a1 = -Math.PI / 2 + TAU / 5, arc = Formes.arc(cx, cy, R * .3, a0, a1, 20); pen.s(curve(arc), .7, 1); regle(pen, cx, cy, P[1][0], P[1][1], o.seed + 5, .45, .8);
    for (k = 1; k < 4; k++) { var aa = a0 + (a1 - a0) * k / 4; regle(pen, cx + Math.cos(aa) * R * .28, cy + Math.sin(aa) * R * .28, cx + Math.cos(aa) * R * .32, cy + Math.sin(aa) * R * .32, o.seed + 6 + k, .5); }
    coteMesure(pen, [P[2][0], P[2][1] + S * .09], [P[3][0], P[3][1] + S * .09], o.seed + 20);
    coteMesure(pen, [cx - R - S * .06, cy - R], [cx - R - S * .06, cy + R], o.seed + 30);
    mire(pen, cx, cy, 5, o.seed + 40);
  }

  /* ——— Deux animaux de plus ——— */

  function papillon(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, cy = o.y - S * .06, r = rng(o.seed), N1 = noise1(o.seed);
    var aile = function (s, ant) {
      var pts = ant ? [[.02, -.04], [.14, -.16], [.3, -.21], [.44, -.17], [.4, -.06], [.3, .03], [.14, .04], [.04, .01]] : [[.03, .02], [.18, .03], [.31, .1], [.3, .22], [.2, .3], [.1, .27], [.04, .12]];
      var P = crSample(pts.map(function (p) { return [cx + s * p[0] * S, cy + p[1] * S]; }).concat([[cx + s * pts[0][0] * S, cy + pts[0][1] * S]]), 1.5);
      pen.reserve(P);
      /* les nervures, de la base au bord */
      var base = [cx + s * S * .03, cy + (ant ? -.02 : .03) * S];
      for (var k = 0; k < P.length; k += Math.max(1, Math.round(P.length / 9))) pen.ruban([base, mixPt(base, P[k], .5), P[k]], [.7, .45, .3]);
      /* des bandes ondulées parallèles au bord, et le grain des écailles */
      for (var b = 1; b <= 4; b++) { var f = .35 + b * .13, B = P.map(function (p, i) { var q = mixPt(base, p, f + .02 * N1(i * .3 + b)); return q; }); pen.ruban(B, B.map(function (q, i) { return (b % 2 ? 1.3 : .6) * (.5 + .5 * Math.abs(Math.sin(i * .25 + b))); })); }
      pen.pointilles(P, { gap: 2, r: [.25, .5], densite: .45, fondu: { de: base, a: P[Math.round(P.length * .45)] }, seed: o.seed + (ant ? 3 : 5) + s });
      if (!ant) { var oc = [cx + s * S * .19, cy + S * .17]; [.05, .032, .016].forEach(function (rr, i) { if (i === 2) pen.dot(oc[0], oc[1], rr * S); else pen.s(curve(Formes.cercle(oc[0], oc[1], rr * S), true), i ? 1.2 : .7, 1); }); }
      else { var tc = [cx + s * S * .3, cy - S * .12]; pen.s(curve(Formes.cercle(tc[0], tc[1], S * .025), true), .8, 1); pen.f(curve(Formes.ellipse(tc[0], tc[1], S * .012, S * .02, s * .4), true), 1); }
      pen.ruban(P, P.map(function (p, i) { return 1.3; }));
      /* la frange au bord */
      for (k = 0; k < P.length; k += 2) { var q = P[k], c2 = mixPt(base, q, 1.04); pen.ruban([q, c2], [.4, .1]); }
    };
    [-1, 1].forEach(function (s) { aile(s, false); aile(s, true); });
    /* le corps velu, les antennes plumeuses */
    var C = Corps(function (t) { return [cx, cy - S * .09 + S * .27 * t]; }, profil([[0, S * .02], [.12, S * .028], [.3, S * .03], [.5, S * .026], [.8, S * .02], [1, S * .006]]));
    pen.reserve(C.bordPts(40));
    for (var k = 0; k < 140; k++) { var t = r(), u = (r() - .5) * 2, p = C.P(t, u), a = Math.PI / 2 + u * .8 + (r() - .5) * .5; pen.ruban([p, [p[0] + Math.cos(a) * 2.2, p[1] + Math.sin(a) * 2.2]], [.5, .1]); }
    for (k = 1; k < 6; k++) { var a2 = C.P(.3 + k * .12, -1), b2 = C.P(.3 + k * .12, 1); pen.ruban([a2, mixPt(a2, b2, .5), b2], [.3, .8, .3]); }
    [-1, 1].forEach(function (s) { var A = Formes.bezier([cx + s * 2, cy - S * .09], [cx + s * S * .05, cy - S * .17], [cx + s * S * .1, cy - S * .2], [cx + s * S * .14, cy - S * .2], 16); pen.ruban(A, A.map(function () { return .8; })); A.forEach(function (p, i) { if (i < 2 || i % 1) return; var l = S * .012 * Math.sin(Math.PI * i / 16); pen.ruban([p, [p[0] + s * l * .3, p[1] - l]], [.4, .1]); pen.ruban([p, [p[0] + s * l, p[1] - l * .2]], [.4, .1]); }); });
    /* l'épingle, et l'étiquette */
    var ep = [cx, cy - S * .02]; pen.ruban([[ep[0] + S * .025, ep[1] - S * .05], [ep[0] - S * .02, ep[1] + S * .05]], [.9, .9]); pen.reserve(Formes.cercle(ep[0] + S * .028, ep[1] - S * .056, S * .018)); sphere(pen, ep[0] + S * .028, ep[1] - S * .056, S * .018, { n: 5, w: .9, seed: o.seed + 9 });
    var et = [[cx - S * .13, o.y + S * .34], [cx + S * .13, o.y + S * .34], [cx + S * .13, o.y + S * .43], [cx - S * .13, o.y + S * .43]];
    trace(pen, et.concat([et[0]]), { seed: o.seed + 10, passes: [[.7, .9]] }); trace(pen, [[et[0][0] + 3, et[0][1] + 3], [et[1][0] - 3, et[1][1] + 3], [et[2][0] - 3, et[2][1] - 3], [et[3][0] + 3, et[3][1] - 3], [et[0][0] + 3, et[0][1] + 3]], { seed: o.seed + 11, passes: [[.35, .7]] });
    ecritureFine(pen, function (f, t) { return [et[0][0] + 7 + (S * .26 - 14) * t, et[0][1] + 6 + (S * .09 - 12) * f]; }, 2, o.seed + 12);
  }

  function manta(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), rot = -.18, c = Math.cos(rot), s = Math.sin(rot);
    var T = function (u, v) { return [o.x + (u * c - v * s) * S, o.y + (u * s + v * c) * S]; };
    /* le corps : un losange aux ailes en faux, vu de dessus, gravé d'un bout d'aile à l'autre */
    var avant = profil([[0, .07], [.12, .0], [.28, -.08], [.42, -.14], [.5, -.15], [.58, -.14], [.72, -.08], [.88, .0], [1, .07]]), arriere = profil([[0, .07], [.1, .055], [.22, .06], [.34, .09], [.44, .14], [.5, .15], [.56, .14], [.66, .09], [.78, .06], [.9, .055], [1, .07]]);
    var bout = function (t) { return 0; };
    var C = { haut: function () { return 1; }, bas: function () { return 1; }, P: function (t, u) { var x = -.48 + .96 * t, ya = avant(t) - bout(t), yb = arriere(t) - bout(t) * 1.4; return T(x, ya + (yb - ya) * (1 - u) / 2); } };
    var contour = chemin(function (t) { return C.P(t, 1); }, 80).concat(chemin(function (t) { return C.P(1 - t, -1); }, 80));
    /* la queue, derrière */
    var Q = chemin(function (t) { return T(Math.sin(t * 3) * .03, .13 + .3 * t); }, 30); pen.ruban(Q, Q.map(function (p, i) { return 2.2 * (1 - i / 30) + .2; }));
    pen.reserve(contour);
    pen.graver(C, { n: 26, w: 1.4, pas: 1 / 140, tremble: .3, seed: o.seed + 1, ton: function (t, u) { var epaule = Math.exp(-Math.pow((Math.abs(t - .5) - .12) / .06, 2) - Math.pow((u - .3) / .25, 2)); return Math.min(1, .55 + .35 * Math.pow(Math.abs(2 * t - 1), 2) + .2 * sstep(-u) - .55 * epaule); } });
    pen.ruban(contour, contour.map(function (p, i) { return i < 81 ? .9 : 1.4; }));
    /* les lobes céphaliques, la bouche, les yeux */
    [-1, 1].forEach(function (k) { var L = [T(k * .045, -.145), T(k * .07, -.19), T(k * .05, -.225), T(k * .028, -.17)]; pen.reserve(L); pen.hachures(L, { angle: 1.2, gap: 1.3, w: .5, seed: o.seed + 5 + k }); trace(pen, L.concat([L[0]]), { seed: o.seed + 7 + k, epaisseur: 1.1 }); var e = T(k * .06, -.13); pen.gomme(function () { pen.dot(e[0], e[1], S * .006); }); });
    pen.gomme(function () { pen.ruban([T(-.035, -.14), T(0, -.135), T(.035, -.14)], [.6, 1.2, .6]); });
    /* les reflets d'eau : quelques bulles au-dessus */
    for (var k = 0; k < 10; k++) { var b = T(-.3 + r() * .6, -.4 + r() * .15); pen.s(handCircle(b[0], b[1], S * (.004 + .008 * r()), o.seed + 30 + k, .1, 1.03), .5, .8); }
  }

  /* ——— Objets ——— */

  function plumeEncrier(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), cx = o.x - S * .1, base = o.y + S * .36;
    /* l'encrier : un pot trapu, son col, l'encre au bord */
    var E = Corps(function (t) { return [cx, base - S * .22 * (1 - t)]; }, profil([[0, S * .07], [.15, S * .075], [.35, S * .14], [.75, S * .15], [.92, S * .135], [1, S * .12]]));
    pen.reserve(E.bordPts(60));
    pen.graver(E, { n: 18, w: 1.3, pas: 1 / 50, seed: o.seed + 1, ton: function (t, u) { return .2 + .7 * sstep((u + .05) / .9) - .4 * Math.exp(-Math.pow((u + .5) / .15, 2)); } });
    pen.bord(E, { w: function (t, s) { return s > 0 ? 1.4 : .8; } });
    var col = Formes.ellipse(cx, base - S * .22, S * .07, S * .02, 0, 0, 40); pen.reserve(col); pen.f(curve(Formes.ellipse(cx, base - S * .218, S * .055, S * .013, 0), true), 1); pen.s(curve(col, true), 1.2, 1);
    pen.ruban([[cx - S * .2, base], [cx + S * .2, base]], [.8, .8]);
    /* la plume d'oie : un tuyau, puis les barbes de chaque côté */
    var t0 = [cx + S * .005, base - S * .24], t1 = [o.x + S * .38, o.y - S * .42], dx = t1[0] - t0[0], dy = t1[1] - t0[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    var rachis = chemin(function (t) { return [t0[0] + dx * t + nx * Math.sin(Math.PI * t) * L * .06, t0[1] + dy * t + ny * Math.sin(Math.PI * t) * L * .06]; }, 60);
    [-1, 1].forEach(function (s) {
      for (var k = 0; k < 70; k++) {
        var t = .22 + .76 * k / 70, p = rachis[Math.round(t * 60)], larg = L * (s > 0 ? .11 : .08) * Math.sin(Math.PI * Math.min(1, (t - .2) / .8)) * (1 - .3 * t), a = Math.atan2(uy, ux) + s * (1.1 - .5 * t) + (r() < .06 ? s * .25 : 0);
        var q = [p[0] + Math.cos(a) * larg, p[1] + Math.sin(a) * larg], m = mixPt(p, q, .5);
        pen.ruban(crSample([p, [m[0] - ux * larg * .12, m[1] - uy * larg * .12], q], 1), crSample([p, m, q], 1).map(function (pp, i, A) { return .55 * (1 - i / A.length) + .12; }));
      }
    });
    pen.ruban(rachis, rachis.map(function (p, i) { return 1.8 * (1 - i / 60) + .3; }));
    var bec = [t0[0] - ux * S * .05, t0[1] - uy * S * .05]; pen.ruban([bec, t0], [.4, 1.6]);
  }

  function bougie(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), cx = o.x, base = o.y + S * .3, top = o.y - S * .1, R = S * .06;
    /* le bougeoir : une coupelle et son anneau */
    var cp = Formes.ellipse(cx, base + S * .02, S * .24, S * .06, 0, 0, 60); pen.reserve(cp); pen.hachures(cp, { angle: .1, gap: 2, w: .5, seed: o.seed + 1 }); pen.s(curve(cp, true), 1.3, 1);
    pen.s(curve(Formes.ellipse(cx, base + S * .02, S * .17, S * .04, 0), true), .6, .9);
    pen.ruban(chemin(function (t) { var a = -Math.PI / 2 + t * TAU; return [cx + S * .3 + Math.cos(a) * S * .05, base + S * .02 + Math.sin(a) * S * .035]; }, 30), chemin(function () { return 0; }, 30).map(function () { return S * .012; }));
    /* la bougie, cylindre gravé, cratère fondu au sommet */
    var C = Corps(function (t) { return [cx, top + (base - top) * t]; }, function () { return R; });
    pen.reserve(C.bordPts(30)); pen.graver(C, { n: 10, w: 1.2, pas: 1 / 40, seed: o.seed + 2, ton: function (t, u) { return .1 + .7 * sstep((u + .1) / .9); } }); pen.bord(C, { w: function (t, s) { return s > 0 ? 1.3 : .8; } });
    var cr = Formes.ellipse(cx, top, R, R * .3, 0, 0, 30); pen.reserve(cr); pen.s(curve(cr, true), 1, 1); pen.s(curve(Formes.ellipse(cx, top + 1, R * .7, R * .18, 0), true), .5, .8);
    /* les coulures de cire, en relief (contour, pas d'encre pleine) */
    [[-.8, .35], [-.3, .55], [.45, .3], [.85, .7]].forEach(function (c, k) {
      var x = cx + c[0] * R, L = (base - top) * c[1], w = R * (.18 + .1 * r()), pts = chemin(function (t) { return [x + Math.sin(t * 4 + k) * 1.2, top + R * .25 + L * t]; }, 16);
      var G = pts.map(function (p, i) { return [p[0] - w * (1 - .3 * i / 16), p[1]]; }), D = pts.map(function (p, i) { return [p[0] + w * (1 - .3 * i / 16), p[1]]; });
      var goutte = Formes.cercle(pts[16][0], pts[16][1], w * 1.1, 0);
      pen.reserve(G.concat(D.slice().reverse())); pen.reserve(goutte);
      pen.ruban(G, G.map(function () { return .7; })); pen.ruban(D, D.map(function () { return 1.1; })); pen.s(curve(Formes.arc(pts[16][0], pts[16][1], w * 1.1, -.2, Math.PI + .2, 12)), 1, 1);
    });
    /* la mèche, la flamme et sa lueur */
    pen.ruban([[cx, top], [cx + 1, top - S * .03]], [1.4, 1]);
    var f0 = [cx + 1, top - S * .05], fl = [[f0[0], f0[1] - S * .1], [f0[0] + S * .03, f0[1] - S * .02], [f0[0], f0[1] + S * .025], [f0[0] - S * .03, f0[1] - S * .02]];
    pen.s(curve(fl, true), 1.2, 1); pen.f(curve(Formes.ellipse(f0[0], f0[1] + S * .002, S * .008, S * .02, 0), true), 1);
    for (var k = 0; k < 36; k++) { var a = k / 36 * TAU, l0 = S * .08, l1 = S * (.12 + .05 * r()); pen.ruban([[f0[0] + Math.cos(a) * l0, f0[1] - S * .03 + Math.sin(a) * l0], [f0[0] + Math.cos(a) * l1, f0[1] - S * .03 + Math.sin(a) * l1]], [.5, .05]); }
  }

  function miroirAncien(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, cx = o.x, cy = o.y + S * .02, a = S * .26, b = S * .36, ep = S * .045, r = rng(o.seed);
    /* le cadre : une bande ovale gravée, un rang de perles, des volutes en crête */
    var ext = Formes.ellipse(cx, cy, a + ep, b + ep, 0, 0, 100), int2 = Formes.ellipse(cx, cy, a, b, 0, 0, 100);
    var cadre = { haut: function () { return 1; }, bas: function () { return 1; }, P: function (t, u) { var an = t * TAU; return mixPt([cx + Math.cos(an) * (a + ep), cy + Math.sin(an) * (b + ep)], [cx + Math.cos(an) * a, cy + Math.sin(an) * b], (u + 1) / 2); } };
    pen.reserve(ext);
    pen.graver(cadre, { n: 8, w: 1.4, pas: 1 / 200, seed: o.seed + 1, ton: function (t, u) { var an = t * TAU; return .25 + .6 * sstep((Math.cos(an - .8) + .3) / 1.3) * (u > 0 ? 1 : .6); } });
    pen.s(curve(ext, true), 1.4, 1); pen.s(curve(int2, true), 1.1, 1);
    for (var k = 0; k < 64; k++) { var an = k / 64 * TAU; pen.noeud(cx + Math.cos(an) * (a + ep * 1.25), cy + Math.sin(an) * (b + ep * 1.25), S * .006, { forme: 'creux', w: .5 }); }
    /* la glace : sombre, des reflets en biais */
    pen.hachures(int2, { angle: .9, gap: 2.2, w: .5, op: .85, seed: o.seed + 2 });
    pen.gomme(function () { [[-.5, -.6, .5], [-.3, -.75, .35], [.25, .3, .25]].forEach(function (l) { pen.ruban([[cx + l[0] * a, cy + l[1] * b], [cx + (l[0] + l[2]) * a, cy + (l[1] + l[2] * 1.6) * b]], [.5, 3, .5]); }); });
    /* la crête : deux volutes et un coquillage */
    [-1, 1].forEach(function (s) { var sp = Formes.spirale(cx + s * S * .1, cy - b - ep - S * .03, S * .005, S * .045, 1.5, s > 0 ? Math.PI : 0); pen.ruban(sp, sp.map(function (p, i) { return .4 + 1.4 * i / sp.length; })); });
    var co = [cx, cy - b - ep - S * .04]; for (k = 0; k < 9; k++) { var aa = Math.PI + k / 8 * Math.PI; pen.ruban([[co[0], co[1] + S * .02], [co[0] + Math.cos(aa) * S * .06, co[1] + S * .02 + Math.sin(aa) * S * .06]], [1, .3]); }
    pen.s(curve(Formes.arc(co[0], co[1] + S * .02, S * .06, Math.PI, TAU, 20)), 1.1, 1);
    /* le pied */
    var pd = [[cx - S * .06, cy + b + ep], [cx + S * .06, cy + b + ep], [cx + S * .12, cy + b + ep + S * .06], [cx - S * .12, cy + b + ep + S * .06]];
    pen.reserve(pd); pen.hachures(pd, { angle: .2, gap: 1.6, w: .5, seed: o.seed + 3 }); trace(pen, pd.concat([pd[0]]), { seed: o.seed + 4, epaisseur: 1.2 });
  }

  function compas(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, tete = [o.x, o.y - S * .36], pA = [o.x - S * .2, o.y + S * .34], pB = [o.x + S * .2, o.y + S * .34];
    /* l'arc tracé sur la feuille, gradué */
    var R = dist(pA, pB), arc = Formes.arc(pA[0], pA[1], R, -.35, .35, 30); pen.ruban(arc, arc.map(function (p, i) { return .6 + .6 * Math.sin(Math.PI * i / 30); }));
    regle(pen, o.x - S * .46, o.y + S * .42, o.x + S * .46, o.y + S * .42, o.seed + 1, .6);
    for (var k = 0; k <= 30; k++) { var x = o.x - S * .45 + S * .9 * k / 30; regle(pen, x, o.y + S * .42, x, o.y + S * .42 - (k % 5 ? 3 : 7), o.seed + 10 + k, .45); }
    /* les deux branches, gravées, une pointe sèche et un porte-mine */
    [[pA, 1], [pB, -1]].forEach(function (c, i) {
      var b = c[0], dir = [b[0] - tete[0], b[1] - tete[1]], L = Math.hypot(dir[0], dir[1]);
      var Br = Corps(function (t) { return [tete[0] + dir[0] * t * .88, tete[1] + dir[1] * t * .88]; }, function (t) { return S * (.022 - .01 * t); });
      pen.reserve(Br.bordPts(40)); pen.graver(Br, { n: 7, w: 1.2, pas: 1 / 60, seed: o.seed + 40 + i, ton: function (t, u) { return .15 + .75 * sstep((u * c[1] + .1) / .9) - .4 * Math.exp(-Math.pow((u * c[1] + .5) / .15, 2)); } }); pen.bord(Br, { w: function (t, s) { return s === c[1] ? 1.3 : .7; } });
      var p88 = [tete[0] + dir[0] * .88, tete[1] + dir[1] * .88];
      if (i === 0) pen.ruban([p88, b], [S * .016, .3]);
      else { var mine = Corps(function (t) { return mixPt(p88, b, t); }, function (t) { return S * .012 * (1 - .8 * t * t); }); pen.reserve(mine.bordPts(20)); pen.hachures(mine.bordPts(20), { angle: 1, gap: 1.2, w: .5, seed: o.seed + 50 }); pen.bord(mine, { w: function () { return .8; } }); var bague = [mixPt(p88, b, .02), mixPt(p88, b, .14)]; pen.ruban(bague, [S * .03, S * .03]); }
    });
    /* la tête : un disque, sa vis, la poignée */
    pen.reserve(Formes.cercle(tete[0], tete[1], S * .045)); sphere(pen, tete[0], tete[1], S * .045, { n: 8, w: 1.1, seed: o.seed + 60 });
    pen.noeud(tete[0], tete[1], S * .012, { forme: 'double', w: .8 });
    var po = Corps(function (t) { return [tete[0], tete[1] - S * .04 - S * .07 * t]; }, function (t) { return S * (.012 + .006 * Math.abs(Math.sin(t * 9))); });
    pen.reserve(po.bordPts(20)); pen.graver(po, { n: 4, w: 1, pas: 1 / 30, seed: o.seed + 61, ton: function (t, u) { return .3 + .6 * sstep(u); } }); pen.bord(po, { w: function () { return .8; } });
  }

  /* ——— Abstraits ——— */

  function cerclesDeformes(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1, n: 26 }, o);
    var S = o.S, N2 = perlin(o.seed);
    for (var k = 1; k <= o.n; k++) {
      var R = S * .45 * k / o.n, f = k / o.n, P = chemin(function (t) { var a = t * TAU, d = 1 + .28 * f * f * fbm(N2, Math.cos(a) * 1.2 + 5, Math.sin(a) * 1.2 + f * .8, 3); return [o.x + Math.cos(a) * R * d, o.y + Math.sin(a) * R * d]; }, 160);
      pen.ruban(P, P.map(function (p, i) { return (.35 + .9 * Math.abs(Math.sin(i / 160 * TAU * 2 + k * .3))) * (k % 5 === 0 ? 1.6 : 1); }));
    }
  }

  function spiralePoints(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), d = [], th = 0, rr = S * .01;
    while (rr < S * .45) { var x = o.x + Math.cos(th) * rr, y = o.y + Math.sin(th) * rr, s = .5 + 3.2 * rr / (S * .45); d.push(circleD(x + (r() - .5) * .6, y + (r() - .5) * .6, s * (.85 + .3 * r()))); var pas = s * 2.6; th += pas / rr; rr = S * .01 + S * .045 * th / TAU; }
    pen.f(d.join(' '), 1);
    regle(pen, o.x, o.y, o.x + S * .46, o.y, o.seed + 1, .45, .7, '1.5 2.5'); carreau(pen, o.x, o.y, 3);
  }

  function filetPeche(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), NX = 11, NY = 10, G = [];
    /* un filet suspendu à une ligne, qui pend en poche ; quelques flotteurs */
    for (var j = 0; j <= NY; j++) { G.push([]); for (var i = 0; i <= NX; i++) { var u = i / NX - .5, v = j / NY; var x = o.x + u * S * (.88 - .35 * v * v) + Math.sin(v * 5 + u * 3) * S * .01, y = o.y - S * .4 + v * S * .7 + (1 - Math.pow(2 * u, 2)) * S * .14 * v + (r() - .5) * S * .008; G[j].push([x, y]); } }
    var maille = function (a, b) { var m = mixPt(a, b, .5); pen.ruban(crSample([a, [m[0] + (r() - .5) * 2, m[1] + 2], b], 1), crSample([a, m, b], 1).map(function () { return .75; })); };
    for (j = 0; j <= NY; j++) for (i = 0; i <= NX; i++) {
      if (j % 2 === 0 && i < NX) { if (j < NY) { maille(G[j][i], G[j + 1][i]); maille(G[j + 1][i], G[j][i + 1]); } }
      else if (j % 2 === 1 && j < NY && i < NX) { maille(G[j][i], G[j + 1][i + 1]); maille(G[j][i + 1], G[j + 1][i + 1]); }
      pen.dot(G[j][i][0], G[j][i][1], 1.3);
    }
    pen.ruban([[o.x - S * .48, o.y - S * .4], [o.x + S * .48, o.y - S * .4]], [2.4, 2.4]);
    [[-.32, .2], [.3, .3], [0, .5]].forEach(function (f, k) { var p = G[Math.round(f[1] * NY)][Math.round((f[0] + .5) * NX)]; pen.reserve(Formes.cercle(p[0], p[1], S * .03)); sphere(pen, p[0], p[1], S * .03, { n: 8, w: 1, seed: o.seed + 10 + k }); });
  }

  function neige(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed);
    var flocon = function (cx, cy, R, sd, style) {
      var rr = rng(sd), branches = [[.3 + .2 * rr(), .25 + .1 * rr(), .9], [.55 + .1 * rr(), .18 + .08 * rr(), .8], [.75, .12, .7]];
      for (var k = 0; k < 6; k++) {
        var a = -Math.PI / 2 + k / 6 * TAU, ca = Math.cos(a), sa = Math.sin(a);
        var P = function (u, v) { return [cx + (u * ca - v * sa) * R, cy + (u * sa + v * ca) * R]; };
        pen.ruban([P(0, 0), P(1, 0)], [R * .05, R * .025]);
        branches.forEach(function (b) { [-1, 1].forEach(function (s) { pen.ruban([P(b[0], 0), P(b[0] + b[1] * .6, s * b[1])], [R * .035, R * .015]); if (style) pen.ruban([P(b[0] + b[1] * .3, s * b[1] * .5), P(b[0] + b[1] * .55, s * b[1] * .2)], [R * .02, R * .01]); }); });
        if (style === 2) { var hx = []; for (var q = 0; q < 6; q++) { var aa = q / 6 * TAU + Math.PI / 6; hx.push(P(.92 + Math.cos(aa) * .08, Math.sin(aa) * .08)); } pen.s(polyD(hx, true), .6, 1); }
      }
      var H = []; for (k = 0; k < 6; k++) { var b2 = k / 6 * TAU + Math.PI / 6; H.push([cx + Math.cos(b2) * R * .2, cy + Math.sin(b2) * R * .2]); } pen.reserve(H); pen.s(polyD(H, true), R * .025 + .3, 1); pen.dot(cx, cy, R * .04);
    };
    flocon(o.x - S * .12, o.y - S * .1, S * .26, o.seed + 1, 1);
    flocon(o.x + S * .25, o.y + S * .2, S * .15, o.seed + 2, 2);
    flocon(o.x - S * .26, o.y + S * .3, S * .1, o.seed + 3, 0);
    for (var k = 0; k < 4; k++) { var p = [o.x + (r() - .5) * S * .9, o.y + (r() - .5) * S * .9], H = []; for (var q = 0; q < 6; q++) { var a = q / 6 * TAU; H.push([p[0] + Math.cos(a) * S * .015, p[1] + Math.sin(a) * S * .015]); } pen.s(polyD(H, true), .6, .9); }
  }

  /* ——— Les ornements des autocollants, en grand, et la tache de café gravée ——— */
  function ornementGrand(fn, v) { return function (pen, o) { o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o); var k = o.S / 160; pen.at('translate(' + (o.x - 80 * k) + ' ' + (o.y - 80 * k) + ') scale(' + k + ')', function () { fn(pen, o.seed, v); }); }; }
  function cafe(pen, o) {
    o = Object.assign({ x: 0, y: 0, S: 220, seed: 1 }, o);
    var S = o.S, r = rng(o.seed), N1 = noise1(o.seed);
    [[0, 0, .3, 1], [S * .1, S * .07, .26, .55]].forEach(function (c, k) {
      var R = S * c[2], a0 = r() * TAU, ouvert = k ? .75 : .93, pts = [], ws = [];
      for (var j = 0; j <= 160; j++) { var t = j / 160 * ouvert, a = a0 + t * TAU, rr = R * (1 + .03 * N1(t * 9 + k * 5)); pts.push([o.x + c[0] + Math.cos(a) * rr, o.y + c[1] + Math.sin(a) * rr]); ws.push(c[3] * S * .012 * (.3 + .7 * Math.abs(N1(t * 6 + 2 + k))) * Math.min(1, Math.sin(Math.PI * t / ouvert) * 4)); }
      pen.ruban(pts, ws);
      for (var q = 1; q < 4; q++) { var P2 = pts.map(function (p) { return [o.x + c[0] + (p[0] - o.x - c[0]) * (1 - q * .025), o.y + c[1] + (p[1] - o.y - c[1]) * (1 - q * .025)]; }); pen.ruban(P2, ws.map(function (w) { return w * .25; })); }
    });
    pen.pointilles(Formes.cercle(o.x, o.y, S * .28), { gap: 3.2, r: [.2, .5], densite: .18, seed: o.seed + 4 });
    /* la troisième, épaisse et baveuse : un anneau lourd, un fond qui a séché en flaque, une traînée */
    var bx = o.x - S * .17, by = o.y + S * .16, BR = S * .15, a0 = r() * TAU, PP = [], WW = [];
    for (var j = 0; j <= 180; j++) { var t = j / 180, a = a0 + t * TAU * 1.04, rr = BR * (1 + .07 * N1(t * 7 + 11)); PP.push([bx + Math.cos(a) * rr, by + Math.sin(a) * rr]); WW.push(S * (.012 + .03 * Math.pow(Math.abs(N1(t * 4 + 5)), 1.5))); }
    pen.ruban(PP, WW);
    pen.pointilles(Formes.cercle(bx, by, BR * .92), { gap: 2.2, r: [.3, .8], densite: .5, seed: o.seed + 6 });
    pen.tache(bx + BR * .45, by + BR * .55, BR * .32, { gouttes: 0, agitation: .3, seed: o.seed + 7 });
    var tr = PP[150], ta = Math.atan2(tr[1] - by, tr[0] - bx) + Math.PI / 2;
    for (var q2 = 0; q2 < 5; q2++) { var off = (q2 - 2) * S * .008, L2 = S * (.1 + .06 * r()), tr2 = [tr[0] - Math.sin(ta) * off, tr[1] + Math.cos(ta) * off], P3 = chemin(function (t) { return [tr2[0] + Math.cos(ta) * L2 * t + Math.sin(t * 3) * 1.5, tr2[1] + Math.sin(ta) * L2 * t + S * .03 * t * t]; }, 16); pen.ruban(P3, P3.map(function (p, i) { return S * .009 * (1 - i / 16) * (.5 + r()); })); }
    pen.coulure(bx - BR * .2, by + BR * .95, S * .1, { w: S * .02, goutte: true, seed: o.seed + 9 });
    pen.eclaboussures(o.x, o.y, S * .36, { n: 10, taille: .7, seed: o.seed + 5 });
  }

  /* ═════════════════════ Le menu d'un livre (images 17, et un peu 10, 15, 16) ═════════════════════
     Un axe vertical, du titre du livre jusqu'aux étiquettes. Un tronçon par chapitre : son dessin posé sur l'axe,
     sa boîte de texte d'un côté puis de l'autre, et autour tout un décor de construction (cadres, cercles en
     pointillé, nœuds, petits carrés, mires, poussière d'encre). Le décor vient du tirage du chapitre : il ne
     change jamais, ne grossit pas quand le chapitre se remplit ; ajouter un chapitre ajoute un tronçon.
     menuPlan(chapitres, o) → les positions (pour poser les boîtes HTML) ; menuDecor(pen, plan) → le dessin. */
  /* La banque d'illustrations : chacune se dessine dans un carré de côté S centré en (x, y).
     vertical : la version debout, pour l'axe du menu (la baleine plonge). */
  var ILLUSTRATIONS = {}, FAMILLES_ILLUS = { animaux: 'Animaux', espace: 'Ciel et espace', mer: 'La mer', vegetal: 'Le végétal', livres: 'Livres', instruments: 'Instruments', objets: 'Objets', signes: 'Signes', encre: 'Encre et ornements', science: 'Esthétique scientifique', abstraits: 'Abstraits' };
  function illus(id, nom, famille, fn) { ILLUSTRATIONS[id] = { id: id, nom: nom, famille: famille, dessin: fn }; }
  illus('baleine', 'Baleine', 'animaux', function (pen, x, y, S, sd, vertical) { if (vertical) baleine(pen, { x: x + S * .08, y: y - S * .56, L: S * .82, angle: Math.PI / 2 + .12, seed: sd }); else baleine(pen, { x: x - S * .49, y: y - S * .04, L: S * .78, seed: sd }); });
  illus('meduse', 'Méduse', 'animaux', function (pen, x, y, S, sd) { meduse(pen, { x: x, y: y, S: S * .95, seed: sd }); });
  illus('poulpe', 'Poulpe', 'animaux', function (pen, x, y, S, sd) { poulpe(pen, { x: x, y: y, S: S * .95, seed: sd }); });
  illus('nuee', 'Nuée d’oiseaux', 'animaux', function (pen, x, y, S, sd) { nuee(pen, { x: x, y: y, S: S * .95, seed: sd }); });
  illus('banc', 'Banc de poissons', 'animaux', function (pen, x, y, S, sd) { banc(pen, { x: x, y: y, S: S * .95, seed: sd }); });
  illus('soleil', 'Soleil', 'espace', function (pen, x, y, S, sd) { soleil(pen, { x: x, y: y, R: S * .2, seed: sd }); });
  illus('trou-noir', 'Trou noir', 'espace', function (pen, x, y, S, sd) { trouNoir(pen, { x: x, y: y, R: S * .13, seed: sd }); });
  illus('anneaux', 'Planète à anneaux', 'espace', function (pen, x, y, S, sd) { planeteAnneaux(pen, { x: x, y: y, R: S * .18, seed: sd }); });
  illus('geante', 'Géante gazeuse', 'espace', function (pen, x, y, S, sd) { geante(pen, { x: x, y: y, R: S * .36, seed: sd }); });
  illus('lune', 'Lune', 'espace', function (pen, x, y, S, sd) { lune(pen, { x: x, y: y, R: S * .34, seed: sd }); });
  illus('galaxie', 'Galaxie', 'espace', function (pen, x, y, S, sd) { galaxie(pen, { x: x, y: y, R: S * .4, seed: sd }); });
  illus('orbites', 'Sphère et orbites', 'espace', function (pen, x, y, S, sd) { orbites(pen, { x: x, y: y, R: S * .19, seed: sd }); });
  illus('constellation', 'Constellation', 'espace', function (pen, x, y, S, sd) { constellation(pen, { x: x, y: y, R: S * .34, seed: sd }); });
  illus('rose', 'Rose des vents', 'instruments', function (pen, x, y, S, sd) { rose(pen, { x: x, y: y, R: S * .34, seed: sd }); });
  illus('pile', 'Pile de livres', 'livres', function (pen, x, y, S, sd) { pileLivres(pen, { x: x, y: y, S: S * .9, seed: sd }); });
  illus('manuscrit', 'Manuscrit ouvert', 'livres', function (pen, x, y, S, sd) { manuscrit(pen, { x: x, y: y - S * .04, S: S * .98, seed: sd }); });
  illus('etagere', 'Étagère', 'livres', function (pen, x, y, S, sd) { etagere(pen, { x: x, y: y, S: S * .95, seed: sd }); });
  illus('parchemin', 'Parchemin', 'livres', function (pen, x, y, S, sd) { parchemin(pen, { x: x, y: y, S: S * .95, seed: sd }); });
  illus('grimoire', 'Grimoire fermé', 'livres', function (pen, x, y, S, sd) { grimoire(pen, { x: x - S * .03, y: y, S: S * .9, seed: sd }); });
  illus('encrier', 'Encre renversée', 'encre', function (pen, x, y, S, sd) { encrier(pen, { x: x, y: y - S * .06, R: S * .2, seed: sd }); });
  illus('cafe', 'Tache de café', 'encre', function (pen, x, y, S, sd) { cafe(pen, { x: x, y: y, S: S, seed: sd }); });
  illus('anneaux-sonores', 'Anneaux sonores', 'encre', function (pen, x, y, S, sd) { ornementGrand(ornAnneaux, 1)(pen, { x: x, y: y, S: S * .95, seed: sd }); });
  illus('sceau', 'Sceau technique', 'encre', function (pen, x, y, S, sd) { ornementGrand(ornSceau, 2)(pen, { x: x, y: y, S: S * .9, seed: sd }); });
  illus('reseau', 'Réseau', 'encre', function (pen, x, y, S, sd) { var k = S * 1.15 / 200; pen.at('translate(' + (x - 55 * k) + ' ' + (y - 100 * k) + ') scale(' + k + ')', function () { ornReseau(pen, sd, 2); }); });
  illus('montagne', 'Montagne de points', 'science', function (pen, x, y, S, sd) { montagne(pen, { x: x, y: y, S: S * .95, seed: sd }); });
  illus('fils', 'Les fils', 'signes', function (pen, x, y, S, sd) { fils(pen, { x: x, y: y, S: S * .95, seed: sd }); });
  var carre = function (fn, k) { return function (pen, x, y, S, sd) { fn(pen, { x: x, y: y, S: S * (k || .95), seed: sd }); }; };
  illus('phases', 'Phases de la lune', 'espace', carre(phases));
  illus('eclipse', 'Éclipse', 'espace', carre(eclipse));
  illus('vague', 'Vague', 'mer', carre(vague));
  illus('phare', 'Phare dans la brume', 'mer', carre(phare));
  illus('ancre', 'Ancre et cordage', 'mer', carre(ancre, .9));
  illus('nautile', 'Nautile', 'mer', carre(nautile));
  illus('arbre', 'Arbre et racines', 'vegetal', carre(arbre, .78));
  illus('fougere', 'Fougère qui se déroule', 'vegetal', carre(fougere));
  illus('champignon', 'Champignons et mycélium', 'vegetal', carre(champignon));
  illus('armillaire', 'Sphère armillaire', 'instruments', carre(armillaire, .9));
  illus('astrolabe', 'Astrolabe', 'instruments', carre(astrolabe, .9));
  illus('sablier', 'Sablier', 'instruments', carre(sablier, .9));
  illus('lanterne', 'Lanterne', 'instruments', carre(lanterne, .9));
  illus('longue-vue', 'Longue-vue', 'instruments', carre(longueVue, .95));
  illus('cle', 'Clé ancienne', 'instruments', carre(cle, .95));
  illus('labyrinthe', 'Labyrinthe', 'signes', carre(labyrinthe));
  illus('noeud', 'Nœud de trèfle', 'signes', carre(noeudMarin, .9));
  illus('lorenz', 'Attracteur de Lorenz', 'science', carre(lorenz));
  illus('phyllotaxie', 'Phyllotaxie', 'science', carre(phyllotaxie));
  illus('courbes', 'Courbes de niveau', 'science', carre(courbesNiveau));
  illus('globe', 'Globe de points', 'science', carre(globePoints));
  illus('ondes', 'Ondes empilées', 'science', carre(ondes));
  illus('helice', 'Double hélice', 'science', carre(helice));
  illus('papillon', 'Papillon de nuit épinglé', 'animaux', carre(papillon, .95));
  illus('manta', 'Raie manta', 'animaux', carre(manta, .95));
  illus('plume', 'Plume et encrier', 'objets', carre(plumeEncrier, .95));
  illus('bougie', 'Bougie qui fond', 'objets', carre(bougie, .95));
  illus('miroir', 'Miroir ancien', 'objets', carre(miroirAncien, .9));
  illus('compas', 'Compas de géomètre', 'objets', carre(compas, .95));
  illus('spectre', 'Spectre en raies', 'science', carre(spectre));
  illus('sismographe', 'Sismographe', 'science', carre(sismographe));
  illus('neurones', 'Réseau de neurones', 'science', carre(neurones));
  illus('carte-ciel', 'Carte du ciel', 'science', carre(carteCiel));
  illus('orbites-mesures', 'Orbites mesurées', 'science', carre(orbitesMesurees));
  illus('harmonographe', 'Harmonographe', 'science', carre(harmonographe));
  illus('coupe', 'Coupe géologique', 'science', carre(coupeGeologique, .9));
  illus('epure', 'Épure géométrique', 'science', carre(epure, .95));
  illus('cercles', 'Cercles qui se déforment', 'abstraits', carre(cerclesDeformes));
  illus('spirale', 'Spirale de points', 'abstraits', carre(spiralePoints));
  illus('filet', 'Mailles de filet', 'abstraits', carre(filetPeche, .95));
  illus('neige', 'Cristaux de neige', 'abstraits', carre(neige, .95));
  var DESSINS_MENU = {}; Object.keys(ILLUSTRATIONS).forEach(function (k) { DESSINS_MENU[k] = function (pen, x, y, S, sd) { ILLUSTRATIONS[k].dessin(pen, x, y, S, sd, true); }; });
  function menuPlan(chapitres, o) {
    o = Object.assign({ w: 390, axe: 195, tete: 200, boiteW: 160, S: 236, decal: 34, min: 280, marge: 16, fin: 270 }, o);
    var y = o.tete, T = chapitres.map(function (c, i) {
      var cote = i % 2 ? -1 : 1, bh = c.boiteH || 120, H = Math.max(o.min, bh + 96, o.S + 40);
      var bx = cote > 0 ? Math.min(o.w - o.marge - o.boiteW, o.axe + 26) : Math.max(o.marge, o.axe - 26 - o.boiteW);
      var t = { i: i, y0: y, y1: y + H, cote: cote, seed: c.seed || hash('chapitre' + i), dessin: c.dessin,
        centre: [o.axe - cote * o.decal, y + H * .5 + 6], S: o.S,
        boite: { x: bx, y: y + 34, w: o.boiteW, h: bh }, noeud: [o.axe, y + 34 + 14] };
      y += H; return t;
    });
    return Object.assign({}, o, { troncons: T, finY: y, h: y + o.fin });
  }
  function carreau(pen, x, y, s) { pen.f(polyD([[x - s / 2, y - s / 2], [x + s / 2, y - s / 2], [x + s / 2, y + s / 2], [x - s / 2, y + s / 2]], true), 1); }
  function regle(pen, x0, y0, x1, y1, sd, w, op, dash) { pen.s(handLine(x0, y0, x1, y1, sd, { amp: .12, bow: .25, over: 1.2 }), w || .55, op == null ? .85 : op, dash); }
  function mire(pen, x, y, s, sd) { pen.s(handCircle(x, y, s * .55, sd, .1, 1.02), .55, .9); regle(pen, x - s, y, x + s, y, sd + 1, .5); regle(pen, x, y - s, x, y + s, sd + 2, .5); }
  function poussiere(pen, a, b, n, larg, sd) {
    var r = rng(sd), d = [];
    for (var i = 0; i < n; i++) { var t = Math.pow(r(), .7), p = mixPt(a, b, t), s = (r() - .5) * larg * (1 - t * .6) * 2; d.push(circleD(p[0] + s * .6 + Math.sin(t * 7) * larg * .4, p[1] + s, .25 + 1 * Math.pow(r(), 4) * (1 - t))); }
    pen.f(d.join(' '), 1);
  }
  function menuDecor(pen, P, o) {
    o = o || {};
    var ax = P.axe, sd0 = o.seed || 7;
    /* l'axe, d'un seul trait fin, du titre aux étiquettes */
    regle(pen, ax, 34, ax, P.finY + 150, sd0, .8, 1);
    /* la tête : une flèche, un cercle en pointillé autour du titre, deux carrés */
    pen.f(polyD([[ax, 22], [ax - 4.5, 34], [ax + 4.5, 34]], true), 1);
    pen.s(curve(Formes.arc(ax, 112, 74, Math.PI * .62, Math.PI * 2.38, 80)), .6, .8, '2 3.2');
    regle(pen, ax - 118, 112, ax + 118, 112, sd0 + 3, .5, .5);
    carreau(pen, ax - 74, 112, 4); carreau(pen, ax + 74, 112, 4);
    pen.noeud(ax, 186, 3.2, { w: .8 });
    P.troncons.forEach(function (T) {
      var sd = T.seed, r = rng(sd), c = T.cote, cx = T.centre[0], cy = T.centre[1], S = T.S, B = T.boite;
      /* le dessin */
      var Dn = DESSINS_MENU[T.dessin] || DESSINS_MENU.rose; Dn(pen, cx, cy, S * .92, sd);
      /* le nœud du chapitre et le fil vers sa boîte */
      var bxIn = c > 0 ? B.x : B.x + B.w;
      regle(pen, ax, T.noeud[1], bxIn - c * 2, T.noeud[1], sd + 1, .55, .9);
      pen.noeud(ax, T.noeud[1], 4.2, { w: .9, forme: r() < .5 ? 'creux' : 'double' });
      /* un cercle en pointillé, ouvert, autour du dessin */
      var R = S * (.52 + .12 * r()), a0 = r() * TAU;
      pen.s(curve(Formes.arc(cx, cy, R, a0, a0 + Math.PI * (1.1 + .6 * r()), 90)), .55, .75, r() < .5 ? '1.6 3' : '5 3.5');
      /* un cadre partiel (comme la vague de l'image 17) ou des équerres */
      var fw = S * (.42 + .1 * r()), fh = S * (.5 + .12 * r()), fx = cx - fw / 2 + (r() - .5) * 20, fy = cy - fh / 2 + (r() - .5) * 20;
      if (r() < .5) {
        regle(pen, fx, fy, fx + fw, fy, sd + 4, .6); regle(pen, fx + fw, fy, fx + fw, fy + fh, sd + 5, .6); regle(pen, fx, fy + fh, fx + fw, fy + fh, sd + 6, .6); regle(pen, fx, fy, fx, fy + fh, sd + 7, .6);
        carreau(pen, fx + fw, fy, 4.4); carreau(pen, fx, fy + fh, 4.4);
      } else {
        [[fx, fy, 1, 1], [fx + fw, fy + fh, -1, -1]].forEach(function (q, k) { regle(pen, q[0], q[1], q[0] + q[2] * 16, q[1], sd + 8 + k, .7, 1); regle(pen, q[0], q[1], q[0], q[1] + q[3] * 16, sd + 10 + k, .7, 1); });
      }
      /* des lignes de construction qui traversent l'axe */
      var nl = 2 + Math.floor(r() * 2);
      for (var k = 0; k < nl; k++) {
        var ly = T.y0 + (T.y1 - T.y0) * (.25 + .6 * r()), l0 = ax - (40 + 110 * r()) * (r() < .5 ? 1 : .4), l1 = ax + (40 + 110 * r()) * (r() < .5 ? 1 : .4);
        if (ly > B.y - 8 && ly < B.y + B.h + 8) { if (c > 0) l1 = Math.min(l1, B.x - 6); else l0 = Math.max(l0, B.x + B.w + 6); }
        regle(pen, l0, ly, l1, ly, sd + 20 + k, .5, .55, r() < .35 ? '1.5 2.5' : 'none');
        var bout = r(); if (bout < .4) carreau(pen, r() < .5 ? l0 : l1, ly, 3.6); else if (bout < .7) pen.noeud(r() < .5 ? l0 : l1, ly, 2.2, { w: .6 }); else pen.dot(r() < .5 ? l0 : l1, ly, 1.3);
      }
      /* une verticale secondaire, du côté du dessin */
      var vx = ax - c * (90 + 50 * r()), v0 = T.y0 + 20 + 60 * r(), v1 = v0 + 80 + 100 * r();
      if (vx > 8 && vx < P.w - 8) { regle(pen, vx, v0, vx, v1, sd + 30, .5, .6); carreau(pen, vx, v1, 3.4); pen.noeud(vx, v0, 2, { w: .6 }); }
      /* sur l'axe : de petits carrés et des anneaux */
      for (k = 0; k < 2; k++) carreau(pen, ax, T.y0 + (T.y1 - T.y0) * (.62 + .3 * r()), 3.6 + r() * 1.4);
      pen.noeud(ax, T.y1 - 10, 2.6, { w: .7 });
      /* une mire, et une traînée de poussière d'encre qui s'échappe du dessin */
      var mx = cx + c * (S * .45) * (r() < .5 ? 1 : -1), my = cy + (r() - .5) * S * .8;
      if (mx > 14 && mx < P.w - 14) mire(pen, mx, my, 6, sd + 40);
      var pa = [cx + (r() - .5) * S * .3, cy + S * .15], pb = [cx - c * S * (.5 + .3 * r()), cy + S * (.5 + .2 * r())];
      poussiere(pen, pa, pb, 220, 11, sd + 50);
      if (r() < .6) { var qa = [cx + c * S * .2, cy - S * .3], qb = [cx + c * S * (.45 + .2 * r()), cy - S * (.55 + .15 * r())]; poussiere(pen, qa, qb, 90, 6, sd + 51); }
      /* un petit losange, parfois */
      if (r() < .5) { var lx = ax + c * (20 + r() * 30), lyy = T.y1 - 40 - r() * 40; pen.s(polyD([[lx, lyy - 4], [lx + 3, lyy], [lx, lyy + 4], [lx - 3, lyy]], true), .6, .9); }
    });
    /* la fin : la flèche vers les étiquettes */
    var fy = P.finY + 150;
    pen.f(polyD([[ax, fy + 12], [ax - 4.5, fy], [ax + 4.5, fy]], true), 1);
    carreau(pen, ax, P.finY + 40, 4); pen.noeud(ax, P.finY + 90, 3, { w: .8 });
    regle(pen, ax - 60, P.finY + 90, ax + 60, P.finY + 90, sd0 + 9, .5, .5, '1.5 2.5');
  }

  g.Encre = {
    THEMES: THEMES, STROKE: STROKE, CONTOURS: CONTOURS, FONDS: FONDS, DETAILS: DETAILS, SIGIL_M1: SIGIL_M1,
    hash: hash, rng: rng, Pen: Pen, note: note, sigil: sigil, icon: icon, sticker: sticker, check: check, draw: draw,
    handRect: handRect, handCircle: handCircle, handLine: handLine,
    /* v2 */
    VERSION: 2, STYLES: STYLES, Formes: Formes, noise1: noise1, curve: curve,
    wobble: wobble, handPath: handPath, plumePath: plumePath, fillPath: fillPath, hatchSegs: hatchSegs,
    toSVG: toSVG, toCanvas: toCanvas, dessin: dessin, svg: svg, canvas: canvas,
    contour: contour, handBlob: handBlob, profil: profil, ruban: ruban, Corps: Corps, Gravures: { baleine: baleine, neige: neige, filetPeche: filetPeche, spiralePoints: spiralePoints, cerclesDeformes: cerclesDeformes, compas: compas, miroir: miroirAncien, bougie: bougie, plumeEncrier: plumeEncrier, manta: manta, papillon: papillon, epure: epure, coupeGeologique: coupeGeologique, harmonographe: harmonographe, orbitesMesurees: orbitesMesurees, carteCiel: carteCiel, neurones: neurones, sismographe: sismographe, spectre: spectre, corde: corde, phases: phases, eclipse: eclipse, vague: vague, phare: phare, ancre: ancre, nautile: nautile, arbre: arbre, fougere: fougere, champignon: champignon, labyrinthe: labyrinthe, noeudMarin: noeudMarin, lorenz: lorenz, phyllotaxie: phyllotaxie, courbesNiveau: courbesNiveau, globePoints: globePoints, ondes: ondes, helice: helice, armillaire: armillaire, astrolabe: astrolabe, sablier: sablier, lanterne: lanterne, longueVue: longueVue, cle: cle, rose: rose, galaxie: galaxie, orbites: orbites, encrier: encrier, pileLivres: pileLivres, manuscrit: manuscrit, etagere: etagere, parchemin: parchemin, grimoire: grimoire, montagne: montagne, fils: fils, meduse: meduse, poulpe: poulpe, nuee: nuee, banc: banc, sphere: sphere, soleil: soleil, trouNoir: trouNoir, planeteAnneaux: planeteAnneaux, geante: geante, lune: lune, constellation: constellation }, menuPlan: menuPlan, menuDecor: menuDecor, DESSINS_MENU: Object.keys(DESSINS_MENU), ILLUSTRATIONS: ILLUSTRATIONS, FAMILLES_ILLUS: FAMILLES_ILLUS, sceauLivre: sceauLivre, sceauRayon: sceauRayon, livreExemple: livreExemple, reglerDetail: function (k) { DETAIL = k || 1; }, autocollant: autocollant, AUTOCOLLANTS_CATALOGUE: AUTOS, AUTOCOLLANTS_ORDRE: AUTO_ORDRE, FAMILLES: FAMILLES, matiere: matiere, FOND_DESSIN: FOND_DESSIN, AUTOCOLLANTS: { oeil: 'Œil', cle: 'Clé', etoile: 'Étoile', cafe: 'Café', hachures: 'Hachures' }
  };
})(typeof window !== 'undefined' ? window : globalThis);
