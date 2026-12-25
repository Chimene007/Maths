// Réduit une image (photo, capture) pour la stocker ou l’envoyer : renvoie {src, w, h}
function compresser(fichier, max = 800, qualite = 0.72) {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(fichier), im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k);
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
      URL.revokeObjectURL(url); ok({src: c.toDataURL("image/jpeg", qualite), w, h});
    };
    im.onerror = () => { URL.revokeObjectURL(url); ko(new Error("Image illisible")); };
    im.src = url;
  });
}
