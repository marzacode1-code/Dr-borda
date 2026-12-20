// El doctor confirma la fecha/hora definitiva de una cita y se envía el correo al cliente.
// POST { id, fecha:"YYYY-MM-DD", hora:"HH:MM" }  (hora en zona de Colombia)
// Requiere el token de sesión del admin (Authorization: Bearer <access_token>).
// Env: SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_ANON_KEY

async function readBody(req){
  if (req.body) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  return await new Promise((resolve, reject) => {
    let raw = ''; req.on('data', c => raw += c);
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch(e){ reject(e); } });
    req.on('error', reject);
  });
}

module.exports = async function handler(req, res){
  if (req.method !== 'POST'){ res.status(405).json({ error: 'Método no permitido' }); return; }
  const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY, ANON = process.env.SUPABASE_ANON_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY){ res.status(500).json({ error: 'Faltan variables de entorno' }); return; }

  // Verifica que quien llama sea un usuario autenticado (el doctor).
  const auth = req.headers['authorization'] || '';
  const token = auth.replace(/^Bearer\s+/i, '');
  if (!token){ res.status(401).json({ error: 'No autorizado' }); return; }
  try {
    const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { 'apikey': ANON || SERVICE_KEY, 'Authorization': 'Bearer ' + token } });
    if (!u.ok){ res.status(401).json({ error: 'Sesión inválida' }); return; }
  } catch { res.status(401).json({ error: 'No autorizado' }); return; }

  let body;
  try { body = await readBody(req); } catch { res.status(400).json({ error: 'JSON inválido' }); return; }
  const { id, fecha, hora } = body || {};
  if (!id || !fecha || !hora){ res.status(400).json({ error: 'Datos incompletos' }); return; }

  // Bogotá (UTC-5) -> ISO
  const iso = new Date(`${fecha}T${hora}:00-05:00`).toISOString();

  const r = await fetch(`${SUPABASE_URL}/rest/v1/reservas?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
    body: JSON.stringify({ fecha_cita: iso, confirmada: true, estado: 'agendada' })
  });
  if (!r.ok){ const t = await r.text(); res.status(502).json({ error: 'No se pudo confirmar', detail: t }); return; }

  let rows = [];
  try { rows = await r.json(); } catch(e){}
  if (rows && rows[0]){
    let meetLink = '';
    try {
      const c = await fetch(`${SUPABASE_URL}/rest/v1/config?clave=eq.disponibilidad&select=valor`, { headers: { 'apikey': SERVICE_KEY, 'Authorization': 'Bearer ' + SERVICE_KEY } });
      const cj = await c.json(); meetLink = (cj && cj[0] && cj[0].valor && cj[0].valor.meetLink) || '';
    } catch(e){}
    try { const { sendCitaConfirmada } = require('./_lib/notify'); await sendCitaConfirmada(rows[0], meetLink); } catch(e){}
  }
  res.status(200).json({ ok: true });
};
