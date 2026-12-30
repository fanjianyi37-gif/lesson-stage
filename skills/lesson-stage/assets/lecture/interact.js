/* Free exploration changes a local choice, never the teacher's main step. */
(() => {
 'use strict';
 const $=(q,r=document)=>r.querySelector(q),all=(q,r=document)=>[...r.querySelectorAll(q)];
 const quiet=()=>document.body.classList.contains('qm-static');
 const elements=all('#q-stage>.scene');
 // A single URL can be shared by a full still, a crop and a poster, without
 // serialising the same base64 image into every live style declaration.
 const sources=new Set([...all('[data-art-from]').map(n=>n.dataset.artFrom),...all('[data-project]').map(n=>n.dataset.project)]);
 for(const layer of all('[data-matrix-from]'))sources.add(layer.dataset.matrixFrom);
 for(const img of all('[data-observe] .qm-surface>img[id]'))sources.add(img.id);
 for(const id of sources){
   const img=document.getElementById(id);if(!img||img.srcset||img.parentElement?.tagName==='PICTURE')continue;
   const s=img.getAttribute('src')||'',mime=/^data:(image\/(?:png|webp|jpeg|avif));base64,/i.exec(s);
   if(!mime||s.length<65000)continue;
   try{
     const bytes=s.slice(mime[0].length);
     const data=Uint8Array.fromBase64?Uint8Array.fromBase64(bytes):Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
     const file=new Blob([data],{type:mime[1]});
     img.src=URL.createObjectURL(file);
     img[Symbol.for('qm-image')]=file
   }catch(_){ /* Keep the inlined image on older browsers. */ }
 }
 for(const paper of all('[data-art-from]')){
   const img=document.getElementById(paper.dataset.artFrom);
   if(!img)continue;
   const draw=()=>{if(img.naturalWidth)paper.style.backgroundImage='url('+JSON.stringify(img.currentSrc||img.src)+')'};
   if(img.complete)draw();else img.addEventListener('load',draw,{once:true})
 }
 for(const scene of elements){
   const ring=$('.qm-arc[data-explore]',scene);if(!ring)continue;
   const nodes=all(':scope>button[data-pick]',ring),box=$('.qm-caption',scene),inside=$('.qm-axis',ring);
   const panels=all('[data-choice]',scene),seq=$('[data-selection]',scene);
   const origin=+(ring.dataset.start||-90),step=360/nodes.length;
   let active=-1,pending=0,spin=origin,anchor=null,anim=null,pulse=null;
   const point=(r,a)=>[100+r*Math.cos(a*Math.PI/180),100+r*Math.sin(a*Math.PI/180)].map(x=>x.toFixed(3)).join(' ');
   const count=Math.max(8,nodes.length*2);
   const polygon=r=>Array.from({length:count},(_,i)=>point(r,origin+i*360/count)).join(' ');
   const marks=Array.from({length:count},(_,i)=>'<g transform="rotate('+(i*360/count+origin+90)+' 100 100)">'+[45,49,53].map((y,j)=>'<path stroke-width="1.45" d="M92 '+y+'h'+((j+i)%3===0?'6m4 0h6':'16')+'"/>').join('')+'</g>').join('');
   const dial=document.createElementNS('http://www.w3.org/2000/svg','svg');
   dial.setAttribute('class','qm-dial');dial.setAttribute('aria-hidden','true');dial.setAttribute('viewBox','0 0 200 200');
   dial.innerHTML='<g fill="none" stroke="currentColor" stroke-width=".36"><circle cx="100" cy="100" r="99"/><circle cx="100" cy="100" r="92"/><circle cx="100" cy="100" r="86"/><circle cx="100" cy="100" r="74"/><circle cx="100" cy="100" r="27"/><g class="qm-wheel">'+[33,60,66].map(r=>'<polygon points="'+polygon(r)+'"/>').join('')+marks+'</g>'+nodes.map((node,i)=>'<path stroke-dasharray="1 1.6" d="M'+point(22,origin+i*step)+'L'+point(85,origin+i*step)+'"/>').join('')+'</g>';
   const ray=document.createElement('span');
   ray.className='qm-ray';ray.setAttribute('aria-hidden','true');ray.innerHTML='<i></i>';
   // Rotate the SVG surface as one composited layer, not its internal geometry.
   const dialBack=dial.cloneNode(false),rotor=$('.qm-wheel',dial);
   rotor.removeAttribute('class');dialBack.classList.add('qm-wheel');dialBack.append(rotor);
   rotor.setAttribute('fill','none');rotor.setAttribute('stroke','currentColor');rotor.setAttribute('stroke-width','.36');
   ring.prepend(dial,dialBack,ray);
   const cancel=()=>{clearTimeout(pending);pending=0;anchor=null};
   const set=(n,effect=true)=>{
     cancel();
     if(n<0||!nodes[n]||active===n)return;
     const el=nodes[n],key=el.dataset.pick,an=origin+n*step;
     if(active<0)spin=an;
     else spin+=(((an-spin)%360+540)%360)-180;
     active=n;
     nodes.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===n))});
     for(const p of panels)p.hidden=p.dataset.choice!==key;
     if(seq)seq.textContent=String(n+1).padStart(2,'0')+' / '+String(nodes.length).padStart(2,'0');
     if(inside){
       const icon=$('svg,img',el);
       inside.replaceChildren();inside.setAttribute('aria-hidden','true');
       if(icon&&!icon.id&&!icon.querySelector('[id]')){
         const art=icon.cloneNode(true);art.style.color='var(--icon-ink)';
         inside.style.setProperty('--icon-ink',el.style.getPropertyValue('--icon-ink')||'currentColor');
         inside.append(art)
       }else inside.textContent=el.dataset.short||el.innerText.trim()
     }
     ray.style.transform='rotate('+spin+'deg)';
     const rad=an*Math.PI/180,s=Math.sin(rad),east=Math.cos(rad)>-.02;
     if(box){
       box.dataset.side=east?'right':'left';
       box.style.setProperty('--focus-y',Math.min(75,Math.max(east?23:51,50+35*s))+'%')
     }
     ring.dataset.selected=key;
     anim?.cancel();pulse?.cancel();
     if(effect&&ring.animate&&!quiet()&&!document.hidden){
       if(box){const content=panels.find(n=>n.dataset.choice===key);
         if(content)anim=content.animate([{opacity:.14,transform:'translateX('+(east?-12:12)+'px)'},{opacity:1,transform:'none'}],{duration:450,easing:'cubic-bezier(.18,.78,.17,1)'})}
       if(inside)pulse=inside.animate([{transform:'scale(.83)'},{transform:'scale(1.06)',offset:.7},{transform:'scale(1)'}],{duration:380,easing:'ease-out'})
     }
     if(effect)scene.dispatchEvent(new CustomEvent('qm:pick',{bubbles:true,detail:{key,index:n+1}}))
   };
   nodes.forEach((b,i)=>{
     const a=(origin+step*i)*Math.PI/180;
     b.style.setProperty('--px',(50+42*Math.cos(a))+'%');b.style.setProperty('--py',(50+42*Math.sin(a))+'%');
     b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))set(i)});
     b.addEventListener('click',e=>{
       set(i);
       if(e.detail===0){
         // A keyboard user can preview by Tab and enter the selected panel
         // without traversing (and selecting) each of its following siblings.
         const activePanel=panels.find(p=>p.dataset.choice===b.dataset.pick);
         activePanel?.querySelector('button:not([disabled]),a[href],[tabindex="0"]')?.focus({preventScroll:true})
       }
     });
     b.addEventListener('pointermove',e=>{
       if(e.buttons||e.pointerType!=='mouse'||i===active||scene.hidden||document.querySelector('dialog[open]')){cancel();return}
       if(anchor?.i===i&&Math.hypot(anchor.x-e.clientX,anchor.y-e.clientY)<4)return;
       cancel();anchor={x:e.clientX,y:e.clientY,i};
       // Let a pointer travelling towards the action link cross another node.
       pending=setTimeout(()=>{if(!scene.hidden&&!document.hidden&&!document.querySelector('dialog[open]')&&b.matches(':hover'))set(i)},90)
     });
     b.addEventListener('pointerleave',cancel);b.addEventListener('pointercancel',cancel);
   });
   for(const key of ['pointerdown','keydown','visibilitychange'])document.addEventListener(key,cancel,true);
   window.addEventListener('blur',cancel);
   scene.addEventListener('q:leave',()=>{cancel();anim?.cancel();pulse?.cancel()});
   document.addEventListener('qm:motion',()=>{cancel();anim?.cancel();pulse?.cancel()});
   set(Math.max(0,nodes.findIndex(b=>b.dataset.pick===ring.dataset.explore)),false)
 }
 // A contextual marginal note. The arrow is decoration, never the hit target.
 for(const note of all('[data-caution]')){
   const arrow=document.createElementNS('http://www.w3.org/2000/svg','svg');
   arrow.setAttribute('viewBox','0 0 47 34');arrow.setAttribute('aria-hidden','true');
   arrow.innerHTML='<path fill="none" pathLength="1" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" d="M3 4Q9 27 41 26M32 18L42 26L32 30"/>';
   note.prepend(arrow)
 }
 // Three sparse layers share CSS transforms. The resting cover has no JS frame loop.
 for(const wrap of all('[data-air]')){
   const scene=wrap.closest('.scene');if(!scene)continue;
   let seed=157;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
   const air=document.createElement('div');air.className='qm-air';air.setAttribute('aria-hidden','true');
   for(let j=0;j<3;j++){
     const veil=document.createElement('span'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
     svg.setAttribute('viewBox','0 0 1500 950');svg.setAttribute('preserveAspectRatio','xMidYMid slice');
     svg.innerHTML=Array.from({length:34-j*6},()=>'<circle cx="'+(r()*1500).toFixed(1)+'" cy="'+(r()*950).toFixed(1)+'" r="'+(.44+r()*(j*.7+1.2)).toFixed(1)+'" fill="'+(r()<.18?'#ffce78':'#fff6df')+'" opacity="'+(.14+r()*.47).toFixed(2)+'"/>').join('');
     veil.append(svg);air.append(veil)
   }
   wrap.append(air);
   let move=0,x=0,y=0;
   wrap.addEventListener('pointermove',e=>{
     if(quiet()||e.pointerType!=='mouse'||scene.hidden)return;
     x=14*(.5-e.clientX/innerWidth);y=12*(.5-e.clientY/innerHeight);
     if(!move)move=requestAnimationFrame(()=>{move=0;air.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)'})
   },{passive:true});
   scene.addEventListener('q:leave',()=>{cancelAnimationFrame(move);move=0;air.style.transform=''})
 }
 // Optional track for a timed demonstration. The view arrives after the move.
 for(const orbit of all('[data-sequence].qm-orbit')){
   const scene=orbit.closest('.scene'),plates=all('[data-take]',scene),note=$('[data-status]',scene);
   // Use the orbit's landing event, never an independent stopwatch. A key,
   // repeated click, interrupted return or delayed render must tell the same story.
   const holder=$('[data-glide-views]',scene),samples=[];
   let strip=null,active=null;
   if(holder){
     const angles=(orbit.dataset.angles||'180 90 0').trim().split(/[,\s]+/).map(Number);
     strip=document.createElement('div');strip.className='qm-glide-views';strip.hidden=true;
     strip.setAttribute('aria-hidden','true');
     for(const p of plates){
       const take=+p.dataset.take,source=$('img',p);
       if(!source)continue;
       const d=angles[Math.min(take,angles.length)-1];
       if(samples.some(v=>v.d===d))continue;
       const row=document.createElement('div'),img=document.createElement('img'),mark=document.createElement('span');
       img.src=source.currentSrc||source.src;img.alt='';img.decoding='async';
       mark.textContent=p.dataset.tag||(p.dataset.caption||'').split(/[｜|]/)[0].trim()||String(take);
       row.append(img,mark);samples.push({d,row});strip.append(row)
     }
     holder.append(strip)
   }
   const track=d=>{
     let best=null,diff=18;
     for(const item of samples){
       const x=Math.abs((((d-item.d)%360)+540)%360-180);
       if(x<=diff){best=item;diff=x}
     }
     if(best===active)return;
     active?.row.removeAttribute('data-near');active=best;
     active?.row.setAttribute('data-near','')
   };
   function sync(k,direct){
     const waiting=!direct&&!quiet()&&orbit.hasAttribute('data-travelling');
     if(waiting){
       delete scene.dataset.returning;
       scene.dataset.travel='true';if(note)note.textContent=orbit.dataset.sequence;
       for(const p of plates)p.inert=true;
       return
     }
     delete scene.dataset.travel;delete scene.dataset.returning;
     const current=plates.find(b=>+b.dataset.take===k);
     for(const p of plates){p.hidden=p!==current;p.inert=p!==current}
     if(note)note.textContent=current?.dataset.caption||note.dataset.status
   }
   orbit.addEventListener('qm:return',()=>{
     scene.dataset.returning='';scene.dataset.travel='true';
     if(note)note.textContent='回到刚才的机位…';
     for(const p of plates)p.inert=true
   });
   orbit.addEventListener('qm:land',e=>{
     if(!scene.hidden&&+scene.dataset.current===e.detail.step)sync(e.detail.step,true)
   });
   orbit.addEventListener('qm:bearing',e=>track(e.detail));
   orbit.addEventListener('qm:glide',e=>{
     for(const p of plates)p.inert=p.hidden||e.detail;
     if(!strip||!samples.length)return;
     strip.hidden=!e.detail;holder.toggleAttribute('data-touring',e.detail);
     if(e.detail){
       track(+orbit.dataset.angle);
       if(note)note.textContent=holder.dataset.glideViews||'留意经过每个机位时亮起的取景。'
     }else sync(+scene.dataset.current,true)
   });
   scene.addEventListener('q:show',e=>sync(e.detail.step,e.detail.entering));
   scene.addEventListener('q:leave',()=>{delete scene.dataset.travel;delete scene.dataset.returning});
   document.addEventListener('qm:motion',()=>{if(!scene.hidden)sync(+scene.dataset.current,true)})
 }
 // Keep the most recent local guess. The teacher can still reveal or revisit it.
 for(const group of all('[data-prediction]')){
   const picks=all('button[data-answer]',group),scene=group.closest('.scene');
   const reset=()=>picks.forEach(p=>p.setAttribute('aria-pressed','false'));
   reset();
   for(const item of picks)item.addEventListener('click',()=>{
     if(item.disabled)return;
     const was=item.getAttribute('aria-pressed')==='true';reset();
     item.setAttribute('aria-pressed',String(!was))
   });
   scene.addEventListener('q:show',e=>{
     const closed=e.detail.step>=Number(group.dataset.prediction||2);
     if(e.detail.step===1&&e.detail.entering)reset();
     picks.forEach(p=>{p.disabled=closed})
   });
 }
})();
