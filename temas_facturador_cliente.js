/* ══════════════════════════════════════════════════
   TEMAS_FACTURADOR_CLIENTE.JS — Puente entre ESTA pantalla y el tema ÚNICO (el mismo css/theme.css de CFB).

   La pantalla fue escrita con colores fijos (#0f1117, #94a3b8, …) dentro de muchos elementos.
   Este archivo traduce cada color fijo a una variable del tema (--bg, --surface, --card, --border, --accent, --text),
   así que el oscuro y el claro salen de theme.css y no de acá. Los colores de estado (verde, rojo, ámbar) se conservan.
   Cuando la pantalla use directamente las variables, este archivo deja de hacer falta.
   Para ajustar un color: una línea de COMUN (todos los temas) o de CLARO (solo el tema claro).
   Depende de: https://ferreteria.anuarsistemas.com/css/theme.css (las variables).
══════════════════════════════════════════════════ */
(() => {
    // [color fijo de la pantalla] → [variable del tema]. Se aplica en oscuro Y en claro: la variable cambia sola.
    const COMUN = {
        fondo: {
            '#0f1117': 'var(--bg)', '#12151d': 'var(--bg)', '#374151': 'var(--bg)',
            '#1a1f2e': 'var(--surface)', '#16213e': 'var(--surface)',
            '#1a2744': 'var(--card)', '#1d4ed8': 'var(--card)',
        },
        texto: {   // el tema usa UN solo color de letra
            '#e2e8f0': 'var(--text)', '#cbd5e1': 'var(--text)', '#94a3b8': 'var(--text)', '#718096': 'var(--text)', '#4a5568': 'var(--text)',
            '#f7c948': 'var(--text)', '#60a5fa': 'var(--text)',
        },
        borde: {
            '#2d3748': 'var(--border)', '#374151': 'var(--border)', '#4a6fa5': 'var(--accent)', '#2d4a8a': 'var(--accent)',
        },
    };
    // Solo para el tema claro: colores de estado con buen contraste sobre fondo claro.
    const CLARO = {
        fondo: { '#0a1a0a': '#e6f4ea', '#3b2f0a': '#fff4d6', '#3b1010': '#fde8e8', '#166534': '#2e7d32', '#7c3aed': '#6a3fb5' },
        texto: { '#4ade80': '#1b7a3a', '#f87171': '#b3261e', '#fbbf24': '#8a5a00' },
        borde: { '#166534': '#2e7d32', '#16a34a': '#2e7d32', '#92400e': '#b08000', '#991b1b': '#c0392b' },
    };

    const rgb = hex => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
    // Reconoce el color escrito en el HTML (#hex) y el puesto por el programa (rgb(...)).
    const formas = (prefijos, hex) => prefijos.flatMap(p => [`[style*="${p}${hex}" i]`, `[style*="${p}${rgb(hex)}" i]`]);
    const SIN_BOTON = ':not(button):not(.btn-xml)';                    // los botones tienen UN estilo propio del tema
    const SIN_CAMPO = ':not(input):not(select):not(textarea)';

    function css() {
        const reglas = [];
        const por = (mapa, prefijos, propiedad, ambito, extra = '') => Object.entries(mapa).forEach(([fijo, nuevo]) =>
            reglas.push(`${formas(prefijos, fijo).map(s => `${ambito} ${s}${SIN_BOTON}${extra}`).join(',')}{${propiedad}:${nuevo} !important}`));
        [['html', COMUN], ['html[data-theme="light"]', CLARO]].forEach(([ambito, T]) => {
            por(T.fondo, ['background:', 'background: ', 'background-color:', 'background-color: '], 'background', ambito, SIN_CAMPO);
            por(T.texto, ['color:', 'color: '], 'color', ambito);
            por(T.borde, [''], 'border-color', ambito);
        });
        return reglas.join('\n') + `
        html body{background:var(--bg) !important;color:var(--text) !important}
        html [style*="linear-gradient(135deg" i]{background:var(--surface) !important}
        html[data-theme="light"] .badge{background:var(--card) !important}
        html[data-theme="light"] input[type="date"]{color-scheme:light}
        /* Campos de texto: mismo aspecto que el resto del tema */
        html input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]), html select, html textarea{
            background:var(--bg) !important; color:var(--text) !important; border-color:var(--border) !important;
            border-radius:var(--radius) !important; font-family:var(--fuente-texto)}
        html input:focus, html select:focus, html textarea:focus{border-color:var(--accent) !important}
        /* Botones: UNA sola definición (theme.css). Aquí solo se anulan los colores fijos que traían algunos. */
        html button, html .btn-xml{background:var(--btn-fondo) !important; color:var(--btn-texto) !important;
            border:var(--btn-borde-ancho) solid var(--btn-borde-color) !important; border-radius:var(--btn-radio) !important}
        html button:hover:not(:disabled), html .btn-xml:hover{background:var(--btn-fondo-hover) !important}
        html button:active:not(:disabled), html button.activo{background:var(--btn-fondo-presionado) !important}
        html .pestanas .pestana{background:transparent !important; color:var(--tab-color-inactiva) !important;
            border:1px solid transparent !important; border-bottom:var(--tab-barra) solid transparent !important;
            border-radius:var(--tab-radio) var(--tab-radio) 0 0 !important}
        html .pestanas .pestana:hover{background:var(--tab-fondo-hover) !important; color:var(--tab-color) !important}
        html .pestanas .pestana.activo{background:var(--tab-fondo-activa) !important; color:var(--tab-color) !important;
            border-color:var(--border) var(--border) transparent !important; border-bottom-color:var(--accent) !important}`;
    }

    const estilo = document.createElement('style'); estilo.id = 'temas-facturador-css';
    estilo.textContent = css();
    (document.head || document.documentElement).appendChild(estilo);
})();
