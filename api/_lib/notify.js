// Envío de correos con Resend al confirmar un pago.
// Se llama desde el webhook de Wompi y desde paypal-confirm.
//
// Variables de entorno en Vercel:
//   RESEND_API_KEY   -> API key de Resend (re_...)
//   FROM_EMAIL       -> remitente verificado en Resend, ej: "Dr. Borda <reservas@tudominio.com>"
//   DOCTOR_EMAIL     -> correo donde el doctor recibe el aviso (por defecto luisfeborda@gmail.com)

function esc(s){ return String(s==null?'':s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])); }

async function sendReservaEmails(reserva){
  const KEY = process.env.RESEND_API_KEY;
  const FROM = process.env.FROM_EMAIL;
  const DOCTOR = process.env.DOCTOR_EMAIL || 'luisfeborda@gmail.com';
  if (!KEY || !FROM || !reserva) return; // sin configuración, no envía (no rompe el pago)

  const money = (reserva.moneda === 'USD' ? 'US$ ' : '$ ') + Number(reserva.monto || 0).toLocaleString('es-CO');

  const cliente = {
    from: FROM,
    to: [reserva.email],
    subject: 'Confirmación de tu reserva — Dr. Luis Felipe Borda',
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#141414;max-width:520px">
      <h2 style="font-weight:600">¡Reserva confirmada!</h2>
      <p>Hola ${esc(reserva.nombre)}, recibimos tu pago de <b>${money}</b> por <b>${esc(reserva.servicio)}</b>.</p>
      <p>En breve coordinaremos la fecha de tu cita por WhatsApp. Si necesitas algo, escríbenos al <b>317 401 8719</b>.</p>
      <p style="color:#999;font-size:13px;margin-top:24px">Dr. Luis Felipe Borda · Ginecología y Laparoscopia · Cali, Colombia</p>
    </div>`
  };

  const doctor = {
    from: FROM,
    to: [DOCTOR],
    subject: 'Nueva reserva pagada — ' + (reserva.nombre || ''),
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#141414;max-width:520px">
      <h2 style="font-weight:600">Nueva reserva pagada</h2>
      <table style="border-collapse:collapse;font-size:14px">
        <tr><td style="padding:4px 10px 4px 0"><b>Paciente</b></td><td>${esc(reserva.nombre)}</td></tr>
        <tr><td style="padding:4px 10px 4px 0"><b>WhatsApp</b></td><td>${esc(reserva.whatsapp)}</td></tr>
        <tr><td style="padding:4px 10px 4px 0"><b>Correo</b></td><td>${esc(reserva.email)}</td></tr>
        <tr><td style="padding:4px 10px 4px 0"><b>Servicio</b></td><td>${esc(reserva.servicio)}</td></tr>
        <tr><td style="padding:4px 10px 4px 0"><b>Monto</b></td><td>${money}</td></tr>
        <tr><td style="padding:4px 10px 4px 0"><b>Pasarela</b></td><td>${esc(reserva.pasarela)}</td></tr>
        <tr><td style="padding:4px 10px 4px 0"><b>Referencia</b></td><td>${esc(reserva.referencia)}</td></tr>
      </table>
    </div>`
  };

  try {
    await Promise.all([cliente, doctor].map(m => fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(m)
    })));
  } catch (e) { /* no bloquear el flujo de pago */ }
}

// Correo al cliente cuando el doctor confirma la fecha/hora definitiva de la cita.
async function sendCitaConfirmada(reserva, meetLink){
  const KEY = process.env.RESEND_API_KEY;
  const FROM = process.env.FROM_EMAIL;
  const DOCTOR = process.env.DOCTOR_EMAIL || 'luisfeborda@gmail.com';
  if (!KEY || !FROM || !reserva || !reserva.email || !reserva.fecha_cita) return;

  let cuando = '';
  try {
    cuando = new Date(reserva.fecha_cita).toLocaleString('es-CO', {
      timeZone: 'America/Bogota', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit'
    });
  } catch(e){ cuando = reserva.fecha_cita; }

  const cliente = {
    from: FROM,
    to: [reserva.email],
    subject: 'Tu cita de valoración quedó confirmada — Dr. Luis Felipe Borda',
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#141414;max-width:520px">
      <h2 style="font-weight:600">¡Tu cita quedó confirmada! 🗓️</h2>
      <p>Hola ${esc(reserva.nombre)}, el Dr. Borda confirmó la fecha y hora de tu valoración:</p>
      <p style="font-size:18px;font-weight:600;background:#f2d7dc;color:#141414;padding:12px 16px;border-radius:10px;display:inline-block">${esc(cuando)}</p>
      ${meetLink ? `<p>Si tu valoración es <b>virtual</b>, esta es tu sala de <b>Google Meet</b> para la cita:<br><a href="${esc(meetLink)}" style="color:#c98a98;font-weight:600">${esc(meetLink)}</a></p>` : ''}
      <p><b>¿No puedes asistir?</b> Puedes <b>reagendar</b> tu cita sin perder el abono escribiéndonos por WhatsApp al <b>317 401 8719</b>.</p>
      <p style="color:#999;font-size:13px;margin-top:24px">Dr. Luis Felipe Borda · Ginecología y Laparoscopia · Cali, Colombia</p>
    </div>`
  };

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(cliente)
    });
  } catch (e) { /* no bloquear la confirmación */ }
}

// Recordatorio al cliente ~24 h antes de la cita.
async function sendRecordatorio(reserva, meetLink){
  const KEY = process.env.RESEND_API_KEY, FROM = process.env.FROM_EMAIL;
  if (!KEY || !FROM || !reserva || !reserva.email || !reserva.fecha_cita) return;
  let cuando = '';
  try { cuando = new Date(reserva.fecha_cita).toLocaleString('es-CO', { timeZone:'America/Bogota', weekday:'long', day:'numeric', month:'long', hour:'numeric', minute:'2-digit' }); } catch(e){ cuando = reserva.fecha_cita; }
  const msg = {
    from: FROM,
    to: [reserva.email],
    subject: 'Recordatorio: tu cita de valoración es mañana — Dr. Luis Felipe Borda',
    html: `<div style="font-family:Arial,Helvetica,sans-serif;color:#141414;max-width:520px">
      <h2 style="font-weight:600">Te recordamos tu cita 🩺</h2>
      <p>Hola ${esc(reserva.nombre)}, este es un recordatorio de tu valoración con el Dr. Borda:</p>
      <p style="font-size:18px;font-weight:600;background:#f2d7dc;color:#141414;padding:12px 16px;border-radius:10px;display:inline-block">${esc(cuando)}</p>
      ${meetLink ? `<p>Si es virtual, ingresa por <b>Google Meet</b>:<br><a href="${esc(meetLink)}" style="color:#c98a98;font-weight:600">${esc(meetLink)}</a></p>` : ''}
      <p>Si necesitas <b>reagendar</b>, escríbenos por WhatsApp al <b>317 401 8719</b> (no pierdes el abono).</p>
      <p style="color:#999;font-size:13px;margin-top:24px">Dr. Luis Felipe Borda · Ginecología y Laparoscopia · Cali, Colombia</p>
    </div>`
  };
  try { await fetch('https://api.resend.com/emails', { method:'POST', headers:{ 'Authorization':'Bearer '+KEY, 'Content-Type':'application/json' }, body: JSON.stringify(msg) }); } catch(e){}
}

module.exports = { sendReservaEmails, sendCitaConfirmada, sendRecordatorio };
