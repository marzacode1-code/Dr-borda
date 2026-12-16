// Webhook de Wompi (Vercel serverless) — fuente de verdad del pago.
// Verifica el checksum del evento y marca la reserva como 'pagado' en Supabase.
//
// Variables de entorno en Vercel:
//   WOMPI_EVENTS_SECRET       -> "Secreto de eventos" del panel de Wompi
//   SUPABASE_URL              -> https://xxxx.supabase.co
//   SUPABASE_SERVICE_KEY      -> service_role key de Supabase (NUNCA en el frontend)
//
// Configura esta URL como webhook en Wompi:
//   https://dr-borda.vercel.app/api/wompi-webhook

const crypto = require('crypto');

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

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

  const EVENTS_SECRET = process.env.WOMPI_EVENTS_SECRET;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!EVENTS_SECRET || !SUPABASE_URL || !SERVICE_KEY) {
    res.status(500).json({ error: 'Faltan variables de entorno.' });
    return;
  }

  let event;
  try { event = await readBody(req); } catch { res.status(400).json({ error: 'JSON inválido' }); return; }

  const props = event?.signature?.properties || [];
  const checksum = event?.signature?.checksum;
  const timestamp = event?.timestamp;
  if (!props.length || !checksum) { res.status(400).json({ error: 'Firma ausente' }); return; }

  // checksum = SHA256( valores de las propiedades + timestamp + secreto )
  const concatenated = props.map((p) => getPath(event.data, p)).join('') + String(timestamp) + EVENTS_SECRET;
  const localChecksum = crypto.createHash('sha256').update(concatenated).digest('hex');
  if (localChecksum.toLowerCase() !== String(checksum).toLowerCase()) {
    res.status(401).json({ error: 'Checksum inválido' });
    return;
  }

  const tx = event?.data?.transaction;
  if (!tx || !tx.reference) { res.status(200).json({ ok: true, note: 'Sin transacción' }); return; }

  const estado_pago = tx.status === 'APPROVED' ? 'pagado' : (tx.status === 'DECLINED' || tx.status === 'ERROR' || tx.status === 'VOIDED') ? 'rechazado' : 'pendiente';

  // Actualiza la reserva por su referencia (Supabase REST, service_role omite RLS).
  const url = `${SUPABASE_URL}/rest/v1/reservas?referencia=eq.${encodeURIComponent(tx.reference)}`;
  const r = await fetch(url, {
    method: 'PATCH',
    headers: {
      'apikey': SERVICE_KEY,
      'Authorization': `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal'
    },
    body: JSON.stringify({ estado_pago, payment_id: tx.id, pasarela: 'wompi' })
  });

  if (!r.ok) {
    const t = await r.text();
    res.status(502).json({ error: 'No se pudo actualizar la reserva', detail: t });
    return;
  }

  if (estado_pago === 'pagado') {
    try {
      const g = await fetch(`${SUPABASE_URL}/rest/v1/reservas?referencia=eq.${encodeURIComponent(tx.reference)}&select=*`, {
        headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}` }
      });
      const rows = await g.json();
      if (rows && rows[0]) { const { sendReservaEmails } = require('./_lib/notify'); await sendReservaEmails(rows[0]); }
    } catch (e) { /* los correos no bloquean la confirmación */ }
  }

  res.status(200).json({ ok: true });
};
