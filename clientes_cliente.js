/* ══════════════════════════════════════════════════
   CLIENTES_CLIENTE.JS — Clientes del facturador (reemplaza al "Directorio de contrapartes").
   Datos de cada cliente, los que pide el SRI para emitir una factura:
     cédula o RUC · nombre o razón social · dirección · localidad · correo electrónico
   Uso:  Clientes.montar({ cedula: <input>, nombre: <input> })   → al escribir una cédula guardada, completa el nombre
         Clientes.montarPanel(<contenedor>)                       → dibuja el panel de clientes (igual que Productos.montarPanel)
         Clientes.buscar(cedula)                                  → datos completos del cliente (para armar la factura)
   Dónde se guardan: en MySQL, por empresa, vía el servidor (rutas /clientes de srifactu, ver CATALOGOS_V1). El navegador solo
   mantiene una copia en memoria. Lo que había guardado antes en este navegador se sube solo, una vez.
   Depende de: Api (api_cliente.js) y del tema (variables de theme.css).
══════════════════════════════════════════════════ */
const Clientes = (() => {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const VIEJO = 'arbitraje_directorio_v1';   // el directorio anterior (alias → cédula y nombre), se importa una sola vez

    /* ── Dónde se guardan: en MySQL, por empresa, a través del servidor (rutas /clientes). El navegador solo
          guarda una copia en memoria para mostrar la lista y autocompletar. ── */
    let cache = {};            // cédula/RUC → cliente
    let cargado = false;
    const Servidor = {
        async cargar() {
            const r = await Api.json('/clientes', 'GET');
            if (r.ok) { cache = {}; r.data.forEach(c => { cache[c.cedula] = c; }); cargado = true; }
            return r;
        },
        async guardar(c) { const r = await Api.json('/clientes', 'POST', c); if (r.ok) cache[c.cedula] = r.data; return r; },
        async quitar(cedula) { const r = await Api.json('/clientes/' + encodeURIComponent(cedula), 'DELETE'); if (r.ok) delete cache[cedula]; return r; },
        limpiar() { cache = {}; cargado = false; },
    };
    const haySesion = () => typeof Api !== 'undefined' && !!Api.token();

    /* ── Validaciones (las mismas reglas del servidor) ── */
    function validarCedula(s) {
        if (!/^\d{10}$/.test(s)) return 'La cédula debe tener 10 dígitos.';
        const prov = Number(s.slice(0, 2));
        if (!((prov >= 1 && prov <= 24) || prov === 30) || Number(s[2]) > 5) return 'Cédula inválida.';
        let suma = 0;
        for (let i = 0; i < 9; i++) { let d = Number(s[i]) * (i % 2 === 0 ? 2 : 1); if (d > 9) d -= 9; suma += d; }
        return ((10 - (suma % 10)) % 10) === Number(s[9]) ? null : 'Cédula inválida.';
    }
    // Consumidor final: solo nueves (13 como en la factura del SRI; también se acepta 10). No lleva más datos.
    const esConsumidorFinal = s => /^(9{10}|9{13})$/.test(s);
    function validarIdentificacion(s) {
        if (esConsumidorFinal(s)) return null;
        if (/^\d{10}$/.test(s)) return validarCedula(s);
        if (/^\d{13}$/.test(s)) {
            if (!s.endsWith('001')) return 'El RUC debe terminar en 001.';
            return Number(s[2]) <= 5 ? validarCedula(s.slice(0, 10)) : null;
        }
        return 'Cédula (10 dígitos) o RUC (13 dígitos).';
    }
    const validarCorreo = c => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) && c.length <= 120 ? null : 'Correo electrónico inválido.';

    function validar(c) {
        if (esConsumidorFinal(c.cedula)) return validarIdentificacion(c.cedula) || (c.nombre.length < 3 ? 'Escribí el nombre (ej: CONSUMIDOR FINAL).' : null);
        return validarIdentificacion(c.cedula)
            || (c.nombre.length < 3 ? 'Escribí el nombre o la razón social.' : null)
            || (c.direccion.length < 3 ? 'Escribí la dirección.' : null)
            || (c.localidad.length < 2 ? 'Escribí la localidad.' : null)
            || validarCorreo(c.correo);
    }

    /* ── Migración (una sola vez por usuario): lo que había guardado en este navegador (clientes de la versión anterior y el
          directorio viejo de alias) se sube al servidor. Lo incompleto (sin dirección/localidad/correo) queda marcado para completar. ── */
    async function migrarLocal() {
        try {
            const u = Api.usuario && Api.usuario(); if (!u) return 0;
            const marca = 'sri_clientes_v1:' + u.id + ':migrado';
            if (localStorage.getItem(marca)) return 0;
            const lista = [];
            try { Object.values(JSON.parse(localStorage.getItem('sri_clientes_v1:' + u.id) || '{}')).forEach(c => lista.push(c)); } catch (e) { /* nada */ }
            try { Object.values(JSON.parse(localStorage.getItem(VIEJO) || '{}')).forEach(v => { if (v && v.cedula) lista.push({ cedula: v.cedula, nombre: String(v.nombre || ''), direccion: '', localidad: '', correo: '' }); }); } catch (e) { /* nada */ }
            let subidos = 0;
            for (const c of lista) {
                if (cache[c.cedula]) continue;   // ya está en el servidor
                const r = await Servidor.guardar({ cedula: c.cedula, nombre: c.nombre, direccion: c.direccion || '', localidad: c.localidad || '', correo: c.correo || '' });
                if (r.ok) subidos++;
            }
            localStorage.setItem(marca, '1'); localStorage.removeItem('sri_clientes_v1:' + u.id);
            return subidos;
        } catch (e) { return 0; }
    }

    const lista = () => Object.values(cache).sort((a, b) => a.nombre.localeCompare(b.nombre));
    const buscar = cedula => cache[String(cedula || '').trim()] || null;
    const $ = id => document.getElementById(id);
    const completo = c => !validar(c);

    function pintar() {
        const caja = $('cli-lista'); if (!caja) return;
        if (!haySesion()) { caja.innerHTML = '<div style="text-align:center; padding:16px; font-size:12px;">Ingresá con tu cuenta para ver tus clientes.</div>'; return; }
        if (!cargado) { caja.innerHTML = '<div style="text-align:center; padding:16px; font-size:12px;">Cargando…</div>'; return; }
        const lista = Object.values(cache).sort((a, b) => a.nombre.localeCompare(b.nombre));
        caja.innerHTML = lista.length ? lista.map(c => `
            <div style="background:var(--bg); border:1px solid var(--border); border-radius:var(--radius); padding:10px 12px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div style="min-width:0; cursor:pointer;" data-edit="${esc(c.cedula)}">
                    <div style="font-size:12px; font-weight:700;">${esc(c.nombre)}</div>
                    <div style="font-size:11px; margin-top:2px;">${esc(c.cedula)}${c.correo ? ' · ' + esc(c.correo) : ''}</div>
                    <div style="font-size:11px;">${esc([c.direccion, c.localidad].filter(Boolean).join(', '))}</div>
                    ${completo(c) ? '' : '<div style="font-size:11px; color:var(--danger); margin-top:2px;">Faltan datos: tocá para completar</div>'}
                </div>
                <button data-del="${esc(c.cedula)}" title="Quitar">✕</button>
            </div>`).join('') : '<div style="text-align:center; padding:16px; font-size:12px;">Sin clientes guardados</div>';
    }

    function limpiarForm() { ['cli-cedula', 'cli-nombre', 'cli-direccion', 'cli-localidad', 'cli-correo'].forEach(i => $(i).value = ''); $('cli-msg').textContent = ''; }

    async function guardar() {
        const c = { cedula: $('cli-cedula').value.trim(), nombre: $('cli-nombre').value.trim().toUpperCase(), direccion: $('cli-direccion').value.trim(),
                    localidad: $('cli-localidad').value.trim(), correo: $('cli-correo').value.trim().toLowerCase() };
        const err = validar(c);
        if (err) { $('cli-msg').textContent = err; return; }
        const btn = $('cli-guardar'); btn.disabled = true; $('cli-msg').textContent = '';
        const r = await Servidor.guardar(c);
        btn.disabled = false;
        if (!r.ok) { $('cli-msg').textContent = r.error || 'No se pudo guardar. Intentá de nuevo.'; return; }
        limpiarForm(); pintar();
    }

    function editar(cedula) {
        const c = buscar(cedula); if (!c) return;
        $('cli-cedula').value = c.cedula; $('cli-nombre').value = c.nombre; $('cli-direccion').value = c.direccion;
        $('cli-localidad').value = c.localidad; $('cli-correo').value = c.correo; $('cli-msg').textContent = '';
        $('cli-cedula').scrollIntoView({ block: 'nearest' });
    }
    async function quitar(cedula) {
        const r = await Servidor.quitar(cedula);
        if (!r.ok) { $('cli-msg').textContent = r.error || 'No se pudo quitar.'; return; }
        pintar();
    }

    // Trae los clientes de la empresa de la sesión (y migra lo viejo del navegador, una sola vez).
    async function recargar() {
        if (!haySesion()) { Servidor.limpiar(); pintar(); return; }
        pintar();
        const r = await Servidor.cargar();
        if (!r.ok) { const m = $('cli-msg'); if (m) m.textContent = r.error || 'No se pudieron cargar los clientes.'; return; }
        if (await migrarLocal()) await Servidor.cargar();
        pintar();
    }

    function montarPanel(cont) {
        cont.innerHTML = `
        <div style="background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:20px;">
          <div style="font-size:13px; font-weight:700; letter-spacing:2px; margin-bottom:6px;">👥 CLIENTES</div>
          <div style="font-size:11px; margin-bottom:14px;">Datos que pide el SRI para facturar. Al escribir la cédula o el RUC en la factura, se completa el nombre.</div>
          <div style="display:grid; gap:8px; margin-bottom:12px;">
            <input class="modal-input" id="cli-cedula" type="text" maxlength="13" inputmode="numeric" placeholder="Cédula o RUC (10 o 13 dígitos)" style="font-size:13px;">
            <input class="modal-input" id="cli-nombre" type="text" maxlength="120" placeholder="Nombre o razón social" style="font-size:13px;">
            <input class="modal-input" id="cli-direccion" type="text" maxlength="200" placeholder="Dirección" style="font-size:13px;">
            <input class="modal-input" id="cli-localidad" type="text" maxlength="80" placeholder="Localidad (ciudad)" style="font-size:13px;">
            <input class="modal-input" id="cli-correo" type="email" maxlength="120" placeholder="Correo electrónico" style="font-size:13px;">
            <div id="cli-msg" style="font-size:12px; min-height:16px; color:var(--danger);"></div>
            <button id="cli-guardar">GUARDAR</button>
          </div>
          <div id="cli-lista"></div>
        </div>`;
        $('cli-cedula').oninput = e => { e.target.value = e.target.value.replace(/\D/g, ''); };
        $('cli-nombre').oninput = e => { e.target.value = e.target.value.toUpperCase(); };
        $('cli-guardar').onclick = guardar;
        $('cli-lista').onclick = e => {
            const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
            if (del) quitar(del.dataset.del); else if (ed) editar(ed.dataset.edit);
        };
        recargar();
        window.addEventListener('sesion-lista', recargar);
        ['sesion-cerrada', 'sesion-expirada'].forEach(ev => window.addEventListener(ev, () => { Servidor.limpiar(); pintar(); }));
    }

    /* Al escribir una cédula o RUC guardado en el formulario de la factura, completa el nombre. */
    function montar({ cedula, nombre }) {
        if (!cedula || !nombre) return;
        cedula.addEventListener('input', () => {
            if (cedula.value.length !== 10 && cedula.value.length !== 13) return;
            const c = buscar(cedula.value);
            if (c && (!nombre.value || nombre.value === 'CONSUMIDOR FINAL')) nombre.value = c.nombre;
        });
    }

    return { montar, montarPanel, buscar, lista };
})();
