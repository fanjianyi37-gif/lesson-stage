/* Link actions to the object being explained. Hosts may also use q:show for custom effects. */
(() => {
 'use strict';
 const all=(q,r=document)=>[...r.querySelectorAll(q)],by=id=>document.getElementById(id);
 const motion=()=>!document.body.classList.contains('qm-static'),running=new Map(),models=new Map(),bound=new WeakMap();
 const scenes=all('#q-stage>.scene'),current=r=>Number(r.dataset.current||1);
 const at=(xs,n)=>xs[Math.max(0,Math.min(xs.length-1,n-1))],words=s=>(s||'').split(/[,\s]+/).filter(Boolean);
 const hidden=el=>!el.getClientRects().length||el.closest('[hidden]');
 const mk=(tag,c='',text='')=>{const el=document.createElement(tag);el.className=c;el.textContent=text;return el};
 function stop(el,settle=true){
   const fn=running.get(el);if(fn){running.delete(el);if(settle)fn();else fn.cancel()}
 }
 function tween(el,ms,tick,finish=()=>{}){
   stop(el);
   if(!motion()||document.hidden||hidden(el)){tick(1);finish();return}
   let frame=0,start=null;
   const end=()=>{cancelAnimationFrame(frame);tick(1);finish();running.delete(el)};
   end.cancel=()=>cancelAnimationFrame(frame);running.set(el,end);
   function step(t){
     if(start===null)start=t;
     const f=(t-start)/ms;
     if(f>=1||!motion()||document.hidden||hidden(el)){end();return}
     tick(f);frame=requestAnimationFrame(step)
   }
   frame=requestAnimationFrame(step);
 }
 for(const img of all('img[data-still]')){
   const [kind,view]=img.dataset.still.split('/');img.src=window.QObjectStills[kind][view];
 }
 for(const el of all('[data-pin]')){
   const [x,y,w,h]=words(el.dataset.pin).map(Number);
   Object.assign(el.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
   el.setAttribute('aria-hidden','true');
 }
 for(const arc of all('.qm-arc:not([data-explore])')){
   const nodes=all(':scope>button',arc);
   const line=mk('i','qm-ray');line.setAttribute('aria-hidden','true');arc.append(line);
   const cx=Number(arc.dataset.start||-90),itemDeg=360/nodes.length;
   nodes.forEach((b,i)=>{
     const a=(cx+i*itemDeg)*Math.PI/180;
     b.style.setProperty('--px',(50+42*Math.cos(a))+'%');b.style.setProperty('--py',(50+42*Math.sin(a))+'%')
   });
   // Hover must come from actual mouse movement. Switching steps, restoring a
   // bookmarked state, or touching the screen must not select a stray node.
   if(arc.hasAttribute('data-hover')){
     const page=arc.closest('.scene');
     let pending=0,origin=null;
     const cancel=()=>{clearTimeout(pending);pending=0;origin=null};
     // Wait until the mouse settles on a node. Moving towards the detail
     // link may cross other nodes and must not replace that link.
     for(const b of nodes){
       b.addEventListener('pointermove',e=>{
         if(e.pointerType!=='mouse'||e.buttons||b.hasAttribute('aria-current')||
            b.disabled||document.querySelector('dialog[open]')){cancel();return}
         if(origin?.button===b&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<3)return;
         cancel();
         const [id,s]=String(b.dataset.go||'').split('/');
         if(page.id!==id)return;
         origin={x:e.clientX,y:e.clientY,button:b};
         pending=setTimeout(()=>{
           cancel();
           if(!hidden(b)&&b.matches(':hover')&&!document.hidden&&!document.querySelector('dialog[open]')&&!b.disabled)
             LessonStage.goto(id,Number(s||1))
         },165)
       });
       b.addEventListener('pointerleave',cancel);
       b.addEventListener('pointercancel',cancel)
     }
     for(const name of ['keydown','pointerdown','click','visibilitychange'])document.addEventListener(name,cancel,true);
     for(const name of ['q:leave','q:show'])page.addEventListener(name,cancel);
     window.addEventListener('blur',cancel)
   }
   const hub=arc.querySelector(':scope>.qm-axis');
   if(arc.hasAttribute('data-spokes')){
     const dial=document.createElementNS('http://www.w3.org/2000/svg','svg');
     dial.setAttribute('class','qm-dial');dial.setAttribute('viewBox','0 0 200 200');dial.setAttribute('aria-hidden','true');
     const n=Math.max(nodes.length*2,6),offset=cx*Math.PI/180;
     const loop=r=>Array.from({length:n},(_,i)=>[100+r*Math.cos(2*i*Math.PI/n+offset),100+r*Math.sin(2*i*Math.PI/n+offset)].join(',')).join(' ');
     dial.innerHTML='<g fill="none" stroke="#b39a66" stroke-width=".44">'+[35,55].map(r=>'<polygon points="'+loop(r)+'"/>').join('')+
       nodes.map((b,i)=>'<path d="M100 100H184" transform="rotate('+(cx+i*itemDeg)+' 100 100)"/>').join('')+
       Array.from({length:n},(_,i)=>'<path d="M92 57H108M95 61H105" stroke-width="1.45" transform="rotate('+(i*360/n+90+cx)+' 100 100)"/>').join('')+'</g>';
     arc.prepend(dial)
   }
   let old=cx;
   bound.set(arc,()=>{
     const i=nodes.findIndex(b=>b.hasAttribute('aria-current'));
     line.hidden=i<0;if(i<0)return;
     if(hub&&arc.hasAttribute('data-echo')){
       hub.setAttribute('aria-hidden','true');
       hub.textContent=nodes[i].dataset.short||nodes[i].innerText.trim();
       const svg=nodes[i].querySelector('svg:not([id])');
       if(svg&&!svg.querySelector('[id]')){
         const c=svg.cloneNode(true);c.style.color=getComputedStyle(svg).color;hub.prepend(c)
       }
     }
     const deg=cx+i*itemDeg;old=old+(((deg-old)%360+540)%360)-180;
     line.style.transform='rotate('+old+'deg)'
   })
 }
 // An overview, with a travelling light that indicates order without advancing the page.
 for(const road of all('.qm-road[data-flow]')){
   road.style.setProperty('--qm-stations',String(Math.max(1,road.children.length)))
 }
 for(const el of all('.qm-counter [data-clock]')){
   const bar=mk('i','qm-stick'),time=el.querySelector('time');bar.setAttribute('aria-hidden','true');el.append(bar);
   const flame=mk('span','qm-wisp');bar.append(mk('span','qm-wood'),flame);
   flame.innerHTML='<svg viewBox="0 0 32 85" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M16 84C32 68 2 49 15 32T14 4"/></svg><svg viewBox="0 0 32 85" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M16 83C2 63 29 48 21 31T9 9"/></svg>';
   const change=()=>{
     const t=time.textContent.split(':').map(Number),n=t.length===2?(t[0]*60+t[1]):0;
     el.style.setProperty('--remain',n/+el.dataset.clock);
     el.classList.toggle('qm-counting',el.querySelector('button').textContent==='暂停');
     el.classList.toggle('qm-time-up',n===0)
   };
   new MutationObserver(change).observe(time,{childList:true,characterData:true});change();
 }
 // Measure the projected outer corner, so each label follows its own sheet.
 function labelLayers(deck,layers){
   const named=layers.filter(l=>l.dataset.leader);if(!named.length)return ()=>{};
   const box=mk('div','qm-leaders');box.setAttribute('aria-hidden','true');
   const plane=deck.parentElement;
   if(getComputedStyle(plane).position==='static')plane.style.position='relative';
   plane.append(box);
   const tags=named.map(layer=>{
     const anchor=mk('span','qm-tip'),legend=mk('span','qm-legend',layer.dataset.leader);
     layer.append(anchor);box.append(legend);return {layer,anchor,legend}
   });
   let frame=0,until=0;
   function place(){
     frame=0;
     if(!deck.classList.contains('separated')||hidden(deck)){box.hidden=true;return}
     box.hidden=false;
     const bounds=box.getBoundingClientRect(),sx=bounds.width/box.offsetWidth,sy=bounds.height/box.offsetHeight;
     if(!sx||!sy)return;
     const prev=[],batch=[];
     for(const {layer,anchor,legend} of tags){
       const pt=anchor.getBoundingClientRect(),x=(pt.right-bounds.left)/sx,y=(pt.bottom-bounds.top)/sy;
       const h=legend.offsetHeight;
       const fit=x+legend.offsetWidth+6<=box.clientWidth&&y>h*.5&&y+h*.5<box.clientHeight&&prev.every(p=>Math.abs(p-y)>h);
       if(fit)prev.push(y);
       batch.push({legend,fit,x,y,layer})
     }
     for(const {legend,fit,x,y,layer} of batch){
       legend.style.visibility=fit?'visible':'hidden';
       legend.style.transform='translate3d('+x.toFixed(2)+'px,calc('+y.toFixed(2)+'px - 50%),0)';
       legend.classList.toggle('is-hot',layer.classList.contains('current-layer'))
     }
     if(performance.now()<until)frame=requestAnimationFrame(place);
   }
   const paint=()=>{
     if(frame)cancelAnimationFrame(frame);frame=0;
     until=performance.now()+(motion()?940:0);
     if(!deck.classList.contains('separated')){box.hidden=true;return}
     place()
   };
   deck.closest('.scene').addEventListener('q:leave',()=>{cancelAnimationFrame(frame);box.hidden=true});
   if(window.ResizeObserver)new ResizeObserver(paint).observe(deck);
   window.addEventListener('resize',paint);
   document.fonts?.ready.then(paint);
   return paint
 }
 for(const node of all('.qm-deck')){
   const layers=[...node.children],drawLabels=labelLayers(node,layers);
   layers.forEach((l,i)=>{l.style.setProperty('--layer',(layers.length-1)/2-i);l.style.zIndex=String(i+1)});
   bound.set(node,k=>{
     const focus=+at(words(node.dataset.layers),k);
     node.classList.toggle('separated',k>=+(node.dataset.openAt||2)&&(!node.dataset.closeAt||k<+node.dataset.closeAt));
     layers.forEach((l,i)=>{
       l.classList.toggle('quiet-layer',focus>0&&i+1!==focus);
       l.classList.toggle('current-layer',focus===i+1)
     });
     drawLabels()
   })
 }
 const easing=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
 for(const orbit of all('.qm-orbit')){
   const svg=mk('div','qm-rail-svg'),cam=mk('div','qm-camera');
   let ties='';
   for(let i=0;i<80;i++){
     const a=i*Math.PI/40,c=Math.cos(a),s=Math.sin(a);
     ties+='<path d="M'+(320+264*c).toFixed(1)+' '+(218+96*s).toFixed(1)+'L'+(320+293*c).toFixed(1)+' '+(218+108*s).toFixed(1)+'"/>'
   }
   svg.innerHTML='<svg viewBox="0 0 640 388" fill="none" stroke="currentColor"><ellipse cx="320" cy="218" rx="272" ry="99" opacity=".92" stroke-width="1.2"/><ellipse cx="320" cy="218" rx="286" ry="104" opacity=".7"/><g opacity=".52" stroke-width="2.5">'+ties+'</g></svg>';
   cam.innerHTML='<svg viewBox="0 0 84 68" stroke-width="1.7" stroke="#f7e6ae" stroke-linejoin="round"><path d="M49 33 73 21V57L49 45Z" fill="#6e5931"/><rect x="8" y="24" width="47" height="32" rx="5" fill="#302b22"/><rect x="14" y="30" width="34" height="20" rx="3" stroke="#ae9150" fill="#141311"/><path d="M29 57V65M14 65H45"/><g fill="#393125"><circle cx="17" cy="16" r="13"/><circle cx="44" cy="16" r="13"/></g><circle cx="17" cy="16" r="7" fill="#141411"/><circle cx="44" cy="16" r="7" fill="#141411"/><circle cx="23" cy="40" r="4" stroke="none" fill="#ffc200"/></svg>';
   const side=cam.firstElementChild,back=mk('span','qm-view-back'),sight=mk('span','qm-sight');
   back.innerHTML='<svg viewBox="0 0 84 68" fill="#241e17" stroke="#f8e5b5" stroke-width="1.7"><rect x="30" y="3" width="6" height="28" rx="3"/><rect x="48" y="3" width="6" height="28" rx="3"/><rect x="21" y="24" width="42" height="32" rx="4"/><rect x="27" y="31" width="30" height="18" rx="3" fill="#080806"/><circle cx="47" cy="40" r="2.7" fill="#ffb414" stroke="none"/><path d="M42 56V64M28 64H56"/></svg>';
   cam.prepend(sight);cam.append(back);
   for(const el of [svg,cam]){el.setAttribute('aria-hidden','true');orbit.append(el)}
   const values=words(orbit.dataset.angles||'180 90 0').map(Number);
   let last=values[0],restore=()=>{};
   const position=d=>{
     const a=d*Math.PI/180,near=Math.sin(a);
     const dx=(43.55/12*100)*Math.cos(a);
     // The camera SVG occupies 12% of a 640/388 orbit. No layout reads per frame.
     cam.style.transform='translate3d(calc(-50% + '+dx.toFixed(3)+'%),calc(-50% + '+(102*84/(640*.12*68)*100*near).toFixed(3)+'%),0) scale(' + (.82+.19*near).toFixed(4)+')';
     cam.style.left='50%';cam.style.top=(218/3.88)+'%';
     // At the bottom of the track the operator sees the camera's back.
     // Fade between orthogonal silhouettes and keep the sight aimed at the object.
     const lateral=Math.cos(a),blend=Math.min(1,Math.abs(lateral)*2.35);
     side.style.opacity=blend.toFixed(3);
     side.style.transform='scaleX('+(-Math.sign(lateral)*(.52+.48*Math.abs(lateral))).toFixed(4)+')';
     back.style.opacity=(1-blend).toFixed(3);
     const aim=Math.atan2(-102*near,-278.72*lateral);
     sight.style.transform='translateY(-50%) rotate('+aim.toFixed(4)+'rad) scaleX('+(Math.hypot(278.72*lateral,102*near)/278.72).toFixed(4)+')';
     cam.style.zIndex=near<-.02?'0':'3';
     const bearing=String(Math.round(d));
     if(orbit.dataset.angle!==bearing){
       orbit.dataset.angle=bearing;
       if(orbit.dataset.gliding)orbit.dispatchEvent(new CustomEvent('qm:bearing',{detail:d}))
     }
     last=d;
   };
   bound.set(orbit,(k,entering)=>{
     const d=at(values,k);
     const gliding=orbit.hasAttribute('data-gliding');
     if(!entering&&motion()&&orbit.dataset.travelling&&orbit.dataset.toAngle===String(d)&&orbit.dataset.toStep===String(k))return;
     orbit.dataset.toAngle=String(d);orbit.dataset.toStep=String(k);
     stop(orbit,false);delete orbit.dataset.travelling;
     if(gliding)restore();
     const origin=last;
     if(entering||!motion()||hidden(orbit)||Math.abs(origin-d)<.1){position(d);return}
     orbit.dataset.travelling='true';
     const offset=((d-origin)%360+540)%360-180;
     if(Math.abs(offset)<.1){position(d);delete orbit.dataset.travelling;return}
     const duration=Math.max(145,Math.min(800,712*Math.abs(offset)/90));
     tween(orbit,duration,t=>position(origin+offset*easing(t)),()=>{
       position(d);
       delete orbit.dataset.travelling;
       orbit.dispatchEvent(new CustomEvent('qm:land',{detail:{step:k}}))
     })
   });
   for(const btn of all('[data-glide]').filter(b=>b.dataset.glide===orbit.id)){
     btn.onclick=()=>{
       if(orbit.dataset.gliding){
         const page=orbit.closest('.scene');bound.get(orbit)(current(page),false);
         if(orbit.dataset.travelling)orbit.dispatchEvent(new CustomEvent('qm:return'));
         return
       }
       if(orbit.dataset.travelling||!motion())return;
       const d=at(values,current(orbit.closest('.scene'))),label=btn.textContent;
       orbit.dataset.gliding='true';orbit.dispatchEvent(new CustomEvent('qm:glide',{detail:true}));
       btn.textContent='回到机位';btn.setAttribute('aria-pressed','true');
       restore=()=>{
         delete orbit.dataset.gliding;orbit.dispatchEvent(new CustomEvent('qm:glide',{detail:false}));
         btn.textContent=label;btn.setAttribute('aria-pressed','false')
       };
       tween(orbit,9000,t=>position(d-360*t),()=>{position(d);restore()})
     }
   }
 }
 // A particle field condenses into a short piece of type, then yields to real selectable text.
 function gather(node){
   stop(node);if(!motion()||hidden(node))return;
   const ink=node.querySelector(':scope>.qm-ink')||node.querySelector(':scope>span');
   if(!ink||ink.children.length||!ink.textContent.trim())return;
   const st=getComputedStyle(ink),box=node.getBoundingClientRect(),glyph=ink.getBoundingClientRect();
   const w=node.clientWidth,h=node.clientHeight;if(w<10||h<10||!box.width)return;
   const cv=mk('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true});
   cv.width=w;cv.height=h;cv.setAttribute('aria-hidden','true');
   ctx.fillStyle=st.color;ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font=st.fontWeight+' '+st.fontSize+' '+st.fontFamily;
   const x=(glyph.left+glyph.width/2-box.left)*w/box.width, y=(glyph.top+glyph.height/2-box.top)*h/box.height;
   ctx.fillText(ink.textContent,x,y+parseFloat(st.fontSize)*.045,w);
   const a=ctx.getImageData(0,0,w,h).data,pts=[],gap=Math.max(2,Math.round(Math.sqrt(w*h/12000)));
   for(let y=0;y<h;y+=gap)for(let x=0;x<w;x+=gap){
     if(a[4*(y*w+x)+3]>96){
       const r=(Math.sin(x*28.1+y*31.6)+1)*.5;
       pts.push([x,y,Math.sin(x*7+y*3)*w*.76,Math.cos(y*9-x*1.8)*h*.95,r])
     }
   }
   if(!pts.length)return;
   ctx.clearRect(0,0,w,h);node.append(cv);ink.style.opacity='0';
   tween(node,1540,t=>{
     ctx.clearRect(0,0,w,h);const fade=Math.min(1,Math.max(0,(t-.72)*3.58));ink.style.opacity=String(fade);
     for(const [x,y,dx,dy,r] of pts){
       const p=1-easing(Math.min(1,Math.max(0,(t-r*.2)/.56)));
       ctx.globalAlpha=(1-fade)*(.62+r*.38);const side=gap*(1-.45*p);
       ctx.fillRect(x+p*dx,y+p*dy,side,side)
     }
   },()=>{ink.style.removeProperty('opacity');cv.remove()})
 }
 for(const b of all('[data-replay]'))b.onclick=()=>gather(by(b.dataset.replay));
 function showModel(el,k,entering){
   const which=at(words(el.dataset.views||'hero'),k);
   let instance=models.get(el);
   if(hidden(el)){instance?.pause();return}
   if(!instance){instance=window.QObject.mount(el,el.dataset.model);models.set(el,instance)}
   instance.resume();if(entering||el.dataset.view!==which||!motion())instance.set(which,motion());
   for(const b of all('[data-reset-model]').filter(b=>b.dataset.resetModel===el.id)){
     b.onclick=()=>{instance.set(which,motion())};
     b.hidden=el.dataset.mode==='stills'
   }
 }
 // Real clipboard on user gesture, selectable fallback in a keyboard-safe dialog.
 const gate=mk('dialog','qm-gate'),head=mk('div','q-dh'),cap=mk('strong','','查看材料'),close=mk('button','','关闭'),win=mk('div','qm-window');
 head.append(cap,close);gate.append(head,win);document.body.append(gate);
 gate.setAttribute('aria-label','查看课堂材料');close.onclick=()=>gate.close();
 gate.addEventListener('close',()=>win.replaceChildren());
 const open=(name,node)=>{
   if(gate.open)gate.close();
   cap.textContent=name;win.replaceChildren(node);LessonStage.pause();gate.showModal();win.scrollTop=0
 };
 gate.addEventListener('click',e=>{if(e.target===gate)gate.close()});
 function readText(el){
   if(!el.querySelector('button'))return el.innerText.trim();
   const copy=el.cloneNode(true);copy.querySelectorAll('button,[hidden]').forEach(n=>n.remove());
   for(const br of copy.querySelectorAll('br'))br.replaceWith(document.createTextNode('\n'));
   for(const part of copy.querySelectorAll('p,div,li'))part.append(document.createTextNode('\n'));
   return copy.textContent.trim()
 }
 for(const b of all('[data-read]')){
   const label=b.textContent;let tid;
   b.onclick=async()=>{
     const el=by(b.dataset.read),text=readText(el);if(!text)return;
     try{
       await navigator.clipboard.writeText(text);
       b.textContent='已抄录';clearTimeout(tid);tid=setTimeout(()=>b.textContent=label,1900)
     }catch{
       if(hidden(b))return;
       const pre=mk('pre','',text);open('请手动复制选中文字',pre);
       const range=document.createRange();range.selectNodeContents(pre);getSelection().removeAllRanges();getSelection().addRange(range)
     }
   }
 }
 for(const b of all('[data-glass]')){
   b.onclick=()=>{
     const src=by(b.dataset.glass);
     if(src.tagName==='IMG'){
       const img=mk('img');img.src=src.currentSrc||src.src;img.alt=src.alt;open(b.dataset.caption||'看大图',img)
     }else open(b.dataset.caption||'查看全文',mk('pre','',readText(src)))
   }
 }
 for(const b of all('[data-blind]')){
   const el=by(b.dataset.blind),name=b.textContent;
   const set=v=>{el.hidden=!v;b.setAttribute('aria-expanded',String(v));b.textContent=v?(b.dataset.hide||'收起'):name};
   b.setAttribute('aria-controls',el.id);b.onclick=()=>set(el.hidden);
   b.closest('.scene').addEventListener('q:show',e=>{if(e.detail.entering||e.detail.step!==e.detail.lastStep)set(false)});
   set(false)
 }
 function apply(page,step,entering){
   for(const el of all('.qm-arc,.qm-deck,.qm-orbit',page))bound.get(el)?.(step,entering);
   for(const nodes of all('.qm-road',page)){
     const btns=all(':scope>button',nodes),ix=btns.findIndex(b=>b.hasAttribute('aria-current'));
     btns.forEach((b,i)=>b.classList.toggle('passed',i<ix))
   }
   for(const n of all('.qm-track>button small',page))n.setAttribute('aria-hidden',String(!n.closest('button').hasAttribute('aria-current')));
   for(const el of all('[data-model]',page))showModel(el,step,entering);
   for(const el of all('[data-particles]',page)){
     if(hidden(el))stop(el);
     else if(entering||el.classList.contains('q-show'))gather(el)
   }
   for(const b of all('[data-replay],[data-glide]',page)){
      if(!motion()){b.dataset.dimmed='1'}
      else if(b.dataset.dimmed==='1'){delete b.dataset.dimmed}
   }
 }
 // A model may switch between a live canvas and a backup after the step event.
 const toggles=all('[data-reset-model]');
 const states=new MutationObserver(changes=>{
   for(const {target} of changes)for(const b of toggles)if(b.dataset.resetModel===target.id)b.hidden=target.dataset.mode!=='live';
 });
 for(const n of all('[data-model]'))states.observe(n,{attributes:true,attributeFilter:['data-mode']});
 for(const page of scenes){
   page.addEventListener('q:show',e=>apply(page,e.detail.step,e.detail.entering));
   page.addEventListener('q:leave',()=>{
     for(const [el] of running)if(page.contains(el))stop(el);
     for(const el of all('[data-model]',page))models.get(el)?.pause();
   })
 }
 gate.addEventListener('cancel',()=>win.replaceChildren());
 window.addEventListener('hashchange',()=>{if(gate.open)gate.close()});
 function sync(){
   const hold=document.hidden||document.querySelector('dialog[open]');
   for(const [el,m] of models){if(hold||hidden(el)||el.closest('[inert]'))m.pause();else m.resume()}
   if(hold)for(const [el] of running)stop(el)
 }
 new MutationObserver(sync).observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('qm:motion',()=>{
   for(const [el] of running)stop(el);
   const page=scenes.find(p=>!p.hidden);if(page)apply(page,current(page),true)
 });
 window.addEventListener('pagehide',ev=>{
   if(ev.persisted)return;
   for(const m of models.values())m.destroy();models.clear()
 });
 window.QLecture=Object.freeze({model:el=>models.get(el),motion,gather,stop});
})();
