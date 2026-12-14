/* ══════════════════════════════════════════════════
   PRODUCTOS_CLIENTE.JS — Servicios / Producto del facturador.
   Solo 3 datos: código (lo asigna el SERVIDOR: P-0001, P-0002… por empresa), nombre e importe (opcional).
   Uso:  Productos.montarPanel(<contenedor>)
   Dónde se guardan: en MySQL, por empresa, vía el servidor (rutas /servicios de srifactu, ver CATALOGOS_V1).
   El navegador solo mantiene una copia en memoria. Lo que había guardado antes en este navegador se sube solo, una vez.
══════════════════════════════════════════════════ */
const Productos = (() => {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    let items = [];        // copia en memoria de lo que hay en el servidor
    let cargado = false;
    const haySesion = () => typeof Api !== 'undefined' && !!Api.token();

    const Servidor = {
        async cargar() { const r = await Api.json('/servicios', 'GET'); if (r.ok) { items = r.data; cargado = true; } return r; },
        async crear(p) { const r = await Api.json('/servicios', 'POST', p); if (r.ok) items.push(r.data); return r; },
        async actualizar(id, p) { const r = await Api.json('/servicios/' + id, 'PUT', p); if (r.ok) { const x = items.find(i => i.id === id); if (x) { x.nombre = p.nombre; x.importe = p.importe; } } return r; },
        async quitar(id) { const r = await Api.json('/servicios/' + id, 'DELETE'); if (r.ok) items = items.filter(i => i.id !== id); return r; },
        limpiar() { items = []; cargado = false; },
    };

    // Migración (una sola vez por usuario): lo guardado antes en este navegador se sube al servidor, que le asigna códigos nuevos.
    async function migrarLocal() {
        try {
            const u = Api.usuario && Api.usuario(); if (!u) return 0;
            const clave = 'sri_productos_v1:' + u.id, marca = clave + ':migrado';
            if (localStorage.getItem(marca)) return 0;
            let lista = []; try { lista = (JSON.parse(localStorage.getItem(clave) || '{}').items) || []; } catch (e) { /* nada */ }
            let subidos = 0;
            for (const p of lista) { const r = await Servidor.crear({ nombre: p.nombre, importe: p.importe }); if (r.ok) subidos++; }
            localStorage.setItem(marca, '1'); localStorage.removeItem(clave);
            return subidos;
        } catch (e) { return 0; }
    }

    const lista = () => items;
    const buscar = cod => items.find(p => p.codigo === cod) || null;

    function montarPanel(cont) {
        cont.innerHTML = `
        <div style="background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:20px;">
          <div style="font-size:13px; font-weight:700; letter-spacing:2px; margin-bottom:14px;">📦 SERVICIOS / PRODUCTO</div>
          <div style="display:grid; gap:8px; margin-bottom:12px;">
            <div style="font-size:11px;">Código: <b id="pro-cod"></b></div>
            <input class="modal-input" id="pro-nombre" type="text" maxlength="120" placeholder="Nombre del servicio o producto" style="font-size:13px;">
            <input class="modal-input" id="pro-importe" type="text" inputmode="decimal" maxlength="12" placeholder="Importe (opcional)" style="font-size:13px;">
            <div id="pro-msg" style="font-size:12px; min-height:16px; color:var(--danger);"></div>
            <button id="pro-guardar">GUARDAR</button>
          </div>
          <div id="pro-lista"></div>
        </div>`;
        const $ = id => cont.querySelector('#' + id);
        let editando = null;   // id del servidor del que se está editando

        function pintar() {
            const ed = editando && items.find(p => p.id === editando);
            $('pro-cod').textContent = ed ? ed.codigo : 'automático (lo asigna el sistema)';
            $('pro-guardar').textContent = ed ? 'ACTUALIZAR' : 'GUARDAR';
            const caja = $('pro-lista');
            if (!haySesion()) { caja.innerHTML = '<div style="text-align:center; padding:16px; font-size:12px;">Ingresá con tu cuenta para ver tus servicios y productos.</div>'; return; }
            if (!cargado) { caja.innerHTML = '<div style="text-align:center; padding:16px; font-size:12px;">Cargando…</div>'; return; }
            caja.innerHTML = items.length ? items.map(p => `
              <div style="background:var(--bg); border:1px solid var(--border); border-radius:var(--radius); padding:10px 12px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div style="min-width:0; cursor:pointer;" data-edit="${p.id}">
                  <div style="font-size:12px; font-weight:700;">${esc(p.nombre)}</div>
                  <div style="font-size:11px; margin-top:2px;">${esc(p.codigo)} · ${p.importe === null ? 'sin importe' : '$' + Number(p.importe).toFixed(2)}</div>
                </div>
                <button data-del="${p.id}" title="Quitar">✕</button>
              </div>`).join('') : '<div style="text-align:center; padding:16px; font-size:12px;">Sin servicios ni productos guardados</div>';
        }

        async function recargar() {
            if (!haySesion()) { Servidor.limpiar(); editando = null; pintar(); return; }
            pintar();
            const r = await Servidor.cargar();
            if (!r.ok) { $('pro-msg').textContent = r.error || 'No se pudieron cargar los datos.'; return; }
            if (await migrarLocal()) await Servidor.cargar();
            pintar();
        }

        $('pro-guardar').onclick = async () => {
            const nombre = $('pro-nombre').value.trim();
            const txt = $('pro-importe').value.trim().replace(',', '.');
            if (nombre.length < 2) { $('pro-msg').textContent = 'Escribí el nombre.'; return; }
            let importe = null;
            if (txt !== '') {
                if (!/^\d{1,9}(\.\d{1,2})?$/.test(txt)) { $('pro-msg').textContent = 'Importe inválido (ej: 25.50).'; return; }
                importe = Number(txt);
            }
            const btn = $('pro-guardar'); btn.disabled = true; $('pro-msg').textContent = '';
            const r = editando ? await Servidor.actualizar(editando, { nombre, importe }) : await Servidor.crear({ nombre, importe });
            btn.disabled = false;
            if (!r.ok) { $('pro-msg').textContent = r.error || 'No se pudo guardar. Intentá de nuevo.'; return; }
            editando = null; $('pro-nombre').value = ''; $('pro-importe').value = ''; pintar();
        };
        $('pro-lista').onclick = async e => {
            const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
            if (ed) { const p = items.find(x => x.id === Number(ed.dataset.edit)); if (p) { editando = p.id; $('pro-nombre').value = p.nombre; $('pro-importe').value = p.importe === null ? '' : p.importe; $('pro-msg').textContent = ''; pintar(); } }
            if (del) {
                const id = Number(del.dataset.del), r = await Servidor.quitar(id);
                if (!r.ok) { $('pro-msg').textContent = r.error || 'No se pudo quitar.'; return; }
                if (editando === id) editando = null; pintar();
            }
        };
        recargar();
        window.addEventListener('sesion-lista', recargar);
        ['sesion-cerrada', 'sesion-expirada'].forEach(ev => window.addEventListener(ev, () => { Servidor.limpiar(); editando = null; pintar(); }));
    }

    return { montarPanel, lista, buscar };
})();
