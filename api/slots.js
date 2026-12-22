// Devuelve los turnos LIBRES para el cuestionario del cliente (tras pagar).
// turnos libres = disponibilidad del doctor − turnos ya confirmados − días bloqueados.
// Se calcula en el servidor (no expone datos de otros pacientes) con zona horaria de Colombia (UTC-5).
//
// Variables de entorno en Vercel:
//   SUPABASE_URL, SUPABASE_SERVICE_KEY

const OFF = 5 * 3600 * 1000; // Colombia UTC-5 (sin horario de verano)
const DEF = { dias:[1,2,3,4,5], inicio:'14:00', fin:'18:00', intervalo:30, ventanaSemanas:4, bloqueados:[], semanas:{}, extras:[] };
// Lunes (clave de semana 'YYYY-MM-DD') del día dado, en calendario de Colombia (fechas en UTC).
function weekKeyUTC(day){ const dow=day.getUTCDay(); const mon=new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth(),day.getUTCDate()+(dow===0?-6:1-dow))); return mon.getUTCFullYear()+'-'+p(mon.getUTCMonth()+1)+'-'+p(mon.getUTCDate()); }
function effDiasFor(disp,day){ const k=weekKeyUTC(day); return (disp.semanas&&disp.semanas[k])?disp.semanas[k]:(disp.dias||[]); }
const DOW = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const p = n => String(n).padStart(2,'0');
const parseHM = hm => { const [h,m] = String(hm).split(':').map(Number); return h*60+(m||0); };
function fmtHora(h,m){ const ap=h>=12?'p.m.':'a.m.'; const hh=h%12||12; return hh+':'+p(m)+' '+ap; }

async function sb(path){
  const r = await fetch(process.env.SUPABASE_URL + '/rest/v1/' + path, {
    headers: { 'apikey': process.env.SUPABASE_SERVICE_KEY, 'Authorization': 'Bearer ' + process.env.SUPABASE_SERVICE_KEY }
  });
  if (!r.ok) return null;
  return r.json();
}

module.exports = async function handler(req, res){
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY){ res.status(200).json({ groups: [] }); return; }

  // Disponibilidad (tabla config, clave 'disponibilidad')
  let disp = DEF;
  try {
    const rows = await sb('config?clave=eq.disponibilidad&select=valor');
    if (rows && rows[0] && rows[0].valor) disp = Object.assign({}, DEF, rows[0].valor);
  } catch(e){}

  // Turnos ya confirmados (solo las fechas/horas, sin datos personales)
  const taken = {};
  try {
    const rows = await sb('reservas?confirmada=eq.true&estado=neq.cancelada&select=fecha_cita');
    (rows || []).forEach(r => {
      if (!r.fecha_cita) return;
      const d = new Date(new Date(r.fecha_cita).getTime() - OFF); // campos UTC = hora Bogotá
      taken[d.getUTCFullYear()+'-'+p(d.getUTCMonth()+1)+'-'+p(d.getUTCDate())+'T'+p(d.getUTCHours())+':'+p(d.getUTCMinutes())] = true;
    });
  } catch(e){}

  const nowB = new Date(Date.now() - OFF);
  const y = nowB.getUTCFullYear(), mo = nowB.getUTCMonth(), da = nowB.getUTCDate();
  const ini = parseHM(disp.inicio), fin = parseHM(disp.fin), step = disp.intervalo || 30;
  const blocked = disp.bloqueados || [];
  const groups = [];
  const total = (disp.ventanaSemanas || 4) * 7;

  for (let i = 0; i < total; i++){
    const day = new Date(Date.UTC(y, mo, da + i));
    const dow = day.getUTCDay();
    const dstr = day.getUTCFullYear()+'-'+p(day.getUTCMonth()+1)+'-'+p(day.getUTCDate());
    if (blocked.indexOf(dstr) !== -1) continue;                 // cerrado explícito
    const esExtra = (disp.extras || []).indexOf(dstr) !== -1;   // abierto explícito
    if (effDiasFor(disp, day).indexOf(dow) === -1 && !esExtra) continue;
    const slots = [];
    for (let m = ini; m + step <= fin; m += step){
      const slotB = new Date(Date.UTC(y, mo, da + i, Math.floor(m/60), m%60));
      if (slotB.getTime() <= nowB.getTime()) continue;
      const k = dstr + 'T' + p(Math.floor(m/60)) + ':' + p(m%60);
      if (taken[k]) continue;
      slots.push({ key: k, hm: p(Math.floor(m/60))+':'+p(m%60), label: fmtHora(Math.floor(m/60), m%60) });
    }
    if (slots.length) groups.push({ key: dstr, label: DOW[dow]+' '+day.getUTCDate()+' '+MES[day.getUTCMonth()], slots });
  }

  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ groups });
};
