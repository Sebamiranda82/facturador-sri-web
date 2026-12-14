/* AUTO_ACTUALIZAR_V1 — avisa cuando hay una versión nueva de la app, sin cerrar sesión.
   Consulta /version cada 60 s y al volver a la pestaña. Si cambió, muestra un aviso con el botón "Actualizar":
   recarga la página (la sesión queda iniciada). Nunca recarga sola: no se pierde lo que se esté cargando.
   Para otra aplicación (ej. una página estática sin /version) se define ANTES de cargar este archivo:
     window.AutoActualizarConfig = { url:'version.txt', leer:function(r){ return r.text(); }, texto:'Hay una versión nueva del Facturador', abajo:'80px' };  (abajo = separación del borde inferior, para no tapar una barra)
   url = dónde mirar · leer(respuesta) = devuelve (o promete) el texto que identifica la versión · texto = lo que dice el aviso.
   Sin configuración se comporta como siempre en CFB (/version → {v}). */
(function () {
  if (window.__autoActualizar) return;
  window.__autoActualizar = true;
  var actual = null, aviso = null;
  var cfg = window.AutoActualizarConfig || {};

  function base() { try { return (typeof _sriUrl !== 'undefined' && _sriUrl) ? _sriUrl : ''; } catch (e) { return ''; } }

  function mostrar() {
    if (aviso || !document.body) return;
    aviso = document.createElement('div');
    aviso.setAttribute('role', 'status');
    aviso.style.cssText = 'position:fixed;left:50%;bottom:'+(cfg.abajo||'16px')+';transform:translateX(-50%);z-index:2147483000;background:#1f2937;color:#fff;' +
      'padding:10px 14px;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.35);font:600 14px system-ui,sans-serif;display:flex;gap:12px;align-items:center;max-width:92vw';
    var t = document.createElement('span'); t.textContent = cfg.texto || 'Hay una versión nueva de CFB';
    var b = document.createElement('button'); b.textContent = 'Actualizar';
    b.style.cssText = 'background:#22c55e;color:#052e16;border:0;border-radius:8px;padding:7px 12px;font:700 14px system-ui,sans-serif;cursor:pointer';
    b.onclick = function () { location.reload(); };
    var x = document.createElement('button'); x.textContent = '✕'; x.setAttribute('aria-label', 'Más tarde');
    x.style.cssText = 'background:transparent;color:#9ca3af;border:0;font-size:16px;cursor:pointer;padding:0 2px';
    x.onclick = function () { if (aviso) { aviso.remove(); aviso = null; } };
    aviso.appendChild(t); aviso.appendChild(b); aviso.appendChild(x);
    document.body.appendChild(aviso);
  }

  function consultar() {
    var url = cfg.url ? cfg.url + (cfg.url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now() : base() + '/version';
    var leer = cfg.leer || function (r) { return r.json().then(function (j) { return j && j.v; }); };
    fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return leer(r); }).then(function (v) {
      if (v === undefined || v === null || v === '') return;
      v = String(v).trim();
      if (actual === null) { actual = v; return; }
      if (v !== actual) mostrar();
    }).catch(function () {});
  }

  consultar();
  setInterval(consultar, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) consultar(); });
})();
