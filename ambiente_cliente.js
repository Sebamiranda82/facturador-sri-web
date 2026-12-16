/* ══════════════════════════════════════════════════
   AMBIENTE_CLIENTE.JS — Ambiente de un comprobante del SRI: Prod (producción, factura real) o Prue (pruebas).
   Sale de la clave de acceso (49 dígitos), que es el número de autorización: el dígito 24 es el tipo de ambiente
   (1 = pruebas, 2 = producción). Si el comprobante todavía no tiene clave, no se puede saber y queda vacío.
   Uso:  Ambiente.deClave(clave) → 'Prod' | 'Prue' | ''      Ambiente.badge(texto) → etiqueta de color para la tabla
══════════════════════════════════════════════════ */
const Ambiente = (() => {
    function deClave(clave) {
        const c = String(clave == null ? '' : clave).trim();
        if (!/^\d{49}$/.test(c)) return '';
        return c[23] === '2' ? 'Prod' : c[23] === '1' ? 'Prue' : '';
    }
    // Acepta lo que mande el servidor ('1'/'2', 'produccion', 'pruebas', 'Prod'…) o, si no hay, lo deduce de la clave.
    function normalizar(valor, clave) {
        const v = String(valor == null ? '' : valor).trim().toLowerCase();
        if (v === '2' || v.startsWith('prod')) return 'Prod';
        if (v === '1' || v.startsWith('prue')) return 'Prue';
        return deClave(clave);
    }
    function badge(texto) {
        if (!texto) return '<span style="color:#4a5568;">-</span>';
        const prod = texto === 'Prod';
        return `<span title="${prod ? 'Producción (factura real)' : 'Pruebas (sin validez tributaria)'}" style="display:inline-block;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700;color:${prod ? '#4ade80' : '#fbbf24'};border:1px solid ${prod ? '#4ade80' : '#fbbf24'};">${texto}</span>`;
    }
    return { deClave, normalizar, badge };
})();
