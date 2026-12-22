/* Cuestionario de agenda tras el pago — Dr. Borda.
   El cliente escoge sus preferencias de día/hora (bloques de 30 min) entre los
   turnos LIBRES = disponibilidad semanal del doctor − turnos ya confirmados.
   Modo demo: calcula desde localStorage (compartido con admin-demo.html).
   Modo vivo: pide los turnos a /api/slots y guarda en /api/preferencias. */
(function(){
  const DISP_KEY = 'demo_disp_borda';       // config de disponibilidad (demo)
  const RES_KEY  = 'demo_reservas_borda_v2'; // reservas (demo, igual que admin-demo)
  const DEFAULT_DISP = { dias:[1,2,3,4,5], inicio:'14:00', fin:'18:00', intervalo:30, ventanaSemanas:4, semanas:{}, extras:[] };
  function weekStartOf(d){ const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()); const dw=x.getDay(); x.setDate(x.getDate()+(dw===0?-6:1-dw)); return x; }
  function weekKeyOf(d){ const w=weekStartOf(d); return w.getFullYear()+'-'+pad(w.getMonth()+1)+'-'+pad(w.getDate()); }
  function effDiasFor(disp,dt){ const k=weekKeyOf(dt); return (disp.semanas&&disp.semanas[k])?disp.semanas[k]:(disp.dias||[]); }
  const DOW = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
  const MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  const pad = n => String(n).padStart(2,'0');

  function getDisp(){ try{const r=localStorage.getItem(DISP_KEY); if(r) return Object.assign({},DEFAULT_DISP,JSON.parse(r));}catch(e){} return DEFAULT_DISP; }
  function getRes(){ try{const r=localStorage.getItem(RES_KEY); if(r) return JSON.parse(r);}catch(e){} return []; }

  // Fecha local "YYYY-MM-DDTHH:MM" (sin zona, para comparar turnos)
  function slotKey(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes()); }
  function parseHM(hm){ const [h,m]=hm.split(':').map(Number); return h*60+(m||0); }

  // Turnos ocupados (confirmados) a partir de las reservas (modo demo)
  function takenFromRes(){
    const taken={};
    getRes().forEach(r=>{
      if(r.confirmada && r.fecha_cita && r.estado!=='cancelada'){
        const d=new Date(r.fecha_cita); taken[slotKey(d)]=true;
      }
    });
    return taken;
  }

  // Genera turnos libres agrupados por día: [{key, label, slots:[{key,label,hm}]}]
  function computeFree(disp, taken){
    const out=[]; const now=new Date();
    const total=(disp.ventanaSemanas||4)*7;
    const ini=parseHM(disp.inicio), fin=parseHM(disp.fin), step=disp.intervalo||30;
    const blocked=(disp.bloqueados||[]);
    for(let i=0;i<total;i++){
      const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);
      const dayStr=day.getFullYear()+'-'+pad(day.getMonth()+1)+'-'+pad(day.getDate());
      if(blocked.indexOf(dayStr)!==-1) continue;                 // día cerrado explícito
      const esExtra=(disp.extras||[]).indexOf(dayStr)!==-1;      // día abierto explícito
      if(effDiasFor(disp,day).indexOf(day.getDay())===-1 && !esExtra) continue;
      const slots=[];
      for(let m=ini;m+step<=fin;m+=step){
        const d=new Date(day.getFullYear(),day.getMonth(),day.getDate(),Math.floor(m/60),m%60);
        if(d<=now) continue;                 // no turnos en el pasado
        const k=slotKey(d);
        if(taken[k]) continue;               // ya tomado
        slots.push({ key:k, hm:pad(Math.floor(m/60))+':'+pad(m%60), label:fmtHora(d) });
      }
      if(slots.length) out.push({ key:slotKey(day).slice(0,10), label:DOW[day.getDay()]+' '+day.getDate()+' '+MES[day.getMonth()], slots });
    }
    return out;
  }
  function fmtHora(d){ let h=d.getHours(); const ap=h>=12?'p.m.':'a.m.'; h=h%12||12; return h+':'+pad(d.getMinutes())+' '+ap; }

  // ---------- UI ----------
  function injectStyles(){
    if(document.getElementById('cita-css')) return;
    const s=document.createElement('style'); s.id='cita-css';
    s.textContent=`
    .cita-ov{position:fixed;inset:0;z-index:300;background:rgba(20,20,20,.55);display:none;align-items:flex-start;justify-content:center;padding:28px 16px;overflow:auto}
    .cita-ov.open{display:flex}
    .cita-box{background:#fff;border-radius:20px;max-width:560px;width:100%;box-shadow:0 30px 70px rgba(20,20,20,.25);overflow:hidden;font-family:var(--sans,'Inter',sans-serif)}
    .cita-head{background:var(--rose,#f2d7dc);padding:22px 26px}
    .cita-head h3{font-family:var(--serif,'Fraunces',serif);font-size:1.35rem;font-weight:500;color:var(--ink,#141414);margin:0}
    .cita-head p{font-size:.86rem;color:var(--ink,#141414);opacity:.8;margin:6px 0 0}
    .cita-body{padding:22px 26px}
    .cita-note{background:#fff7f9;border:1px solid var(--rose,#f2d7dc);border-radius:12px;padding:11px 14px;font-size:.82rem;color:#7a5560;margin-bottom:14px;line-height:1.4}
    .cita-tophint{font-size:.92rem;font-weight:600;color:var(--ink,#141414);margin:0 0 14px}
    .cita-day{margin-bottom:16px}
    .cita-day h4{font-size:.8rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-soft,#6b6b6b);margin:0 0 8px}
    .cita-slots{display:flex;flex-wrap:wrap;gap:8px}
    .cita-slot{border:1px solid #e4dada;background:#fff;border-radius:100px;padding:8px 15px;font-size:.84rem;cursor:pointer;transition:all .18s;color:var(--ink,#141414)}
    .cita-slot:hover{border-color:var(--rose-deep,#c98a98)}
    .cita-slot.sel{background:var(--rose-deep,#c98a98);border-color:var(--rose-deep,#c98a98);color:#fff;font-weight:600}
    .cita-slot.dis{opacity:.4;cursor:not-allowed;text-decoration:line-through}
    .cita-empty{color:var(--ink-soft,#6b6b6b);font-size:.9rem;padding:10px 0}
    .cita-foot{padding:16px 26px 24px;border-top:1px solid #f0e8ea}
    .cita-count{font-size:.82rem;color:var(--ink-soft,#6b6b6b);margin-bottom:12px}
    .cita-send{width:100%;background:var(--ink,#141414);color:#fff;border:none;border-radius:100px;padding:14px;font-size:.95rem;font-weight:600;cursor:pointer;font-family:var(--sans,'Inter',sans-serif);transition:opacity .2s}
    .cita-send:disabled{opacity:.45;cursor:not-allowed}
    .cita-ok{text-align:center;padding:40px 26px}
    .cita-ok .ico{width:62px;height:62px;border-radius:50%;background:var(--rose,#f2d7dc);display:grid;place-items:center;margin:0 auto 16px;font-size:1.8rem}
    .cita-ok h3{font-family:var(--serif,'Fraunces',serif);font-size:1.4rem;font-weight:500;margin:0 0 8px;color:var(--ink,#141414)}
    .cita-ok p{color:var(--ink-soft,#6b6b6b);font-size:.9rem;line-height:1.5;margin:0 auto;max-width:360px}`;
    document.head.appendChild(s);
  }

  const MAX_SEL = 3;
  let selected = [];

  function render(container, groups){
    selected=[];
    if(!groups.length){
      container.innerHTML='<p class="cita-empty">Por ahora no hay turnos disponibles en las próximas semanas. El doctor se pondrá en contacto contigo para coordinar tu cita.</p>';
      return;
    }
    let html='';
    groups.forEach(g=>{
      html+='<div class="cita-day"><h4>'+g.label+'</h4><div class="cita-slots">';
      g.slots.forEach(s=>{ html+='<button type="button" class="cita-slot" data-k="'+s.key+'" data-l="'+g.label+' · '+s.label+'">'+s.label+'</button>'; });
      html+='</div></div>';
    });
    container.innerHTML=html;
    container.querySelectorAll('.cita-slot').forEach(b=>{
      b.addEventListener('click',()=>{
        const k=b.getAttribute('data-k');
        if(b.classList.contains('sel')){ b.classList.remove('sel'); selected=selected.filter(x=>x.key!==k); }
        else{
          if(selected.length>=MAX_SEL){ return; }
          b.classList.add('sel'); selected.push({key:k,label:b.getAttribute('data-l')});
        }
        updateFoot();
      });
    });
    updateFoot();
  }
  function updateFoot(){
    const c=document.getElementById('cita-count'), btn=document.getElementById('cita-send');
    if(!c) return;
    c.textContent = selected.length? ('Elegiste '+selected.length+' de '+MAX_SEL+' opciones') : 'Aún no has elegido horarios';
    btn.disabled = selected.length===0;
  }

  // Guarda preferencias — demo: en la reserva de localStorage; vivo: /api/preferencias
  function savePrefs(opts){
    const prefs=selected.map(s=>s.key);
    if(opts.mode==='demo'){
      const list=getRes();
      const row={
        id:'c'+Date.now(), created_at:new Date().toISOString(), referencia:opts.referencia||('DEMO-'+Date.now()),
        nombre: opts.nombre||'Paciente demo', whatsapp: opts.whatsapp||'3000000000', email: opts.email||'demo@correo.com',
        servicio:'Valoración (presencial o por Meet)', monto:80000, moneda:'COP', pasarela:'wompi',
        estado_pago:'pagado', fecha_cita:null, estado:'nueva', confirmada:false, notas:'', preferencias:prefs
      };
      list.unshift(row); try{localStorage.setItem(RES_KEY,JSON.stringify(list));}catch(e){}
      return Promise.resolve(true);
    }
    return fetch('/api/preferencias',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({referencia:opts.referencia,preferencias:prefs})})
      .then(r=>r.ok).catch(()=>false);
  }

  function showSuccess(box){
    box.innerHTML='<div class="cita-ok"><div class="ico">✓</div><h3>¡Listo! Recibimos tus preferencias</h3>'+
      '<p>El Dr. Borda revisará su agenda, <b>confirmará la fecha y hora definitiva</b> de tu valoración y te la enviará por <b>correo electrónico</b>. Gracias por tu reserva. 💛</p></div>';
  }

  // API pública: abre el cuestionario
  function open(opts){
    opts=opts||{}; injectStyles();
    let ov=document.getElementById('cita-ov');
    if(!ov){
      ov=document.createElement('div'); ov.id='cita-ov'; ov.className='cita-ov';
      ov.innerHTML='<div class="cita-box">'+
        '<div class="cita-head"><h3>Agenda tu valoración por Meet</h3><p>Tu pago fue exitoso. Cuéntanos qué horarios te quedan fáciles.</p></div>'+
        '<div class="cita-body"><div class="cita-note">⚠️ Esto es una <b>preferencia</b>. El doctor confirmará la fecha y hora definitiva según su agenda y te la enviará por correo.</div><p class="cita-tophint">👇 Elige 1 a 3 horarios que te queden fáciles.</p><div id="cita-list"></div></div>'+
        '<div class="cita-foot"><div class="cita-count" id="cita-count"></div><button class="cita-send" id="cita-send" disabled>Enviar mis preferencias</button></div>'+
        '</div>';
      document.body.appendChild(ov);
    }
    const box=ov.querySelector('.cita-box');
    const list=document.getElementById('cita-list');
    ov.classList.add('open');

    function fill(groups){ render(list, groups); }
    if(opts.mode==='demo'){
      fill(computeFree(getDisp(), takenFromRes()));
    } else {
      list.innerHTML='<p class="cita-empty">Cargando horarios disponibles…</p>';
      fetch('/api/slots').then(r=>r.json()).then(d=>fill(d.groups||[])).catch(()=>fill([]));
    }
    document.getElementById('cita-send').onclick=function(){
      if(!selected.length) return;
      this.disabled=true; this.textContent='Enviando…';
      savePrefs(opts).then(()=>showSuccess(box));
    };
  }

  window.CitaBorda = { open, computeFree, getDisp };
})();
