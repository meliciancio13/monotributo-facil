// Crea el link de pago de Mercado Pago para el usuario que inició sesión.
const { env, PRECIO, SITE, usuario, json } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Usá POST' });
  try {
    const u = await usuario(req);
    if (!u) return json(res, 401, { error: 'Iniciá sesión para comprar' });
    const pref = {
      items: [{ id: 'monotributo-facil', title: 'Monotributo fácil — acceso de por vida', quantity: 1, unit_price: PRECIO(), currency_id: 'ARS' }],
      payer: { email: u.email },
      external_reference: u.id,
      back_urls: { success: SITE() + '/?pago=ok', pending: SITE() + '/?pago=pendiente', failure: SITE() + '/?pago=error' },
      auto_return: 'approved',
      notification_url: SITE() + '/api/webhook-mp',
      statement_descriptor: 'MONOTRIBUTO FACIL'
    };
    const r = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST', headers: { Authorization: 'Bearer ' + env('MP_ACCESS_TOKEN'), 'Content-Type': 'application/json' }, body: JSON.stringify(pref)
    });
    const d = await r.json();
    if (!r.ok || !d.init_point) return json(res, 502, { error: 'Mercado Pago no respondió bien', detalle: d.message || r.status });
    return json(res, 200, { url: d.init_point });
  } catch (e) { return json(res, 500, { error: String(e.message || e) }); }
};
