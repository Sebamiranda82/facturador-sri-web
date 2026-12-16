/* ══════════════════════════════════════════════════
   BORRADORES_CLIENTE.JS — "Facturas Guardadas": solo lo que de verdad falta autorizar.
   Las facturas deben autorizarse el mismo día de su emisión. Un borrador se guarda al armar el XML y se borra cuando la pantalla ve
   la autorización; pero si el SRI estaba caído, la autorización llega después (la cola o el reintento por fecha de srifactu), con la
   pantalla cerrada, y el borrador quedaba colgado. Por eso se compara cada borrador con el historial real:
     · AUTORIZADA ............ ya no falta nada → sale de la lista y se borra el borrador sobrante
     · EN PROCESO ............ el servidor la está enviando/consultando (pendiente o por enviar) → se ve, pero no se toca (no duplicar)
     · PARA CORREGIR ......... devuelta o rechazada por el SRI → se puede continuar y corregir
     · SIN ENVIAR ............ nunca llegó a enviarse → se puede continuar
   Al continuar una, la fecha de emisión pasa a ser la de HOY (nunca se reutiliza la fecha vieja).
   Funciones puras (sin pantalla ni red): se prueban aparte.
══════════════════════════════════════════════════ */
const Borradores = (() => {
    const base = e => String(e || '').split(':')[0].trim().toUpperCase();
    const secDe = numero => { const n = parseInt(String(numero || '').split('-').pop(), 10); return Number.isFinite(n) ? n : null; };

    // La clave de acceso (de ella sale el ambiente): la del borrador o, si no tiene, la de la factura en el historial.
    const claveDe = (b, h) => String((b && b.clave_acceso) || (h && h.claveAcceso) || '');

    // borradores: [{secuencial, ...}] · historial: [{numero, estadoSri}] → { pendientes:[{b, tipo, estado}], autorizados:[b] }
    function conciliar(borradores, historial) {
        const porSec = new Map();
        (historial || []).forEach(h => { const s = secDe(h.numero); if (s !== null) { const antes = porSec.get(s); if (!antes || base(h.estadoSri) === 'AUTORIZADO') porSec.set(s, h); } });
        const pendientes = [], autorizados = [];
        (borradores || []).forEach(b => {
            const h = porSec.get(Number(b.secuencial));
            const est = h ? base(h.estadoSri) : '';
            if (est === 'AUTORIZADO') autorizados.push(b);
            else if (est === 'RECIBIDA_PENDIENTE' || est === 'PENDIENTE_ENVIO') pendientes.push({ b, tipo: 'enproceso', estado: h.estadoSri, clave: claveDe(b, h) });
            else if (h) pendientes.push({ b, tipo: 'corregir', estado: h.estadoSri, clave: claveDe(b, h) });
            else pendientes.push({ b, tipo: 'sinenviar', estado: '', clave: claveDe(b, null) });
        });
        return { pendientes, autorizados };
    }

    // ¿La fecha del borrador es de otro día? (formato yyyy-mm-dd o con hora)
    const esDeOtroDia = (fecha, hoy) => !!fecha && String(fecha).slice(0, 10) !== hoy;

    return { conciliar, esDeOtroDia, secDe };
})();
if (typeof module !== 'undefined') module.exports = Borradores;
