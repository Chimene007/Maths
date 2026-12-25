(() => {
const ID = {etab:"Établissement",annee:"Année scolaire",classe:"Classe (ex. 4ème, 2nde C)",titre:"Titre (ex. Deuxième devoir du premier trimestre)",duree:"Durée",coef:"Coefficient",prof:"Professeur",chap:"Chapitres au programme",nbpb:"Nombre de problèmes",nbq:"Nombre de questions au total",cible:"Points de la grille (hors perfectionnement)",cp:"Points de perfectionnement (CP)"};
const LONG = ["chap","contexte","tache"], $ = id => document.getElementById("e-" + id);
const init = () => ({v:{nbpb:"3", nbq:"16", cible:"90", cp:"10"}, pbs:[]});
let d = init(), vueC = false;
try { d = JSON.parse(localStorage.getItem("epreuve")) || d; } catch (e) {}
const num = x => parseFloat(String(x ?? 0).replace(",", ".")) || 0;
const f = x => String(Math.round(x * 100) / 100).replace(".", ",");
const qs = () => d.pbs.flatMap(p => p.qs);
const CYC = c => /^\s*[3-6]\s*(e|è|é)/i.test(c || "") ? 1 : 2;
const cfg = () => CYC(d.v.classe) === 1 ? {V:{ca:.5, cm:.5, co:.5}, cible:{ca:40, cm:60, co:80}} : {V:{ca:.5, cm:.75, co:1}, cible:{ca:40, cm:40, co:40}};
const un = (q, k) => (String(q[k] || "").match(/│/g) || []).length || num(q["n" + k]);
const som = (L, k) => L.reduce((a, q) => a + un(q, k), 0);
const pts = q => ["ca", "cm", "co"].reduce((a, k) => a + un(q, k) * cfg().V[k], 0);
function champ(par, t, o, k, long) {
  const l = document.createElement("label"), i = document.createElement(long ? "textarea" : "input");
  l.textContent = t; i.value = o[k] ?? ""; i.oninput = () => { o[k] = i.value; maj(); }; l.append(i); par.append(l);
}
function bloc(par, t, det) {
  const f = document.createElement(det ? "details" : "fieldset"), l = document.createElement(det ? "summary" : "legend");
  l.textContent = t; f.append(l); par.append(f); return f;
}
function bouton(par, t, fn) {
  const b = document.createElement("button"); b.type = "button"; b.textContent = t;
  b.onclick = () => { if (b.textContent === "Confirmer ?") fn(); else b.textContent = "Confirmer ?"; }; par.append(b);
}
function figure(par, o) {
  const w = document.createElement("div"); w.className = "fig";
  const l = document.createElement("label"), i = document.createElement("input");
  l.textContent = "Figure (photo ou image)"; i.type = "file"; i.accept = "image/*";
  i.onchange = async () => { if (!i.files[0]) return; try { o.img = await compresser(i.files[0], 800, 0.72); dessiner(); } catch (er) { dire(er.message); } };
  w.append(l, i);
  const fa = document.createElement("details"), sm = document.createElement("summary"), ta = document.createElement("textarea");
  sm.textContent = "✨ Figure automatique"; fa.append(sm); fa.open = !!o.spec && !o.img;
  ta.placeholder = "Décrivez la figure (ex. Triangle ABC rectangle en A avec AB = 6 cm et AC = 8 cm ; I milieu de [BC])";
  ta.value = o.fdesc || o.intro || o.enonce || ""; ta.oninput = () => { o.fdesc = ta.value; };
  const appliquer = async spec => {
    try { o.spec = spec; o.img = await Figures.png(spec); dessiner(); dire(spec.remarque ? "Figure dessinée. Remarque : " + spec.remarque : "Figure dessinée : vérifiez-la."); }
    catch (er) { delete o.img; dessiner(); dire("Construction impossible : " + er.message + ". Corrigez la description ou la construction."); }
  };
  const b1 = document.createElement("button"); b1.type = "button"; b1.className = "btn ia"; b1.textContent = "Dessiner avec l’IA";
  b1.onclick = async () => { const r = await api("figure", {description: ta.value}); if (r) appliquer(r.resultat); };
  const av = document.createElement("details"), sv = document.createElement("summary"), js = document.createElement("textarea"), b2 = document.createElement("button");
  sv.textContent = "Construction (avancé, gratuit)"; js.value = o.spec ? JSON.stringify(o.spec, null, 1) : ""; js.rows = 6; js.spellcheck = false;
  b2.type = "button"; b2.textContent = "Redessiner d’après la construction";
  b2.onclick = () => { try { appliquer(JSON.parse(js.value)); } catch (er) { dire("Construction illisible : " + er.message); } };
  av.append(sv, js, b2); fa.append(ta, b1, av); w.append(fa);
  if (o.img) {
    const im = document.createElement("img"); im.src = o.img.src; w.append(im);
    const b = document.createElement("button"); b.type = "button"; b.textContent = "Retirer la figure"; b.onclick = () => { delete o.img; dessiner(); }; w.append(b);
  }
  par.append(w);
}
function dessiner() {
  $("champs").innerHTML = ""; $("pbs").innerHTML = "";
  const h = bloc($("champs"), "En-tête et situation");
  for (const [k, t] of Object.entries(ID)) champ(h, t, d.v, k, k === "chap");
  champ(h, "Contexte", d.v, "contexte", true); champ(h, "Tâche", d.v, "tache", true);
  d.pbs.forEach((p, n) => {
    const g = bloc($("pbs"), "Problème " + (n + 1));
    champ(g, "Introduction du problème (données, figure)", p, "intro", true); figure(g, p);
    p.qs.forEach((q, m) => {
      const e = bloc(g, "Question " + (q.num || m + 1), true);
      champ(e, "Numéro (ex. 3. a)", q, "num"); champ(e, "Énoncé", q, "enonce", true); figure(e, q); champ(e, "Corrigé", q, "corrige", true);
      for (const [c, t] of [["ca","Analyser (Identifier…)"],["cm","Mathématiser (Utiliser…)"],["co","Opérer (Trouver…)"]]) {
        champ(e, t, q, c, true); champ(e, "Unités (comptées d’après les barres │ du texte ci-dessus, sinon ce nombre)", q, "n" + c);
      }
      bouton(e, "Supprimer la question", () => { p.qs.splice(m, 1); dessiner(); });
    });
    const b = document.createElement("button"); b.type = "button"; b.textContent = "+ Question";
    b.onclick = () => { p.qs.push({}); dessiner(); }; g.append(b);
    bouton(g, "Supprimer le problème", () => { d.pbs.splice(n, 1); dessiner(); });
  });
  maj();
}
const NOM = {ca:"Ca", cm:"Cm", co:"Co"};
function ligneRecap(L, lbl) {
  const c = CYC(d.v.classe), V = cfg().V, r = ["", lbl];
  for (const k of ["ca", "cm", "co"]) { const u = som(L, k); r.push(c === 1 ? `${u} ${NOM[k].toUpperCase()} soit ${f(u * V[k])} pts` : `${String(u).padStart(2, "0")} ${NOM[k]} → ${f(u * V[k])} points`); }
  return [...r, f(L.reduce((a, q) => a + pts(q), 0)) + " pts"];
}
function contenu() {
  const v = d.v, c = CYC(v.classe), V = cfg().V, out = [["t", vueC ? (c === 1 ? "CORRIGÉ-TYPE ET GRILLE DE CORRECTION" : "GRILLE ET NORMES DE CORRECTION") : (v.titre || "ÉPREUVE DE MATHÉMATIQUES").toUpperCase()]];
  out.push(["p", [v.etab, "Année scolaire : " + (v.annee || "……"), "Classe : " + (v.classe || "……"), "Durée : " + (v.duree || "……"), "Coefficient : " + (v.coef || "……"), v.prof && "Professeur : " + v.prof].filter(Boolean).join("  |  ")]);
  if (!vueC) {
    out.push(["s", "Contexte"], ["p", v.contexte || ""], ["s", "Tâche"], ["p", v.tache || ""]);
    d.pbs.forEach((p, n) => { out.push(["h", "Problème " + (n + 1)]); if (p.intro) out.push(["p", p.intro]); if (p.img) out.push(["img", p.img]); p.qs.forEach(q => { out.push(["p", (q.num || "") + "  " + (q.enonce || "")]); if (q.img) out.push(["img", q.img]); }); });
    return out;
  }
  out.push(["s", v.titre || ""]);
  const L = qs(), S = L.reduce((a, q) => a + pts(q), 0), cp = num(v.cp);
  const cell = (q, k, mot) => (q[k] || "") + "\n" + f(un(q, k) * V[k]) + " pt(s)";
  const rows = [c === 1 ? ["N°","Éléments de réponses","Analyser (CA)","Mathématiser (CM)","Opérer (CO)","Total"]
    : ["N°","Éléments de réponse","Capacité « Analyser »\n1 Ca → 0,5 pt","Capacité « Mathématiser »\n1 Cm → 0,75 pt","Capacité « Opérer »\n1 Co → 1 pt","Total"]];
  if (c === 2) rows.push(["", "", "Le candidat :", "Le candidat :", "Le candidat :", ""]);
  d.pbs.forEach((p, n) => {
    const tp = p.qs.reduce((a, q) => a + pts(q), 0);
    rows.push(["Problème " + (n + 1) + " : " + f(tp) + (c === 1 ? " pts" : " points"), "", "", "", "", ""]);
    p.qs.forEach(q => rows.push([q.num || "", q.corrige || "", cell(q, "ca"), cell(q, "cm"), cell(q, "co"), f(pts(q)) + " pts"]));
    rows.push(ligneRecap(p.qs, (c === 1 ? "Récapitulatif problème " : "Total problème ") + (n + 1)));
  });
  if (c === 1) {
    out.push(["p", `Barème : ${f(S)} points répartis en CA (analyser) ${f(som(L,"ca") * V.ca)} pts, CM (mathématiser) ${f(som(L,"cm") * V.cm)} pts, CO (opérer) ${f(som(L,"co") * V.co)} pts, auxquels s’ajoute le critère de perfectionnement CP (${f(cp)} points), soit ${f(S + cp)} points. Chaque démarche de pensée est affectée de 0,5 point.`]);
    out.push(["p", "Remarques à l’attention du correcteur : " + (v.remarques || "(1) toute formulation équivalente et correcte est acceptée ; (2) les tracés sont acceptés à ±1 mm et ±1° près.")]);
    rows.push(["", "Récapitulatif général", ...ligneRecap(L, "").slice(2)], ["", "Perfectionnement (CP)", "", "", "", f(cp) + " pts"], ["", "TOTAL GÉNÉRAL", "", "", "", f(S + cp) + " pts"]);
    out.push(["table", rows]);
    const N = som(L,"ca") + som(L,"cm") + som(L,"co");
    out.push(["p", `Consignes générales : CA + CM + CO = T (total des points obtenus aux questions, sur ${f(S)}). Le CP est accordé si N ≥ 40 (N = nombre de démarches de pensée réussies sur les ${N} démarches). Note finale sur ${f(S + cp)} = T + CP ; note sur 20 = (note sur ${f(S + cp)}) ÷ ${f((S + cp) / 20)}, arrondie à l’unité supérieure.`]);
  } else {
    rows.push(["", "Récapitulatif des trois problèmes", ...ligneRecap(L, "").slice(2)]);
    out.push(["table", rows], ["h", "Critère de perfectionnement"],
      ["p", "Trois indicateurs à observer pour attribuer les points du critère de perfectionnement (" + f(cp) + " points) : lisibilité de la copie ; propreté de la copie ; originalité de la production."],
      ["p", "Soit N le total des notes sur " + f(S) + " et P la note relative au critère de perfectionnement.\n• Si N < 40, alors P = 0.\n• Si 40 ≤ N < 60, alors 0 ≤ P ≤ 5 : 2 points pour un indicateur observé ; 4 points pour deux indicateurs observés ; 5 points pour les trois indicateurs observés.\n• Si N ≥ 60, alors 0 ≤ P ≤ 10 : 4 points pour un indicateur observé ; 7 points pour deux indicateurs observés ; 10 points pour les trois indicateurs observés."],
      ["p", "Total de l’épreuve : " + f(S + cp) + " pts"], ["h", "Recommandations d’ordre général"],
      ["p", "• Lire attentivement la production de chaque candidat.\n• Pour chaque consigne, présenter la note obtenue par le candidat dans la marge comme suit : Ca + Cm + Co = T.\n• Mettre la note de perfectionnement en haut de la copie, à côté de la note sur " + f(S) + " et déduire la note finale sur " + f(S + cp) + " puis sur 20, arrondie à l’unité supérieure."]);
  }
  return out;
}
function maj() {
  let plein = false;
  try { localStorage.setItem("epreuve", JSON.stringify(d)); } catch (er) { plein = true; }
  const S = qs().reduce((a, q) => a + pts(q), 0), cible = num(d.v.cible);
  const U = cfg().cible, uu = ["ca","cm","co"].filter(k => som(qs(), k) !== U[k]).map(k => `${NOM[k]} ${som(qs(), k)}/${U[k]}`);
  $("alerte").textContent = qs().length && (S !== cible || uu.length) ? `Attention : la grille totalise ${f(S)} points sur ${f(cible)}` + (uu.length ? " (unités : " + uu.join(", ") + ")" : "") + ". Ajustez les barres │." : "";
  const nums = qs().map(q => parseInt(q.num)).filter(n => !isNaN(n)); let saut = "";
  for (let i = 1; i < nums.length; i++) if (nums[i] > nums[i - 1] + 1) { saut = ` Numérotation : saut de ${nums[i - 1]} à ${nums[i]}.`; break; }
  $("alerte").textContent = ($("alerte").textContent + saut + (plein ? " Stockage du téléphone plein : enregistrez ce document dans votre compte ou retirez des figures." : "")).trim();
  const tags = {t:"h1", h:"h2", s:"h3", p:"div"};
  $("apercu").classList.toggle("corrige", vueC);
  $("vE").classList.toggle("on", !vueC); $("vC").classList.toggle("on", vueC);
  $("apercu").replaceChildren(...contenu().map(([t, x]) => {
    if (t === "img") { const im = document.createElement("img"); im.src = x.src; im.style.maxWidth = "100%"; return im; }
    if (t !== "table") { const e = document.createElement(tags[t]); e.textContent = x; return e; }
    const tb = document.createElement("table");
    x.forEach((r, i) => { const tr = tb.insertRow(); r.forEach((c, j) => { const td = document.createElement(i ? "td" : "th"); td.textContent = c; if (r.length > 1 && !r.slice(1).some(Boolean) && !j) td.colSpan = 6; else if (r.length > 1 && !r.slice(1).some(Boolean)) return; tr.append(td); }); });
    return tb;
  }));
}
const dire = t => { $("info").textContent = t; };
const api = (action, plus) => Compte.api(action, plus, dire);
$("creer").onclick = async () => {
  const v = d.v;
  if (!v.classe || !v.chap) return $("info").textContent = "Indiquez la classe et les chapitres.";
  const r = await api("epreuve", {mode:"creer", cadre:{cycle:CYC(v.classe), classe:v.classe, titre:v.titre, duree:v.duree, chapitres:v.chap, nombreProblemes:num(v.nbpb) || 3, nombreQuestions:num(v.nbq) || 16}});
  if (!r) return;
  const R = r.resultat; v.contexte = String(R.contexte || ""); v.tache = String(R.tache || "");
  d.pbs = (R.problemes || []).map(p => ({intro:String(p.intro || ""), qs:(p.questions || []).map(q => ({num:String(q.num || ""), enonce:String(q.enonce || "")}))}));
  vueC = false; dessiner();
};
$("corriger").onclick = async () => {
  const L = qs().filter(q => q.enonce);
  if (!L.length) return $("info").textContent = "Ajoutez d’abord des questions.";
  for (let i = 0; i < L.length; i += 6) {            // lots de 6 questions
    const lot = L.slice(i, i + 6);
    const r = await api("epreuve", {mode:"corriger", ex:{cycle:CYC(d.v.classe), contexte:d.v.contexte, introductions:d.pbs.map(p => p.intro), questions:lot.map(q => ({num:q.num, enonce:q.enonce}))}});
    if (!r) return dessiner();
    lot.forEach((q, j) => { const x = (r.resultat.questions || [])[j] || {};
      q.corrige = String(x.corrige || ""); for (const c of ["ca","cm","co"]) { q[c] = String(x[c] || ""); q["n" + c] = String(Math.max(0, Math.round(num(x["n" + c])))); } });
    dessiner();
  }
  vueC = true; maj();
};
$("plus").onclick = () => { d.pbs.push({intro:"", qs:[{}]}); dessiner(); };
$("vE").onclick = () => { vueC = false; maj(); };
$("vC").onclick = () => { vueC = true; maj(); };
$("pdf").onclick = () => window.print();
$("vider").onclick = e => { const b = e.target; if (b.textContent !== "Tout effacer ?") { b.textContent = "Tout effacer ?"; return; } b.textContent = "Nouvelle épreuve"; d = init(); dessiner(); window.dispatchEvent(new CustomEvent("nouveau", {detail: "epreuve"})); };
$("word").onclick = async () => {
  if (!window.docx) return alert("Connectez-vous à Internet puis rechargez la page.");
  const {Document, Packer, Paragraph, HeadingLevel, Table, TableRow, TableCell, WidthType, PageOrientation, ImageRun} = docx, niv = {t:HeadingLevel.TITLE, h:HeadingLevel.HEADING_1, s:HeadingLevel.HEADING_2};
  const paras = x => String(x).split("\n").map(l => new Paragraph({text:l}));
  const image = x => { const w = Math.min(x.w, 480); return new Paragraph({children: [new ImageRun({data: Uint8Array.from(atob(x.src.split(",")[1]), c => c.charCodeAt(0)), type: x.src.startsWith("data:image/png") ? "png" : "jpg", transformation: {width: w, height: Math.round(x.h * w / x.w)}})]}); };
  const children = contenu().flatMap(([t, x]) => t === "img" ? [image(x)] : t === "table"
    ? [new Table({width:{size:100, type:WidthType.PERCENTAGE}, rows:x.map(r => new TableRow({children:r.map(c => new TableCell({children:paras(c)}))}))})]
    : x.split("\n").map(l => new Paragraph({text:l, heading:niv[t]})));
  const blob = await Packer.toBlob(new Document({sections:[{properties:{page:{size:{orientation:vueC ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT}}}, children}]}));
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = vueC ? "corrige-et-grille.docx" : "epreuve.docx"; a.click();
};
dessiner();
$("importer").onchange = async ev => {
  const fichiers = [...ev.target.files].slice(0, 3); ev.target.value = "";
  if (!fichiers.length) return;
  dire("Préparation des photos…");
  try {
    const images = (await Promise.all(fichiers.map(f => compresser(f, 1600, 0.8)))).map(x => x.src.split(",")[1]);
    const r = await api("epreuve", {mode: "importer", images});
    if (!r) return;
    const R = r.resultat, en = R.entete || {};
    for (const k of ["etab", "annee", "classe", "titre", "duree", "coef"]) if (en[k]) d.v[k] = String(en[k]);
    d.v.contexte = String(R.contexte || ""); d.v.tache = String(R.tache || "");
    d.pbs = (R.problemes || []).map(p => ({intro: String(p.intro || ""), qs: (p.questions || []).map(q => ({num: String(q.num || ""), enonce: String(q.enonce || "")}))}));
    vueC = false; dessiner(); dire("Épreuve importée : relisez-la, puis ajoutez les figures.");
  } catch (er) { dire(er.message); }
};
window.addEventListener("programme", ev => {
  if (ev.detail.cible !== "epreuve") return;
  const c = ev.detail.classe, s = ev.detail.sa, [du, co] = DEFAUTS[c] || ["", ""];
  Object.assign(d.v, {classe: c, chap: s.titre + " : " + s.conn, duree: du, coef: co});
  dessiner(); Nav.aller("epreuve");
});
window.Docs = window.Docs || {};
Docs.epreuve = {lire: () => d, ecrire: x => { d = x; vueC = false; dessiner(); }};

})();
