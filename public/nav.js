const Nav = (() => {
  const tabs = [...document.querySelectorAll(".tab")], btns = [...document.querySelectorAll("nav.bas button")];
  function aller(nom) {
    tabs.forEach(t => t.classList.toggle("actif", t.id === "tab-" + nom));
    btns.forEach(b => b.classList.toggle("actif", b.dataset.aller === nom));
    window.scrollTo({top: 0});
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-aller]");
    if (!b) return;
    aller(b.dataset.aller);
    if (b.dataset.apres) document.getElementById(b.dataset.apres).click();
  });
  // Programme officiel (page d’accueil)
  const cl = document.getElementById("a-cl"), sa = document.getElementById("a-sa"), det = document.getElementById("a-det");
  cl.innerHTML = Object.keys(PROGRAMME).map(c => "<option>" + c + "</option>").join("");
  const lister = () => { sa.innerHTML = PROGRAMME[cl.value].map((s, i) => "<option value=" + i + ">SA " + s.n + " : " + s.titre + "</option>").join(""); montrer(); };
  const montrer = () => { const s = PROGRAMME[cl.value][sa.value] || {}; det.textContent = (s.duree ? "Durée : " + s.duree + "\n" : "") + (s.conn || ""); };
  cl.onchange = lister; sa.onchange = montrer; lister();
  const utiliser = cible => window.dispatchEvent(new CustomEvent("programme", {detail: {cible, classe: cl.value, sa: PROGRAMME[cl.value][sa.value]}}));
  document.getElementById("a-fiche").onclick = () => utiliser("fiche");
  document.getElementById("a-epreuve").onclick = () => utiliser("epreuve");
  // Installation sur l’écran d’accueil
  let invite = null; const inst = document.getElementById("a-install");
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); invite = e; inst.hidden = false; });
  inst.onclick = () => invite && invite.prompt();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  return {aller};
})();
