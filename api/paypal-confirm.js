// Confirmación de pago PayPal (Vercel serverless) — verifica del lado del servidor
// y marca la reserva como 'pagada' en Supabase. No se confía en el navegador.
//
// Variables de entorno en Vercel:
//   PAYPAL_CLIENT_ID, PAYPAL_SECRET   -> credenciales (producción) de PayPal
//   SUPABASE_URL, SUPABASE_SERVICE_KEY

async function readBody(req) {
  if (req.body) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  return await new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Método no permitido' }); return; }

  const { PAYPAL_CLIENT_ID, PAYPAL_SECRET, SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env;
  if (!PAYPAL_CLIENT_ID || !PAYPAL_SECRET || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    res.status(500).json({ error: 'Faltan variables de entorno.' });
    return;
  }

  let body;
  try { body = await readBody(req); } catch { res.status(400).json({ error: 'JSON inválido' }); return; }
  const { referencia, orderID } = body;
  if (!referencia || !orderID) { res.status(400).json({ error: 'Faltan referencia y orderID' }); return; }

  const BASE = 'https://api-m.paypal.com'; // producción
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString('base64');

  const tokenRes = await fetch(`${BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials'
  }).then((r) => r.json());
  if (!tokenRes.access_token) { res.status(502).json({ error: 'No se obtuvo token de PayPal' }); return; }

  const order = await fetch(`${BASE}/v2/checkout/orders/${encodeURIComponent(orderID)}`, {
    headers: { 'Authorization': `Bearer ${tokenRes.access_token}` }
  }).then((r) => r.json());

  if (order.status !== 'COMPLETED') { res.status(200).json({ ok: false, status: order.status }); return; }

  const r = await fetch(`${SUPABASE_URL}/rest/v1/reservas?referencia=eq.${encodeURIComponent(referencia)}`, {
    method: 'PATCH',
    headers: {
      'apikey': SUPABASE_SERVICE_KEY,
      'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    body: JSON.stringify({ estado_pago: 'pagado', payment_id: orderID, pasarela: 'paypal' })
  });
  if (!r.ok) { res.status(502).json({ error: 'No se pudo actualizar la reserva' }); return; }

  try {
    const g = await fetch(`${SUPABASE_URL}/rest/v1/reservas?referencia=eq.${encodeURIComponent(referencia)}&select=*`, {
      headers: { 'apikey': SUPABASE_SERVICE_KEY, 'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}` }
    });
    const rows = await g.json();
    if (rows && rows[0]) { const { sendReservaEmails } = require('./_lib/notify'); await sendReservaEmails(rows[0]); }
  } catch (e) {}

  res.status(200).json({ ok: true });
};
