'use strict';
// Solo en la versión web (iPhone): sustituye lo que en Android hace la app nativa
(() => {
  let quiere = false, bloqueo = null;
  async function mantener() {
    if (!navigator.wakeLock) return;
    if (!quiere) { const b = bloqueo; bloqueo = null; if (b) b.release().catch(() => {}); return; }
    if (bloqueo || document.visibilityState !== 'visible') return;
    try {
      const b = await navigator.wakeLock.request('screen');
      if (!quiere || bloqueo) { b.release().catch(() => {}); return; }
      bloqueo = b; b.addEventListener('release', () => { if (bloqueo === b) bloqueo = null; });
    } catch { /* sin permiso o con poca batería: la pantalla se apaga como siempre */ }
  }
  document.addEventListener('visibilitychange', mantener);
  const copiar = t => navigator.clipboard.writeText(t).then(() => aviso('Lista copiada'), () => aviso('No se pudo copiar'));
  window.Pantalla = {
    activa(si) { quiere = si; mantener(); },
    compartir(t) {
      if (!navigator.share) return copiar(t);
      navigator.share({ text: t }).catch(e => { if (e.name !== 'AbortError') copiar(t); });
    }
  };

  // En pantalla completa el iPhone no tiene botón Atrás
  const PRINCIPALES = ['', 'cocinar', 'recetas', 'plan', 'dia', 'alimentos'], atras = document.getElementById('atras');
  const verAtras = () => { atras.hidden = PRINCIPALES.includes(location.hash.slice(1).split('/')[0]); };
  atras.querySelector('button').onclick = () => { if (history.length > 1) history.back(); else location.hash = 'cocinar'; };
  addEventListener('hashchange', verAtras); verAtras();

  // Safari y el icono guardan datos por separado: conviene instalarla antes de usarla
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalada = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  document.getElementById('instalar').hidden = !iphone || instalada;

  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
