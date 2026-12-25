(() => {
const SECTIONS = {
 "Éléments d’identification": {etab:"Établissement",classe:"Classe",prof:"Professeur",annee:"Année scolaire",effectif:"Effectif",groupes:"Nombre de groupes",date:"Date",sa:"Situation d’apprentissage (SA)",seq:"Séquence",duree:"Durée"},
 "Éléments de planification": {cd:"Compétences disciplinaires",ct:"Compétence transdisciplinaire",cx:"Compétences transversales",conn:"Connaissances et techniques",strat:"Stratégies",mat:"Matériel",pre:"Prérequis"},
 "Introduction": {sit:"Activité 0 : mise en situation"},
 "Retour et projection": {eval:"Évaluation",maison:"Exercices de maison",docs:"Documents utilisés"}
};
const PARTIES = {enonce:"Énoncé",duree:"Stratégie et durée (TI / TG / TC)",res:"Résultats attendus",retenir:"À retenir"};
const LONGS = ["cd","ct","cx","conn","strat","mat","pre","sit","eval","maison","docs"];
const $ = id => document.getElementById("f-" + id);
let d = {v:{strat:"Travail individuel (TI), en petits groupes (TG), collectif (TC)"}, c:[]};
try { d = JSON.parse(localStorage.getItem("fiche")) || d; } catch (e) {}

function champ(parent, titre, obj, cle, long) {
  const l = document.createElement("label"), i = document.createElement(long ? "textarea" : "input");
  l.textContent = titre; i.value = obj[cle] || "";
  i.oninput = () => { obj[cle] = i.value; maj(); };
  l.append(i); parent.append(l);
}
function bloc(parent, titre) {
  const f = document.createElement("fieldset"), l = document.createElement("legend");
  l.textContent = titre; f.append(l); parent.append(f); return f;
}
function dessiner() {
  $("champs").innerHTML = ""; $("consignes").innerHTML = "";
  for (const [titre, champs] of Object.entries(SECTIONS)) {
    const f = bloc($("champs"), titre);
    for (const [k, t] of Object.entries(champs)) champ(f, t, d.v, k, LONGS.includes(k));
  }
  d.c.forEach((c, n) => {
    const f = bloc($("consignes"), "Réalisation " + (n + 1));
    champ(f, "Titre", c, "titre");
    for (const [k, t] of Object.entries(PARTIES)) champ(f, t, c, k, true);
    const b = document.createElement("button");
    b.type = "button"; b.textContent = "Supprimer";
    b.onclick = () => { if (b.textContent === "Confirmer ?") { d.c.splice(n, 1); dessiner(); } else b.textContent = "Confirmer ?"; };
    f.append(b);
  });
  maj();
}
// Liste ordonnée [type, texte] commune à l'aperçu, au PDF et à Word
function contenu() {
  const out = [["t", "FICHE PÉDAGOGIQUE"]];
  const section = nom => {
    out.push(["h", nom]);
    for (const [k, t] of Object.entries(SECTIONS[nom])) out.push(["p", t + " : " + (d.v[k] || "……")]);
  };
  section("Éléments d’identification"); section("Éléments de planification"); section("Introduction");
  out.push(["h", "Réalisation"]);
  d.c.forEach(c => {
    out.push(["s", c.titre || "Consigne"]);
    for (const [k, t] of Object.entries(PARTIES)) if (c[k]) out.push(["s", t], ["p", c[k]]);
  });
  section("Retour et projection");
  return out;
}
function maj() {
  try { localStorage.setItem("fiche", JSON.stringify(d)); } catch (e) {}
  const tags = {t:"h1", h:"h2", s:"h3", p:"div"};
  $("apercu").replaceChildren(...contenu().map(([type, txt]) => {
    const e = document.createElement(tags[type]); e.textContent = txt; return e;
  }));
}
$("decoupe").onclick = () => {
  const blocs = $("colle").value.split(/^(?=\s*(?:Consigne|Activité)\b)/im).filter(x => x.trim());
  blocs.forEach(x => {
    const [titre, ...reste] = x.trim().split("\n");
    d.c.push(reste.length ? {titre, enonce: reste.join("\n").trim()} : {enonce: titre});
  });
  $("colle").value = ""; dessiner();
};
$("plus").onclick = () => { d.c.push({}); dessiner(); };
$("pdf").onclick = () => window.print();
$("vider").onclick = e => {
  const b = e.target;
  if (b.textContent !== "Tout effacer ?") { b.textContent = "Tout effacer ?"; return; }
  b.textContent = "Nouvelle fiche"; d = {v:{}, c:[]}; dessiner(); window.dispatchEvent(new CustomEvent("nouveau", {detail: "fiche"}));
};
$("word").onclick = async () => {
  if (!window.docx) return alert("Connectez-vous à Internet puis rechargez la page.");
  const {Document, Packer, Paragraph, HeadingLevel} = docx;
  const niveaux = {t:HeadingLevel.TITLE, h:HeadingLevel.HEADING_1, s:HeadingLevel.HEADING_2};
  const children = contenu().flatMap(([type, txt]) =>
    txt.split("\n").map(ligne => new Paragraph({text: ligne, heading: niveaux[type]})));
  const blob = await Packer.toBlob(new Document({sections: [{children}]}));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "fiche-pedagogique.docx"; a.click();
};
dessiner();
const dire = t => { $("info").textContent = t; };
$("gen").onclick = async () => {
  const cibles = d.c.filter(c => c.enonce && !c.res).slice(0, 6);
  if (!cibles.length) return dire("Ajoutez d’abord des consignes à compléter.");
  $("gen").disabled = true;
  const r = await Compte.api("ia", {fiche: {programme: (d.v.sa || "") + " : " + (d.v.conn || "").slice(0, 800), classe: d.v.classe, sequence: d.v.seq, consignes: cibles.map(c => ({titre: c.titre, enonce: c.enonce}))}}, dire);
  $("gen").disabled = false;
  if (!r) return;
  cibles.forEach((c, i) => { const x = r.consignes[i] || {}; for (const k of ["duree", "res", "retenir"]) c[k] = c[k] || String(x[k] || ""); });
  dessiner();
};
window.addEventListener("programme", ev => {
  if (ev.detail.cible !== "fiche") return;
  const s = ev.detail.sa;
  Object.assign(d.v, {classe: ev.detail.classe, sa: s.titre, duree: s.duree, conn: s.conn, cd: COMPETENCES.cd, cx: COMPETENCES.cx});
  dessiner(); Nav.aller("fiche");
});
window.Docs = window.Docs || {};
Docs.fiche = {lire: () => d, ecrire: x => { d.v = x.v || {}; d.c = x.c || []; dessiner(); }};

})();
