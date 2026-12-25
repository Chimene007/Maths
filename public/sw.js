// Réseau d'abord, copie locale si hors connexion
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.open("fiches-v2").then(c =>
    fetch(e.request).then(r => { c.put(e.request, r.clone()); return r; })
      .catch(() => c.match(e.request))));
});
