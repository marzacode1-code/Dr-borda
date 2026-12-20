// Guarda las preferencias de horario que el cliente eligió tras pagar.
// POST { referencia, preferencias: ["YYYY-MM-DDTHH:MM", ...] }
// Env: SUPABASE_URL, SUPABASE_SERVICE_KEY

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
  const SUPABASE_URL = process.env.SUPABASE_URL, SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY){ res.status(500).json({ error: 'Faltan variables de entorno' }); return; }

  let body;
  try { body = await readBody(req); } catch { res.status(400).json({ error: 'JSON inválido' }); return; }
  const { referencia, preferencias } = body || {};
  if (!referencia || !Array.isArray(preferencias)){ res.status(400).json({ error: 'Datos incompletos' }); return; }

  const r = await fetch(`${SUPABASE_URL}/rest/v1/reservas?referencia=eq.${encodeURIComponent(referencia)}`, {
    method: 'PATCH',
    headers: { 'apikey': SERVICE_KEY, 'Authorization': `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
    body: JSON.stringify({ preferencias })
  });
  if (!r.ok){ const t = await r.text(); res.status(502).json({ error: 'No se pudo guardar', detail: t }); return; }
  res.status(200).json({ ok: true });
};
