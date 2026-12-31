/** Un cubo de fichas por persona: cada petición gasta una, y se rellena solo, poco a poco. */
export function crearLimite({ fichas = 10, cadaSegundo = 0.5, ahora = Date.now } = {}) {
  const cubos = new Map();
  const llenaEn = (fichas / cadaSegundo) * 1000;
  return (req, res, next) => {
    const t = ahora(), c = cubos.get(req.ip) ?? { quedan: fichas, visto: t };
    c.quedan = Math.min(fichas, c.quedan + ((t - c.visto) / 1000) * cadaSegundo);
    c.visto = t;
    cubos.delete(req.ip);
    cubos.set(req.ip, c);                     // los últimos en venir quedan al final
    for (const [ip, x] of cubos) {            // los que ya estarían llenos se olvidan
      if (t - x.visto < llenaEn) break;
      cubos.delete(ip);
    }
    if (c.quedan < 1) {
      res.set('Retry-After', String(Math.ceil((1 - c.quedan) / cadaSegundo)));
      return res.status(429).json({ error: 'Vas muy rápido. Espera un poco.' });
    }
    c.quedan -= 1;
    next();
  };
}
