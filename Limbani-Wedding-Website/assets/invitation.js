// Small enhancements for guests. No tracking, cookies or external libraries.
function guestExperience() {
  const $=id=>document.getElementById(id), root=document.documentElement;
  const isEnglish=()=>root.lang==='en', tx=(gu,en)=>isEnglish()?en:gu;
  const params=new URLSearchParams(location.hash.slice(1));
  const name=Array.from((params.get('for')||'').replace(/[\u0000-\u001F\u007F-\u009f\u202A-\u202E\u2066-\u2069]/g,'').trim()).slice(0,48).join('');
  if(name){
    for(const line of document.querySelectorAll('.guest-line')){
      line.querySelector('bdi').textContent=name;
      line.hidden=false;
    }
    const salutation=document.querySelector('.letter-copy p');
    salutation.querySelector('.gu').textContent='સ્નેહી '+name+', જય શ્રીકૃષ્ણ.';
    salutation.querySelector('.en').textContent='Dear '+name+', Jai Shri Krishna.';
    root.classList.add('addressed');
  }
  const until=$('until'),fields=until.querySelectorAll('b');
  const ceremony=Date.parse('2027-02-21T00:00:00+05:30');
  let tick=0;
  function clock(){
    clearTimeout(tick);
    if(document.hidden||$('reader').hidden)return;
    const left=ceremony-Date.now();
    if(left<=0){
      until.hidden=left<=-86400000;
      until.querySelector('.time-row').hidden=true;
      until.querySelector('.time-label').textContent=tx('આજે છે શુભલગ્ન','Today is the wedding day');
      if(!until.hidden)tick=setTimeout(clock,60000);
      return;
    }
    until.hidden=false;
    const n=Math.ceil(left/1000);
    const values=[Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60];
    fields.forEach((field,i)=>{
      let value=String(values[i]).padStart(2,'0');
      if(!isEnglish())value=value.replace(/[0-9]/g,d=>'૦૧૨૩૪૫૬૭૮૯'[+d]);
      if(field.textContent!==value)field.textContent=value;
    });
    tick=setTimeout(clock,(left%1000)+30);
  }
  new MutationObserver(clock).observe($('reader'),{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',clock);
  $('language-mode').addEventListener('change',clock);
  window.addEventListener('pageshow',clock);
  clock();

  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  // Keyboard and touch controls stay reachable deep in the invitation.
  $('chapter-music').addEventListener('click',()=>$('sound').click());
  function reflectSound(){
    const control=$('sound'),other=$('chapter-music');
    other.setAttribute('aria-pressed',control.getAttribute('aria-pressed'));
    other.setAttribute('aria-label',control.getAttribute('aria-label'));
    other.classList.toggle('on',control.classList.contains('on'));
  }
  new MutationObserver(reflectSound).observe($('sound'),{attributes:true,attributeFilter:['aria-pressed','aria-label']});
  reflectSound();
  // Only draw interactive ripples on the water.
  $('cover').addEventListener('pointerdown',e=>{
    if(reduce.matches||e.target.closest('button,a,label'))return;
    const scene=$('stage'),r=scene.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    if(y<.80||x<.055||x>.945||scene.childElementCount>12)return;
    const ring=document.createElement('i');ring.className='wave-ring';
    ring.style.left=x*100+'%';ring.style.top=y*100+'%';
    scene.append(ring);setTimeout(()=>ring.remove(),1900);
  },{passive:true});
}

function createScratchSeal(button, foil, isSealed, reveal, motion) {
  'use strict';
  const W=260,H=68,scale=3;
  const ink=foil.getContext('2d');
  const mask=document.createElement('canvas');
  mask.width=W;mask.height=H;
  const erased=mask.getContext('2d',{willReadFrequently:true});
  const canScratch=Boolean(ink&&erased);
  let gu=true,pointer=null,previous=null,checkFrame=0,moved=false,downX=0,downY=0;

  // Paint the demonstration separately so only real rubbing can uncover the date.
  const preview=button.querySelector('#scratch-preview');
  const brush=preview.getContext('2d');
  let hintTimer=0,hintFrame=0,started=false;
  let trail,paper;

  function sampleTrail(){
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d','M59 49 C69 34 64 17 81 17 S158 51 179 51 S192 35 202 19');
    const length=path.getTotalLength();
    const points=[];
    const gold=['#9f7440','#fff8d9','#dcaf64'];
    for(let i=0;i<=150;i++){
      const point=path.getPointAtLength(i*length/150);
      const side=i%2===0?1:-1;
      points.push({x:point.x,y:point.y,side,color:gold[i%3],
        spread:side*(6.5+Math.random()*3.4),size:.3+Math.random()*1.15});
    }
    return points;
  }

  function drawTrail(progress){
    const end=Math.round(progress*(trail.length-1));
    brush.clearRect(0,0,W,H);
    brush.beginPath();
    brush.moveTo(trail[0].x,trail[0].y);
    for(let i=1;i<=end;i++)brush.lineTo(trail[i].x,trail[i].y);
    // A recessed edge, pale paper and a few displaced grains of gilt.
    brush.lineWidth=17;
    brush.strokeStyle='rgba(104,61,23,.58)';
    brush.stroke();
    brush.lineWidth=15;
    brush.strokeStyle=paper;
    brush.stroke();
    for(let i=0;i<=end;i++){
      const grain=trail[i];
      const lift=Math.max(0,1-(end-i)/15);
      const offset=grain.spread+grain.side*lift*4;
      brush.fillStyle=grain.color;
      brush.fillRect(grain.x+lift*3,grain.y+offset,grain.size*1.3,grain.size);
    }
    const tip=trail[end];
    const gleam=brush.createRadialGradient(tip.x,tip.y,1,tip.x,tip.y,12);
    gleam.addColorStop(0,'#fffef3');
    gleam.addColorStop(.47,'rgba(255,248,210,.84)');
    gleam.addColorStop(1,'rgba(255,224,152,0)');
    brush.fillStyle=gleam;
    brush.fillRect(tip.x-12,tip.y-12,24,24);
  }

  function cancelHint(){
    clearTimeout(hintTimer);
    cancelAnimationFrame(hintFrame);
    hintTimer=hintFrame=0;
    if(!preview.hidden){
      preview.hidden=true;
      preview.width=preview.height=1;
    }
  }
  function queueHint(){
    cancelHint();
    if(!canScratch||!brush||started||document.hidden||!isSealed())return;
    if(document.readyState!=='complete')return;
    hintTimer=setTimeout(beginHint,3000);
  }
  function beginHint(){
    hintTimer=0;
    if(started||document.hidden||!isSealed()||pointer!==null)return;
    if(!trail)trail=sampleTrail();
    preview.width=W*2;
    preview.height=H*2;
    brush.setTransform(2,0,0,2,0,0);
    brush.lineCap=brush.lineJoin='round';
    paper=brush.createLinearGradient(52,16,203,54);
    paper.addColorStop(0,'#f6e5c7');
    paper.addColorStop(.3,'#fff9e9');
    paper.addColorStop(.53,'#f5e4c4');
    paper.addColorStop(.78,'#fff7e6');
    paper.addColorStop(1,'#f7e3bd');
    preview.style.transition='none';
    preview.hidden=false;
    if(motion.matches){
      preview.style.opacity='.66';
      drawTrail(1);
      hintTimer=setTimeout(cancelHint,1500);
      return;
    }
    preview.style.opacity='1';
    const start=performance.now();
    function step(now){
      const t=Math.max(0,Math.min(1,(now-start)/1600));
      const eased=t*t*(3-2*t);
      drawTrail(.015+.985*eased);
      if(t<1){
        hintFrame=requestAnimationFrame(step);
        return;
      }
      // Hold the finished curve even if the browser skipped a few frames.
      preview.style.transition='opacity 520ms ease-in-out 340ms';
      preview.style.opacity='0';
      hintTimer=setTimeout(queueHint,860);
    }
    step(start);
  }
  window.addEventListener('load',queueHint,{once:true});
  document.addEventListener('visibilitychange',queueHint);
  function capsule(c,x,y,w,h){
    const r=h/2;c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);
    c.arc(x+w-r,y+r,r,-Math.PI/2,Math.PI/2);c.lineTo(x+r,y+h);
    c.arc(x+r,y+r,r,Math.PI/2,Math.PI*1.5);c.closePath();
  }
  function engraving(c,cx){
    c.save();c.translate(cx,H/2);
    for(let j=0;j<3;j++){
      c.beginPath();
      for(let i=0;i<=240;i++){
        const a=i*Math.PI/120,r=12+j*.94+3*Math.cos(8*a+j*.58);
        const x=r*Math.cos(a),y=r*Math.sin(a);
        if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.strokeStyle=j===1?'rgba(255,247,207,.69)':'rgba(100,68,36,.60)';
      c.lineWidth=.6;c.stroke();
    }
    c.beginPath();c.ellipse(0,0,3.2,5.8,0,0,2*Math.PI);c.strokeStyle='#8b653b';c.stroke();
    c.beginPath();c.arc(0,0,1.35,0,2*Math.PI);c.fillStyle='#805a35';c.fill();c.restore();
  }
  function paint(){
    if(!ink||!erased)return;
    foil.width=W*scale;foil.height=H*scale;
    ink.setTransform(scale,0,0,scale,0,0);
    const metal=ink.createLinearGradient(0,H,W,0);
    for(const [s,c] of [[0,'#b4915a'],[.13,'#dfc18c'],[.29,'#ecd29c'],[.41,'#f7e5b3'],[.62,'#e4c28a'],[.76,'#c29b64'],[.91,'#e6c995'],[1,'#c19a65']])metal.addColorStop(s,c);
    ink.fillStyle=metal;ink.fillRect(0,0,W,H);
    let seed=2077;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<3600;i++){
      const x=rand()*W,y=rand()*H;
      ink.fillStyle=i%3?'rgba(255,250,216,.31)':'rgba(100,64,31,.23)';
      ink.fillRect(x,y,.25+rand()*1.16,.20+rand()*.36);
    }
    for(const sign of [-1,1]){
      for(let band=0;band<6;band++){
        ink.beginPath();
        for(let x=8;x<W-8;x+=1.5){
          const fade=.3+.7*Math.pow(Math.abs((x-W/2)/(W/2)),1.7);
          const y=H/2+sign*(H*.35-band*1.13+fade*(2.2*Math.sin(x*.066+band*.62)+1.25*Math.sin(x*.128-band*.6)));
          if(x===8)ink.moveTo(x,y);else ink.lineTo(x,y);
        }
        ink.lineWidth=.42;ink.strokeStyle=band%2?'rgba(255,248,212,.69)':'rgba(120,82,40,.47)';ink.stroke();
      }
    }
    for(const [d,col,lw] of [[2.1,'#9a7548',.9],[3.4,'rgba(255,244,205,.9)',.8],[6,'rgba(122,87,44,.67)',.55]]){
      capsule(ink,d,d,W-2*d,H-2*d);ink.lineWidth=lw;ink.strokeStyle=col;ink.stroke();
    }
    engraving(ink,32);
    engraving(ink,W-32);
    const labelX=W/2;
    const labelWidth=W-85;
    ink.textAlign='center';ink.textBaseline='middle';
    const labels=[gu?'લગ્નની તારીખ':'Wedding date',gu?'અહીં હળવેથી ઘસો':'Scratch to reveal'];
    for(let i=0;i<labels.length;i++){
      ink.font=i===0?(gu?'600 26px Rasa, serif':'600 26px Cormorant, Georgia, serif'):(gu?'500 12px CardSans, sans-serif':'500 11.5px DM, Arial, sans-serif');
      const y=i===0?(gu?24:23):47;
      ink.fillStyle='rgba(255,245,205,.91)';ink.fillText(labels[i],labelX,y+1,labelWidth);
      ink.fillStyle='#563c29';ink.fillText(labels[i],labelX,y,labelWidth);
    }
    ink.globalCompositeOperation='destination-out';ink.drawImage(mask,0,0,W,H);ink.globalCompositeOperation='source-over';
    button.classList.add('inked');
  }
  function point(e,rect){
    return {x:(e.clientX-rect.left)*W/rect.width,y:(e.clientY-rect.top)*H/rect.height};
  }
  function cut(c,a,b){
    c.lineWidth=H*.43;c.lineCap='round';c.strokeStyle='#fff';c.fillStyle='#fff';
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
    c.beginPath();c.arc(b.x,b.y,c.lineWidth/2,0,Math.PI*2);c.fill();
  }
  function checkCoverage(){
    checkFrame=0;if(!isSealed())return;
    // Measure the cleared date itself. Repeating one short stroke never advances the reveal.
    const x=34,y=12,width=192,height=44;
    // Some embedded browsers disable canvas readback even for a local mask.
    let pixels;
    try{pixels=erased.getImageData(x,y,width,height).data;}
    catch(error){if(swiped.size>=11)reveal();return;}
    const seen=[0,0,0],total=[0,0,0];
    for(let j=1;j<height;j+=3)for(let i=1;i<width;i+=3){
      const col=Math.min(2,Math.floor(i*3/width));total[col]++;
      if(pixels[4*(j*width+i)+3]>160)seen[col]++;
    }
    const ratio=seen.reduce((a,b)=>a+b,0)/total.reduce((a,b)=>a+b,0);
    button.setAttribute('aria-valuenow',Math.min(100,Math.floor(ratio*250)));
    if(ratio>.1)started=true;
    if(ratio>=.40&&seen.filter((n,i)=>n/total[i]>.24).length>=2)reveal();
  }
  function rub(e,rect=button.getBoundingClientRect()){
    const next=point(e,rect),a=previous||next;cut(erased,a,next);
    // Fallback for browsers that disable canvas pixel reads.
    const segments=Math.max(1,Math.min(80,Math.ceil(Math.abs(next.x-a.x)/7)));
    for(let i=0;i<=segments;i++){
      const x=a.x+(next.x-a.x)*i/segments,y=a.y+(next.y-a.y)*i/segments;
      if(x>=34&&x<226&&y>=9&&y<=59)swiped.add(Math.floor((x-34)/10));
    }
    ink.globalCompositeOperation='destination-out';cut(ink,a,next);ink.globalCompositeOperation='source-over';
    previous=next;
    if(!checkFrame)checkFrame=requestAnimationFrame(checkCoverage);
  }
  function stop(){
    const old=pointer;pointer=null;previous=null;
    if(old!==null&&!started&&isSealed())queueHint();
    if(old!==null&&button.hasPointerCapture&&button.hasPointerCapture(old))button.releasePointerCapture(old);
  }
  const swiped=new Set();
  let keyPos=0;
  function start(e,id){
    if(pointer!==null||!isSealed())return false;
    cancelHint();pointer=id;previous=null;moved=false;downX=e.clientX;downY=e.clientY;
    return true;
  }
  function move(e,id){
    if(pointer!==id||!isSealed())return;
    if(!moved){
      if(Math.hypot(e.clientX-downX,e.clientY-downY)<6)return;
      moved=true;rub({clientX:downX,clientY:downY});
    }
    rub(e);
  }
  if(canScratch&&window.PointerEvent){
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0||!start(e,e.pointerId))return;
      try{button.setPointerCapture(pointer);}catch(ignore){}
      e.preventDefault();
    });
    button.addEventListener('pointermove',e=>{
      if(pointer!==e.pointerId||!isSealed())return;
      e.preventDefault();
      const points=e.getCoalescedEvents?e.getCoalescedEvents():null;
      if(points)for(const p of points)move(p,e.pointerId);
      move(e,e.pointerId);
    });
    button.addEventListener('pointerup',e=>{
      if(e.pointerId===pointer){move(e,e.pointerId);stop();}
    });
    for(const event of ['pointercancel','lostpointercapture'])button.addEventListener(event,e=>{if(e.pointerId===pointer)stop();});
  }else if(canScratch){
    for(const type of ['touchstart','touchmove','touchend','touchcancel']){
      button.addEventListener(type,e=>{
        e.preventDefault();
        for(const p of Array.from(e.changedTouches)){
          if(type==='touchstart')start(p,p.identifier);
          else if(p.identifier===pointer){
            if(type!=='touchcancel')move(p,p.identifier);
            if(type!=='touchmove')stop();
          }
        }
      },{passive:false});
    }
    button.addEventListener('mousedown',e=>{if(e.button===0&&start(e,-1))e.preventDefault();});
    window.addEventListener('mousemove',e=>move(e,-1));
    window.addEventListener('mouseup',e=>{if(pointer===-1){move(e,-1);stop();}});
  }
  // Each arrow rubs one short length of the same physical foil.
  button.addEventListener('keydown',e=>{
    if(!isSealed()||pointer!==null||!canScratch||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();cancelHint();
    const rect=button.getBoundingClientRect();
    const segment=x=>({clientX:rect.left+x/W*rect.width,clientY:rect.top+rect.height*.5});
    previous=null;rub(segment(28+keyPos),rect);keyPos+=25;rub(segment(28+keyPos),rect);previous=null;
    if(keyPos>=200)keyPos=0;
  });
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(paint);
  return {
    reset(){
      stop();
      if(checkFrame)cancelAnimationFrame(checkFrame);
      checkFrame=0;
      started=false;keyPos=0;swiped.clear();button.setAttribute("aria-valuenow","0");
      if(erased)erased.clearRect(0,0,W,H);
      paint();
    },
    queueHint,
    stop(){stop();cancelHint();},
    setLanguage(value){
      gu=value;
      button.setAttribute('aria-label',gu?'લગ્નની તારીખ જોવા અહીં ઘસો':'Scratch to reveal the wedding date');
      paint();
    }
  };
}

