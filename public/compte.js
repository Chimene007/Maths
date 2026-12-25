const Compte = (() => {
  const $ = id => document.getElementById("c-" + id);
  let jeton = "", dernier = null;
  try { jeton = localStorage.getItem("jeton") || ""; } catch (e) {}
  function solde(j) {
    dernier = j;
    const n = j.reste, fin = j.fin > Date.now() ? " · forfait jusqu’au " + new Date(j.fin).toLocaleDateString("fr") : "";
    document.getElementById("credits").textContent = "⚡ " + n + " crédit" + (n > 1 ? "s" : "") + " IA";
    $("statut").textContent = n + " génération(s) IA restante(s)" + fin;
  }
  async function api(action, plus = {}, dire = () => {}) {
    if (!jeton && !["connexion", "reinit", "verifier", "envoyersms"].includes(action)) { dire("Connectez-vous d’abord dans l’onglet Compte."); Nav.aller("compte"); return; }
    dire("Patientez…");
    try {
      const r = await fetch("/api", {method: "POST", body: JSON.stringify({action, jeton, ...plus})}), j = await r.json();
      if (!r.ok) throw new Error(j.erreur);
      if (j.reste !== undefined) { solde(j); dire(j.reste + " génération(s) IA restante(s)"); } else dire("");
      return j;
    } catch (e) { dire(e.message); }
  }
  const dire = t => { $("info").textContent = t; };
  const entrer = r => { jeton = r.jeton; try { localStorage.setItem("jeton", jeton); } catch (e) {} solde(r); };
  $("co").onclick = async () => {
    const r = await api("connexion", {tel: $("tel").value, mdp: $("mdp").value}, dire);
    if (!r) return;
    if (r.verifier) { $("sms").hidden = false; $("smscode").focus(); dire("Un code vous a été envoyé par SMS. Saisissez-le ci-dessous."); return; }
    entrer(r); dire("Connecté."); liste();
    if (r.code) $("secours").textContent = "Compte créé. CODE DE SECOURS : " + r.code + " (notez-le : il ne sera plus affiché)";
  };
  $("verifier").onclick = async () => {
    const r = await api("verifier", {tel: $("tel").value, mdp: $("mdp").value, code: $("smscode").value}, dire);
    if (!r) return;
    $("sms").hidden = true; $("smscode").value = ""; entrer(r); dire("Numéro vérifié : compte créé."); liste();
    $("secours").textContent = "Compte créé. CODE DE SECOURS : " + r.code + " (notez-le : il ne sera plus affiché)";
  };
  $("envoisms").onclick = async () => { const r = await api("envoyersms", {tel: $("tel").value}, dire); if (r) dire("Si ce numéro a un compte, un code vient d’être envoyé par SMS."); };
  $("reinit").onclick = async () => {
    const saisie = $("code").value.trim(), parSms = /^\d{4,10}$/.test(saisie);
    const r = await api("reinit", {tel: $("tel").value, [parSms ? "sms" : "code"]: saisie, mdp: $("mdp2").value}, dire);
    if (!r) return;
    entrer(r); dire("Mot de passe changé."); liste(); $("secours").textContent = "NOUVEAU CODE DE SECOURS : " + r.code + " (notez-le)";
  };
  $("nc").onclick = async () => { const r = await api("nouveaucode", {}, dire); if (r) { dire("Ancien code remplacé."); $("secours").textContent = "NOUVEAU CODE DE SECOURS : " + r.code + " (notez-le)"; } };
  $("pay").onclick = async () => { const r = await api("payer", {}, dire); if (r) location.href = r.url; };
  $("sortir").onclick = () => { jeton = ""; try { localStorage.removeItem("jeton"); } catch (e) {} document.getElementById("credits").textContent = "Non connecté"; $("statut").textContent = "Non connecté"; dire("Déconnecté."); };
  const courant = {};   // document ouvert ou enregistré, par type
  window.addEventListener("nouveau", e => { delete courant[e.detail]; });
  const petit = (t, fn) => { const b = document.createElement("button"); b.className = "btn sec"; b.textContent = t; b.onclick = () => fn(b); return b; };
  async function liste() {
    const r = await api("liste", {}, () => {});
    if (!r) return;
    const el = $("liste"); el.textContent = "";
    if (!r.documents.length) { el.textContent = "Aucun document enregistré."; return; }
    for (const x of r.documents) {
      const l = document.createElement("div"), t = document.createElement("b"), s = document.createElement("small");
      l.className = "doc"; t.textContent = (x.type === "fiche" ? "📝 " : "📋 ") + x.titre; s.textContent = new Date(x.date).toLocaleString("fr"); t.append(s);
      l.append(t, petit("Ouvrir", () => ouvrir(x)), petit("Supprimer", async b => {
        if (b.textContent !== "Supprimer") { b.textContent = "Supprimer"; return; }
        if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = "Confirmer ?"; return; }
        if (await api("supprimer", {id: x.id}, dire)) { if (courant[x.type] === x.id) delete courant[x.type]; liste(); }
      }));
      el.append(l);
    }
  }
  async function ouvrir(x) {
    const r = await api("charger", {id: x.id}, dire);
    if (!r) return;
    Docs[x.type].ecrire(r.data); courant[x.type] = x.id; Nav.aller(x.type);
  }
  async function enregistrer(type) {
    const d = Docs[type].lire(), v = d.v || {};
    const titre = $("titre").value.trim() || v.titre || [v.classe, v.sa || v.seq].filter(Boolean).join(" – ") || "Sans titre";
    const r = await api("sauver", {type, titre, id: courant[type], data: d}, dire);
    if (r) { courant[type] = r.id; dire("Enregistré le " + new Date(r.date).toLocaleString("fr")); liste(); }
  }
  $("sv-fiche").onclick = () => enregistrer("fiche");
  $("sv-epreuve").onclick = () => enregistrer("epreuve");
  if (jeton) { api("etat", {}, () => {}); liste(); }
  return {api};
})();
