// Mercado Pago avisa acá cada vez que cambia un pago. Siempre volvemos a consultar el pago a Mercado Pago,
// así que un aviso falso no puede desbloquear nada.
const { registrarPago, json } = require('./_lib');

module.exports = async (req, res) => {
  try {
    const q = req.query || {};
    const b = req.body || {};
    const tipo = q.type || q.topic || b.type || b.topic;
    const id = q['data.id'] || q.id || (b.data && b.data.id);
    if (tipo === 'payment' && id) await registrarPago(id);
  } catch (e) { console.error('webhook', e); return json(res, 500, { ok: false }); }
  return json(res, 200, { ok: true });
};