/* The feather and the ink use the same point on each centreline. A pen lift never paints. */
function createInvitationWriter(reader, motion, burstSound, stopBursts) {
  'use strict';
  const byId=id=>document.getElementById(id);
  const skip=byId('finish-writing'),holder=byId('pen-tip'),feather=byId('mor-pankh'),master=byId('plume-paint');
  let brush=null,source=null;
  const blocks=Array.from(reader.querySelectorAll('.letter [data-pen-block],#prog-title'));
  const [firstName,secondName]=reader.querySelectorAll('.pair h3');
  const partner=document.createElement('canvas');
  partner.id='second-pen';partner.setAttribute('aria-hidden','true');
  partner.width=feather.width;partner.height=feather.height;
  partner.hidden=true;holder.after(partner);
  const partnerBrush=partner.getContext('2d');
  function lowerPens(){
    partner.hidden=true;holder.classList.remove('together');
  }
  const strokes=new Map(),plans=new Map();
  const verse=reader.querySelector('.vakratunda');
  const illustrated=Array.from(reader.querySelectorAll('.mandap,.pendants,.pair,.wedding-flower,.section-head,.day-title,.events,.day h4,.venue-card,.hosts,.shore,.host-names'));
  const canWatch='IntersectionObserver' in window;
  let sceneFX=null;
  function openMotif(panel){
    const first=!panel.classList.contains('in-bloom');
    panel.classList.add('in-bloom');
    if(panel.matches('.pair,.section-head')&&(!reader.classList.contains('pen-writing')||panel.classList.contains('quill-touch'))){
      if(!panel.classList.contains('joined')&&sceneFX)sceneFX.gild(panel.querySelector('h2,h3'));
      panel.classList.add('joined');
    }
    if(first&&sceneFX&&panel.matches('.mandap,.shore'))sceneFX.arrive(panel);
  }
  if(canWatch){
    const ornamentView=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const node=entry.target,seen=entry.isIntersecting&&entry.intersectionRect.height>0;
        node.classList.toggle('in-sight',seen);
        const minimum=node.matches('.mandap,.shore')?.28:.08;
        if(seen&&(entry.intersectionRatio>=minimum||entry.intersectionRect.height>=innerHeight*.34))openMotif(node);
      }
    },{threshold:[0,.08,.28,.5],rootMargin:'0px 0px -2% 0px'});
    for(const panel of illustrated)ornamentView.observe(panel);
    reader.classList.add('live-wedding');
  }else for(const panel of illustrated)openMotif(panel);
  try{sceneFX=weddingLight();}catch(err){/* The illustrated invitation is complete without the light layer. */}
  function weddingLight(){
    const canvas=byId('petal-light'),c=canvas.getContext('2d',{alpha:true});
    if(!c)return null;
    const tau=2*Math.PI,rand=Math.random,sin=Math.sin,cos=Math.cos;
    const cover=byId('cover'),shore=reader.querySelector('.riverside'),mandap=reader.querySelector('.vivaah');
    const names=Array.from(document.querySelectorAll('.names>.couple'));
    let w,h,scale,dirty=true,frame=0,last=0,clock=0,front=null,start=0,surprise=false;
    let temple=null,water=null,fall=-30,celebration=-30,clear=-30,streaks=[],touches=[];
    const glints=Array.from({length:36},()=>({u:rand(),v:rand(),s:.43+rand(),a:rand()*tau}));
    const colors=['#f76469','#ff9f35','#d94255','#ffc44c','#f79497','#f1822b'];
    const petals=Array.from({length:39},(_,i)=>({a:tau*rand(),v:rand(),u:rand(),f:rand()*.58+.77,
      size:2.8+rand()*3.8,col:colors[i%colors.length]}));
    const kernel=document.createElement('canvas');kernel.width=kernel.height=48;
    const pen=kernel.getContext('2d'),pool=pen.createRadialGradient(24,24,0,24,24,24);
    for(const [stop,color] of [[0,'#fffde9'],[.1,'#ffe5a7'],[.21,'#ffd67099'],[.5,'#ffb64634'],[1,'#ff932400']])pool.addColorStop(stop,color);
    pen.fillStyle=pool;pen.fillRect(0,0,48,48);
    function star(x,y,s,alpha){
      if(alpha<=0||s<=0)return;
      c.globalAlpha=Math.min(1,alpha);c.drawImage(kernel,x-s,y-s,s*2,s*2);
      if(s>8){
        c.fillStyle='#fff2c1';c.beginPath();
        c.moveTo(x,y-s*.71);c.lineTo(x+.64,y-.63);c.lineTo(x+s*.54,y);
        c.lineTo(x+.61,y+.61);c.lineTo(x,y+s*.71);c.lineTo(x-.61,y+.61);c.lineTo(x-s*.54,y);c.lineTo(x-.64,y-.63);c.fill();
      }
    }
    function petal(x,y,r,s,tilt,color,opacity){
      if(y<-10||y>h+10||x<-10||x>w+10)return;
      c.save();c.translate(x,y);c.rotate(r);c.scale(s,tilt*s);
      c.globalAlpha=opacity;c.fillStyle=color;
      c.beginPath();c.moveTo(-1,.07);c.bezierCurveTo(-.44,-.71,.84,-1,1,-.47);c.bezierCurveTo(1.25,.39,.44,.93,-1,.07);c.fill();
      c.fillStyle='#ffe49a';c.globalAlpha=opacity*.58;
      c.beginPath();c.moveTo(-1,.07);c.quadraticCurveTo(.25,.34,.93,-.37);c.quadraticCurveTo(.43,.62,-1,.07);c.fill();c.restore();
    }
    const flashed=new Int32Array(5).fill(-1);
    let cycle=0,aboveWater=false;
    function fireworks(x,y,r,t,j){
      if(t<0||t>3.1)return;
      const tint=['#ffe39a','#ff9b87','#9dffee'][j%3];
      if(t<.53){
        const a=t/.53;
        star(x-8*(1-a),y+r*1.9*(1-a*a),6,.88);
        return;
      }
      if(flashed[j]!==cycle){
        flashed[j]=cycle;
        if(t<.62&&y>55&&y<h-3&&x>0&&x<w)burstSound(j,x/w);
      }
      const life=(t-.53)/2.57,spread=1-Math.pow(1-life,4),opacity=(1-life)**1.3;
      star(x,y,r*.52,Math.max(0,.85-life*5));
      for(let i=0;i<37;i++){
        const a=i*tau/37+j,dx=cos(a),dy=sin(a),l=r*(i%2?.97+.09*cos(i*7):.56+.1*sin(i*13));
        const X=x+dx*l*spread,Y=y+dy*l*spread+r*.66*life**2;
        c.globalAlpha=opacity*(.73+.27*sin(i*31+life*26));c.strokeStyle=i%3?tint:'#ffebbc';c.lineWidth=1.04;
        const tail=r*(.143*(1-life)+.014);
        c.beginPath();c.moveTo(X-dx*tail,Y-dy*tail-r*.08*life);c.lineTo(X,Y);c.stroke();
        star(X,Y,2+r*.047,opacity*(.79+.2*cos(i+life*22)));
      }
    }
    function gild(node){
      if(!node||motion.matches||reader.hidden)return;
      streaks.push({node,t:clock+(reader.classList.contains('pen-writing')?1.12:.36),box:null});dirty=true;
    }
    function arrive(node){
      if(node.classList.contains('mandap'))fall=clock;
      else {celebration=clock;flashed.fill(-1);}
      dirty=true;
    }
    function measure(){
      const W=innerWidth,H=innerHeight;
      if(w!==W||h!==H){
        w=W;h=H;scale=Math.min(devicePixelRatio||1,1.45,Math.sqrt(1100000/Math.max(1,w*h)));
        canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
        canvas.style.width=w+'px';canvas.style.height=h+'px';c.setTransform(scale,0,0,scale,0,0);
      }
      temple=front?null:mandap.getBoundingClientRect();water=front?null:shore.getBoundingClientRect();
      for(const item of streaks)item.box=item.node.getBoundingClientRect();
      dirty=false;
    }
    function inkTrail(box,t,side){
      if(!box||!box.width||box.bottom<0||box.top>h||t<0||t>2.43)return;
      const lineWidth=Math.min(w*.8,box.width*.93,box.height*5.15);
      for(let i=27;i>=0;i--){
        const f=(t-i*.029)/1.61;
        if(f<0||f>1)continue;
        const along=.5-.5*cos(f*Math.PI),a=Math.sin(f*Math.PI),step=i/27;
        const x=box.left+box.width*.5+side*(along-.5)*lineWidth;
        const y=box.top+box.height*(.75+.25*a-.33*sin(2*f*tau)*(.95-a))+(step*step*12)*sin(i*36+f);
        star(x,y,(i===0?11:5.3-step*4),a*(1-step)*.94);
      }
    }
    function render(time){
      frame=0;
      if(document.hidden||motion.matches){c.clearRect(0,0,w||1,h||1);return;}
      frame=requestAnimationFrame(render);
      if(last&&time-last<32)return;
      clock+=Math.min(.085,(time-last)*.001);last=time;
      const coverOn=document.documentElement.classList.contains('on-cover');
      if(front!==coverOn){
        front=coverOn;start=clock;dirty=true;streaks=[];surprise=false;
        if(front)names.forEach((node,i)=>streaks.push({node,t:start+.48+i*.54}));
      }
      if(front&&!surprise&&cover.hasAttribute('data-reveal')){surprise=true;clear=clock;}
      if(dirty)measure();
      c.clearRect(0,0,w,h);
      {
        for(const p of glints){
          const x=p.u*w+11*sin(clock*.63+p.a),y=((p.v+2-clock*.017*p.s)%1+1)%1*h;
          if(!front&&y<51)continue;
          const b=.5+.5*cos(p.a+clock*p.s*1.8);
          const margin=front?y<h*.67:Math.abs(x-w*.5)>w*.39;
          star(x,y,(margin?5.2:3.1)*p.s*(.6+.6*b),b*(margin?.84:.37));
        }
      }
      if(!front){
        const t=clock-fall;
        for(let i=0;i<petals.length;i++){
          const p=petals[i],shower=i>=13;
          if(shower&&(t<.4||t>6.8||temple.bottom<-h*.7))continue;
          const k=shower?(t-.5-p.v*2.1)*p.f*.25:((clock*p.f*.084+p.v)%1);
          if(k<0||k>=1)continue;
          const y=shower?temple.top+temple.height*(.1+1.58*k):k*(h+30)-14;
          const sway=sin(8*k+p.a)+.36*sin(23*k+p.a),x=(shower?temple.left+temple.width*p.u:(i%2?w-(.018+p.u*.14)*w:(.018+p.u*.14)*w))+sway*(shower?28:13);
          if(y<51)continue;
          const fade=Math.min(1,k*6,(1-k)*5);
          petal(x,y,clock*p.f*1.7+p.a+sway,p.size,.32+.68*cos(p.a+9*k),p.col,fade*(shower?.83:.59));
        }
        const inView=water.top<h&&water.top+.235*water.width>51&&celebration>=0;
        if(!inView&&aboveWater)stopBursts();
        if(inView&&!aboveWater){celebration=clock;flashed.fill(-1);}
        aboveWater=inView;
        if(inView){
          cycle=Math.floor((clock-celebration)/8.4);
          const t=clock-celebration-cycle*8.4;
          const size=water.width;
          for(const [i,x,y,r,delay] of [[0,.21,.174,.14,.14],[1,.78,.19,.126,.96],[2,.57,.13,.095,2.14],[3,.31,.17,.113,4.15],[4,.71,.136,.137,4.7]])
            fireworks(water.left+x*size,water.top+y*size,size*r,t-delay,i);
        }
      }
      const reveal=clock-clear;
      if(reveal<2.5){
        for(const p of petals){
          const t=reveal*p.f*.6,dx=cos(p.a),dy=sin(p.a);
          if(t>=1)continue;
          const x=w*.5+dx*(Math.min(w,660)*(.22+.52*p.v))*(1-(1-t)**3);
          const y=h*.5+dy*Math.min(h*.52,295)*(1-(1-t)**3)+t*t*205;
          if(Math.hypot(x-w/2,y-h/2)>59)petal(x,y,6*t+p.a,p.size*1.12,cos(p.a+12*t),p.col,(1-t)*.95);
        }
      }
      if(streaks.length){
        streaks=streaks.filter(a=>clock-a.t<2.5);
        streaks.forEach(a=>inkTrail(a.box,clock-a.t,a.node===names[1]||a.node.closest('.pair:last-child')?-1:1));
      }
      for(const z of touches){
        let t=clock-z.at;if(t>2.25)continue;
        for(let j=0;j<13;j++){
          let p=petals[j],a=j*2.4,k=t*p.f*.42;
          if(k>=1)continue;
          petal(z.x+cos(a)*98*(1-(1-k)**3),z.y+sin(a)*89*k+170*k*k-192*k,p.a+t*2.8,p.size,cos(9*k+p.a),p.col,(1-k)*.96);
        }
      }
      if(touches.length&&clock-touches[0].at>2.25)touches.shift();
      c.globalAlpha=1;
    }
    function reset(){dirty=true;}
    function resume(){
      if(document.hidden||motion.matches)stopBursts();
      dirty=true;last=0;if(frame)cancelAnimationFrame(frame);frame=0;
      if(!document.hidden&&!motion.matches)frame=requestAnimationFrame(render);
      else c.clearRect(0,0,w||1,h||1);
    }
    for(const ev of ['scroll','resize','pageshow'])window.addEventListener(ev,reset,{passive:true});
    for(const ev of ['toggle','change'])document.addEventListener(ev,reset,true);
    if(window.ResizeObserver)new ResizeObserver(reset).observe(reader);
    reader.addEventListener('click',e=>{
      if(!motion.matches&&e.target.closest('.wedding-scroll,.programme,.shore')&&!e.target.closest('a,summary,button,details')){
        touches.push({x:e.clientX,y:e.clientY,at:clock});if(touches.length>3)touches.shift();
      }
    });
    document.addEventListener('visibilitychange',resume);
    if(motion.addEventListener)motion.addEventListener('change',resume);else if(motion.addListener)motion.addListener(resume);
    resume();
    return {arrive,gild};
  }

  if(document.fonts&&document.fonts.load)document.fonts.load('400 18px Prarthana','श्री').catch(()=>{});
  let remembered={gu:new Map(),en:new Map()},lang='gu',enabled=false,current=null;
  let frame=0,lastTime=null,chooseAgain=true,preferred=null,fontsToken=0;
  let position=null,tilt=19,bend=0,lastFlex=99,lift=null,viewportTop=0,navEdge=0;
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  const smooth=x=>x*x*(3-2*x);

  // A first swipe works before a background request could have completed.
  function preloadInk(){
    if(!source&&!motion.matches)source=JSON.parse(byId('letter-strokes').textContent);
  }
  function prepare(){
    if(motion.matches)return false;
    if(!brush)brush=feather.getContext('2d');
    preloadInk();
    return !!(brush&&source);
  }
  function decode(id){
    if(strokes.has(id))return strokes.get(id);
    const [advance,encoded]=source.words[id];
    const binary=atob(encoded),bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    const shape={advance,data:new DataView(bytes.buffer)};
    strokes.set(id,shape);
    return shape;
  }
  function saved(block){
    const map=remembered[block.closest('.sanskrit-opening')?'gu':lang];
    if(!map.has(block))map.set(block,{index:0,fraction:0,done:false});
    return map.get(block);
  }
  function stopFrame(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;lastTime=null;
  }
  function wake(){
    if(enabled&&!document.hidden&&!frame)frame=requestAnimationFrame(tick);
  }
  function penUp(){
    lowerPens();holder.hidden=true;position=null;lift=null;
  }
  function dispose(block){
    const plan=plans.get(block);
    if(plan){
      plan.canvas.remove();
      plan.canvas.width=1;plan.canvas.height=1;
      plans.delete(block);
    }
  }
  function forgetSurfaces(){
    for(const block of Array.from(plans.keys()))dispose(block);
    current=null;penUp();chooseAgain=true;lastTime=null;
  }
  function finish(){
    stopFrame();enabled=false;fontsToken++;
    // Restore selectable, printable native lettering in one layout update.
    reader.classList.remove('pen-writing');verse.classList.remove('verse-complete');
    for(const panel of illustrated)if(panel.classList.contains('in-bloom'))openMotif(panel);
    for(const block of blocks)block.classList.remove('pen-done');
    forgetSurfaces();strokes.clear();skip.hidden=true;
  }
  function paperFor(block){
    const box=block.getBoundingClientRect(),page=reader.getBoundingClientRect();
    const pad=5,canvas=document.createElement('canvas');
    const width=box.width+2*pad,height=box.height+2*pad;
    const dpr=Math.min(2,devicePixelRatio||1,2000/Math.max(1,width));
    canvas.className='pen-paper';canvas.setAttribute('aria-hidden','true');
    canvas.width=Math.max(1,Math.ceil(width*dpr));canvas.height=Math.max(1,Math.ceil(height*dpr));
    canvas.style.width=width+'px';canvas.style.height=height+'px';
    canvas.style.left=(-pad-block.clientLeft)+'px';canvas.style.top=(-pad-block.clientTop)+'px';
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    return {block,box,canvas,ctx,pad,left:box.left-page.left-pad,top:box.top-page.top-pad,
      steps:[],words:0,letters:0,weight:0,time:0};
  }
  function add(plan,op){
    plan.steps.push(op);plan.weight+=op.weight;
  }
  function makePlan(block){
    const plan=paperFor(block);if(!plan)return null;
    const drawing=block.id==='ganesh-mark';
    const prayers=block.classList.contains('invocations');
    const words=Array.from(block.querySelectorAll('.pen-word')).filter(w=>w.getClientRects().length);
    // On the page Umiya is on the left. The quill begins at Ganesh in the centre.
    if(prayers){
      const order=new Map(words.map((word,index)=>[word,index]));
      words.sort((a,b)=>Number(a.parentElement.dataset.ink)-Number(b.parentElement.dataset.ink)||order.get(a)-order.get(b));
    }
    let gilding=null,phrase=null;
    if(drawing){
      const u=plan.box.width/240;
      gilding=plan.ctx.createLinearGradient(plan.pad+5*u,plan.pad+11*u,plan.pad+218*u,plan.pad+205*u);
      for(const stop of block.querySelectorAll('#ganesh-gold stop')){
        gilding.addColorStop(Number(stop.getAttribute('offset')),stop.getAttribute('stop-color'));
      }
    }
    // Inline zero-height markers have their bottom edge on the actual shaped text baseline.
    for(const word of words){
      if(!drawing&&!word.lastElementChild){
        const pin=document.createElement('i');pin.className='pen-baseline';pin.setAttribute('aria-hidden','true');word.appendChild(pin);
      }
    }
    let last=null;
    for(const word of words){
      const rect=word.getBoundingClientRect();if(!rect.width||!rect.height)continue;
      const pin=drawing?rect:word.lastElementChild.getBoundingClientRect(),style=getComputedStyle(word);
      const shape=decode(+word.dataset.p),sx=rect.width/shape.advance;
      const sy=drawing?sx:parseFloat(style.fontSize)/source.em;
      const left=rect.left-plan.box.left+plan.pad,baseline=pin.top-plan.box.top+plan.pad;
      const radius=(sy+sx)/2,color=gilding||style.color;
      plan.letters+=shape.advance/(source.em*.44);plan.words++;
      const nextPrayer=prayers&&phrase&&phrase!==word.parentElement;
      phrase=word.parentElement;
      let startWord=true;
      const data=shape.data;
      let offset=0;
      while(offset<data.byteLength){
        const count=data.getUint16(offset,true);offset+=2;
        const points=[],lengths=[0];let length=0;
        for(let i=0;i<count;i++,offset+=5){
          const x=data.getInt16(offset,true)/2,y=data.getInt16(offset+2,true)/2;
          const r=data.getUint8(offset+4)/4;
          const p={x:left+x*sx,y:baseline+y*sy,r:Math.max(.23,r*radius)};
          if(points.length){const prev=points[points.length-1];length+=Math.hypot(p.x-prev.x,p.y-prev.y);lengths.push(length);}
          points.push(p);
        }
        const begin=points[0],end=points[points.length-1];
        if(last){
          const dist=Math.hypot(begin.x-last.x,begin.y-last.y);
          const newline=startWord&&Math.abs(begin.y-last.y)>sy*source.em*.86;
          const transfer=startWord&&nextPrayer;
          // Lift the feather over the already-written centre prayer, leaving the paper unmarked.
          add(plan,{draw:false,begin:last,end:begin,height:transfer?Math.min(18,dist*.09):Math.min(newline?14:6,1+Math.sqrt(dist)*.57),
            transfer:transfer?clamp(145+dist*.33,190,310):0,
            weight:transfer?0:(newline?10:1.8)+Math.min(newline?40:13,Math.sqrt(dist)*1.3)});
        }
        add(plan,{draw:true,points,lengths,length,begin,end,color,weight:Math.max(1.2,length)+1.7});
        startWord=false;last=end;
      }
    }
    const title=/^H[23]$/.test(block.tagName);
    plan.time=title?clamp(650+plan.letters*49,950,1850):clamp(230+plan.words*62+plan.letters*16,470,5600);
    if(block.id==='letter-title')plan.time=1150;
    if(block.matches('.letter-copy p'))plan.time*=.72;
    if(block.matches('.pair h3'))plan.time=1640;
    if(block.id==='prog-title')plan.time=1720;
    if(prayers)plan.time=2450;
    if(drawing)plan.time=3440;
    if(block.parentElement===verse)plan.time=1380;
    for(const step of plan.steps)step.ms=step.transfer||plan.time*step.weight/Math.max(1,plan.weight);
    block.appendChild(plan.canvas);plans.set(block,plan);return plan;
  }
  function segmentAt(op,s){
    let lo=1,hi=op.lengths.length-1;
    while(lo<hi){const m=(lo+hi)>>1;if(op.lengths[m]<s)lo=m+1;else hi=m;}
    return lo;
  }
  function between(a,b,t){
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,r:a.r+(b.r-a.r)*t};
  }
  function onSegment(op,index,s){
    const a=op.lengths[index-1],range=op.lengths[index]-a;
    return between(op.points[index-1],op.points[index],clamp((s-a)/Math.max(.0001,range),0,1));
  }
  function dot(ctx,p){
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
  }
  function layInk(ctx,a,b){
    const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);
    if(l>.005){
      const nx=-dy/l,ny=dx/l;
      ctx.beginPath();ctx.moveTo(a.x+nx*a.r,a.y+ny*a.r);ctx.lineTo(b.x+nx*b.r,b.y+ny*b.r);
      ctx.lineTo(b.x-nx*b.r,b.y-ny*b.r);ctx.lineTo(a.x-nx*a.r,a.y-ny*a.r);ctx.closePath();ctx.fill();
    }
    dot(ctx,b);
  }
  function inkPart(plan,op,from,to){
    const ctx=plan.ctx;ctx.fillStyle=op.color;
    if(from===0)dot(ctx,op.begin);
    if(op.points.length===1||op.length===0)return op.begin;
    const first=op.length*from,last=op.length*to;
    let index=segmentAt(op,first),p=onSegment(op,index,first);
    while(index<op.points.length&&op.lengths[index]<last){
      const next=op.points[index];layInk(ctx,p,next);p=next;index++;
    }
    if(index<op.points.length){const end=onSegment(op,index,last);layInk(ctx,p,end);return end;}
    return p;
  }
  function pointAt(op,f){
    if(op.draw){
      if(op.points.length<2||!op.length)return op.begin;
      const s=op.length*f;return onSegment(op,segmentAt(op,s),s);
    }
    const p=between(op.begin,op.end,smooth(f)),up=Math.sin(Math.PI*f)*op.height;
    p.y-=up;return p;
  }
  function restore(plan,state){
    // A rotation can rewrap words. Replay only the strokes already deposited, in the new positions.
    for(let i=0;i<Math.min(state.index,plan.steps.length);i++){
      const op=plan.steps[i];if(op.draw)inkPart(plan,op,0,1);
    }
    const active=plan.steps[state.index];
    if(active&&active.draw&&state.fraction>0)inkPart(plan,active,0,state.fraction);
  }
  function flexPlume(value){
    if(!master.naturalWidth)return;
    const amount=Math.round(value*2)/2;if(amount===lastFlex)return;lastFlex=amount;
    const w=feather.width,h=feather.height;brush.clearRect(0,0,w,h);
    const margin=12,sw=master.naturalWidth,sh=master.naturalHeight;
    // The rachis flexes most at the eye. The pointed calamus at the bottom stays on the ink.
    for(let i=0;i<18;i++){
      const t=i/18,dy=t*h,sy=t*sh;
      const bendX=amount*(1-t)**2;
      brush.drawImage(master,0,sy,sw,Math.min(sh-sy,sh/18+.8),margin+bendX,dy,w-2*margin,Math.min(h-dy,h/18+1));
    }
  }
  function moveFeather(plan,point,raised,dt){
    const x=plan.left+point.x,y=plan.top+point.y;
    const speed=position&&dt>2?clamp((x-position.x)/dt,-2,2):0;
    const inset=x/Math.max(1,reader.clientWidth);
    const height=clamp(innerWidth*.095,55,76)*428/240;
    const closeToNav=1-smooth(clamp((viewportTop+y-navEdge-24)/(height*.88),0,1));
    const resting=24-36*smooth(clamp((inset-.61)/.34,0,1));
    const base=plan.parallel?11+29*closeToNav:resting+((inset>.72?-67:67)-resting)*closeToNav;
    const alpha=1-Math.exp(-Math.max(8,dt)/94);
    tilt+=(base-speed*4+raised*.23-tilt)*alpha;
    bend+=(-speed*6.5+raised*.4-bend)*alpha;
    flexPlume(bend);
    holder.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
    feather.style.transform='translate(-50%,-100%) rotate('+tilt.toFixed(2)+'deg) scale('+(1-.18*closeToNav).toFixed(3)+')';
    holder.dataset.contact=raised>.15?'lift':'ink';holder.hidden=false;position={x,y};
  }
  function visible(block,top,bottom){
    const r=block.getBoundingClientRect();
    return r.width>0&&r.height>0&&Math.min(r.bottom,bottom)-Math.max(r.top,top)>=Math.min(10,r.height*.4);
  }
  function beginBlock(block){
    let plan=plans.get(block);
    const state=saved(block);
    if(!plan){plan=makePlan(block);if(!plan){finish();return false;}restore(plan,state);}
    if(!plan.steps.length){state.done=true;block.classList.add('pen-done');dispose(block);return false;}
    current=plan;
    lowerPens();
    if(block===firstName&&!saved(secondName).done){
      const other=saved(secondName);
      let side=plans.get(secondName);
      if(!side){
        side=makePlan(secondName);
        if(!side){finish();return false;}
        restore(side,other);
      }
      plan.parallel=side;
      holder.classList.add('together');
      secondName.parentElement.classList.add('quill-touch');
      openMotif(secondName.parentElement);
    }
    if(block.matches('.pair h3')){
      block.parentElement.classList.add('quill-touch');
      openMotif(block.parentElement);
    }
    if(block.id==='prog-title'){block.parentElement.classList.add('quill-touch');openMotif(block.parentElement);}
    if(block.id==='ganesh-mark')holder.setAttribute('data-gold','');
    else holder.removeAttribute('data-gold');
    const start=pointAt(plan.steps[state.index],state.fraction);
    if(position){
      const begin={x:position.x-plan.left,y:position.y-plan.top,r:0};
      const distance=Math.hypot(start.x-begin.x,start.y-begin.y);
      lift={begin,end:start,time:0,duration:clamp(40+distance*.19,70,220),height:Math.min(17,3+Math.sqrt(distance)*.7)};
    }else{
      moveFeather(plan,start,0,16);
    }
    return true;
  }
  function pick(){
    chooseAgain=false;
    const nav=reader.querySelector('nav').getBoundingClientRect(),top=Math.max(2,nav.bottom+2),bottom=innerHeight-4;
    viewportTop=reader.getBoundingClientRect().top;navEdge=top;
    for(const block of plans.keys()){
      if(!visible(block,top,bottom)){
        if(current&&current.block===block){current=null;lift=null;}
        dispose(block);
      }
    }
    if(current&&visible(current.block,top,bottom)&&!preferred)return true;
    let candidates=blocks.filter(b=>!saved(b).done&&visible(b,top,bottom));
    if(preferred){
      const local=candidates.filter(b=>preferred.contains(b));
      if(local.length||preferred.id==='dinner')candidates=local;
      preferred=null;
    }
    current=null;lift=null;
    for(const block of candidates)if(beginBlock(block)){skip.hidden=false;return true;}
    penUp();lastTime=null;
    if(blocks.every(b=>saved(b).done))finish();
    else skip.hidden=true;
    return false;
  }
  function complete(plan,state){
    state.done=true;plan.block.classList.add('pen-done');dispose(plan.block);
    if(plan.block===verse.lastElementChild)verse.classList.add('verse-complete');
    if(plan.block.id==='ganesh-mark'&&!motion.matches){
      const gleam=byId('gold-light');
      if(gleam&&typeof gleam.beginElement==='function'){try{gleam.beginElement();}catch(e){}}
    }
    current=null;chooseAgain=true;lift=null;
  }
  function advanceInk(plan,dt){
    const state=saved(plan.block);
    let budget=dt,tip=null,raised=0;
    while(budget>.001&&state.index<plan.steps.length){
      const op=plan.steps[state.index],from=state.fraction;
      const used=Math.min(budget,op.ms*(1-from)),f=Math.min(1,from+used/op.ms);
      tip=op.draw?inkPart(plan,op,from,f):pointAt(op,f);
      raised=op.draw?0:Math.sin(Math.PI*f)*op.height;
      budget-=used;state.fraction=f;
      if(f>=.999999){state.index++;state.fraction=0;}
    }
    return {tip,raised,ready:state.index===plan.steps.length};
  }
  function tick(ts){
    frame=0;if(!enabled||document.hidden){lastTime=null;return;}
    try{
      if((chooseAgain||!current)&&!pick())return;
    }catch(error){finish();return;}
    const dt=lastTime===null?0:clamp(ts-lastTime,0,current.block.closest('.sanskrit-opening')?120:56);
    lastTime=ts;const plan=current;
    if(lift){
      lift.time+=dt;const f=Math.min(1,lift.time/lift.duration),p=between(lift.begin,lift.end,smooth(f)),height=Math.sin(Math.PI*f)*lift.height;
      p.y-=height;moveFeather(plan,p,height,dt);if(f===1)lift=null;wake();return;
    }
    const primary=advanceInk(plan,dt);
    if(primary.tip)moveFeather(plan,primary.tip,primary.raised,dt);
    const other=plan.parallel;
    let ready=primary.ready;
    if(other){
      const secondary=advanceInk(other,dt);
      if(secondary.tip&&partnerBrush){
        const x=other.left+secondary.tip.x,y=other.top+secondary.tip.y;
        partnerBrush.clearRect(0,0,partner.width,partner.height);
        partnerBrush.drawImage(feather,0,0);
        partner.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate(-50%,-100%) rotate('+(-tilt).toFixed(2)+'deg)';
        partner.hidden=false;
      }
      ready=ready&&secondary.ready;
      if(ready){complete(other,saved(other.block));plan.parallel=null;lowerPens();penUp();}
    }
    if(ready)complete(plan,saved(plan.block));
    wake();
  }
  function reflow(){
    if(!enabled)return;
    forgetSurfaces();
    wake();
  }
  function settledFonts(){
    if(!document.fonts||document.fonts.status==='loaded')return;
    const token=++fontsToken;
    document.fonts.ready.then(()=>{if(enabled&&token===fontsToken)reflow();});
  }
  function activate(){
    finish();if(!prepare())return false;
    remembered={gu:new Map(),en:new Map()};lang=document.documentElement.lang;enabled=true;
    if(canWatch)for(const panel of illustrated)panel.classList.remove('joined','quill-touch','in-bloom');
    reader.classList.add('pen-writing');preferred=null;
    skip.hidden=false;chooseAgain=true;wake();return true;
  }
  function changeLanguage(){
    if(!enabled||lang===document.documentElement.lang)return;
    forgetSurfaces();lang=document.documentElement.lang;
    for(const block of blocks)block.classList.toggle('pen-done',saved(block).done);
    settledFonts();wake();
  }
  function navigate(section){
    if(!enabled)return;
    preferred=section===reader?null:section;chooseAgain=true;
    if(preferred){current=null;penUp();skip.hidden=true;}
    settledFonts();wake();
  }
  skip.addEventListener('click',()=>{
    finish();try{reader.focus({preventScroll:true});}catch(e){reader.focus();}
  });
  window.addEventListener('scroll',()=>{if(enabled){chooseAgain=true;wake();}},{passive:true});
  window.addEventListener('resize',reflow,{passive:true});

  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFrame();else wake();});
  window.addEventListener('beforeprint',()=>{if(enabled)finish();});
  master.addEventListener('load',()=>{lastFlex=99;if(brush)flexPlume(bend);});
  return {activate,finish,changeLanguage,navigate,preloadInk};
}

