/* Conmutador ES/EN para el sitio del Dr. Borda.
   Español es el idioma base (en el HTML). Al cambiar a inglés, se reemplaza
   el contenido de cada elemento cuyo texto coincide con el diccionario. */
(function(){
  const PAIRS = [
    [`Ginecología · Laparoscopia · Cali`, `Gynecology · Laparoscopy · Cali`],
    [`El especialista`, `The specialist`],
    [`Mi especialidad`, `My specialty`],
    [`Mínima invasión`, `Minimally invasive`],
    [`Procedimientos`, `Procedures`],
    [`Preguntas frecuentes`, `Frequently asked questions`],
    [`En video`, `On video`],
    [`Reserva en línea`, `Online booking`],
    [`Cuidar tu salud,<br><strong>con precisión</strong> y<br>mínima invasión.`, `Caring for your health,<br><strong>with precision</strong> and<br>minimal invasion.`],
    [`Cirugía ginecológica <em>mínimamente invasiva</em>`, `<em>Minimally invasive</em> gynecological surgery`],
    [`Laparoscopia vs. <em>cirugía abierta</em>`, `Laparoscopy vs. <em>open surgery</em>`],
    [`Tratamientos que <em>realiza</em>`, `Treatments he <em>performs</em>`],
    [`Lo que más <em>nos preguntan</em>`, `What patients <em>ask most</em>`],
    [`Resolvemos tus <em>dudas</em>`, `Answering your <em>questions</em>`],
    [`Asegura tu <em>cita</em>`, `Secure your <em>appointment</em>`],
    [`Cirugía laparoscópica ginecológica`, `Gynecological laparoscopic surgery`],
    [`Salud integral del piso pélvico`, `Comprehensive pelvic floor health`],
    [`Incontinencia urinaria`, `Urinary incontinence`],
    [`Consulta con ecografía inmediata`, `Consultation with immediate ultrasound`],
    [`Qué esperar en tu <em>recuperación</em>`, `What to expect in your <em>recovery</em>`],
    [`Miomas uterinos`, `Uterine fibroids`],
    [`Quistes de ovario`, `Ovarian cysts`],
    [`Endometriosis`, `Endometriosis`],
    [`Histerectomía mínimamente invasiva`, `Minimally invasive hysterectomy`],
    [`Cirugía de piso pélvico`, `Pelvic floor surgery`],
    [`Especialista en Cirugía Endoscópica Ginecológica`, `Specialist in Gynecological Endoscopic Surgery`],
    [`Ginecología Urológica y Cirugía de Piso Pélvico`, `Urogynecology and Pelvic Floor Surgery`],
    [`Especialista en Ginecología y Obstetricia`, `Specialist in Gynecology and Obstetrics`],
    [`Médico y Cirujano`, `Medical Doctor and Surgeon`],
    [`Antes de la cirugía`, `Before surgery`],
    [`El día de la cirugía`, `The day of surgery`],
    [`Primeros días`, `First few days`],
    [`Semanas siguientes`, `Following weeks`],
    [`Soy el <b>Dr. Felipe Borda</b>, ginecólogo laparoscopista. Acompaño a cada mujer con diagnósticos oportunos —con <b>ecografía en consulta</b>— y cirugías mínimamente invasivas que priorizan tu bienestar, tu tiempo y tu tranquilidad.`, `I'm <b>Dr. Felipe Borda</b>, a laparoscopic gynecologist. I care for every woman with timely diagnoses —including <b>in-office ultrasound</b>— and minimally invasive surgeries that prioritize your well-being, your time and your peace of mind.`],
    [`Mínimamente`, `Minimally`],
    [`invasiva`, `invasive`],
    [`Ecografía`, `Ultrasound`],
    [`en consulta`, `in-office`],
    [`5 clínicas`, `5 clinics`],
    [`en Cali`, `in Cali`],
    [`Médico y cirujano, <b>especialista en Ginecología y Obstetricia</b> con subespecialización en <b>cirugía endoscópica ginecológica</b> y en cirugía de piso pélvico e incontinencia urinaria. Más de <b>10 años</b> de dedicación exclusiva a la cirugía ginecológica por patología benigna, con un sólido dominio de las ciencias quirúrgicas. Docente del posgrado de Ginecología y Obstetricia de la Universidad Libre de Cali.`, `Medical doctor and surgeon, <b>specialist in Gynecology and Obstetrics</b> with subspecialization in <b>gynecological endoscopic surgery</b> and in pelvic floor surgery and urinary incontinence. More than <b>10 years</b> devoted exclusively to gynecological surgery for benign conditions, with a solid command of the surgical sciences. Professor in the Gynecology and Obstetrics graduate program at Universidad Libre de Cali.`],
    [`La diferencia se nota desde el primer día. Así se compara la cirugía mínimamente invasiva con la cirugía abierta tradicional.`, `The difference shows from day one. Here's how minimally invasive surgery compares with traditional open surgery.`],
    [`Patología ginecológica benigna resuelta con cirugía mínimamente invasiva, priorizando tu recuperación, tu tiempo y tu bienestar.`, `Benign gynecological conditions resolved with minimally invasive surgery, prioritizing your recovery, your time and your well-being.`],
    [`Docente`, `Professor`],
    [`Inglés`, `English`],
    [`Años dedicados a la cirugía ginecológica`, `Years devoted to gynecological surgery`],
    [`Posgrado de Ginecología y Obstetricia · U. Libre de Cali`, `Gynecology &amp; Obstetrics graduate program · U. Libre de Cali`],
    [`Nivel avanzado · TOEFL`, `Advanced level · TOEFL`],
    [`Publicaciones científicas: artículo y capítulo de libro`, `Scientific publications: article and book chapter`],
    [`Diplomado · Fundación Universitaria de Ciencias de la Salud (FUCS)`, `Diploma · Fundación Universitaria de Ciencias de la Salud (FUCS)`],
    [`Formación académica`, `Academic background`],
    [`«Cada día es una nueva oportunidad para <span>transformar la calidad de vida</span> de mis pacientes.»`, `«Every day is a new opportunity to <span>transform the quality of life</span> of my patients.»`],
    [`Laparoscopia`, `Laparoscopy`],
    [`Cirugía abierta`, `Open surgery`],
    [`Incisiones`, `Incisions`],
    [`Dolor posoperatorio`, `Post-op pain`],
    [`Cicatrices`, `Scars`],
    [`Recuperación`, `Recovery`],
    [`Estancia hospitalaria`, `Hospital stay`],
    [`Regreso a tus actividades`, `Return to activities`],
    [`Milimétricas (3–10 mm)`, `Millimetric (3–10 mm)`],
    [`Generalmente menor`, `Generally less`],
    [`Casi invisibles`, `Nearly invisible`],
    [`Más rápida`, `Faster`],
    [`Corta, a veces ambulatoria`, `Short, sometimes outpatient`],
    [`Más pronto`, `Sooner`],
    [`Una incisión amplia`, `A large incision`],
    [`Generalmente mayor`, `Generally more`],
    [`Más visibles`, `More visible`],
    [`Más prolongada`, `Longer`],
    [`Usualmente más larga`, `Usually longer`],
    [`Más tardío`, `Later`],
    [`Un acompañamiento claro en cada etapa, para que llegues tranquila y te recuperes con confianza.`, `Clear guidance at every stage, so you arrive at ease and recover with confidence.`],
    [`Valoración y estudios necesarios. El doctor te explica el procedimiento y resuelve todas tus dudas.`, `Assessment and any needed tests. The doctor explains the procedure and answers all your questions.`],
    [`Procedimiento por mínima invasión. En muchos casos es ambulatorio o con una estancia hospitalaria corta.`, `Minimally invasive procedure. In many cases it's outpatient or with a short hospital stay.`],
    [`Molestias leves y manejables. Sigues las indicaciones de cuidado y un reposo relativo según tu caso.`, `Mild, manageable discomfort. You follow the care instructions and relative rest for your case.`],
    [`Retorno progresivo a tu vida diaria, acompañado de controles de seguimiento con el doctor.`, `A gradual return to your daily life, with follow-up check-ups with the doctor.`],
    [`Cada caso es diferente: el Dr. Borda te dará las indicaciones específicas para tu procedimiento y tu recuperación.`, `Every case is different: Dr. Borda will give you the specific instructions for your procedure and recovery.`],
    [`Extracción de miomas (miomectomía) por laparoscopia, conservando el útero cuando es posible.`, `Removal of fibroids (myomectomy) by laparoscopy, preserving the uterus when possible.`],
    [`Tratamiento quirúrgico de quistes ováricos con técnica mínimamente invasiva.`, `Surgical treatment of ovarian cysts with a minimally invasive technique.`],
    [`Diagnóstico y cirugía de la endometriosis para aliviar el dolor y mejorar tu calidad de vida.`, `Diagnosis and surgery of endometriosis to relieve pain and improve your quality of life.`],
    [`Extracción del útero por laparoscopia: menos dolor y recuperación más rápida que la cirugía abierta.`, `Removal of the uterus by laparoscopy: less pain and faster recovery than open surgery.`],
    [`Corrección de prolapsos y debilidad del piso pélvico con un enfoque integral.`, `Correction of prolapse and pelvic floor weakness with a comprehensive approach.`],
    [`Evaluación y tratamiento quirúrgico moderno para recuperar tu seguridad y bienestar.`, `Modern evaluation and surgical treatment to restore your confidence and well-being.`],
    [`¿Qué es la cirugía laparoscópica ginecológica?`, `What is gynecological laparoscopic surgery?`],
    [`¿Qué condiciones trata el Dr. Borda?`, `What conditions does Dr. Borda treat?`],
    [`¿La consulta incluye ecografía?`, `Does the consultation include ultrasound?`],
    [`¿En qué clínicas atiende y opera?`, `At which clinics does he see patients and operate?`],
    [`¿Atiende por medicina prepagada?`, `Does he accept prepaid health plans?`],
    [`¿Cómo agendo una cita?`, `How do I book an appointment?`],
    [`¿Cómo es la recuperación después de una cirugía mínimamente invasiva?`, `What is recovery like after minimally invasive surgery?`],
    [`Es una técnica que permite operar a través de incisiones milimétricas, usando una cámara de alta definición como guía. Comparada con la cirugía abierta, suele significar menos dolor, cicatrices casi invisibles y una recuperación más rápida.`, `It's a technique that allows operating through millimetric incisions, using a high-definition camera as a guide. Compared with open surgery, it usually means less pain, nearly invisible scars and a faster recovery.`],
    [`Patología ginecológica benigna: miomas, quistes de ovario, endometriosis, histerectomía por mínima invasión, prolapsos y debilidad del piso pélvico, e incontinencia urinaria.`, `Benign gynecological conditions: fibroids, ovarian cysts, endometriosis, minimally invasive hysterectomy, prolapse and pelvic floor weakness, and urinary incontinence.`],
    [`Sí. Se realiza ecografía en la misma consulta, lo que permite un diagnóstico rápido y preciso sin necesidad de agendar citas adicionales.`, `Yes. Ultrasound is performed during the same visit, allowing a fast, precise diagnosis without scheduling additional appointments.`],
    [`En Cali atiende y opera en la Clínica Nuestra Señora de los Remedios, Clínica Versalles y Clínica Los Andes.`, `In Cali he sees patients and operates at Clínica Nuestra Señora de los Remedios, Clínica Versalles and Clínica Los Andes.`],
    [`Cuenta con convenio con Colsanitas, Medisanitas y Sura Medicina Prepagada. También ofrece atención particular. Te recomendamos confirmar tu cobertura al agendar.`, `He works with Colsanitas, Medisanitas and Sura prepaid health plans. Private consultation is also available. We recommend confirming your coverage when booking.`],
    [`Puedes escribir directamente por WhatsApp al 317 401 8719 o por Instagram (@drfelipebordagineco), y con gusto coordinamos tu cita.`, `You can write directly via WhatsApp at 317 401 8719 or on Instagram (@drfelipebordagineco), and we'll gladly arrange your appointment.`],
    [`En general es más rápida que la de una cirugía abierta, aunque varía según el procedimiento y cada paciente. El Dr. Borda te explicará en detalle las indicaciones y el acompañamiento posoperatorio en tu caso.`, `In general it's faster than after open surgery, though it varies by procedure and patient. Dr. Borda will explain in detail the instructions and post-operative care for your case.`],
    [`Más videos e información en su Instagram`, `More videos and information on his Instagram`],
    [`Paga un abono seguro para reservar tu valoración —presencial o virtual por <b>Google Meet</b>—. Tu pago se procesa con <b>Wompi</b> (tarjeta, PSE, Nequi) o <b>PayPal</b>, de forma segura.`, `Pay a secure deposit to book your consultation —in person or virtual via <b>Google Meet</b>—. Your payment is processed with <b>Wompi</b> (card, PSE, Nequi) or <b>PayPal</b>, securely.`],
    [`Pago 100% seguro y encriptado con Wompi o PayPal.`, `100% secure, encrypted payment with Wompi or PayPal.`],
    [`El abono se descuenta del valor total de tu procedimiento.`, `The deposit is credited toward the total cost of your procedure.`],
    [`Al pagar, eliges tus horarios y el doctor te confirma la cita por correo.`, `When you pay, you choose your preferred times and the doctor confirms your appointment by email.`],
    [`Si no puedes asistir, reagendas tu cita sin perder el abono.`, `If you can't attend, you reschedule your appointment without losing the deposit.`],
    [`¿Prefieres coordinar por WhatsApp? <a href="https://wa.me/573174018719" target="_blank" rel="noopener">Escríbenos</a>`, `Prefer to arrange by WhatsApp? <a href="https://wa.me/573174018719" target="_blank" rel="noopener">Message us</a>`],
    [`Elige tu reserva`, `Choose your booking`],
    [`Valoración (presencial o por Meet)`, `Consultation (in person or via Meet)`],
    [`Otro valor`, `Other amount`],
    [`Reserva tu cita de valoración médica.`, `Book your medical consultation.`],
    [`Para procedimientos u otro monto acordado.`, `For procedures or another agreed amount.`],
    [`Tus datos`, `Your details`],
    [`Ingresa tus datos para continuar; así confirmamos tu cita.`, `Enter your details to continue; this is how we confirm your appointment.`],
    [`Autorizo el tratamiento de mis datos personales conforme a la <a href="politica-datos.html" target="_blank" rel="noopener">Política de Tratamiento de Datos</a>.`, `I authorize the processing of my personal data in accordance with the <a href="politica-datos.html" target="_blank" rel="noopener">Data Processing Policy</a>.`],
    [`PayPal cobra en USD.`, `PayPal charges in USD.`],
    [`El pago en línea se activará muy pronto. Por ahora, coordina tu cita por WhatsApp.`, `Online payment will be enabled very soon. For now, arrange your appointment by WhatsApp.`],
    [`Transacción protegida · El abono se descuenta del valor total`, `Protected transaction · The deposit is credited toward the total`],
    [`Pagar con Wompi`, `Pay with Wompi`],
    [`o`, `or`],
    [`El doctor`, `The doctor`],
    [`Reservar`, `Book`],
    [`Política de tratamiento de datos`, `Data processing policy`],
    [`La laparoscopia permite operar a través de incisiones milimétricas, con una cámara de alta definición como guía. El resultado: menos dolor, cicatrices casi invisibles y una recuperación mucho más rápida para volver pronto a tu vida.`, `Laparoscopy makes it possible to operate through millimetric incisions, with a high-definition camera as a guide. The result: less pain, nearly invisible scars and a much faster recovery so you can get back to your life sooner.`],
    [`Tratamiento quirúrgico de miomas, quistes, endometriosis e histerectomía por mínima invasión.`, `Surgical treatment of fibroids, cysts, endometriosis and hysterectomy through minimal invasion.`],
    [`Evaluación y manejo del dolor pélvico, sensación de peso y prolapsos, con un enfoque integral.`, `Evaluation and management of pelvic pain, a sensation of heaviness and prolapse, with a comprehensive approach.`],
    [`Diagnóstico y tratamiento moderno para recuperar tu seguridad y tu calidad de vida.`, `Modern diagnosis and treatment to restore your confidence and quality of life.`],
    [`Diagnóstico rápido y preciso en la misma consulta, con atención personalizada y profesional.`, `Fast, precise diagnosis in the same visit, with personalized, professional care.`],
    [`Ginecólogo Laparoscopista · Cirugía ginecológica mínimamente invasiva`, `Laparoscopic Gynecologist · Minimally invasive gynecological surgery`],
    [`Cirugía Endoscópica<small>Ginecológica</small>`, `Endoscopic Surgery<small>Gynecological</small>`],
    [`Desarrollado por <a href="https://marzaslab.com" target="_blank" rel="noopener">marzaslab.com</a>`, `Developed by <a href="https://marzaslab.com" target="_blank" rel="noopener">marzaslab.com</a>`]
  ];

  const norm = s => s.replace(/\s+/g, ' ').trim();
  const DICT = {};
  PAIRS.forEach(p => { DICT[norm(p[0])] = p[1]; });

  const PH = { 'rc-name': 'Full name', 'rc-wa': 'WhatsApp (e.g. 320 384 9926)', 'rc-email': 'Email' };
  const CTA = [{ sel: '.btn-dark', es: 'Agenda tu cita', en: 'Book your appointment' }];
  const SEL = '.eyebrow,h1,h2,h3,h4,p,span,small,summary,li,label,option,a,button,blockquote,.comp-asp,.comp-lap,.comp-open,.comp-col-lap,.comp-col-open,.diplomas-lead,.s2-quote';

  const store = new Map();   // elemento -> innerHTML original
  const phStore = new Map(); // input -> placeholder original
  const cnStore = new Map(); // nodo de texto -> texto original

  function toEN(){
    document.querySelectorAll(SEL).forEach(el => {
      const key = norm(el.innerHTML);
      if (DICT[key] !== undefined && DICT[key] !== el.innerHTML) {
        if (!store.has(el)) store.set(el, el.innerHTML);
        el.innerHTML = DICT[key];
      }
    });
    Object.keys(PH).forEach(id => {
      const e = document.getElementById(id);
      if (e) { if (!phStore.has(e)) phStore.set(e, e.getAttribute('placeholder') || ''); e.setAttribute('placeholder', PH[id]); }
    });
    CTA.forEach(c => {
      document.querySelectorAll(c.sel).forEach(el => {
        el.childNodes.forEach(n => {
          if (n.nodeType === 3 && n.textContent.trim() === c.es) {
            if (!cnStore.has(n)) cnStore.set(n, n.textContent);
            n.textContent = ' ' + c.en + ' ';
          }
        });
      });
    });
  }
  function toES(){
    store.forEach((orig, el) => { el.innerHTML = orig; });
    phStore.forEach((orig, e) => { e.setAttribute('placeholder', orig); });
    cnStore.forEach((orig, n) => { n.textContent = orig; });
  }
  function apply(l){
    if (l === 'en') toEN(); else toES();
    document.documentElement.lang = l;
    try { localStorage.setItem('lang', l); } catch(e){}
    const t = document.getElementById('langToggle');
    if (t) { t.classList.toggle('en', l === 'en'); t.classList.toggle('es', l !== 'en'); }
  }

  const btn = document.getElementById('langToggle');
  if (btn) btn.addEventListener('click', () => {
    apply(document.documentElement.lang === 'en' ? 'es' : 'en');
  });
  let saved = 'es';
  try { saved = localStorage.getItem('lang') || 'es'; } catch(e){}
  if (saved === 'en') apply('en');
  else { document.documentElement.lang = 'es'; if (btn) { btn.classList.add('es'); btn.classList.remove('en'); } }
})();
