/* The two guesses stay on the same dial. First compare just the long hands,
   then show how both hands of the accurate clock travel together. */
(()=>{
 'use strict';
 const page=document.getElementById('verify'),again=document.getElementById('replay-clock');
 const faces=[...page.querySelectorAll('[data-dial]')];
 for(const face of faces){
   const [a,b]=face.dataset.dial.split(',').map(Number);
   const ring=Array.from({length:60},(_,k)=>'<path stroke="'+(k%5?'#aa9976':'#635036')+'" stroke-width="'+(k%5?1.1:2.8)+'" d="M0 -104V-'+(k%5?100:95)+'" transform="rotate('+6*k+')"/>').join('');
   const nums=Array.from({length:12},(_,i)=>{const phi=Math.PI*(i+1)/6;return '<text x="'+Math.sin(phi)*80+'" y="'+(-Math.cos(phi)*80+7)+'">'+(i+1)+'</text>'}).join('');
   face.innerHTML='<svg role="img" aria-label="'+(b===0?'3 点整，分针指 12，时针指 3':'指针钟面')+'" viewBox="-120 -120 240 240"><circle r="116" fill="#44321b" stroke="#d0ad64" stroke-width="2"/><circle r="109" fill="#fff5de"/>'+ring+
     '<g text-anchor="middle" font-size="21" font-weight="700" fill="#21201e">'+nums+'</g>'+
     '<path class="sweep" d="M0 -92A92 92 0 0 1 0 92" fill="none" stroke="#c75523" stroke-width="3" pathLength="1" stroke-dasharray="1"/>'+
     '<path class="dial-hint" d="M0 0H67A67 67 0 0 1 64.717 17.341Z" fill="#f0ac24" stroke="#de8213" stroke-width="1.5"/>'+
     '<path class="ghost-hand" d="M8 0H50" fill="none" stroke="#624715" stroke-width="2.2" stroke-dasharray="4 2"/>'+
     '<path class="short-hand" d="M0 9V-50" stroke="#201d18" stroke-width="8" stroke-linecap="round" transform="rotate('+a+')"/>'+
     '<path class="long-hand" d="M0 10V-67" stroke="#ad4323" stroke-width="4" stroke-linecap="round" transform="rotate('+b+')"/>'+
     '<circle r="6" fill="#463021" stroke="#c69b46" stroke-width="3"/></svg>'
 }
 const chosen=faces[2],hour=chosen.querySelector('.short-hand'),minute=chosen.querySelector('.long-hand');
 const fan=chosen.querySelector('.dial-hint'),arc=chosen.querySelector('.sweep');
 let frame=0;
 function draw(p){
   // Every hand pivots around the dial's SVG origin. The same fraction of
   // thirty minutes advances the minute hand 180° and the hour hand 15°.
   const a=p*Math.PI/12;
   minute.setAttribute('transform','rotate('+(p*180)+' 0 0)');
   hour.setAttribute('transform','rotate('+(90+p*15)+' 0 0)');
   arc.setAttribute('stroke-dashoffset',String(1-p));
   fan.setAttribute('d','M0 0H67A67 67 0 0 1 '+(Math.cos(a)*67)+' '+(Math.sin(a)*67)+'Z');
 }
 function stop(){
   cancelAnimationFrame(frame);frame=0;draw(1);
   delete page.dataset.solving;
   again.disabled=false
 }
 function play(){
   stop();
   again.hidden=!QLecture.motion();
   if(page.hidden||+page.dataset.current!==3||again.hidden||document.hidden)return;
   page.dataset.solving='';again.disabled=true;draw(0);
   const t=performance.now();
   const tick=now=>{
     const u=Math.min(1,Math.max(0,(now-t)/1180));
     if(u===1||document.hidden||page.hidden){stop();return}
     draw(u*u*(3-2*u));frame=requestAnimationFrame(tick)
   };
   frame=requestAnimationFrame(tick)
 }
 page.addEventListener('q:show',e=>{
   const k=e.detail.step;
   faces.slice(1).forEach((face,i)=>{
     const dial=face.firstElementChild;
     if(k===3)dial.dataset.check=i?'success':'failure';else delete dial.dataset.check
   });
   play()
 });
 page.addEventListener('q:leave',stop);
 again.onclick=play;
 document.addEventListener('qm:motion',()=>{stop();again.hidden=!QLecture.motion()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
})();
/* The sample screen can also be used directly. A contrast test is only
   acknowledged after returning to an unchanged revision of the draft. */
(()=>{
 'use strict';
 const get=id=>document.getElementById(id),panel=get('letter-tool'),art=panel.querySelector('.art');
 const layers=[...panel.querySelectorAll('[data-layer-choice]')],sizes=[...panel.querySelectorAll('.lt-presets button')];
 const range=get('lt-range'),smaller=get('lt-minus'),larger=get('lt-plus'),before=get('lt-before');
 const outcome=get('edit-result'),initial={title:64,stamp:16};
 let draft={...initial},selected='',original=false,compared=false;
 function draw(){
   const shown=original?initial:draft,stamp=selected==='stamp',n=shown[selected];
   panel.dataset.pickLayer=selected;panel.toggleAttribute('data-original',original);
   for(const k of ['title','stamp'])art.style.setProperty('--current-'+k,shown[k]);
   art.setAttribute('aria-label','江上归舟，左上题字字号 '+shown.title+'，右下印章字号 '+shown.stamp);
   get('lt-status').textContent=original?'原稿':'改稿';
   before.setAttribute('aria-pressed',String(original));before.textContent=original?'返回改稿':'对照原稿';
   for(const el of layers){
     el.setAttribute('aria-pressed',String(selected===el.dataset.layerChoice));el.disabled=original
   }
   range.min=stamp?8:16;range.max=stamp?32:80;range.value=n??64;
   get('lt-number').textContent=selected?n:'—';
   const locked=!selected||original;
   range.disabled=locked;smaller.disabled=locked||n<=+range.min;larger.disabled=locked||n>=+range.max;
   sizes.forEach((el,i)=>{
     el.disabled=locked;el.textContent=(stamp?[8,12,16]:[32,48,64])[i];el.setAttribute('aria-pressed',String(n===+el.textContent))
   })
 }
 function setSize(value){
   if(!selected||original)return;
   const next=Math.min(+range.max,Math.max(+range.min,value));
   if(draft[selected]!==next){draft[selected]=next;compared=false;outcome.textContent=''}
   draw()
 }
 layers.forEach(el=>el.onclick=()=>{selected=el.dataset.layerChoice;outcome.textContent='';draw()});
 smaller.onclick=()=>setSize(draft[selected]-1);larger.onclick=()=>setSize(draft[selected]+1);
 range.oninput=()=>setSize(+range.value);sizes.forEach(el=>el.onclick=()=>setSize(+el.textContent));
 before.onclick=()=>{original=!original;if(!original)compared=true;outcome.textContent='';draw()};
 get('lt-reset').onclick=()=>{draft={...initial};selected='';original=compared=false;outcome.textContent='';draw()};
 get('check-edit').onclick=()=>{
   outcome.textContent=original?'现在是原稿。先点「返回改稿」。':
     draft.stamp!==initial.stamp?'印章大小变了。把印章调回 16，再检查题字。':
     draft.title===64?'题字还没有改。先选题字，再从 64 里减去它的四分之一。':
     draft.title===32?'32 是原来的一半。想一想，这次要留下四份里的几份？':
     draft.title===16?'16 是要减去的那份。把它从 64 里减掉，还剩多少？':
     draft.title!==48?'把 64 均分成四份，只去掉一份。再调一调。':
     !compared?'字号改对了。点一次「对照原稿」，再切回来，看看船灯和印章。':
     '题字从 64 变成 48，印章仍是 16。请同伴再指一处没有变化的地方。'
 };
 draw()
})();
