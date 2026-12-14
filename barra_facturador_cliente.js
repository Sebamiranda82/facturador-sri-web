/* ══════════════════════════════════════════════════
   BARRA_FACTURADOR_CLIENTE.JS — adaptador del facturador para la barra inferior de CFB.
   El módulo barra-inferior.js es el MISMO de CFB (copia exacta, no se edita).
   Aquí solo está lo propio del facturador: 4 botones.
     Clientes (izquierda) · Facturar (centro, destacado) · Servicios/Producto · Empresa
   Depende de: barra-inferior.js, mostrarPanel() y Clientes (de facturador_sri.html).
   Facturar incluye las vistas Nueva factura, Listado y Facturas guardadas.
══════════════════════════════════════════════════ */
const BarraFacturador = (() => {
    let control = null;
    const PANEL_A_BOTON = { clientes: 'clientes', nueva: 'facturar', facturas: 'facturar', borradores: 'facturar', catalogo: 'productos', empresa: 'empresa' };

    function ir(panel) { mostrarPanel(panel); return false; }   // el botón activo lo marca alCambiarPanel

    function iniciar() {
        if (control || !window.BarraInferior) return;
        control = BarraInferior.montar({
            items: [
                { id: 'clientes',  texto: 'Clientes',           icono: 'personas',  onClick: () => ir('clientes') },
                { id: 'facturar',  texto: 'Facturar',           icono: 'factura',   destacado: true, onClick: () => ir('nueva') },
                { id: 'productos', texto: 'Servicios', icono: 'productos', onClick: () => ir('catalogo') },
                { id: 'empresa',   texto: 'Empresa',            icono: 'empresa',   onClick: () => ir('empresa') },
            ],
            activo: 'facturar',
            anchoMax: 0              // siempre visible (en el facturador no hay otra barra para la PC)
        });
    }
    function alCambiarPanel(panel) { if (control && PANEL_A_BOTON[panel]) control.marcarActivo(PANEL_A_BOTON[panel]); }

    return { iniciar, alCambiarPanel };
})();
