// Funciones compartidas del cobro (no es una ruta: Vercel ignora archivos que empiezan con _).
const env = (k) => { const v = process.env[k]; if (!v) throw new Error('Falta la variable ' + k); return v; };
// Precio de venta. Para cambiarlo, cambiá este número (la variable PRECIO de Vercel se usó solo para pruebas).
const PRECIO = () => 9900;
const SITE = () => (process.env.SITE_URL || 'https://monotributo-facil.vercel.app').replace(/\/$/, '');

// Devuelve el usuario de Supabase dueño del token, o null.
async function usuario(req) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!m) return null;
  const r = await fetch(env('SUPABASE_URL') + '/auth/v1/user', { headers: { apikey: env('SUPABASE_ANON_KEY'), Authorization: 'Bearer ' + m[1] } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? u : null;
}

// Consulta un pago en Mercado Pago y, si está aprobado y es por el precio correcto, lo guarda como compra.
async function registrarPago(paymentId) {
  const r = await fetch('https://api.mercadopago.com/v1/payments/' + encodeURIComponent(paymentId), { headers: { Authorization: 'Bearer ' + env('MP_ACCESS_TOKEN') } });
  if (!r.ok) return { ok: false, motivo: 'pago no encontrado' };
  const p = await r.json();
  const aprobado = p.status === 'approved' && p.currency_id === 'ARS' && Number(p.transaction_amount) >= PRECIO() && /^[0-9a-f-]{36}$/.test(p.external_reference || '');
  if (!aprobado) return { ok: false, estado: p.status, userId: p.external_reference };
  const fila = { user_id: p.external_reference, mp_payment_id: String(p.id), estado: p.status, monto: p.transaction_amount, email: (p.payer && p.payer.email) || null };
  const key = env('SUPABASE_SECRET_KEY');
  const w = await fetch(env('SUPABASE_URL') + '/rest/v1/compras?on_conflict=mp_payment_id', {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(fila)
  });
  if (!w.ok) throw new Error('No se pudo guardar la compra: ' + w.status + ' ' + (await w.text()).slice(0, 200));
  return { ok: true, userId: p.external_reference };
}

const json = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(obj)); };

module.exports = { env, PRECIO, SITE, usuario, registrarPago, json };
