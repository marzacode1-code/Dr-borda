// Función serverless (Vercel) — genera la firma de integridad de Wompi.
// El secreto NUNCA va en el frontend: se lee de una variable de entorno.
//
// Configura en Vercel → Project → Settings → Environment Variables:
//   WOMPI_INTEGRITY_SECRET = prod_integrity_xxxxxxxx   (lo da Wompi en su panel)
//
// Wompi firma = SHA256( reference + amountInCents + currency + integritySecret )

const crypto = require('crypto');

module.exports = function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  if (req.method === 'OPTIONS') { res.status(204).end(); return; }

  const { amount, reference, currency = 'COP' } = req.query || {};
  const secret = process.env.WOMPI_INTEGRITY_SECRET;

  if (!secret) {
    res.status(500).json({ error: 'WOMPI_INTEGRITY_SECRET no está configurado en Vercel.' });
    return;
  }
  if (!amount || !reference) {
    res.status(400).json({ error: 'Faltan parámetros: amount y reference son obligatorios.' });
    return;
  }

  const payload = `${reference}${amount}${currency}${secret}`;
  const signature = crypto.createHash('sha256').update(payload).digest('hex');

  res.status(200).json({ signature });
};