(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const root=document.documentElement,cover=byId('cover'),reader=byId('reader');
  const art=byId('stage'),canvas=byId('flight'),context=canvas.getContext('2d');
  const scenery=byId('scenery'),background=scenery.getContext('2d',{alpha:false});
  const painting=art.querySelector('.scene'),still=art.querySelector('.bird-still');
  const language=byId('language-mode'),audio=byId('music'),audioButton=byId('sound');
  const scratch=byId('scratch'),overlay=byId('date-reveal'),spot=overlay.firstElementChild,announcement=byId('date-announcement');
  const theme=document.querySelector('meta[name="theme-color"]');
  const prefs=window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData=!!(navigator.connection&&(navigator.connection.saveData||/^(slow-)?2g$/.test(navigator.connection.effectiveType)));
  const reports=[null,null],voices=new Set();
  try{audio.volume=.35;}catch(e){}
  const writer=createInvitationWriter(reader,prefs,playFirework,hushFireworks);
  const flight={"fps":60,"perSheet":12,"poses":[[2,2,199,244,62,297,237,290],[214,2,199,244,62,297,237,290],[426,2,199,242,62,298,237,288],[2,250,200,242,61,299,238,288],[214,250,200,240,61,301,238,286],[426,250,202,239,60,303,240,284],[2,498,202,237,59,305,241,282],[214,498,203,234,58,308,242,279],[426,498,205,233,57,310,244,277],[2,746,206,231,56,312,245,275],[214,746,207,228,55,315,246,272],[426,746,208,228,54,317,248,271],[2,2,209,226,53,319,249,269],[218,2,210,224,52,321,250,267],[434,2,210,222,52,323,250,264],[2,271,212,221,51,324,252,263],[218,271,212,220,51,325,252,262],[434,271,212,221,51,325,252,263],[2,540,212,222,52,324,252,264],[218,540,210,223,54,322,250,266],[434,540,208,234,56,310,248,278],[2,809,207,244,59,298,246,290],[218,809,203,254,63,286,242,302],[434,809,201,265,67,273,239,315],[2,2,197,278,71,258,235,331],[203,2,195,291,75,243,232,346],[404,2,192,302,79,230,228,359],[2,319,189,309,83,220,225,368],[203,319,186,313,87,214,222,373],[404,319,186,313,90,211,221,373],[2,636,184,311,94,211,219,370],[203,636,184,307,97,212,219,366],[404,636,185,297,99,218,220,354],[2,953,186,286,101,227,222,340],[203,953,187,270,103,241,223,322],[404,953,190,255,105,254,226,304],[2,2,192,255,107,250,228,303],[228,2,194,254,109,247,231,302],[454,2,196,253,111,243,233,301],[2,261,198,253,113,240,236,301],[228,261,202,253,114,237,240,301],[454,261,203,252,117,235,242,300],[2,520,206,251,119,233,245,299],[228,520,209,250,121,231,249,298],[454,520,212,250,123,229,252,298],[2,779,215,250,125,226,256,298],[228,779,218,249,127,224,260,297],[454,779,222,248,129,222,264,295],[2,2,225,247,131,220,268,294],[283,2,229,250,132,212,273,298],[564,2,234,271,134,182,278,323],[2,323,238,292,135,153,283,348],[283,323,244,307,135,130,290,365],[564,323,248,314,136,117,295,374],[2,644,252,317,137,109,300,377],[283,644,258,316,137,105,307,376],[564,644,263,312,137,104,313,371],[2,965,268,306,137,106,319,364],[283,965,273,297,137,112,325,353],[564,965,277,284,137,122,330,338],[2,2,281,268,138,136,335,319],[322,2,286,249,138,154,340,296],[642,2,291,227,138,176,346,270],[2,274,294,211,139,191,350,251],[322,274,297,210,140,189,354,250],[642,274,301,207,141,188,358,247],[2,546,303,207,142,186,361,246],[322,546,307,207,143,184,365,246],[642,546,309,207,145,182,368,246],[2,818,312,206,147,181,371,245],[322,818,314,205,149,179,374,244],[642,818,316,204,151,178,376,243],[2,2,318,203,153,177,379,242],[359,2,322,202,154,175,383,241],[716,2,324,201,156,174,386,239],[2,282,328,200,157,172,390,238],[359,282,330,200,159,167,393,238],[716,282,333,210,161,151,396,250],[2,562,336,231,162,120,400,275],[359,562,339,253,164,89,404,301],[716,562,343,268,165,65,408,319],[2,842,347,275,165,50,413,327],[359,842,350,276,166,42,417,329],[716,842,353,273,167,39,420,325],[2,2,356,267,168,40,424,318],[384,2,359,257,170,45,427,306],[766,2,361,244,171,54,430,291],[2,273,365,229,172,66,434,273],[384,273,366,209,174,84,436,249],[766,273,369,187,176,105,439,223],[2,544,370,161,178,131,441,192],[384,544,372,153,180,157,443,182],[766,544,374,171,182,157,445,203],[2,815,375,187,184,157,447,223],[384,815,376,202,187,157,448,240],[766,815,378,209,189,157,450,249],[2,2,379,211,192,156,451,251],[389,2,380,211,195,156,452,251],[776,2,380,207,199,156,452,246],[2,231,380,197,203,156,452,235],[389,231,381,183,206,156,453,218],[776,231,381,165,210,156,453,196],[2,460,381,145,214,153,454,173],[389,460,381,143,218,136,454,170],[776,460,381,159,222,116,454,189],[2,689,382,183,225,85,455,218],[389,689,383,207,229,55,456,246],[776,689,383,225,233,32,456,268],[2,2,383,235,237,18,456,280],[394,2,384,237,240,13,457,282],[786,2,385,236,244,11,458,281],[2,243,385,234,248,11,458,279],[394,243,386,231,251,12,459,275],[786,243,386,226,255,16,459,269],[2,484,386,222,258,20,460,264],[394,484,386,218,262,26,460,259],[786,484,386,211,265,34,460,251],[2,725,387,202,268,44,461,241],[394,725,388,200,271,54,462,238],[786,725,388,201,274,65,462,239],[2,2,388,202,278,75,462,240],[396,2,388,202,281,84,462,240],[790,2,389,202,284,90,463,241],[2,208,389,201,287,95,463,239],[396,208,389,201,290,97,463,239],[790,208,390,199,293,98,464,237],[2,414,390,198,296,98,464,236],[396,414,390,198,299,97,464,236],[790,414,389,197,303,96,463,235],[2,620,390,197,306,95,464,234],[396,620,390,197,309,94,464,234],[790,620,390,197,312,94,464,234],[2,2,390,196,315,95,464,233],[396,2,390,195,318,96,464,232],[790,2,390,195,321,97,464,232],[2,202,390,194,324,98,464,231],[396,202,389,194,328,99,463,231],[790,202,388,194,331,100,462,231],[2,402,388,193,334,102,462,230],[396,402,387,192,338,103,461,229],[790,402,386,192,341,105,460,228],[2,602,386,192,345,106,459,228],[396,602,385,191,348,108,458,227],[790,602,383,191,352,109,456,227],[2,2,382,190,356,111,455,226],[388,2,381,190,359,113,454,226],[774,2,380,189,363,115,452,225],[2,196,378,189,367,116,450,225],[388,196,377,188,370,119,449,224],[774,196,375,189,374,121,447,225],[2,390,374,188,378,125,445,224],[388,390,372,188,382,130,443,224],[774,390,371,188,385,137,442,224],[2,584,370,187,389,145,440,223],[388,584,367,186,393,156,437,221],[774,584,365,180,397,169,435,214],[2,2,364,171,401,183,433,204],[370,2,361,163,405,195,430,194],[738,2,360,157,409,202,428,187],[2,213,357,153,413,203,425,182],[370,213,354,148,418,198,422,176],[738,213,353,144,421,187,420,172],[2,424,351,141,425,172,418,168],[370,424,349,156,429,155,415,186],[738,424,347,174,433,136,413,207],[2,635,344,191,437,118,410,227],[370,635,344,202,440,106,409,240],[738,635,341,207,444,101,406,246],[2,2,339,207,448,101,404,247],[345,2,338,206,451,105,402,245],[688,2,336,202,455,110,400,241],[2,213,334,197,458,119,398,234],[345,213,332,190,462,129,395,226],[688,213,331,180,465,143,394,214],[2,424,329,168,468,160,392,200],[345,424,328,159,471,180,390,189],[688,424,326,154,474,203,388,183],[2,635,323,147,478,229,385,175],[345,635,322,148,481,246,383,176],[688,635,319,160,484,248,380,191],[2,2,318,171,487,250,378,203],[324,2,316,178,490,252,376,212],[646,2,314,181,493,254,374,216],[2,187,312,181,496,256,372,216],[324,187,310,180,499,259,369,214],[646,187,308,176,502,261,367,210],[2,372,306,174,506,263,364,207],[324,372,303,169,509,265,361,201],[646,372,302,162,512,267,359,193],[2,557,300,153,514,270,357,182],[324,557,298,144,517,272,355,171],[646,557,297,146,519,274,353,174],[2,2,296,148,521,276,352,176],[302,2,294,150,523,278,350,178],[602,2,293,150,524,280,349,179],[2,218,292,157,526,275,348,187],[302,218,291,170,527,262,347,202],[602,218,291,181,527,250,347,216],[2,434,291,192,528,239,346,228],[302,434,291,200,529,230,346,238],[602,434,291,206,529,223,346,245],[2,650,291,212,529,217,346,252],[302,650,290,212,529,217,345,252],[602,650,290,211,529,217,345,251],[2,2,290,209,529,219,345,249],[296,2,290,207,528,221,345,247],[590,2,290,204,528,226,345,243],[2,215,289,198,528,233,344,236],[296,215,289,192,527,242,344,228],[590,215,288,183,527,254,343,218],[2,428,287,173,527,267,342,206],[296,428,286,161,527,282,340,192],[590,428,285,149,527,298,339,177],[2,641,284,147,527,301,338,175],[296,641,283,149,527,300,337,177],[590,641,281,150,528,299,335,179],[2,2,281,152,528,297,334,181],[287,2,280,154,528,296,333,183],[572,2,278,156,529,294,331,186],[2,181,276,160,530,292,328,190],[287,181,276,160,530,291,328,191],[572,181,274,162,531,289,326,193],[2,360,273,165,532,287,325,197],[287,360,271,167,533,286,323,199],[572,360,270,169,534,285,322,201],[2,539,270,171,535,285,321,203],[287,539,269,173,536,284,320,206],[572,539,268,175,537,284,319,208],[2,2,267,176,538,285,318,209],[273,2,265,178,540,285,316,212],[544,2,265,180,542,285,315,214],[2,200,265,181,542,285,315,216],[273,200,263,182,544,286,313,217],[544,200,262,184,545,286,312,219],[2,398,261,186,547,286,311,221],[273,398,260,186,549,287,309,222],[544,398,260,188,550,287,309,224],[2,596,258,190,552,287,307,226],[273,596,256,192,554,287,305,228],[544,596,255,194,556,287,303,231],[2,2,254,196,557,287,302,233],[260,2,252,197,559,287,300,235],[518,2,250,199,561,287,298,237],[2,222,249,201,563,287,296,239],[260,222,247,202,564,287,294,241],[518,222,245,205,566,286,292,244],[2,442,244,207,568,286,290,246],[260,442,242,207,570,286,288,247],[518,442,239,210,572,285,285,250],[2,662,237,212,574,285,282,252],[260,662,235,213,576,285,280,254],[518,662,234,216,578,284,278,257],[2,2,231,218,580,283,275,260],[237,2,228,220,582,283,272,262],[472,2,227,223,584,282,270,265],[2,244,224,224,586,282,267,267],[237,244,222,227,589,281,264,270],[472,244,219,228,591,281,261,272],[2,486,218,230,593,281,259,274],[237,486,214,232,596,280,255,276],[472,486,213,234,598,280,253,278],[2,728,210,235,600,279,250,280],[237,728,208,237,602,279,248,282],[472,728,207,238,604,279,246,283],[2,2,205,239,606,279,244,284],[211,2,203,240,608,278,242,286],[420,2,202,241,610,278,240,287],[2,250,200,242,612,278,238,288],[211,250,199,242,613,278,237,288],[420,250,199,243,613,278,237,289],[2,498,199,244,613,278,237,290],[211,498,198,244,614,278,236,290],[420,498,198,244,614,278,236,291],[2,746,198,244,614,278,236,291]],"anchors":[237.0,236.87,236.73,236.6,236.47,236.33,236.2,236.07,235.93,235.8,235.67,235.53,235.4,235.27,235.13,235.0,235.83,236.67,237.5,238.33,239.17,240.0,240.83,241.67,242.5,243.33,244.44,246.67,248.89,251.11,253.33,255.56,257.78,260.0,262.22,264.44,266.67,268.89,271.11,274.29,278.12,281.94,285.76,289.59,293.41,297.24,301.06,304.88,308.71,312.53,316.35,320.18,324.0,327.82,331.65,335.47,339.29,343.12,346.94,350.87,355.22,359.57,363.93,368.28,372.63,376.98,381.33,385.69,390.04,394.39,398.74,403.09,407.44,411.8,416.15,420.5,424.85,429.2,433.56,437.91,442.26,446.61,450.96,455.31,459.67,464.02,468.37,472.72,477.07,481.43,485.78,490.13,494.11,498.0,501.89,505.78,509.67,513.56,517.44,521.33,525.22,529.11,533.0,536.89,540.78,544.67,548.56,552.44,556.33,560.22,564.11,568.0,571.89,575.78,579.67,583.56,587.44,591.33,595.22,599.11,603.0,606.89,610.57,613.45,616.32,619.19,622.06,624.94,627.81,630.68,633.55,636.43,639.3,642.17,645.04,647.91,650.79,653.66,656.53,659.4,662.28,665.15,668.02,670.89,673.77,676.64,679.51,682.38,685.26,688.13,691.0,693.23,695.47,697.7,699.94,702.17,704.41,706.64,708.88,711.11,713.35,715.58,717.82,720.05,722.29,724.52,726.76,728.99,731.23,733.46,735.7,737.93,740.17,742.4,744.64,746.87,749.11,750.93,752.49,754.04,755.6,757.16,758.71,760.27,761.82,763.38,764.93,766.49,768.04,769.6,771.16,772.71,774.27,775.82,777.38,778.47,779.26,780.05,780.84,781.63,782.42,783.21,784.0,784.79,785.58,786.37,787.02,787.11,787.19,787.28,787.37,787.46,787.54,787.63,787.72,787.81,787.89,787.98,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788.0,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788,788],"turn":{"fps":48,"perSheet":12,"poses":[[2,2,198,244,614,278,236,291],[204,2,198,244,614,278,236,291],[406,2,198,244,614,278,236,291],[2,250,198,244,614,278,236,291],[204,250,198,244,614,278,236,291],[406,250,198,244,614,278,236,291],[2,498,198,244,614,278,236,291],[204,498,198,244,614,278,236,291],[406,498,198,244,614,278,236,290],[2,746,197,244,614,278,235,291],[204,746,197,244,615,278,234,291],[406,746,196,244,615,278,233,291],[2,2,195,244,615,279,232,290],[201,2,193,244,615,279,230,291],[400,2,192,245,616,279,229,292],[2,251,192,245,616,280,229,292],[201,251,192,245,617,280,228,292],[400,251,192,245,617,281,228,292],[2,500,192,245,617,281,228,292],[201,500,191,245,617,281,227,292],[400,500,190,245,617,281,226,292],[2,749,189,245,617,281,225,292],[201,749,186,245,617,281,222,292],[400,749,186,245,616,280,221,292],[2,2,183,245,616,280,218,292],[189,2,180,244,616,280,214,291],[376,2,176,244,617,280,209,290],[2,251,171,242,619,280,204,288],[189,251,167,241,621,280,199,287],[376,251,162,239,625,280,193,284],[2,500,157,238,631,280,187,283],[189,500,152,235,639,281,181,280],[376,500,148,234,649,281,176,278],[2,749,143,231,660,281,170,275],[189,749,138,229,673,281,164,273],[376,749,130,227,687,282,155,270],[2,2,122,225,703,282,145,268],[187,2,109,223,722,283,130,265],[372,2,113,222,726,283,134,264],[2,235,121,221,725,284,144,263],[187,235,129,221,725,284,153,263],[372,235,137,220,725,285,163,262],[2,468,145,221,725,285,173,263],[187,468,155,223,725,285,184,265],[372,468,162,223,725,285,193,266],[2,701,170,225,725,285,202,268],[187,701,176,228,726,284,209,271],[372,701,181,229,726,284,216,273],[2,2,186,232,726,284,222,276],[205,2,191,233,726,284,227,277],[408,2,192,236,727,283,229,281],[2,250,195,237,727,283,232,282],[205,250,197,239,727,283,234,285],[408,250,197,241,727,283,235,287],[2,498,198,242,727,283,236,288],[205,498,198,243,727,283,236,289],[408,498,199,244,727,283,237,290],[2,746,199,244,727,283,237,290],[205,746,199,244,727,283,237,291],[408,746,199,244,727,283,237,291],[2,2,199,244,727,283,237,291],[206,2,199,244,727,283,237,291],[410,2,200,244,726,283,238,291],[2,250,200,244,726,283,238,291],[206,250,199,244,726,284,237,290]],"sheetOffset":23}},turn=flight.turn;
  const flightEnd=flight.poses.length-1,turnEnd=turn.poses.length-1;
  const flyTime=flightEnd/flight.fps,turnTime=turnEnd/turn.fps;
  const rStart=1.65,atRight=rStart+flyTime,rPivot=atRight+.44,rReady=rPivot+turnTime;
  const lStart=rReady+.76,returnTime=flyTime*1.045,atLeft=lStart+returnTime;
  const lPivot=atLeft+.53,lReady=lPivot+turnTime,period=lReady+.26;
  const images=new Map();
  const sections=new Set(['reader','letter','programme','dinner']);
  let gu=true,view='cover',phase='sealed',musicWanted=true,failed=!context;
  let musicPlaying=!audio.paused&&!audio.ended&&audio.readyState>=3&&audio.currentTime>0;
  let timer=0,remaining=0,due=0,afterDelay=null,focusFrame=0;
  let layout=null,lastPose=null,plate=null,skyWash=null;
  let elapsed=0,lastTime=null,raf=0,visibleScene=true,lastKey='',lastWater=-1,redraw=true,preparedKey='';
  const choose=(g,e)=>gu?g:e;
  const seal=createScratchSeal(scratch,byId('foil'),()=>view==='cover'&&phase==='sealed',finishScratching,prefs);
  const smooth=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
  function poseAt(time){
    const t=(time%period+period)%period;
    let sequence=flight,index=0,mirrored=false,dx=0,dy=0;
    if(t>=rStart&&t<rPivot){
      index=Math.round(flightEnd*Math.min(1,(t-rStart)/flyTime));
    }else if(t>=rPivot&&t<lStart){
      sequence=turn;index=Math.round(turnEnd*Math.min(1,(t-rPivot)/turnTime));
    }else if(t>=lStart&&t<lPivot){
      const u=Math.min(1,(t-lStart)/returnTime);
      index=Math.round(flightEnd*u);mirrored=true;
      // Both legs run the wingbeats forward in time. The return arc approaches the opposite perch.
      const along=smooth((u-.085)/.71),curve=Math.sin(Math.PI*along)**2;
      dx=1025+4*curve*Math.sin(2*Math.PI*along);dy=-13+26*along-16*curve;
    }else if(t>=lPivot&&t<lReady){
      sequence=turn;index=Math.round(turnEnd*Math.min(1,(t-lPivot)/turnTime));mirrored=true;dx=1025;dy=13;
    }
    const page=(sequence===turn?turn.sheetOffset:0)+Math.floor(index/sequence.perSheet);
    const anchor=sequence===turn?788:flight.anchors[index];
    return {rect:sequence.poses[index],index,page,mirrored,anchor,dx,dy,key:page+'/'+index+'/'+(mirrored?1:0)};
  }
  // Keep native streaming when it works. Some browsers accept play()
  // without ever advancing the MP3, so wait for the playback clock as well.
  let spare=null, backupTimer=0, manualTimer=0, lastPosition=audio.currentTime;
  let interacted=false;
  const canPlay=()=>interacted&&musicWanted&&!document.hidden;
  const nativeOn=()=>!audio.paused&&!audio.ended&&!audio.muted&&audio.volume>0&&!audio.error;
  // The flash and the report share the same animation clock. Use the music player's
  // unlocked Web Audio context, including when the song streams via the audio element.
  function hushFireworks(){
    for(const source of voices){
      try{source.stop();source.disconnect();}catch(ignore){}
    }
    voices.clear();
  }
  function preloadBursts(){
    if(prefs.matches||!canPlay()||!spare)return;
    for(let i=0;i<2;i++)reportBuffer(spare.context,i);
  }
  function reportBuffer(context,variant){
    if(reports[variant])return reports[variant];
    const pcm=atob(byId('crackle-'+variant).textContent.trim());
    const buffer=context.createBuffer(1,pcm.length/2,22050),data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++){
      const v=pcm.charCodeAt(2*i)|(pcm.charCodeAt(2*i+1)<<8);
      data[i]=(v>=32768?v-65536:v)/32768;
    }
    reports[variant]=buffer;
    return buffer;
  }
  function playFirework(j,pan){
    if(view!=='book'||prefs.matches||!canPlay())return;
    try{
      if(!spare)prepareSpare();
      const ctx=spare&&spare.context;
      if(!ctx||ctx.state!=='running')return;
      const source=ctx.createBufferSource(),volume=ctx.createGain();
      source.buffer=reportBuffer(ctx,j%2);if(!source.buffer){preloadBursts();return;}
      source.playbackRate.value=[.98,1.06,1.13,.9,1.035][j];
      const song=spare.source?spare.level.gain.value:Math.min(.42,audio.volume);
      volume.gain.value=Math.min(.78,Math.max(.46,song*1.48))*[1,.94,.8,1,.97][j];
      source.connect(volume);
      let stereo=null;
      if(ctx.createStereoPanner){
        stereo=ctx.createStereoPanner();stereo.pan.value=Math.max(-.48,Math.min(.48,(pan-.5)*1.15));
        volume.connect(stereo);stereo.connect(ctx.destination);
      }else volume.connect(ctx.destination);
      source.onended=()=>{
        voices.delete(source);
        source.disconnect();volume.disconnect();if(stereo)stereo.disconnect();
      };
      source.start();voices.add(source);
    }catch(ignore){/* Audio restrictions must never interrupt the invitation. */}
  }
  function musicIsPlaying(){
    if(!canPlay())return false;
    if(spare&&spare.source)return spare.context.state==='running'&&spare.level.gain.value>0;
    return musicPlaying&&nativeOn();
  }
  function updateSound(){
    const on=musicIsPlaying();if(!on)hushFireworks();else preloadBursts();
    audioButton.classList.toggle('on',on);audioButton.setAttribute('aria-pressed',String(on));
    audioButton.dataset.playback=on?'playing':musicWanted?'pending':'muted';
    const text=on?choose('સંગીત બંધ કરો','Mute music'):choose('સંગીત વગાડો','Play music');
    audioButton.setAttribute('aria-label',text);
    audioButton.title=!on&&musicWanted?choose('સંગીત શરૂ કરવા સ્પર્શ કરો.','Tap to play music.'):text;
  }
  function clearChecks(){
    clearTimeout(backupTimer);clearTimeout(manualTimer);backupTimer=manualTimer=0;
    audio.classList.remove('manual-audio');audio.controls=false;
  }
  function releaseSpare(){
    hushFireworks();const s=spare;spare=null;
    if(!s)return;
    s.context.onstatechange=null;
    if(s.source){try{s.source.stop();}catch(e){}}
    try{s.context.close().catch(()=>{});}catch(e){}
  }
  function confirmSound(){
    if(musicIsPlaying()){
      clearChecks();
      // Keep the gesture-unlocked context ready for the short reports.
    }
    updateSound();
  }
  // Request permission synchronously inside the guest's own touch event.
  // Do not allocate a decoded copy of the track on the normal playback path.
  function prepareSpare(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    try{
      if(spare&&spare.context.state==='closed')releaseSpare();
      if(!spare){
        let context;
        try{context=new Context({sampleRate:32000});}catch(e){context=new Context();}
        const level=context.createGain();level.connect(context.destination);
        spare={context,level,source:null,decoding:false};
        const primer=context.createBufferSource();
        primer.buffer=context.createBuffer(1,1,context.sampleRate);
        primer.connect(context.destination);primer.onended=()=>primer.disconnect();primer.start();
        preloadBursts();
        context.onstatechange=()=>{if(spare&&spare.context===context&&spare.source)confirmSound();};
      }
      spare.level.gain.value=.35;
      if(spare.context.state!=='running'){
        const resume=spare.context.resume();
        if(resume&&resume.catch)resume.catch(()=>{});
      }
    }catch(e){releaseSpare();}
  }
  async function trySpare(s){
    if(!s||s!==spare||s.source||s.decoding||!canPlay()||musicIsPlaying())return;
    s.decoding=true;
    const failed=()=>{if(s===spare)releaseSpare();};
    try{
      const uri=audio.getAttribute('src');
      const response=await fetch(uri,{cache:'force-cache'});
      if(!response.ok)throw Error('Music unavailable');
      const musicBytes=await response.arrayBuffer();
      if(s!==spare||!canPlay()||musicIsPlaying()){s.decoding=false;return;}
      const decoding=s.context.decodeAudioData(musicBytes,buffer=>{
        if(s!==spare||!canPlay()||musicIsPlaying())return;
        try{
          const node=s.context.createBufferSource();
          node.buffer=buffer;node.loop=true;node.connect(s.level);
          const position=(audio.currentTime||0)%buffer.duration;
          audio.autoplay=false;audio.muted=true;audio.pause();musicPlaying=false;
          s.source=node;node.start(0,position);
          confirmSound();
        }catch(e){failed();}
      },failed);
      if(decoding&&decoding.catch)decoding.catch(failed);
    }catch(e){failed();}
  }
  function manualPlayer(){
    manualTimer=0;
    if(!canPlay()||musicIsPlaying()||!audio.paused&&!audio.error)return;
    releaseSpare();
    audio.autoplay=false;audio.pause();audio.muted=false;
    if(audio.error)audio.load();
    audio.controls=true;audio.classList.add('manual-audio');updateSound();
  }
  function pauseSound(){
    hushFireworks();
    clearChecks();musicPlaying=false;audio.autoplay=false;audio.muted=true;audio.pause();
    if(spare&&spare.source){
      spare.level.gain.value=0;
      try{spare.context.suspend().catch(()=>{});}catch(e){}
    }else releaseSpare();
    updateSound();
  }
  function musicOn(gesture=false){
    if(!canPlay()||musicIsPlaying())return;
    if(gesture||spare&&spare.source)prepareSpare();
    const session=spare;
    if(gesture&&!manualTimer){
      manualTimer=setTimeout(manualPlayer,8200);
      if(session&&!session.source)backupTimer=setTimeout(()=>{if(audio.error||audio.paused)trySpare(session);},1700);
    }
    if(session&&session.source){confirmSound();return;}
    audio.muted=false;
    if(audio.error&&gesture)audio.load();
    try{
      const p=audio.play();
      if(p&&p.catch)p.catch(()=>{if(gesture)trySpare(session);});
    }catch(e){if(gesture)trySpare(session);}
    updateSound();
  }
  function unlockMusic(event){
    if(!event.isTrusted||!event.target.closest||audioButton.contains(event.target)||event.target.closest('#chapter-music,#language,.map-link'))return;
    if(!event.target.closest('#scratch,#cover,#reader,#music'))return;
    interacted=true;
    if(!canPlay())return;
    // Unlock both audio paths inside the scratch gesture on touch browsers.
    if(!prefs.matches&&(!spare||spare.context.state!=='running'))prepareSpare();
    if(musicIsPlaying()||event.target===audio)return;
    if(event.type==='touchstart'||(event.type==='pointerdown'&&event.pointerType!=='mouse')){
      if(audio.paused)musicOn(false);
      return;
    }
    musicOn(true);
  }
  for(const event of ['pointerdown','pointerup','touchstart','touchend','keydown','click']){
    document.addEventListener(event,unlockMusic,{capture:true,passive:true});
  }
  audioButton.addEventListener('click',()=>{
    interacted=true;
    if(musicIsPlaying()){musicWanted=false;pauseSound();}
    else{musicWanted=true;musicOn(true);}
  });
  audio.addEventListener('timeupdate',()=>{
    const moved=audio.currentTime!==lastPosition;lastPosition=audio.currentTime;
    if(moved&&nativeOn()&&canPlay()&&!musicPlaying){
      musicPlaying=true;confirmSound();
    }
  });
  audio.addEventListener('play',()=>{
    if(!canPlay()||spare&&spare.source){audio.pause();return;}
    lastPosition=audio.currentTime;
  });
  for(const event of ['pause','waiting','ended','emptied','error']){
    audio.addEventListener(event,()=>{
      musicPlaying=false;
      if(event==='error'&&manualTimer)trySpare(spare);
      updateSound();
    });
  }
  audio.addEventListener('volumechange',updateSound);
  window.addEventListener('pagehide',pauseSound);
  window.addEventListener('pageshow',()=>musicOn());
  function setLanguage(isGujarati){
    gu=isGujarati;root.lang=gu?'gu':'en';language.checked=gu;

    language.setAttribute('aria-label',gu?'ગુજરાતી ભાષા વાપરો':'Use Gujarati');
    art.setAttribute('aria-label',choose('ચાંદનીમાં કમળના સરોવર ઉપર મોર એક ડાળથી બીજી ડાળે ઊડે છે, વળે છે અને પાછો ફરે છે.','An Indian peacock flies between two branches above a moonlit lotus lake, turns on its perch and flies back.'));
    reader.querySelector('nav').setAttribute('aria-label',choose('કંકોત્રીના વિભાગો','Invitation sections'));
    document.title=choose('દત્ત–દિશા અને જાનવી–જય · લીંબાણી પરિવાર','Datt Weds Disha · Janvi Weds Jay | Limbani wedding invitation');
    seal.setLanguage(gu);updateSound();
    writer.changeLanguage();
    if(phase==='centered')announcement.textContent=announcement.dataset[root.lang];
  }
  language.addEventListener('change',()=>setLanguage(language.checked));
  language.addEventListener('keydown',event=>{
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();
    const useGujarati=event.key==='ArrowRight';
    if(language.checked!==useGujarati)setLanguage(useGujarati);
  });
  for(const label of byId('language').querySelectorAll('label[lang]')){
    label.addEventListener('click',event=>{
      if(label.lang===root.lang)event.preventDefault();
    });
  }
  function fitBuffer(surface,w,h,dpr){
    const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
    if(surface.width!==width)surface.width=width;if(surface.height!==height)surface.height=height;
  }
  function preparePainting(){
    if(plate)return;
    plate=document.createElement('canvas');plate.width=1000;plate.height=720;
    const p=plate.getContext('2d');p.drawImage(painting,0,0,1000,720);
    // Reposition the original painted moon clear of the guest controls, retaining its circular shape.
    const patch=document.createElement('canvas');patch.width=92;patch.height=92;
    const edge=patch.getContext('2d');edge.drawImage(plate,525,150,92,92,0,0,92,92);
    edge.globalCompositeOperation='destination-in';
    const fade=edge.createRadialGradient(46,46,32,46,46,46);
    fade.addColorStop(0,'#000');fade.addColorStop(1,'transparent');edge.fillStyle=fade;edge.fillRect(0,0,92,92);
    p.drawImage(patch,622,147);
    skyWash=document.createElement('canvas');skyWash.width=112;skyWash.height=20;
    const wash=skyWash.getContext('2d');wash.drawImage(plate,99,245,802,76,0,0,112,20);
    // Keep highlights from small stars out of the pigment used for extending the sky.
    try{const tone=wash.getImageData(0,0,112,20),rgba=tone.data;
    for(let i=0;i<rgba.length;i+=4){
      if(rgba[i]>30||rgba[i+1]>38){rgba[i]=17;rgba[i+1]=24;rgba[i+2]=48;}
    }
    wash.putImageData(tone,0,0);}
    catch(e){wash.fillStyle='#111932';wash.fillRect(0,0,112,20);}
  }
  function paintScenery(){
    if(failed||!layout||!background||!painting.naturalWidth)return;
    try{preparePainting();}catch(error){usePreviewFlight();return;}
    const {w,h,topSky,endSky,water}=layout;
    background.setTransform(scenery.width/w,0,0,scenery.height/h,0,0);
    function strip(a,b,y1,y2,reverse,x1=0,x2=1000){
      background.save();
      if(reverse){background.translate(0,y1+y2);background.scale(1,-1);}
      background.drawImage(plate,x1,a,x2-x1,b-a,x1*w/1000,y1,(x2-x1)*w/1000,y2-y1);
      background.restore();
    }
    strip(0,255,0,topSky,false);
    // Only the plain pillar shafts extend. The carved capitals appear once and the narrow floral trim tiles.
    strip(255,291,topSky,endSky,false);
    background.drawImage(skyWash,.070*w,topSky,.860*w,endSky-topSky);
    let repeats=Math.max(1,Math.round((endSky-topSky)/(140*Math.min(w/1000,h/850))));
    if(repeats%2===0)repeats++;
    for(let i=0;i<repeats;i++){
      const y1=topSky+(endSky-topSky)*i/repeats,y2=topSky+(endSky-topSky)*(i+1)/repeats;
      strip(255,385,y1,y2,i%2===1,0,35);strip(255,385,y1,y2,i%2===1,965,1000);
    }
    // Restore pinprick stars to the expanded night sky without stretching the specks in the pigment.
    let seed=419;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const starCount=Math.round(w*(endSky-topSky)/2350);
    for(let i=0;i<starCount;i++){
      const x=(.075+.85*random())*w,y=topSky+(endSky-topSky)*random(),r=.24+random()*.53;
      background.fillStyle='rgba(232,217,185,'+(.14+.32*random())+')';
      background.beginPath();background.arc(x,y,r,0,2*Math.PI);background.fill();
    }
    strip(291,540,endSky,water,false);strip(540,720,water,h,false);
    const mx=w*(w/h>1.25?.746:w/h<.9?.731:.774),my=h*(h<490?.218:(w/h<.9?.171:.178));
    const diameter=Math.min(46,Math.max(17,52*w/1000)),u=painting.naturalWidth/1000;
    const halo=background.createRadialGradient(mx,my,diameter*.43,mx,my,diameter*.88);
    halo.addColorStop(0,'rgba(239,208,143,.10)');halo.addColorStop(1,'rgba(239,208,143,0)');
    background.fillStyle=halo;background.fillRect(mx-diameter,my-diameter,2*diameter,2*diameter);
    background.save();background.beginPath();background.arc(mx,my,diameter/2,0,2*Math.PI);background.clip();
    // Sample the centre of the lunar disc so the circular moon contains no dark sky.
    background.drawImage(painting,641*u,169.5*u,48*u,48*u,mx-diameter/2,my-diameter/2,diameter,diameter);background.restore();
    art.classList.add('composed');
  }
  function birdTransform(anchor,mirrored,dx,dy){
    const g=layout,a=mirrored?-1:1,worldAnchor=dx+a*anchor;
    const moveX=worldAnchor*g.sx-a*anchor*g.bird;
    const px=canvas.width/g.w,py=canvas.height/g.bandHeight;
    context.setTransform(px*a*g.bird,0,0,py*g.bird,px*moveX,py*(g.perch+(dy-455)*g.bird-g.bandTop));
  }
  function clearBird(){
    context.setTransform(1,0,0,1,0,0);context.clearRect(0,0,canvas.width,canvas.height);
  }
  function drawRest(){
    if(!context||!layout||!still.naturalWidth)return;
    clearBird();birdTransform(237,false,0,0);context.drawImage(still,60,295,241,294);
    lastPose=null;art.classList.remove('live');
  }
  function resize(){
    if(failed||!context||!background||view!=='cover')return;
    const w=art.clientWidth,h=art.clientHeight;if(!w||!h)return;
    const dpr=Math.min(window.devicePixelRatio||1,2,1650/w);
    const sx=w/1000,bird=Math.min(sx*1.075,h*.00065);
    const perch=h-Math.min(h*.225,Math.max(h*.183,265*sx));
    const water=perch+85*bird,bandTop=Math.max(0,Math.floor(perch-493*bird)),bandHeight=h-bandTop;
    const topSky=Math.min(h*.224,255*Math.min(sx,h*.00102)),endSky=perch-164*bird;
    if(layout&&w===layout.w&&h===layout.h&&dpr===layout.dpr)return;
    layout={w,h,dpr,sx,bird,perch,topSky,endSky,water,bandTop,bandHeight};
    canvas.style.top=bandTop+'px';canvas.style.height=bandHeight+'px';
    fitBuffer(scenery,w,h,dpr);fitBuffer(canvas,w,bandHeight,dpr);
    paintScenery();
    const entry=lastPose&&images.get(lastPose.page);
    if(entry&&entry.ready)paint(lastPose,entry);else drawRest();
    redraw=true;
  }
  painting.addEventListener('load',()=>{if(view==='cover'){paintScenery();if(!lastPose)drawRest();wake();}});
  still.addEventListener('load',()=>{if(view==='cover'&&!lastPose)drawRest();});
  // Keep the cover moving even if a device cannot allocate its canvas or decode a sprite.
  function usePreviewFlight(){
    failed=true;
    sleep();
    releaseExcept(new Set());
    if(!art.classList.contains('composed'))art.classList.add('preview-flight');
    else drawRest();
  }
  function warm(page){
    if(images.has(page)||failed)return;
    const image=new Image(),entry={image,ready:false};images.set(page,entry);
    image.onload=()=>{
      const done=()=>{if(images.get(page)===entry){entry.ready=true;wake();}};
      if(image.decode)image.decode().then(done,done);else done();
    };
    image.onerror=()=>{if(images.get(page)===entry)usePreviewFlight();};
    image.decoding='async';
    image.fetchPriority='low';
    image.src='assets/flight/p'+page+'.webp';
  }
  function releaseExcept(wanted){
    for(const [page,entry] of images){if(!wanted.has(page)){
      entry.image.onload=null;
      entry.image.onerror=null;
      entry.image.removeAttribute('src');
      images.delete(page);
    }}
  }
  function prepare(time,pose){
    // A small moving window also warms the first frame after a landing, pivot, or wrap.
    const slot=Math.floor(time*8),key=slot+'/'+pose.page;
    if(key!==preparedKey){
      preparedKey=key;const wanted=new Set([pose.page]);
      for(let i=1;i<=6;i++)wanted.add(poseAt(time+i*.13).page);
      releaseExcept(wanted);
      for(const page of wanted)warm(page);
    }
    return images.get(pose.page);
  }
  function ripples(t){
    for(let i=0;i<21;i++){
      const x=120+(i*163)%752,y=537+(i*29)%97,z=(t*(.20+i%4*.032)+i*.319)%1;
      context.strokeStyle='rgba(229,205,152,'+Math.sin(Math.PI*z)**2*.27+')';
      context.lineWidth=.65+(i%3)*.22;context.beginPath();context.moveTo(x-8-12*z,y);
      context.quadraticCurveTo(x+1,y+1.65,x+10+13*z,y-.2);context.stroke();
    }
  }
  function paint(pose,entry){
    if(!layout)return;
    const p=pose.rect;
    clearBird();
    const g=layout,yScale=(g.h-g.water)/180,yOffset=g.water-540*yScale-g.bandTop;
    context.setTransform(canvas.width/1000,0,0,canvas.height/g.bandHeight*yScale,0,canvas.height/g.bandHeight*yOffset);
    ripples(elapsed);birdTransform(pose.anchor,pose.mirrored,pose.dx,pose.dy);
    context.drawImage(entry.image,p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7]);
    art.classList.add('live');lastPose=pose;lastKey=pose.key;lastWater=elapsed;redraw=false;
  }
  function active(){return painting.naturalWidth>0&&!saveData&&view==='cover'&&phase!=='centered'&&visibleScene&&!document.hidden&&!failed&&!prefs.matches;}
  function sleep(){if(raf)cancelAnimationFrame(raf);raf=0;lastTime=null;}
  function wake(){if(!raf&&active())raf=requestAnimationFrame(tick);}
  function tick(ts){
    raf=0;if(!active()){lastTime=null;return;}
    const dt=lastTime===null?0:Math.min(.10,Math.max(0,(ts-lastTime)/1000));lastTime=ts;
    const next=elapsed+dt,pose=poseAt(next),entry=prepare(next,pose);
    if(entry&&entry.ready){
      elapsed=next;
      if(redraw||lastKey!==pose.key||elapsed-lastWater>.11)paint(pose,entry);
      wake();
    }else{
      // Hold the last complete pose while a sheet decodes on slower devices.
      lastTime=null;
    }
  }
  function resetScene(){
    sleep();elapsed=0;lastKey='';lastWater=-1;redraw=true;preparedKey='';drawRest();
  }
  function instantScroll(target){
    const before=root.style.scrollBehavior;root.style.scrollBehavior='auto';
    if(target&&target!==reader&&target.id!=='letter')target.scrollIntoView({block:'start'});else window.scrollTo(0,0);
    root.style.scrollBehavior=before;
  }
  function record(hash){
    if(location.hash===hash||!['file:','https:','http:'].includes(location.protocol))return;
    try{history.pushState(null,'',hash);}catch(e){/* Some local document providers use opaque origins. */}
  }
  function clearDelay(){
    clearTimeout(timer);timer=0;afterDelay=null;remaining=0;
  }
  function resumeDelay(){
    if(document.hidden||timer||!afterDelay)return;
    due=performance.now()+remaining;
    timer=setTimeout(()=>{
      timer=0;if(document.hidden){remaining=Math.max(0,due-performance.now());return;}
      const action=afterDelay;afterDelay=null;remaining=0;if(action)action();
    },remaining);
  }
  function delay(ms,action){
    clearDelay();remaining=ms;afterDelay=action;resumeDelay();
  }
  function dismissReveal(){
    clearDelay();if(focusFrame)cancelAnimationFrame(focusFrame);focusFrame=0;
    overlay.hidden=true;cover.classList.remove('is-focused');root.classList.remove('revealing');
    cover.removeAttribute('data-reveal');announcement.textContent='';phase='sealed';
  }
  function centerDate(){
    if(view!=='cover'||phase!=='clearing')return;
    phase='centered';sleep();cover.dataset.reveal=phase;overlay.hidden=false;
    // Move from the opened seal to the visual centre, then hold a fully settled date for one second.
    const from=scratch.getBoundingClientRect(),area=overlay.getBoundingClientRect();
    spot.style.setProperty('--rise-x',(from.left+from.width/2-area.left-area.width/2)+'px');
    spot.style.setProperty('--rise-y',(from.top+from.height/2-area.top-area.height/2)+'px');
    spot.style.setProperty('--rise-scale',String(Math.max(.36,Math.min(.68,from.height/spot.offsetHeight))));
    spot.getBoundingClientRect();
    focusFrame=requestAnimationFrame(()=>{
      focusFrame=0;if(view!=='cover'||phase!=='centered')return;
      cover.classList.add('is-focused');root.classList.add('revealing');
      announcement.textContent=announcement.dataset[root.lang];
      delay(prefs.matches?0:280,()=>delay(1000,enterBook));
    });
  }
  function finishScratching(){
    if(view!=='cover'||phase!=='sealed')return;
    writer.preloadInk();phase='clearing';seal.stop();cover.dataset.reveal=phase;
    delay(prefs.matches?0:185,centerDate);
  }
  function releaseCoverBuffers(){
    releaseExcept(new Set());
    for(const surface of [scenery,canvas,plate,skyWash]){
      if(surface){surface.width=1;surface.height=1;}
    }
    plate=null;skyWash=null;layout=null;lastPose=null;preparedKey='';
    art.classList.remove('composed','live');
  }
  const chapterLinks=Array.from(reader.querySelectorAll('.nav-links a'));
  const chapters=chapterLinks.map(link=>byId(link.hash.slice(1)));
  let currentSection=-1,navFrame=0;
  function markChapter(){
    navFrame=0;
    if(reader.hidden)return;
    const focus=Math.min(innerHeight*.4,245);
    let selected=0;
    for(let i=1;i<chapters.length;i++){
      if(chapters[i]&&chapters[i].getBoundingClientRect().top<=focus)selected=i;
    }
    if(selected===currentSection)return;
    currentSection=selected;
    chapterLinks.forEach((item,i)=>{if(i===selected)item.setAttribute('aria-current','location');else item.removeAttribute('aria-current');});
  }
  function queueChapter(){if(!navFrame&&!reader.hidden)navFrame=requestAnimationFrame(markChapter);}
  window.addEventListener('scroll',queueChapter,{passive:true});
  window.addEventListener('resize',queueChapter,{passive:true});
  function showBook(fragment,focus,write=false){
    const wasCover=view==='cover';
    view='book';dismissReveal();sleep();
    if(wasCover){seal.stop();releaseCoverBuffers();}
    let writing=false;
    if(write){
      try{writing=writer.activate();}catch(error){writer.finish();}
    }
    cover.hidden=true;reader.hidden=false;root.classList.remove('on-cover');theme.content='#10182c';
    if(wasCover){if(!writing)reader.classList.add('read-in');if(focus){try{reader.focus({preventScroll:true});}catch(e){reader.focus();}}}
    const target=byId(fragment)||reader;requestAnimationFrame(()=>{if(view==='book'){if(!wasCover&&focus&&!prefs.matches){
      if(target===reader||target.id==='letter')window.scrollTo({top:0,behavior:'smooth'});
      else target.scrollIntoView({behavior:'smooth',block:'start'});
    }else instantScroll(target);
    writer.navigate(target);markChapter();}});
  }
  function enterBook(){record('#reader');showBook('reader',true,true);}
  for(const a of document.querySelectorAll('.book-nav .nav-links a')){
    a.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      if(view==='cover')return;
      const hash=a.getAttribute('href');record(hash);showBook(hash.slice(1),true);
    });
  }
  function showCover(reset){
    hushFireworks();
    const wasBook=view==='book';view='cover';writer.finish();reader.hidden=true;cover.hidden=false;
    root.classList.add('on-cover');theme.content='#10182c';reader.classList.remove('read-in');
    if(reset||wasBook){dismissReveal();seal.reset();resetScene();}
    seal.queueHint();
    if(wasBook){try{scratch.focus({preventScroll:true});}catch(e){scratch.focus();}}
    resize();instantScroll();wake();
  }
  for(const a of document.querySelectorAll('[data-cover]'))a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();
    if(view==='cover')return;
    record('#cover');showCover(true);
  });
  function route(){
    const hash=location.hash.slice(1);if(sections.has(hash))showBook(hash,false,view==='cover'&&hash==='reader');else showCover(view==='book');
  }
  window.addEventListener('hashchange',route);window.addEventListener('popstate',route);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      sleep();if(timer){clearTimeout(timer);timer=0;remaining=Math.max(0,due-performance.now());}
      pauseSound();
    }else{musicOn();resumeDelay();wake();}
  });
  function syncCoverHeight(){
    const viewport=window.visualViewport;
    if(viewport&&Math.abs(viewport.scale-1)>.02)return;
    const height=Math.round(viewport?viewport.height:window.innerHeight)+'px';
    if(root.style.getPropertyValue('--cover-height')!==height)root.style.setProperty('--cover-height',height);
  }
  function viewportResized(){syncCoverHeight();resize();redraw=true;wake();}
  window.addEventListener('resize',viewportResized,{passive:true});
  if(window.visualViewport)window.visualViewport.addEventListener('resize',syncCoverHeight,{passive:true});
  window.addEventListener('pageshow',()=>{
    if(view==='cover'){
      viewportResized();
      resumeDelay();
      if(phase==='sealed')seal.queueHint();
    }
  });
  if('ResizeObserver'in window){
    const sizeObserver=new ResizeObserver(()=>{if(view==='cover'){resize();wake();}});
    sizeObserver.observe(art);
  }
  if('IntersectionObserver'in window){
    const observer=new IntersectionObserver(entries=>{
      visibleScene=entries[0].isIntersecting;if(visibleScene)wake();else sleep();
    },{threshold:0});observer.observe(art);
  }
  function motionPreference(){
    root.classList.toggle('reduced-motion',prefs.matches);
    seal.queueHint();
    if(prefs.matches){writer.finish();resetScene();releaseExcept(new Set());}
    else{resize();wake();}
  }
  if(prefs.addEventListener)prefs.addEventListener('change',motionPreference);else if(prefs.addListener)prefs.addListener(motionPreference);
  const gapProbe=document.createElement('div');gapProbe.style.cssText='display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden;top:0';
  gapProbe.appendChild(document.createElement('i'));gapProbe.appendChild(document.createElement('i'));document.body.appendChild(gapProbe);
  if(gapProbe.scrollHeight!==1)root.classList.add('flex-fallback');gapProbe.remove();
  syncCoverHeight();
  if(!context||!background)usePreviewFlight();
  root.classList.toggle('reduced-motion',prefs.matches);
  const initialLang=new URLSearchParams(location.search).get('lang');
  setLanguage(initialLang==='en'?false:initialLang==='gu'?true:language.checked);

  if(!saveData){
    if('requestIdleCallback' in window)requestIdleCallback(writer.preloadInk,{timeout:1500});
    else setTimeout(writer.preloadInk,380);
  }
  if(['#programme','#dinner'].includes(location.hash))route();else showCover(false);
  root.classList.remove('no-js');
  audio.controls=false;
  guestExperience();
})();
