/* ══════════════════════════════════════════════════
   DIAGNOSTICO_CLIENTE.JS — muestra en pantalla cualquier error de JavaScript (banner rojo arriba).
   Cargar PRIMERO en la página. Diagnostico.arrancar(nombre, fn) ejecuta una pieza de arranque: si falla,
   avisa cuál y el resto de la pantalla sigue funcionando.
══════════════════════════════════════════════════ */
const Diagnostico = (() => {
    const vistos = new Set();
    function mostrar(donde, msg) {
        const clave = donde + '|' + msg; if (vistos.has(clave)) return; vistos.add(clave);
        const poner = () => {
            let caja = document.getElementById('diag-errores');
            if (!caja) {
                caja = document.createElement('div'); caja.id = 'diag-errores';
                caja.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#7f1d1d;color:#fff;font:12px/1.4 system-ui,sans-serif;padding:8px 36px 8px 12px;max-height:40vh;overflow:auto;';
                const x = document.createElement('button'); x.textContent = '✕'; x.setAttribute('aria-label', 'Cerrar');
                x.style.cssText = 'position:absolute;top:4px;right:6px;background:none;border:0;color:#fff;font-size:16px;cursor:pointer;';
                x.onclick = () => caja.remove(); caja.appendChild(x);
                document.body.appendChild(caja);
            }
            const l = document.createElement('div'); l.textContent = '⚠ ' + donde + ': ' + msg; caja.insertBefore(l, caja.lastChild);
        };
        if (document.body) poner(); else document.addEventListener('DOMContentLoaded', poner);
    }
    window.addEventListener('error', e => mostrar((e.filename || '').split('/').pop().split('?')[0] + (e.lineno ? ':' + e.lineno : '') || 'script', e.message || 'error'));
    window.addEventListener('unhandledrejection', e => mostrar('promesa', String((e.reason && e.reason.message) || e.reason)));
    function arrancar(nombre, fn) { try { fn(); } catch (e) { mostrar(nombre, e && e.message ? e.message : String(e)); } }
    return { mostrar, arrancar };
})();
