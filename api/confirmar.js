// Al volver de Mercado Pago, la app pide confirmar el pago para desbloquearse al instante
// (sin esperar el aviso de Mercado Pago).
const { usuario, registrarPago, json } = require('./_lib');

module.exports = async (req, res) => {
  try {
    const u = await usuario(req);
    if (!u) return json(res, 401, { error: 'Iniciá sesión' });
    const id = (req.query || {}).payment_id;
    if (!id || !/^\d+$/.test(String(id))) return json(res, 400, { error: 'Falta el número de pago' });
    const r = await registrarPago(id);
    return json(res, 200, { ok: !!(r.ok && r.userId === u.id), estado: r.estado || (r.ok ? 'approved' : 'desconocido') });
  } catch (e) { return json(res, 500, { error: String(e.message || e) }); }
};
