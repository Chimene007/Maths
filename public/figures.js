// Moteur de figures : construit les points d'une figure géométrique à partir d'une description (JSON)
// puis la dessine en SVG / PNG. Les longueurs et angles demandés sont respectés exactement.
const Figures = (() => {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1], norm = a => Math.hypot(a[0], a[1]);
  const unit = a => { const n = norm(a); if (n < 1e-12) throw new Error("vecteur nul"); return mul(a, 1 / n); };
  const rot = (a, deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; };
  const R = x => Math.round(x * 100) / 100;

  function interDroites(L1, L2) {
    const det = L1.d[0] * L2.d[1] - L1.d[1] * L2.d[0];
    if (Math.abs(det) < 1e-9) throw new Error("deux droites parallèles ne se coupent pas");
    const w = sub(L2.p, L1.p), t = (w[0] * L2.d[1] - w[1] * L2.d[0]) / det;
    return add(L1.p, mul(L1.d, t));
  }
  const projeter = (P, L) => { const u = unit(L.d); return add(L.p, mul(u, dot(sub(P, L.p), u))); };

  function construire(spec) {
    const P = {};
    const pt = n => { if (!P[n]) throw new Error("point inconnu : " + n); return P[n]; };
    const ligne = d => {
      if (Array.isArray(d)) return {p: pt(d[0]), d: sub(pt(d[1]), pt(d[0]))};
      if (d && d.parallele) return {p: pt(d.par), d: sub(pt(d.parallele[1]), pt(d.parallele[0]))};
      if (d && d.perp) { const v = sub(pt(d.perp[1]), pt(d.perp[0])); return {p: pt(d.par), d: [-v[1], v[0]]}; }
      if (d && d.mediatrice) { const a = pt(d.mediatrice[0]), b = pt(d.mediatrice[1]), v = sub(b, a); return {p: mul(add(a, b), .5), d: [-v[1], v[0]]}; }
      if (d && d.bissectrice) { const [a, b, c] = d.bissectrice.map(pt), u = add(unit(sub(a, b)), unit(sub(c, b))); return {p: b, d: norm(u) < 1e-9 ? [-(a[1] - b[1]), a[0] - b[0]] : u}; }
      throw new Error("droite non reconnue");
    };
    for (const def of spec.points || []) {
      const n = def.nom; if (!n) throw new Error("point sans nom");
      let v;
      if (def.xy) v = def.xy.map(Number);
      else if (def.polaire) v = add(pt(def.polaire[0]), rot([Number(def.polaire[1]), 0], Number(def.polaire[2])));
      else if (def.distances) {
        const [a, ra, b, rb, cote] = def.distances, A = pt(a), B = pt(b), AB = sub(B, A), d = norm(AB);
        if (d < 1e-9 || d > ra + rb + 1e-9 || d < Math.abs(ra - rb) - 1e-9) throw new Error("triangle impossible avec ces longueurs (point " + n + ")");
        const x = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - x * x)), base = add(A, mul(AB, x / d)), nrm = mul([-AB[1], AB[0]], h / d);
        const haut = add(base, nrm), bas = sub(base, nrm);
        v = (cote === "bas") === (haut[1] < bas[1]) ? haut : bas;
        if (cote !== "bas") v = haut[1] >= bas[1] ? haut : bas;
      }
      else if (def.milieu) v = mul(add(pt(def.milieu[0]), pt(def.milieu[1])), .5);
      else if (def.projete) v = projeter(pt(def.projete[0]), ligne([def.projete[1], def.projete[2]]));
      else if (def.centreGravite) v = mul(def.centreGravite.map(pt).reduce(add), 1 / def.centreGravite.length);
      else if (def.symetrique) v = sub(mul(pt(def.symetrique[1]), 2), pt(def.symetrique[0]));
      else if (def.symetriqueAxe) { const p = pt(def.symetriqueAxe[0]), h = projeter(p, ligne([def.symetriqueAxe[1], def.symetriqueAxe[2]])); v = sub(mul(h, 2), p); }
      else if (def.surSegment) { const a = pt(def.surSegment[0]), b = pt(def.surSegment[1]); v = add(a, mul(sub(b, a), Number(def.surSegment[2]))); }
      else if (def.translation) v = add(pt(def.translation[0]), sub(pt(def.translation[2]), pt(def.translation[1])));
      else if (def.surCercle) v = add(pt(def.surCercle[0]), rot([Number(def.surCercle[1]), 0], Number(def.surCercle[2])));
      else if (def.inter) v = interDroites(ligne(def.inter[0]), ligne(def.inter[1]));
      else if (def.interCercle) {
        const L = ligne(def.interCercle[0]), O = pt(def.interCercle[1]), r = Number(def.interCercle[2]), u = unit(L.d), w = sub(L.p, O);
        const b = dot(w, u), c = dot(w, w) - r * r, disc = b * b - c;
        if (disc < 0) throw new Error("la droite ne coupe pas le cercle (point " + n + ")");
        v = add(L.p, mul(u, -b + (Number(def.interCercle[3]) === 2 ? 1 : -1) * Math.sqrt(disc)));
      }
      if (!v || v.some(x => !isFinite(x))) throw new Error("point impossible à construire : " + n);
      P[n] = v;
    }
    return P;
  }

  const W = 560, M = 34;
  function svgFigure(spec) {
    const P = construire(spec), pt = n => { if (!P[n]) throw new Error("point inconnu : " + n); return P[n]; };
    const cercles = (spec.cercles || []).map(c => ({o: pt(c.centre), r: c.rayon != null ? Number(c.rayon) : norm(sub(pt(c.passePar), pt(c.centre)))}));
    const xs = Object.values(P).map(p => p[0]), ys = Object.values(P).map(p => p[1]);
    cercles.forEach(c => { xs.push(c.o[0] - c.r, c.o[0] + c.r); ys.push(c.o[1] - c.r, c.o[1] + c.r); });
    if (!xs.length) throw new Error("figure vide");
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), bw = Math.max(x1 - x0, 1e-6), bh = Math.max(y1 - y0, 1e-6);
    const k = Math.min((W - 2 * M) / bw, 400 / bh), H = Math.round(bh * k + 2 * M);
    const X = x => M + (x - x0) * k + (W - 2 * M - bw * k) / 2, Y = y => M + (y1 - y) * k, S = p => [R(X(p[0])), R(Y(p[1]))];
    const out = [];
    const trait = (a, b, dash) => { const [p, q] = [S(a), S(b)]; out.push(`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#000" stroke-width="1.6"${dash ? ' stroke-dasharray="6 4"' : ""}/>`); };
    // droites et demi-droites : découpées au cadre
    const cadre = [x0 - bw * .08, x1 + bw * .08, y0 - bh * .08, y1 + bh * .08];
    const decouper = (p, d, t0) => {
      let a = t0, b = 1e9;
      for (const [i, lo, hi] of [[0, cadre[0], cadre[1]], [1, cadre[2], cadre[3]]]) {
        if (Math.abs(d[i]) < 1e-12) { if (p[i] < lo || p[i] > hi) return null; continue; }
        let u = (lo - p[i]) / d[i], v = (hi - p[i]) / d[i]; if (u > v) [u, v] = [v, u];
        a = Math.max(a, u); b = Math.min(b, v);
      }
      return a < b ? [add(p, mul(d, a)), add(p, mul(d, b))] : null;
    };
    for (const [a, b] of spec.droites || []) { const A = pt(a), r = decouper(A, sub(pt(b), A), -1e9); if (r) trait(r[0], r[1]); }
    for (const [a, b] of spec.demiDroites || []) { const A = pt(a), r = decouper(A, sub(pt(b), A), 0); if (r) trait(r[0], r[1]); }
    for (const [a, b] of spec.segments || []) trait(pt(a), pt(b));
    for (const [a, b] of spec.pointilles || []) trait(pt(a), pt(b), true);
    for (const c of cercles) out.push(`<circle cx="${S(c.o)[0]}" cy="${S(c.o)[1]}" r="${R(c.r * k)}" fill="none" stroke="#000" stroke-width="1.6"/>`);
    // angles droits
    for (const [a, v, b] of spec.anglesDroits || []) {
      const V = pt(v), u = unit(sub(pt(a), V)), w = unit(sub(pt(b), V)), e = 12 / k, p = [add(V, mul(u, e)), add(add(V, mul(u, e)), mul(w, e)), add(V, mul(w, e))].map(S);
      out.push(`<polyline points="${p.map(q => q.join(",")).join(" ")}" fill="none" stroke="#000" stroke-width="1.2"/>`);
    }
    // arcs d'angle
    for (const [a, v, b, txt] of spec.angles || []) {
      const V = pt(v), ua = unit(sub(pt(a), V)), ub = unit(sub(pt(b), V)), r = 26 / k, s0 = S(add(V, mul(ua, r))), s1 = S(add(V, mul(ub, r)));
      const cross = ua[0] * ub[1] - ua[1] * ub[0];
      out.push(`<path d="M ${s0[0]} ${s0[1]} A ${R(r * k)} ${R(r * k)} 0 0 ${cross > 0 ? 0 : 1} ${s1[0]} ${s1[1]}" fill="none" stroke="#000" stroke-width="1.2"/>`);
      if (txt) { const m = unit(add(ua, ub)), t = S(add(V, mul(m, 44 / k))); out.push(`<text x="${t[0]}" y="${t[1] + 5}" font-size="14" text-anchor="middle" font-family="Arial,sans-serif">${esc(txt)}</text>`); }
    }
    // codage des segments égaux
    (spec.egaux || []).forEach((groupe, gi) => {
      for (const [a, b] of groupe) {
        const A = S(pt(a)), B = S(pt(b)), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], d = unit([B[0] - A[0], B[1] - A[1]]), nrm = [-d[1], d[0]];
        for (let i = 0; i <= gi; i++) { const c = [m[0] + d[0] * (i - gi / 2) * 6, m[1] + d[1] * (i - gi / 2) * 6]; out.push(`<line x1="${R(c[0] - nrm[0] * 6)}" y1="${R(c[1] - nrm[1] * 6)}" x2="${R(c[0] + nrm[0] * 6)}" y2="${R(c[1] + nrm[1] * 6)}" stroke="#000" stroke-width="1.4"/>`); }
      }
    });
    // points et noms
    const noms = Object.keys(P), cg = mul(noms.map(n => P[n]).reduce(add, [0, 0]), 1 / noms.length), sans = new Set(spec.sansNom || []);
    for (const n of noms) {
      const s = S(P[n]); out.push(`<circle cx="${s[0]}" cy="${s[1]}" r="2.4" fill="#000"/>`);
      if (sans.has(n)) continue;
      let v = sub(P[n], cg); v = norm(v) < 1e-9 ? [1, 1] : unit(v);
      out.push(`<text x="${R(s[0] + v[0] * 15)}" y="${R(s[1] - v[1] * 15 + 5)}" font-size="17" font-style="italic" text-anchor="middle" font-family="Times New Roman,serif">${esc(n)}</text>`);
    }
    return {svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${out.join("")}</svg>`, w: W, h: H};
  }
  const esc = t => String(t).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));

  function compiler(expr) {
    let e = String(expr).replace(/\s+/g, "").replace(/\^/g, "**").replace(/π|\bpi\b/g, "Math.PI").replace(/\bln\(/g, "Math.log(").replace(/\b(sqrt|exp|sin|cos|tan|abs)\(/g, "Math.$1(").replace(/\be\b/g, "Math.E");
    if (!/^[0-9x+\-*/().,]*$/.test(e.replace(/Math\.(PI|E|log|sqrt|exp|sin|cos|tan|abs)/g, ""))) throw new Error("expression non autorisée : " + expr);
    return new Function("x", "return " + e);
  }
  function svgCourbe(spec) {
    const c = spec.courbe, f = compiler(c.f), a = Number(c.xmin), b = Number(c.xmax);
    if (!(b > a)) throw new Error("xmin doit être inférieur à xmax");
    const pts = []; for (let i = 0; i <= 400; i++) { const x = a + (b - a) * i / 400; let y; try { y = f(x); } catch (e) { y = NaN; } pts.push([x, isFinite(y) && Math.abs(y) < 1e6 ? y : NaN]); }
    const ys = pts.map(p => p[1]).filter(isFinite).concat(0); if (ys.length < 3) throw new Error("la fonction n'est pas définie sur cet intervalle");
    let y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = (y1 - y0) * .1 || 1; y0 -= pad; y1 += pad;
    const H = 380, L = 50, X = x => L + (x - a) / (b - a) * (W - L - 20), Y = y => 20 + (y1 - y) / (y1 - y0) * (H - 50);
    const pas = r => { const m = r / 8, p = Math.pow(10, Math.floor(Math.log10(m))); return [1, 2, 5, 10].map(q => q * p).find(q => q >= m); };
    const out = [], px = pas(b - a), py = pas(y1 - y0), ax = Math.min(Math.max(0, a), b), ay = Math.min(Math.max(0, y0), y1);
    for (let x = Math.ceil(a / px) * px; x <= b + 1e-9; x += px) { out.push(`<line x1="${R(X(x))}" y1="20" x2="${R(X(x))}" y2="${H - 30}" stroke="#e2e6ee"/><text x="${R(X(x))}" y="${R(Y(ay) + 16)}" font-size="11" text-anchor="middle" font-family="Arial">${R(x)}</text>`); }
    for (let y = Math.ceil(y0 / py) * py; y <= y1 + 1e-9; y += py) { out.push(`<line x1="${L}" y1="${R(Y(y))}" x2="${W - 20}" y2="${R(Y(y))}" stroke="#e2e6ee"/><text x="${R(X(ax) - 6)}" y="${R(Y(y) + 4)}" font-size="11" text-anchor="end" font-family="Arial">${R(y)}</text>`); }
    out.push(`<line x1="${L}" y1="${R(Y(ay))}" x2="${W - 20}" y2="${R(Y(ay))}" stroke="#000" stroke-width="1.5"/><line x1="${R(X(ax))}" y1="20" x2="${R(X(ax))}" y2="${H - 30}" stroke="#000" stroke-width="1.5"/>`);
    let d = "", pen = false; for (const [x, y] of pts) { if (!isFinite(y) || y < y0 || y > y1) { pen = false; continue; } d += (pen ? "L" : "M") + R(X(x)) + " " + R(Y(y)) + " "; pen = true; }
    out.push(`<path d="${d}" fill="none" stroke="#1f3a5f" stroke-width="2.2"/>`);
    if (c.nom) { const q = pts.filter(p => isFinite(p[1]) && p[1] >= y0 && p[1] <= y1).slice(-12)[0]; if (q) out.push(`<text x="${R(X(q[0]) - 6)}" y="${R(Y(q[1]) - 8)}" font-size="15" font-style="italic" text-anchor="end" font-family="Times New Roman,serif">${esc(c.nom)}</text>`); }
    for (const m of spec.marques || []) { out.push(`<circle cx="${R(X(m.x))}" cy="${R(Y(m.y))}" r="3.5" fill="#c0392b"/>${m.nom ? `<text x="${R(X(m.x) + 8)}" y="${R(Y(m.y) - 8)}" font-size="15" font-style="italic" font-family="Times New Roman,serif">${esc(m.nom)}</text>` : ""}`); }
    return {svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>${out.join("")}</svg>`, w: W, h: H};
  }
  const svg = spec => { if (!spec || typeof spec !== "object") throw new Error("construction invalide"); return spec.courbe ? svgCourbe(spec) : svgFigure(spec); };
  async function png(spec) {
    const r = svg(spec), url = URL.createObjectURL(new Blob([r.svg], {type: "image/svg+xml"})), im = new Image();
    await new Promise((ok, ko) => { im.onload = ok; im.onerror = () => ko(new Error("dessin impossible")); im.src = url; });
    const c = document.createElement("canvas"); c.width = r.w * 2; c.height = r.h * 2;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url); return {src: c.toDataURL("image/png"), w: r.w, h: r.h};
  }
  return {construire, svg, png};
})();
if (typeof module !== "undefined") module.exports = Figures;
