/* ══════════════════════════════════════════════════════════════════════════
   BARRA INFERIOR — módulo independiente y reutilizable  (v1 · nov 2026)
   ──────────────────────────────────────────────────────────────────────────
   Barra de navegación fija abajo, pensada para celular, con un botón central
   destacado y un acceso "Más" que abre una hoja con el resto de los módulos.

   NO depende de CFB ni de ninguna librería. Para usarlo en otra aplicación
   alcanza con copiar ESTE archivo, cargarlo con <script> y llamar a montar().
   Todo lo propio de cada aplicación (qué botones hay, a dónde van, quién los
   puede ver) se pasa por parámetros: ver el adaptador js/modulos/
   barra-inferior-cfb.js como ejemplo completo.

   USO MÍNIMO
     const barra = BarraInferior.montar({
       items: [
         { id:'inicio',   texto:'Inicio',   icono:'inicio',  onClick: () => ir('inicio') },
         { id:'nuevo',    texto:'Facturar', icono:'factura', destacado:true, onClick: () => ir('nuevo') },
         { id:'mas',      texto:'Más',      icono:'mas',
           hoja:[ { id:'rep', texto:'Reportes', icono:'reportes', onClick: () => ir('rep') } ] }
       ],
       activo: 'inicio'
     });

   OPCIONES de montar(opciones)
     items            Array de botones (ver abajo). 3 a 5 es lo recomendable.
     activo           id del botón marcado al inicio.
     anchoMax         Ancho de pantalla (px) hasta el cual se muestra la barra.
                      Por defecto 820 (solo celular/tablet). 0 = siempre visible.
     ocultarConTeclado  true (por defecto): se esconde mientras el teclado en pantalla
                      está abierto y se escribe en un campo.
     vibrar           true (por defecto): vibración corta al tocar (si el equipo
                      la tiene).
     zIndex           8500 por defecto (queda por debajo de ventanas modales).
     contenedor       Elemento donde se inserta. Por defecto document.body.
     etiqueta         Texto accesible de la barra. Por defecto 'Navegación principal'.

   CADA ITEM
     id          Identificador único.
     texto       Texto visible debajo del ícono.
     icono       Nombre de un ícono incluido (BarraInferior.iconos) o un SVG/emoji
                 en texto.
     destacado   true = botón central grande y elevado (solo uno por barra).
     onClick     function(item, control). Si devuelve false NO se marca como activo.
     hoja        Array de entradas {id,texto,icono,onClick,visible} → al tocar el
                 botón se abre una hoja inferior con esas opciones (en vez de onClick).
     visible     function() → true/false. Se vuelve a evaluar en actualizar().
     badge       Número o texto pequeño sobre el ícono (opcional).

   CONTROL que devuelve montar()
     marcarActivo(id)   Marca un botón (o el botón "hoja" que contiene ese id).
     actualizar()       Re-evalúa visible() de botones y de la hoja. Llamarlo cuando
                        cambie el rol, el plan o los permisos.
     setBadge(id, n)    Pone/quita (null) el aviso numérico de un botón.
     mostrar() / ocultar()
     alto()             Alto de la barra en px (sin la zona segura del equipo).
     cerrarHoja()
     quitar()           Desmonta todo y devuelve la página a como estaba.

   ESTILOS (todo se puede cambiar con variables CSS, sin tocar el módulo)
     --bi-fondo  --bi-borde  --bi-texto  --bi-activo  --bi-destacado
     --bi-destacado-texto  --bi-alto
     Si no están definidas se usan --card, --border, --text y --accent de la
     aplicación anfitriona, y por último colores neutros propios.

   QUÉ HACE A LA PÁGINA
     Evita que la página se ensanche de costado (html{overflow-x:clip}) mientras la
     barra está activa; sin eso, en el celular la barra puede quedar cortada abajo.
     Agrega la clase "bi-con-barra" al <body> (y "bi-hoja-abierta" mientras la hoja está abierta,
     por si la aplicación quiere esconder algo flotante) y le suma un relleno inferior igual
     al alto de la barra, para que nada quede tapado. Respeta la zona segura de
     iPhone/Android (env(safe-area-inset-bottom)).
   ══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  /* Íconos de línea 24×24 (se dibujan con el color del texto) */
  var ICONOS = {
    inicio:      '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    productos:   '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    factura:     '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 13h8M8 17h6"/>',
    personas:    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c2.6.2 4.5 2 4.5 5"/>',
    mas:         '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    mas_signo:   '<path d="M12 5v14M5 12h14"/>',
    compras:     '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.4a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.1L21 8H6"/>',
    reportes:    '<path d="M4 20V10M10 20V4M16 20v-8M2 20h20"/>',
    proveedores: '<path d="M2 6h11v10H2zM13 10h4l4 3v3h-8"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    empresa:     '<path d="M4 21V5l8-2v18M12 9h8v12M3 21h18"/><path d="M8 9h.01M8 13h.01M8 17h.01M16 13h.01M16 17h.01"/>',
    registro:    '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
    sinconexion: '<path d="M2 9a16 16 0 0 1 20 0M5.5 12.5a11 11 0 0 1 13 0M9 16a6 6 0 0 1 6 0"/><path d="M12 20h.01"/><path d="M3 3l18 18"/>',
    archivo:     '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    vendedores:  '<path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.5 7.1 18.2 8 12.7 4 8.8 9.5 8z"/>'
  };

  var ESTILO_ID = 'bi-estilos';
  var ESTADO = null;   // una sola barra por página

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function dibujarIcono(ic) {
    if (!ic) return '';
    if (ICONOS[ic]) {
      return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONOS[ic] + '</svg>';
    }
    return '<span class="bi-ic-txt" aria-hidden="true">' + ic + '</span>';   // SVG o emoji que pasa la aplicación
  }

  function crearEstilos(o) {
    var css =
      '.bi-barra{position:fixed;left:0;right:0;bottom:0;z-index:' + o.zIndex + ';display:flex;align-items:stretch;justify-content:space-around;' +
      'height:calc(var(--bi-alto,64px) + env(safe-area-inset-bottom,0px));padding:0 6px env(safe-area-inset-bottom,0px);box-sizing:border-box;' +
      'background:var(--bi-fondo,var(--card,#ffffff));border-top:1px solid var(--bi-borde,var(--border,#d9d9d9));' +
      'box-shadow:0 -6px 24px rgba(0,0,0,.18);font-family:inherit;-webkit-tap-highlight-color:transparent;transition:transform .2s ease}' +
      '.bi-barra.bi-oculta{transform:translateY(110%)}' +
      '.bi-barra.bi-tapada{transform:translateY(110%)}' +
      '.bi-btn{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;background:transparent;' +
      'color:var(--bi-texto,var(--text,#333));opacity:.72;cursor:pointer;padding:6px 2px;font:inherit;font-size:.68rem;font-weight:600;line-height:1.1;position:relative}' +
      '.bi-btn svg{width:24px;height:24px;display:block}' +
      '.bi-btn .bi-ic-txt{font-size:22px;line-height:24px;height:24px}' +
      '.bi-btn .bi-tx{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      /* defensa: la aplicación anfitriona puede tener estilos globales de <button> (fondo, borde, sombra) */
      '.bi-barra .bi-btn,.bi-barra .bi-btn:hover,.bi-barra .bi-btn:active,.bi-barra .bi-btn:focus{background:transparent;border:0;box-shadow:none;border-radius:0;text-shadow:none;margin:0;min-height:0;min-width:0;text-transform:none;letter-spacing:normal;-webkit-appearance:none;appearance:none}' +
      '.bi-hoja .bi-op,.bi-hoja .bi-op:hover,.bi-hoja .bi-op:active,.bi-hoja .bi-op:focus{background:transparent;box-shadow:none;text-shadow:none;margin:0;text-transform:none;letter-spacing:normal;-webkit-appearance:none;appearance:none;border:1px solid var(--bi-borde,var(--border,#d9d9d9));border-radius:16px}' +
      '.bi-hoja .bi-op.bi-act,.bi-hoja .bi-op.bi-act:hover{border-color:var(--bi-activo,var(--accent,#0a7c98))}' +
      '.bi-btn:active{transform:scale(.94)}' +
      '.bi-btn.bi-act{opacity:1;color:var(--bi-activo,var(--accent,#0a7c98))}' +
      '.bi-btn.bi-act::before{content:"";position:absolute;top:0;left:30%;right:30%;height:3px;border-radius:0 0 3px 3px;background:var(--bi-activo,var(--accent,#0a7c98))}' +
      '.bi-btn:focus-visible{outline:2px solid var(--bi-activo,var(--accent,#0a7c98));outline-offset:-3px;border-radius:10px}' +
      /* botón central destacado */
      '.bi-btn.bi-dest{opacity:1;overflow:visible}' +
      '.bi-btn.bi-dest .bi-circulo{width:58px;height:58px;border-radius:50%;margin-top:-26px;display:flex;align-items:center;justify-content:center;' +
      'background:var(--bi-destacado,var(--bi-activo,var(--accent,#0a7c98)));color:var(--bi-destacado-texto,#fff);' +
      'box-shadow:0 6px 18px rgba(0,0,0,.35),0 0 0 5px var(--bi-fondo,var(--card,#ffffff))}' +
      '.bi-btn.bi-dest svg{width:28px;height:28px}' +
      '.bi-btn.bi-dest .bi-tx{margin-top:1px}' +
      '.bi-btn.bi-dest.bi-act::before{display:none}' +
      '.bi-badge{position:absolute;top:4px;left:calc(50% + 6px);min-width:16px;height:16px;padding:0 4px;border-radius:8px;box-sizing:border-box;' +
      'background:#e5484d;color:#fff;font-size:.62rem;font-weight:700;display:flex;align-items:center;justify-content:center}' +
      /* hoja inferior ("Más") */
      '.bi-velo{position:fixed;inset:0;z-index:' + (o.zIndex + 1) + ';background:rgba(0,0,0,.5);opacity:0;pointer-events:none;transition:opacity .2s}' +
      '.bi-velo.bi-ver{opacity:1;pointer-events:auto}' +
      '.bi-hoja{position:fixed;left:0;right:0;bottom:0;z-index:' + (o.zIndex + 2) + ';max-height:78vh;overflow-y:auto;box-sizing:border-box;' +
      'background:var(--bi-fondo,var(--card,#ffffff));color:var(--bi-texto,var(--text,#333));border-radius:22px 22px 0 0;' +
      'padding:10px 14px calc(18px + env(safe-area-inset-bottom,0px));transform:translateY(105%);transition:transform .25s ease;box-shadow:0 -10px 40px rgba(0,0,0,.35)}' +
      '.bi-hoja.bi-ver{transform:translateY(0)}' +
      '.bi-asa{width:44px;height:5px;border-radius:3px;background:var(--bi-borde,var(--border,#bbb));margin:2px auto 12px}' +
      '.bi-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}' +
      '.bi-op{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:92px;padding:10px 6px;border-radius:16px;cursor:pointer;' +
      'border:1px solid var(--bi-borde,var(--border,#d9d9d9));background:transparent;color:inherit;font:inherit;font-size:.78rem;font-weight:600;text-align:center;line-height:1.15}' +
      '.bi-op svg{width:28px;height:28px;color:var(--bi-activo,var(--accent,#0a7c98))}' +
      '.bi-op .bi-ic-txt{font-size:26px;line-height:28px}' +
      '.bi-op:active{transform:scale(.96)}' +
      '.bi-op.bi-act{border-color:var(--bi-activo,var(--accent,#0a7c98))}' +
      /* la página no queda tapada por la barra */
      'body.bi-con-barra{padding-bottom:calc(var(--bi-alto,64px) + env(safe-area-inset-bottom,0px) + 8px)}';
    /* Si algo de la página es más ancho que la pantalla, el celular agranda la "pantalla
       virtual" y una barra fija queda cortada abajo. Esto evita ese ensanchamiento. */
    css += (o.anchoMax > 0 ? '@media (max-width:' + o.anchoMax + 'px){html{overflow-x:hidden;overflow-x:clip}}' : 'html{overflow-x:hidden;overflow-x:clip}');
    if (o.anchoMax > 0) {
      css += '@media (min-width:' + (o.anchoMax + 1) + 'px){.bi-barra,.bi-velo,.bi-hoja{display:none!important}body.bi-con-barra{padding-bottom:0}}';
    }
    return css;
  }

  function esCampoDeTexto(el) {
    if (!el || !el.tagName) return false;
    var t = el.tagName;
    if (t === 'TEXTAREA' || t === 'SELECT' || el.isContentEditable) return true;
    if (t === 'INPUT') {
      var tipo = (el.type || 'text').toLowerCase();
      return ['button', 'checkbox', 'radio', 'submit', 'reset', 'file', 'range', 'color', 'image'].indexOf(tipo) < 0;
    }
    return false;
  }

  function montar(opciones) {
    if (ESTADO) ESTADO.control.quitar();
    var o = {
      items: [], activo: null, anchoMax: 820, ocultarConTeclado: true, vibrar: true,
      zIndex: 8500, contenedor: null, etiqueta: 'Navegación principal'
    };
    for (var k in (opciones || {})) if (Object.prototype.hasOwnProperty.call(opciones, k)) o[k] = opciones[k];
    var cont = o.contenedor || document.body;
    var items = (o.items || []).filter(function (i) { return i && i.id; });

    var estilo = document.createElement('style');
    estilo.id = ESTILO_ID;
    estilo.textContent = crearEstilos(o);
    document.head.appendChild(estilo);

    var barra = document.createElement('nav');
    barra.className = 'bi-barra';
    barra.setAttribute('role', 'navigation');
    barra.setAttribute('aria-label', o.etiqueta);
    var velo = document.createElement('div'); velo.className = 'bi-velo';
    var hoja = document.createElement('div'); hoja.className = 'bi-hoja'; hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', 'Más opciones');
    cont.appendChild(barra); cont.appendChild(velo); cont.appendChild(hoja);
    document.body.classList.add('bi-con-barra');

    var activo = o.activo;
    var hojaAbierta = false;

    function vibrar() { if (o.vibrar && root.navigator && navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} } }
    function visible(x) { try { return typeof x.visible === 'function' ? !!x.visible() : true; } catch (e) { return true; } }
    function hojaVisibles(it) { return (it.hoja || []).filter(visible); }
    function itemDeId(id) {
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === id) return items[i];
        if (items[i].hoja) for (var j = 0; j < items[i].hoja.length; j++) if (items[i].hoja[j].id === id) return items[i];
      }
      return null;
    }

    function pintar() {
      var html = '';
      items.forEach(function (it) {
        if (!visible(it)) return;
        if (it.hoja && !hojaVisibles(it).length) return;
        var esAct = activo && itemDeId(activo) === it;
        var cls = 'bi-btn' + (it.destacado ? ' bi-dest' : '') + (esAct ? ' bi-act' : '');
        var ic = it.destacado ? '<span class="bi-circulo">' + dibujarIcono(it.icono) + '</span>' : dibujarIcono(it.icono);
        var badge = (it.badge != null && it.badge !== '') ? '<span class="bi-badge">' + esc(it.badge) + '</span>' : '';
        html += '<button type="button" class="' + cls + '" data-bi="' + esc(it.id) + '"' + (esAct ? ' aria-current="page"' : '') + (it.hoja ? ' aria-haspopup="dialog"' : '') + '>' +
          ic + '<span class="bi-tx">' + esc(it.texto) + '</span>' + badge + '</button>';
      });
      barra.innerHTML = html;
      barra.style.display = (items.length && html) ? '' : 'none';
    }

    function pintarHoja(it) {
      var h = '<div class="bi-asa"></div><div class="bi-grid">';
      hojaVisibles(it).forEach(function (e) {
        h += '<button type="button" class="bi-op' + (activo === e.id ? ' bi-act' : '') + '" data-bi-hoja="' + esc(e.id) + '">' + dibujarIcono(e.icono) + '<span>' + esc(e.texto) + '</span></button>';
      });
      hoja.innerHTML = h + '</div>';
    }

    function abrirHoja(it) { pintarHoja(it); velo.classList.add('bi-ver'); hoja.classList.add('bi-ver'); hojaAbierta = true; document.body.classList.add('bi-hoja-abierta'); }
    function cerrarHoja() { velo.classList.remove('bi-ver'); hoja.classList.remove('bi-ver'); hojaAbierta = false; document.body.classList.remove('bi-hoja-abierta'); }

    function ejecutar(entrada, padre) {
      vibrar();
      var r;
      try { r = typeof entrada.onClick === 'function' ? entrada.onClick(entrada, control) : undefined; }
      catch (e) { if (root.console) console.error('BarraInferior: error en onClick de "' + entrada.id + '"', e); }
      if (r !== false) { activo = entrada.id; pintar(); }
    }

    barra.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-bi]') : null;
      if (!b) return;
      var it = itemDeId(b.getAttribute('data-bi'));
      if (!it) return;
      if (it.hoja) { vibrar(); hojaAbierta ? cerrarHoja() : abrirHoja(it); return; }
      cerrarHoja();
      ejecutar(it);
    });
    hoja.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-bi-hoja]') : null;
      if (!b) return;
      var id = b.getAttribute('data-bi-hoja'), pad = itemDeId(id), ent = null;
      if (pad) (pad.hoja || []).forEach(function (e) { if (e.id === id) ent = e; });
      cerrarHoja();
      if (ent) ejecutar(ent, pad);
    });
    velo.addEventListener('click', cerrarHoja);
    function alTecla(ev) { if (ev.key === 'Escape' && hojaAbierta) cerrarHoja(); }
    document.addEventListener('keydown', alTecla);

    /* Se esconde mientras se escribe, para no tapar el teclado ni el campo */
    /* Solo se esconde si el teclado en pantalla está realmente abierto (la pantalla visible
       se achicó) Y hay un campo de texto con el foco. Una PC, o un campo que toma el foco
       solo al entrar a una página, NO esconden la barra. */
    var tmr = null;
    function tecladoAbierto() {
      var vv = root.visualViewport;
      return !!vv && (root.innerHeight - vv.height) > 150;
    }
    function revisarTeclado() {
      if (tecladoAbierto() && esCampoDeTexto(document.activeElement)) barra.classList.add('bi-tapada');
      else barra.classList.remove('bi-tapada');
    }
    function alFoco() { revisarTeclado(); }
    function alDesfoco() { clearTimeout(tmr); tmr = setTimeout(revisarTeclado, 150); }
    if (o.ocultarConTeclado) {
      document.addEventListener('focusin', alFoco); document.addEventListener('focusout', alDesfoco);
      if (root.visualViewport) root.visualViewport.addEventListener('resize', revisarTeclado);
    }

    var control = {
      marcarActivo: function (id) { activo = id; pintar(); },
      actualizar: function () { pintar(); if (hojaAbierta) cerrarHoja(); },
      setBadge: function (id, n) { items.forEach(function (it) { if (it.id === id) it.badge = n; }); pintar(); },
      mostrar: function () { barra.classList.remove('bi-oculta'); document.body.classList.add('bi-con-barra'); },
      ocultar: function () { barra.classList.add('bi-oculta'); document.body.classList.remove('bi-con-barra'); cerrarHoja(); },
      alto: function () { return barra.offsetHeight; },
      cerrarHoja: cerrarHoja,
      quitar: function () {
        document.removeEventListener('keydown', alTecla);
        document.removeEventListener('focusin', alFoco);
        document.removeEventListener('focusout', alDesfoco);
        if (root.visualViewport) root.visualViewport.removeEventListener('resize', revisarTeclado);
        [barra, velo, hoja, estilo].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
        document.body.classList.remove('bi-con-barra', 'bi-hoja-abierta');
        ESTADO = null;
      }
    };

    pintar();
    ESTADO = { control: control };
    return control;
  }

  root.BarraInferior = { montar: montar, iconos: ICONOS, version: 1 };
})(typeof window !== 'undefined' ? window : this);
