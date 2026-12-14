/* ══════════════════════════════════════════════════
   CLIENTES_CLIENTE.JS — Clientes del facturador (reemplaza al "Directorio de contrapartes").
   Datos de cada cliente, los que pide el SRI para emitir una factura:
     cédula o RUC · nombre o razón social · dirección · localidad · correo electrónico
   Uso:  Clientes.montar({ cedula: <input>, nombre: <input> })   → al escribir una cédula guardada, completa el nombre
         Clientes.montarPanel(<contenedor>)                       → dibuja el panel de clientes (igual que Productos.montarPanel)
         Clientes.buscar(cedula)                                  → datos completos del cliente (para armar la factura)
   Dónde se guardan: hoy en el navegador, por usuario (Almacen). Para pasarlos a MySQL solo se cambia el objeto Almacen
   de abajo por llamadas al servidor; el resto del archivo no cambia.
   Depende de: Api (api_cliente.js) y del tema (variables de theme.css).
══════════════════════════════════════════════════ */
const Clientes = (() => {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const VIEJO = 'arbitraje_directorio_v1';   // el directorio anterior (alias → cédula y nombre), se importa una sola vez

    /* ── Dónde se guardan (único lugar a cambiar para usar MySQL) ── */
    const Almacen = {
        clave() { const u = (typeof Api !== 'undefined' && Api.usuario && Api.usuario()) || null; return 'sri_clientes_v1:' + (u ? u.id : 'anon'); },
        leer() { try { return JSON.parse(localStorage.getItem(this.clave()) || '{}') || {}; } catch (e) { return {}; } },
        escribir(m) { try { localStorage.setItem(this.clave(), JSON.stringify(m)); } catch (e) { alert('No se pudo guardar: el navegador no tiene espacio o bloquea el almacenamiento.'); } },
    };

    /* ── Validaciones (las mismas reglas del servidor) ── */
    function validarCedula(s) {
        if (!/^\d{10}$/.test(s)) return 'La cédula debe tener 10 dígitos.';
        const prov = Number(s.slice(0, 2));
        if (!((prov >= 1 && prov <= 24) || prov === 30) || Number(s[2]) > 5) return 'Cédula inválida.';
        let suma = 0;
        for (let i = 0; i < 9; i++) { let d = Number(s[i]) * (i % 2 === 0 ? 2 : 1); if (d > 9) d -= 9; suma += d; }
        return ((10 - (suma % 10)) % 10) === Number(s[9]) ? null : 'Cédula inválida.';
    }
    function validarIdentificacion(s) {
        if (/^\d{10}$/.test(s)) return validarCedula(s);
        if (/^\d{13}$/.test(s)) {
            if (!s.endsWith('001')) return 'El RUC debe terminar en 001.';
            return Number(s[2]) <= 5 ? validarCedula(s.slice(0, 10)) : null;
        }
        return 'Cédula (10 dígitos) o RUC (13 dígitos).';
    }
    const validarCorreo = c => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) && c.length <= 120 ? null : 'Correo electrónico inválido.';

    function validar(c) {
        return validarIdentificacion(c.cedula)
            || (c.nombre.length < 3 ? 'Escribí el nombre o la razón social.' : null)
            || (c.direccion.length < 3 ? 'Escribí la dirección.' : null)
            || (c.localidad.length < 2 ? 'Escribí la localidad.' : null)
            || validarCorreo(c.correo);
    }

    /* ── Importar el directorio anterior (una sola vez): conserva cédula y nombre; lo que falta queda para completar ── */
    function importarViejo() {
        try {
            const marca = Almacen.clave() + ':importado';
            if (localStorage.getItem(marca)) return;
            const crudo = localStorage.getItem(VIEJO); if (!crudo) return;   // sin directorio anterior: no se marca, por si aparece después
            const viejo = JSON.parse(crudo), m = Almacen.leer();
            Object.values(viejo).forEach(v => { if (v && v.cedula && !m[v.cedula]) m[v.cedula] = { cedula: v.cedula, nombre: String(v.nombre || '').toUpperCase(), direccion: '', localidad: '', correo: '' }; });
            Almacen.escribir(m); localStorage.setItem(marca, '1');
        } catch (e) { /* sin directorio anterior */ }
    }

    const buscar = cedula => Almacen.leer()[String(cedula || '').trim()] || null;
    const $ = id => document.getElementById(id);
    const completo = c => !validar(c);

    function pintar() {
        const lista = Object.values(Almacen.leer()).sort((a, b) => a.nombre.localeCompare(b.nombre));
        $('cli-lista').innerHTML = lista.length ? lista.map(c => `
            <div style="background:var(--bg); border:1px solid var(--border); border-radius:var(--radius); padding:10px 12px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div style="min-width:0; cursor:pointer;" onclick="Clientes.editar('${esc(c.cedula)}')">
                    <div style="font-size:12px; font-weight:700;">${esc(c.nombre)}</div>
                    <div style="font-size:11px; margin-top:2px;">${esc(c.cedula)}${c.correo ? ' · ' + esc(c.correo) : ''}</div>
                    <div style="font-size:11px;">${esc([c.direccion, c.localidad].filter(Boolean).join(', '))}</div>
                    ${completo(c) ? '' : '<div style="font-size:11px; color:var(--danger); margin-top:2px;">Faltan datos: tocá para completar</div>'}
                </div>
                <button onclick="Clientes.quitar('${esc(c.cedula)}')" title="Quitar">✕</button>
            </div>`).join('') : '<div style="text-align:center; padding:16px; font-size:12px;">Sin clientes guardados</div>';
    }

    function limpiarForm() { ['cli-cedula', 'cli-nombre', 'cli-direccion', 'cli-localidad', 'cli-correo'].forEach(i => $(i).value = ''); $('cli-msg').textContent = ''; }

    function guardar() {
        const c = { cedula: $('cli-cedula').value.trim(), nombre: $('cli-nombre').value.trim().toUpperCase(), direccion: $('cli-direccion').value.trim(),
                    localidad: $('cli-localidad').value.trim(), correo: $('cli-correo').value.trim().toLowerCase() };
        const err = validar(c);
        if (err) { $('cli-msg').textContent = err; return; }
        const m = Almacen.leer(); m[c.cedula] = c; Almacen.escribir(m);
        limpiarForm(); pintar();
        $('cli-msg').style.color = ''; $('cli-msg').textContent = '';
    }

    function editar(cedula) {
        const c = buscar(cedula); if (!c) return;
        $('cli-cedula').value = c.cedula; $('cli-nombre').value = c.nombre; $('cli-direccion').value = c.direccion;
        $('cli-localidad').value = c.localidad; $('cli-correo').value = c.correo; $('cli-msg').textContent = '';
        $('cli-cedula').scrollIntoView({ block: 'nearest' });
    }
    function quitar(cedula) { const m = Almacen.leer(); delete m[cedula]; Almacen.escribir(m); pintar(); }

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
        importarViejo(); pintar();
        window.addEventListener('sesion-lista', () => { importarViejo(); pintar(); });
        window.addEventListener('sesion-cerrada', pintar);
    }

    /* Al escribir una cédula o RUC guardado en el formulario de la factura, completa el nombre. */
    function montar({ cedula, nombre }) {
        if (!cedula || !nombre) return;
        cedula.addEventListener('input', () => {
            if (cedula.value.length !== 10 && cedula.value.length !== 13) return;
            importarViejo();
            const c = buscar(cedula.value);
            if (c && (!nombre.value || nombre.value === 'CONSUMIDOR FINAL')) nombre.value = c.nombre;
        });
    }

    return { montar, montarPanel, guardar, editar, quitar, buscar };
})();
