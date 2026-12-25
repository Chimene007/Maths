(() => {
  const $ = id => document.getElementById(id);
  let code = "", comptes = [];
  const dire = t => { $("info").textContent = t; };
  async function api(op, tel) {
    dire("Patientez…");
    try {
      const r = await fetch("/api", { method: "POST", body: JSON.stringify({ action: "admin", code, op, tel }) }), j = await r.json();
      if (!r.ok) throw new Error(j.erreur);
      dire(""); return j;
    } catch (e) { dire(e.message); }
  }
  function afficher() {
    const q = $("q").value.replace(/\D/g, ""), L = $("liste"); L.textContent = "";
    $("total").textContent = comptes.length + " compte(s), dont " + comptes.filter(c => c.fin > Date.now()).length + " avec forfait actif";
    for (const c of comptes.filter(c => c.tel.includes(q))) {
      const d = document.createElement("div"), t = document.createElement("p"); d.className = "c";
      t.textContent = "+" + c.tel + " · " + c.reste + " crédit(s)" + (c.fin > Date.now() ? " · forfait jusqu’au " + new Date(c.fin).toLocaleDateString("fr") : "") + (c.bloque ? " · bloqué" : "");
      d.append(t);
      for (const [nom, op] of [["Forfait 30 jours", "forfait"], ["+5 crédits", "credits"], ["Nouveau mot de passe", "mdp"], ["Supprimer", "supprimer"]]) {
        const b = document.createElement("button"); b.className = "btn sec"; b.textContent = nom;
        b.onclick = async () => {
          if (!confirm(nom + " pour +" + c.tel + " ?")) return;
          b.disabled = true;
          const r = await api(op, c.tel); b.disabled = false;
          if (!r) return;
          if (r.mdp) prompt("Mot de passe provisoire à transmettre à +" + c.tel, r.mdp); else charger();
        };
        d.append(b);
      }
      L.append(d);
    }
  }
  async function charger() {
    const r = await api("liste");
    if (!r) return;
    comptes = r.comptes; $("zone").hidden = false; $("f").hidden = true; afficher();
  }
  $("f").onsubmit = e => { e.preventDefault(); code = $("code").value; charger(); };
  $("q").oninput = afficher;
})();
