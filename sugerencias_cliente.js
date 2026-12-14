/* ══════════════════════════════════════════════════
   SUGERENCIAS_CLIENTE.JS — Lista desplegable de sugerencias bajo un campo de texto (combo con búsqueda).
   Reutilizable: sirve para clientes, servicios/producto o cualquier otra lista.
   Uso:
     Sugerencias.montar(input, {
         buscar: texto => [ { titulo, detalle, dato } ],   // las coincidencias (se muestran hasta "max")
         alElegir: item => { ... },                          // lo que hay que hacer al tocar una sugerencia
         max: 8                                              // opcional
     });
   Se abre al tocar el campo (con todas las opciones) y se filtra mientras se escribe. Flechas ↑ ↓ + Enter, Esc para cerrar.
   Usa los colores del tema (variables de theme.css).
══════════════════════════════════════════════════ */
const Sugerencias = (() => {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    let caja = null, activo = null;   // caja = la lista abierta; activo = datos del campo al que pertenece

    function cerrar() { if (caja) { caja.remove(); caja = null; } activo = null; }

    function posicionar(input) {
        const r = input.getBoundingClientRect();
        const abajo = window.innerHeight - r.bottom;
        caja.style.left = Math.max(4, r.left) + 'px';
        caja.style.width = Math.min(r.width, window.innerWidth - 8) + 'px';
        if (abajo < 180 && r.top > abajo) { caja.style.bottom = (window.innerHeight - r.top) + 'px'; caja.style.top = 'auto'; caja.style.maxHeight = Math.max(120, r.top - 8) + 'px'; }
        else { caja.style.top = r.bottom + 'px'; caja.style.bottom = 'auto'; caja.style.maxHeight = Math.max(120, abajo - 8) + 'px'; }
    }

    function abrir(input, cfg, texto) {
        const items = (cfg.buscar(texto) || []).slice(0, cfg.max || 8);
        if (!items.length) { cerrar(); return; }
        if (!caja) {
            caja = document.createElement('div'); caja.setAttribute('role', 'listbox');
            caja.style.cssText = 'position:fixed;z-index:100000;overflow-y:auto;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);box-shadow:0 8px 24px rgba(0,0,0,.35);';
            document.body.appendChild(caja);
        }
        activo = { input, cfg, items, indice: -1 };
        caja.innerHTML = items.map((it, i) => `
            <div role="option" data-i="${i}" style="padding:9px 12px;cursor:pointer;border-bottom:1px solid var(--border);">
                <div style="font-size:13px;font-weight:700;">${esc(it.titulo)}</div>
                ${it.detalle ? `<div style="font-size:11px;opacity:.8;margin-top:1px;">${esc(it.detalle)}</div>` : ''}
            </div>`).join('');
        // pointerdown (y no click): así se elige antes de que el campo pierda el foco
        caja.onpointerdown = e => {
            const fila = e.target.closest('[data-i]'); if (!fila) return;
            e.preventDefault(); elegir(Number(fila.dataset.i));
        };
        posicionar(input);
    }

    function marcar(i) {
        if (!caja || !activo) return;
        activo.indice = i;
        [...caja.children].forEach((f, k) => { f.style.background = k === i ? 'var(--bg)' : ''; if (k === i) f.scrollIntoView({ block: 'nearest' }); });
    }

    function elegir(i) {
        if (!activo || !activo.items[i]) return;
        const { cfg, items } = activo; const it = items[i];
        cerrar();
        cfg.alElegir(it);
        cerrar();   // alElegir puede disparar eventos 'input' que reabrirían la lista
    }

    function montar(input, cfg) {
        input.setAttribute('autocomplete', 'off');
        input.addEventListener('focus', () => abrir(input, cfg, ''));                  // al tocar: todas las opciones
        input.addEventListener('input', () => abrir(input, cfg, input.value.trim()));  // al escribir: se filtra
        input.addEventListener('blur', () => setTimeout(() => { if (activo && activo.input === input) cerrar(); }, 120));
        input.addEventListener('keydown', e => {
            if (!caja || !activo || activo.input !== input) return;
            if (e.key === 'ArrowDown') { e.preventDefault(); marcar(Math.min(activo.items.length - 1, activo.indice + 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(Math.max(0, activo.indice - 1)); }
            else if (e.key === 'Enter' && activo.indice >= 0) { e.preventDefault(); elegir(activo.indice); }
            else if (e.key === 'Escape') cerrar();
        });
    }

    window.addEventListener('scroll', e => { if (caja && !(e.target && caja.contains(e.target))) cerrar(); }, true);
    window.addEventListener('resize', cerrar);

    return { montar, cerrar };
})();
