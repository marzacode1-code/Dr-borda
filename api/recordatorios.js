// Recordatorio automático: cada mañana avisa por correo a quienes tienen cita AL DÍA SIGUIENTE.
// Lo ejecuta un Cron Job de Vercel (ver vercel.json). Zona horaria de Colombia (UTC-5).
// Env: SUPABASE_URL, SUPABASE_SERVICE_KEY, RESEND_API_KEY, FROM_EMAIL, (opcional) CRON_SECRET

const OFF = 5 * 3600 * 1000;

module.exports = async function handler(req, res){
  // Seguridad: si hay CRON_SECRET, exige el header que envía Vercel Cron.
  const secret = process.env.CRON_SECRET;
  if (secret){
    const auth = req.headers['authorization'] || '';
    if (auth !== 'Bearer ' + secret){ res.status(401).json({ error: 'No autorizado' }); return; }
  }
  const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY){ res.status(500).json({ error: 'Faltan variables de entorno' }); return; }

  const H = { 'apikey': SERVICE_KEY, 'Authorization': 'Bearer ' + SERVICE_KEY };

  // Rango = mañana (00:00 a 23:59) en hora de Colombia.
  const nowB = new Date(Date.now() - OFF);
  const y = nowB.getUTCFullYear(), m = nowB.getUTCMonth(), d = nowB.getUTCDate();
  const startUTC = new Date(Date.UTC(y, m, d + 1, 0, 0, 0) + OFF).toISOString();
  const endUTC   = new Date(Date.UTC(y, m, d + 2, 0, 0, 0) + OFF).toISOString();

  // Enlace de Meet (si está configurado)
  let meetLink = '';
  try {
    const c = await fetch(`${SUPABASE_URL}/rest/v1/config?clave=eq.disponibilidad&select=valor`, { headers: H });
    const cj = await c.json(); meetLink = (cj && cj[0] && cj[0].valor && cj[0].valor.meetLink) || '';
  } catch(e){}

  // Citas confirmadas de mañana aún sin recordatorio
  const q = `reservas?confirmada=eq.true&estado=neq.cancelada&recordatorio_enviado=eq.false`
    + `&fecha_cita=gte.${encodeURIComponent(startUTC)}&fecha_cita=lt.${encodeURIComponent(endUTC)}&select=*`;
  let rows = [];
  try { const r = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, { headers: H }); rows = await r.json(); } catch(e){ res.status(502).json({ error: 'No se pudieron leer las citas' }); return; }

  const { sendRecordatorio } = require('./_lib/notify');
  let enviados = 0;
  for (const row of (rows || [])){
    try {
      await sendRecordatorio(row, meetLink);
      await fetch(`${SUPABASE_URL}/rest/v1/reservas?id=eq.${encodeURIComponent(row.id)}`, {
        method: 'PATCH',
        headers: Object.assign({}, H, { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' }),
        body: JSON.stringify({ recordatorio_enviado: true })
      });
      enviados++;
    } catch(e){}
  }
  res.status(200).json({ ok: true, enviados });
};
