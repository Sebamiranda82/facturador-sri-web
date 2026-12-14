/* ══════════════════════════════════════════════════
   PRODUCTOS_CLIENTE.JS — Servicios / Producto del facturador.
   Solo 3 datos: código (lo asigna el sistema, P-0001, P-0002…), nombre e importe (opcional).
   Uso:  Productos.montarPanel(<contenedor>)
   Dónde se guardan: hoy en el navegador, por usuario (objeto Almacen). Para pasarlos a MySQL
   solo se cambia Almacen por llamadas al servidor; el resto del archivo no cambia.
══════════════════════════════════════════════════ */
const Productos = (() => {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const Almacen = {
        clave() { const u = (typeof Api !== 'undefined' && Api.usuario && Api.usuario()) || null; return 'sri_productos_v1:' + (u ? u.id : 'anon'); },
        leer() { try { const d = JSON.parse(localStorage.getItem(this.clave()) || '{}') || {}; return { siguiente: d.siguiente || 1, items: d.items || [] }; } catch (e) { return { siguiente: 1, items: [] }; } },
        escribir(d) { try { localStorage.setItem(this.clave(), JSON.stringify(d)); return true; } catch (e) { alert('No se pudo guardar: el navegador no tiene espacio o bloquea el almacenamiento.'); return false; } },
    };

    const codigo = n => 'P-' + String(n).padStart(4, '0');
    const lista = () => Almacen.leer().items;
    const buscar = cod => lista().find(p => p.codigo === cod) || null;

    function montarPanel(cont) {
        cont.innerHTML = `
        <div style="background:var(--surface); border:1px solid var(--border); border-radius:var(--radius); padding:20px;">
          <div style="font-size:13px; font-weight:700; letter-spacing:2px; margin-bottom:14px;">📦 SERVICIOS / PRODUCTO</div>
          <div style="display:grid; gap:8px; margin-bottom:12px;">
            <div style="font-size:11px;">Código: <b id="pro-cod"></b> (lo asigna el sistema)</div>
            <input class="modal-input" id="pro-nombre" type="text" maxlength="120" placeholder="Nombre del servicio o producto" style="font-size:13px;">
            <input class="modal-input" id="pro-importe" type="text" inputmode="decimal" maxlength="12" placeholder="Importe (opcional)" style="font-size:13px;">
            <div id="pro-msg" style="font-size:12px; min-height:16px; color:var(--danger);"></div>
            <button id="pro-guardar">GUARDAR</button>
          </div>
          <div id="pro-lista"></div>
        </div>`;
        const $ = id => cont.querySelector('#' + id);
        let editando = null;

        function pintar() {
            const d = Almacen.leer();
            $('pro-cod').textContent = editando || codigo(d.siguiente);
            $('pro-guardar').textContent = editando ? 'ACTUALIZAR' : 'GUARDAR';
            $('pro-lista').innerHTML = d.items.length ? d.items.map(p => `
              <div style="background:var(--bg); border:1px solid var(--border); border-radius:var(--radius); padding:10px 12px; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div style="min-width:0; cursor:pointer;" data-edit="${esc(p.codigo)}">
                  <div style="font-size:12px; font-weight:700;">${esc(p.nombre)}</div>
                  <div style="font-size:11px; margin-top:2px;">${esc(p.codigo)} · ${p.importe === null ? 'sin importe' : '$' + Number(p.importe).toFixed(2)}</div>
                </div>
                <button data-del="${esc(p.codigo)}" title="Quitar">✕</button>
              </div>`).join('') : '<div style="text-align:center; padding:16px; font-size:12px;">Sin servicios ni productos guardados</div>';
        }

        $('pro-guardar').onclick = () => {
            const nombre = $('pro-nombre').value.trim();
            const txt = $('pro-importe').value.trim().replace(',', '.');
            if (nombre.length < 2) { $('pro-msg').textContent = 'Escribí el nombre.'; return; }
            let importe = null;
            if (txt !== '') {
                if (!/^\d{1,9}(\.\d{1,2})?$/.test(txt)) { $('pro-msg').textContent = 'Importe inválido (ej: 25.50).'; return; }
                importe = Number(txt);
            }
            const d = Almacen.leer();
            if (editando) {
                const p = d.items.find(x => x.codigo === editando);
                if (p) { p.nombre = nombre; p.importe = importe; }
            } else {
                d.items.push({ codigo: codigo(d.siguiente), nombre, importe }); d.siguiente++;
            }
            if (!Almacen.escribir(d)) return;
            editando = null; $('pro-nombre').value = ''; $('pro-importe').value = ''; $('pro-msg').textContent = ''; pintar();
        };
        $('pro-lista').onclick = e => {
            const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
            if (ed) { const p = buscar(ed.dataset.edit); if (p) { editando = p.codigo; $('pro-nombre').value = p.nombre; $('pro-importe').value = p.importe === null ? '' : p.importe; pintar(); } }
            if (del) { const d = Almacen.leer(); d.items = d.items.filter(x => x.codigo !== del.dataset.del); Almacen.escribir(d); if (editando === del.dataset.del) editando = null; pintar(); }
        };
        pintar();
        window.addEventListener('sesion-lista', pintar);
        window.addEventListener('sesion-cerrada', pintar);
    }

    return { montarPanel, lista, buscar };
})();
