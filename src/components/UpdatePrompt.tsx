import { useEffect, useState } from 'react';

/**
 * Registro del Service Worker (PWA). Si hay una versión nueva, se ofrece recargar;
 * nunca se actualiza el contenido de forma silenciosa ni se simulan actualizaciones.
 */
export default function UpdatePrompt() {
  const [update, setUpdate] = useState<null | (() => void)>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
    let cancelled = false;
    import('virtual:pwa-register')
      .then(({ registerSW }) => {
        const updateSW = registerSW({
          onNeedRefresh() { if (!cancelled) setUpdate(() => () => updateSW(true)); },
          onOfflineReady() { if (!cancelled) setOffline(true); }
        });
      })
      .catch(() => { /* entorno sin SW (iframe, http): la app funciona igual */ });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!offline) return;
    const t = setTimeout(() => setOffline(false), 4000);
    return () => clearTimeout(t);
  }, [offline]);

  if (update)
    return (
      <div className="toast" role="status">
        Hay una versión nueva de PhotoLab.{' '}
        <button className="btn small primary" onClick={update} style={{ marginLeft: 8 }}>Actualizar</button>
      </div>
    );
  if (offline) return <div className="toast" role="status">Listo para usar sin conexión.</div>;
  return null;
}
