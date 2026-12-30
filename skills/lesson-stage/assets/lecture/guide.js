/* One page clock. The steps, picture, marks, notes and outcome all use q:show.
   No polling, parallel navigation state, or old reactions after a rapid Back. */
(() => {
 'use strict';
 const all=(s,p=document)=>[...p.querySelectorAll(s)],one=(s,p=document)=>p.querySelector(s);
 const make=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
 const compactSide=matchMedia('(min-width:560px) and (max-height:480px)');
 const quiet=()=>document.body.classList.contains('qm-static');
 const stage=one('#q-stage'),current=(page,n)=>Number(page.dataset.current)===n&&!page.hidden;
 const boundary=matchMedia('(max-aspect-ratio:6/5),(max-width:759px),(max-height:480px)');
 // Keep pre-v2 hand-authored decks clickable unless they specifically ask for a guided sequence.
 for(const track of all('.scene .qm-track')){
   const page=track.closest('.scene'),rows=all(':scope > button[data-go]',track);
   if(!rows.length||rows.some((row,i)=>!one(':scope > b',row)||row.dataset.go!==page.id+'/'+(i+1)))continue;
   const mode=track.dataset.walk||page.dataset.walk||'browse',locked=mode==='sequence';
   track.dataset.walk=mode;
   rows.forEach((row,i)=>{
     row.dataset.number=String(i+1).padStart(2,'0');
     const title=one(':scope>b',row),text=one(':scope>small',row);
     if(!one(':scope>i',title)){const ink=make('i');ink.append(...title.childNodes);title.append(ink)}
     if(text&&!one(':scope>.qm-say',text)){
       const span=make('span','qm-say');span.append(...text.childNodes);text.append(span)
     }
     if(locked)row.disabled=true;
   });
   page.addEventListener('q:show',({detail:{step}})=>{
     rows.forEach((row,i)=>{
       const future=locked&&i+1>step;
       row.toggleAttribute('data-future',future);
       row.toggleAttribute('inert',future);
       if(future)row.setAttribute('aria-hidden','true');else row.removeAttribute('aria-hidden');
       one('small',row)?.setAttribute('aria-hidden',String(i+1!==step))
     });
     const pass=one('.qm-pass',track.parentElement);
     if(pass)pass.hidden=step!==rows.length;
   });
 }
 // Place a tag outside all active targets, anchored to its own rectangle.
 // Use local CSS pixels, unaffected by a scale transition on the page/shot.
 const axes=['bottom','top','right','left'];
 const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
 const overlap=(a,b)=>a.x<b.x+b.w+2&&a.x+a.w+2>b.x&&a.y<b.y+b.h+2&&a.y+a.h+2>b.y;
 function position(plane,list){
   const W=plane.clientWidth,H=plane.clientHeight;
   if(W<10||H<10)return;
   const pins=all('[data-pin][data-open]',plane);
   const rects=pins.map(el=>({x:el.offsetLeft,y:el.offsetTop,w:el.offsetWidth,h:el.offsetHeight}));
   const tags=pins.map(el=>one('.qm-tag',el)),placed=[...rects],extra=[];
   for(const zone of plane.dataset.avoid?.split(';')||[]){
     const [x,y,w,h]=zone.split(' ').map(Number);
     placed.push({x:x*W/100,y:y*H/100,w:w*W/100,h:h*H/100})
   }
   const gap=clamp(W*.008,3,8),edge=2;
   for(const tag of tags)if(tag){
     tag.style.setProperty('--tag-max',Math.min(W*.8,Math.max(140,W*.44))+'px');
     if(tag.hasAttribute('data-index')){tag.textContent=tag.dataset.full;tag.removeAttribute('data-index')}
   }
   const dims=tags.map(t=>t&&[t.offsetWidth,t.offsetHeight]);
   tags.forEach((tag,i)=>{
     if(!tag)return;
     const r=rects[i],pin=pins[i],prefer=pin.dataset.side;
     const rank=axes.includes(prefer)?[prefer,...axes.filter(a=>a!==prefer)]:axes;
     function fit(w,h){
       if(w>W-edge*2||h>H-edge*2)return;
       for(const side of rank){
         const row=side==='top'||side==='bottom';
         const fixed=row?(side==='top'?r.y-h-gap:r.y+r.h+gap):(side==='left'?r.x-w-gap:r.x+r.w+gap);
         const a=row?r.x:r.y,b=row?r.w:r.h,c=row?w:h;
         for(const pos of [a+2,a+(b-c)/2,a+b-c-2]){
           const along=clamp(pos,edge,(row?W:H)-c-edge);
           const box={x:row?along:fixed,y:row?fixed:along,w,h};
           if(box.x<0||box.y<0||box.x+w>W||box.y+h>H||placed.some(z=>overlap(box,z)))continue;
           return {...box,side}
         }
       }
     }
     let result=fit(...dims[i]);
     if(!result){
       tag.dataset.full=tag.textContent;
       const number=String(i+1);
       tag.dataset.index=number;tag.textContent=number;
       extra.push([number,tag.dataset.full]);
       result=fit(tag.offsetWidth,tag.offsetHeight);
       // A full-bleed rectangle has no clear outside edge. Use the key below.
       if(!result){tag.style.visibility='hidden';return}
     }
     tag.style.visibility='';
     tag.dataset.edge=result.side;
     tag.style.left=Math.round(result.x-r.x-pin.clientLeft)+'px';
     tag.style.top=Math.round(result.y-r.y-pin.clientTop)+'px';
     placed.push(result)
   });
   if(!list)return;
   const state=JSON.stringify(extra);
   if(list.dataset.key===state)return;
   list.dataset.key=state;list.replaceChildren();list.hidden=!extra.length;
   for(const [num,label] of extra){
     const item=make('span');item.append(make('b','',num),document.createTextNode(label));list.append(item)
   }
 }
 function legend(after){
   const n=make('div','qm-key-list');n.hidden=true;after.after(n);return n
 }
 const watchers=new WeakMap();
 const scales=new ResizeObserver(entries=>{
   for(const {target} of entries)if(target.offsetWidth)watchers.get(target)?.()
 });
 function follow(plane,list){
   if(!one('.qm-tag',plane))return;
   const update=()=>position(plane,list);
   watchers.set(plane,update);scales.observe(plane);update()
 }
 function release(plane){if(plane){scales.unobserve(plane);watchers.delete(plane)}}
 // The large image is a new view of this step only. Never carry the answer
 // from an earlier step into the learner's independent attempt.
 window.LessonMarkedZoom=(b,img,dialog,host)=>{
   if(!b.closest('.qm-guide,.qm-study')||!img.naturalWidth)return false;
   const pins=b.dataset.zoom==='clean'?[]:all('[data-pin][data-open]',b);

   const plane=make('div','qm-detail-plane'),pic=make('img');
   pic.src=img.currentSrc||img.src;pic.alt=img.alt;
   plane.style.setProperty('--ratio',img.naturalWidth/img.naturalHeight);
   const avoid=b.closest('.qm-target')?.dataset.avoid;
   if(avoid)plane.dataset.avoid=avoid;
   plane.append(pic);
   for(const pin of pins){
     const clone=make('span');
     clone.dataset.pin=pin.dataset.pin;clone.dataset.open='';clone.dataset.side=pin.dataset.side||'auto';
     clone.setAttribute('aria-hidden','true');
     for(const key of ['left','top','width','height'])clone.style[key]=pin.style[key];
     const tag=one('.qm-tag',pin);
     if(tag)clone.append(make('span','qm-tag',tag.dataset.full||tag.textContent));
     plane.append(clone)
   }
   host.replaceChildren(plane);
   const list=legend(plane);
   follow(plane,list);
   // Keep the toolbar still. Mouse drag pans the large picture, touch uses native scroll.
   const tool=make('button','qm-enlarge','看细节');
   tool.type='button';tool.setAttribute('aria-pressed','false');
   one('[data-close]',dialog).before(tool);
   const control=new AbortController(),opts={signal:control.signal};
   let start=null;
   function toggle(e){
     const normalWidth=plane.clientWidth;
     const large=plane.toggleAttribute('data-large');
     plane.style.removeProperty('max-width');
     tool.textContent=large?'看全图':'看细节';tool.setAttribute('aria-pressed',String(large));
     watchers.get(plane)?.();
     // Centre related marks together when they fit. For a very wide field
     // prefer its leading edge, together with its own label.
     const marks=all('[data-pin]',plane);
     if(large&&marks.length>1){
       // Size the enlarged detail to the pair, not to the whole picture.
       // Keep a real increase in size for widely separated targets.
       const rects=marks.map(pin=>pin.getBoundingClientRect());
       const width=Math.max(...rects.map(r=>r.right))-Math.min(...rects.map(r=>r.left));
       const height=Math.max(...rects.map(r=>r.bottom))-Math.min(...rects.map(r=>r.top));
       const factor=Math.min((host.clientWidth-34)/width,(host.clientHeight-34)/height);
       const fitted=Math.floor(factor*plane.clientWidth);
       if(factor<1&&fitted>=normalWidth*1.22){
         plane.style.maxWidth=fitted+'px';watchers.get(plane)?.()
       }
     }
     function focus(pos,size,view){
       if(!large)return 0;
       if(!marks.length)return (plane[size]-view)/2;
       const intervals=marks.map(pin=>{
         const tag=one('.qm-tag',pin),start=pin[pos],end=start+pin[size];
         if(!tag||tag.style.visibility==='hidden')return [start,end];
         const x=start+tag[pos],y=x+tag[size];
         return [Math.min(start,x),Math.max(end,y),y]
       });
       let a=Math.min(...intervals.map(v=>v[0])),b=Math.max(...intervals.map(v=>v[1]));
       if(b-a>view-20)[a,b]=intervals[0];
       if(b-a<=view-20)return (a+b-view)/2;
       return Math.max(a-12,(intervals[0][2]||0)-view+14)
     }
     if(large&&!e.detail)host.focus({preventScroll:true});
     host.scrollLeft=focus('offsetLeft','offsetWidth',host.clientWidth);
     host.scrollTop=focus('offsetTop','offsetHeight',host.clientHeight);
   }
   tool.onclick=toggle;
   host.addEventListener('pointerdown',e=>{
     if(e.pointerType!=='mouse'||e.button||!plane.hasAttribute('data-large'))return;
     start={x:e.clientX+host.scrollLeft,y:e.clientY+host.scrollTop};
     host.setPointerCapture(e.pointerId)
   },opts);
   host.addEventListener('pointermove',e=>{if(start&&e.buttons){host.scrollTo(start.x-e.clientX,start.y-e.clientY)}},opts);
   host.addEventListener('lostpointercapture',()=>{start=null},opts);
   host.tabIndex=0;host.setAttribute('aria-label','查看大图，选看细节后可拖动或使用方向键');
   dialog.addEventListener('close',()=>{
     release(plane);control.abort();tool.remove();
     if(plane.parentNode===host){host.replaceChildren();host.removeAttribute('aria-label');host.removeAttribute('tabindex')}
   },{once:true});

   return true
 };
 for(const page of all('.scene[data-guide]')){
   const track=one('.qm-track',page),rows=all('button[data-shot]',track),screen=one('.qm-screen',page);
   const frames=new Map(all('.qm-target[data-shot]',screen).map(el=>[el.dataset.shot,el]));
   const list=legend(screen);
   const column=track.parentElement;
   const fit=()=>{
     if(page.hidden||page.hasAttribute('data-wide'))return;
     if(boundary.matches&&!compactSide.matches){
       if(page.dataset.walk!=='sequence')return;
       // Only the history rolls when space is tight. Measure a document
       // position, not a transformed screen rectangle or a scroll offset.
       let y=0;
       for(let el=column;el;el=el.offsetParent)y+=el.offsetTop;
       const room=Math.max(106,innerHeight-one('.q-foot').offsetHeight-y-9)+'px';
       if(column.style.getPropertyValue('--remaining')!==room)column.style.setProperty('--remaining',room)
     }
     // Never choose typography from an intermediate frame. The entire page
     // uses one scale, even as a large answer closes and another opens.
     const active=one('button[aria-current]',track);
     if(active&&column.scrollHeight>column.clientHeight+1){
       const top=active.offsetTop,tail=one('.qm-pass:not([hidden]),.qm-step-link:not([hidden])',column);
       const end=tail?tail.offsetTop+tail.offsetHeight:top+active.offsetHeight;
       if(top<column.scrollTop||end>column.clientHeight+column.scrollTop)column.scrollTop=Math.min(top,Math.max(0,end-column.clientHeight))
     }else if(column.scrollTop)column.scrollTop=0
   };
   const room=new ResizeObserver(fit);
   page.addEventListener('q:leave',()=>room.disconnect());
   column.addEventListener('transitionend',e=>{if(e.propertyName==='grid-template-rows')fit()});
   let active=null,controller=null,showNote=null,dialog=null;
   if(one('[data-expand]',track)){
     showNote=make('button','qm-explain-button','本步说明');showNote.type='button';showNote.hidden=true;
     showNote.setAttribute('aria-haspopup','dialog');screen.append(showNote);
     dialog=make('dialog','qm-note-panel');dialog.setAttribute('aria-label','本步说明');
     const h=make('b'),p=make('p'),close=make('button','','继续看图');
     close.onclick=()=>dialog.close();dialog.append(h,p,close);document.body.append(dialog);
     showNote.onclick=()=>{
       const row=rows[+page.dataset.current-1];
       h.textContent=row.dataset.number+'　'+one('b',row).textContent;p.textContent=one('small',row).textContent;
       LessonStage.pause();dialog.showModal()
     }
   }
   const clear=()=>{
     controller?.abort();controller=null;release(active);
     if(dialog?.open)dialog.close()
   };
   page.addEventListener('q:leave',clear);
   page.addEventListener('q:show',({detail:{step,entering,skip}})=>{
     clear();
     const row=rows[step-1],target=frames.get(row.dataset.shot),wide=row.hasAttribute('data-expand');
     const changed=target!==active||entering;
     // The old shot can cover the new image during a dissolve. Never carry a pin,
     // a playing video, a full-screen detour or a previous page into this step.
     const previous=!entering&&changed&&active&&!wide&&!page.hasAttribute('data-wide')&&
       active.dataset.frame===target.dataset.frame&&active.hasAttribute('data-ready')&&
       one('.qm-surface>img',active);
     page.toggleAttribute('data-wide',wide);
     if(showNote)showNote.hidden=!wide;
     if(entering){room.observe(page);room.observe(column);room.observe(track);room.observe(screen)}
     if(!wide)fit();
     if(active&&target!==active){
       one('video',active)?.pause();active.hidden=true;
       active.removeAttribute('data-arrive');
       for(const pin of all('[data-open]',active))pin.removeAttribute('data-open')
     }
     active=target;target.hidden=false;list.hidden=true;delete list.dataset.key;
     const credit=one('.qm-credit',page);credit.textContent=target.dataset.credit||'';credit.hidden=!credit.textContent;
     page.toggleAttribute('data-plain',target.dataset.frame==='plain');
     one('.qm-unavailable',screen)?.remove();
     const m=one('img,video',target),video=m.tagName==='VIDEO';
     const pins=all('[data-pin]',target);
     let i=0;
     for(const pin of pins){
       const show=+pin.dataset.focus===step;
       pin.toggleAttribute('data-open',show);
       if(show)pin.style.setProperty('--lag',(skip?0:(changed ? .44 : .25)+.18*i++)+'s')
     }
     const names=pins.filter(p=>+p.dataset.focus===step).map(p=>one('.qm-tag',p)).filter(Boolean).map(t=>t.dataset.full||t.textContent);
     if(!video)m.parentElement.setAttribute('aria-label','放大'+m.alt+(names.length?'，标注 '+names.join('、'):''));
     controller=new AbortController();
     const signal=controller.signal;
     function valid(){return !signal.aborted&&current(page,step)&&active===target}
     function fail(){
       if(!valid())return;
       target.hidden=true;list.hidden=true;target.removeAttribute('data-ready');
       const alt=video?m.getAttribute('aria-label'):m.alt;
       screen.append(make('p','qm-unavailable',(video?'视频':'配图')+'暂时无法打开。'+alt));
       controller.abort()
     }
     function ready(){
       if(!valid())return;
       const ratio=video?m.videoWidth/m.videoHeight:m.naturalWidth/m.naturalHeight;
       if(!ratio)return fail();
       target.style.setProperty('--ratio',String(ratio));
       target.setAttribute('data-ready','');
       if(changed){
         const still=previous&&!video&&previous.naturalWidth>0&&
           Math.abs(previous.naturalWidth/previous.naturalHeight/ratio-1)<.002;
         target.toggleAttribute('data-arrive',!still&&!skip&&!quiet());
         if(still&&!skip&&!quiet()&&target.animate&&previous.src!==m.src){
           // Only the changing pixels dissolve. Landmarks keep their size,
           // position and brightness throughout a same-layout comparison.
           const cover=make('img','qm-outgoing-image');
           cover.src=previous.currentSrc||previous.src;cover.alt='';cover.setAttribute('aria-hidden','true');
           target.append(cover);
           const fade=cover.animate([{opacity:1},{opacity:0}],{delay:70,duration:290,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'});
           const done=()=>{cover.remove();fade.cancel()};
           fade.onfinish=done;
           signal.addEventListener('abort',done,{once:true});
           document.addEventListener('qm:motion',done,{once:true,signal})
         }
       }
       follow(target,list)
     }
     m.addEventListener('error',fail,{once:true,signal});
     if((video&&m.error)||(!video&&m.complete&&!m.naturalWidth))fail();
     else if((video&&m.videoWidth)||(!video&&m.naturalWidth))ready();
     else{
       target.removeAttribute('data-ready');
       m.addEventListener(video?'loadedmetadata':'load',ready,{once:true,signal})
     }
   })
 }
 // A separate task can span several pages, while the local step number starts over.
 for(const page of all('.scene[data-phases][data-phase]')){
   const current=+page.dataset.phase;
   const line=make('div','qm-phase-line');
   line.setAttribute('role','list');line.setAttribute('aria-label','任务阶段');
   page.dataset.phases.split('|').slice(0,current).forEach((name,i)=>{
     const item=make('span');item.setAttribute('role','listitem');
     item.append(make('b','',String(i+1)),document.createTextNode(name.trim()));
     if(i+1===current)item.setAttribute('aria-current','step');
     line.append(item)
   });
   page.prepend(line)
 }
 // The backdrop is painted once. A single transform follows real pointer movement.
 const sky=make('div','qm-orbit-sky'),dots=make('i');
 sky.setAttribute('aria-hidden','true');
 sky.innerHTML='<svg viewBox="-350 -350 700 700" fill="none" stroke="currentColor" stroke-width="1.2"><g opacity=".18">'+
   [146,161,172,198,246,291,330].map((r,i)=>'<circle r="'+r+'" opacity="'+[.45,.86,1,.7,.5,.24,.18][i]+'"/>').join('')+
   '<circle r="137" stroke-dasharray="1 8"/><path d="M94 -40L100 58L0 153L-76 80L-104 -34L-66 -91L23 -126ZM14 35L166 186M99 54L186 72" opacity=".6"/>'+
   '<path d="M55 34l14 -32m-5 35 15 -32m-5 35 15 -32M12 74l20 -42M26 78l11 -20" stroke-width="5.4" opacity=".9"/></g></svg>';
 const ring=sky.firstElementChild;
 sky.append(dots);
 let frame=0,owner=null,dx=0,dy=0;
 function stopSky(){
   cancelAnimationFrame(frame);frame=0;
   ring.style.transform='';dots.style.transform=''
 }
 function moveSky(){
   frame=0;
   if(owner&&!quiet()){
     ring.style.transform='rotate('+(dx*13+dy*8).toFixed(2)+'deg)';
     dots.style.transform='translate3d('+(-dx*19).toFixed(2)+'px,'+(-dy*17).toFixed(2)+'px,0)'
   }
 }
 const canSky=page=>page.matches('[data-guide]:not([data-ambient=off]),[data-ambient=orbit]');
 if(one('.scene[data-guide],.scene[data-ambient=orbit]')){
   stage.addEventListener('pointermove',e=>{
     if(!owner||e.pointerType!=='mouse'||e.buttons||quiet()||document.hidden)return;
     dx=e.clientX/innerWidth-.5;dy=e.clientY/innerHeight-.5;
     if(!frame)frame=requestAnimationFrame(moveSky)
   },{passive:true});
   document.addEventListener('q:show',e=>{
     if(owner===e.target)return;
     if(canSky(e.target)){
       owner=e.target;owner.prepend(sky)
     }else{owner=null;stopSky()}
   });
   document.addEventListener('qm:motion',stopSky);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSky()})
 }
 // A named, shared image can shrink from a subject into the next heading.
 // Use one copy during transit. Cancel it on interruption, resize or reduced motion.
 if(one('.scene[data-motif]')){
   let source=null,transfer=null;
   const stop=()=>{
     if(transfer){
       const {a,b,proxy,flight}=transfer;transfer=null;
       flight.cancel();proxy.remove();a.removeAttribute('data-carried');b.removeAttribute('data-carried')
     }
     source=null
   };
   const measure=node=>{
     let x=0,y=0;
     for(let n=node;n&&n!==stage;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}
     return {x,y,w:node.offsetWidth,h:node.offsetHeight}
   };
   document.addEventListener('q:leave',e=>{
     stop();
     const a=one('img.qm-emblem',e.target);
     if(!a||quiet()||e.detail.skip||boundary.matches||!e.target.dataset.motif||!a.offsetWidth)return;
     source={a,from:measure(a),name:e.target.dataset.motif}
   },true);
   document.addEventListener('q:show',e=>{
     if(!e.detail.entering){stop();return}
     if(!source)return;
     const {a,from,name}=source;source=null;
     const b=one('img.qm-emblem',e.target);
     if(!b||!b.offsetWidth||e.target.dataset.motif!==name||!stage.animate||b.src!==a.src||quiet())return;
     const to=measure(b),proxy=make('img','qm-carry');
     proxy.src=b.currentSrc||b.src;proxy.alt='';proxy.setAttribute('aria-hidden','true');
     const style=x=>{const css=getComputedStyle(x);return {backgroundColor:css.backgroundColor,borderRadius:css.borderRadius,padding:(parseFloat(css.paddingTop)||0)/x.offsetWidth*to.w+'px'}};
     const origin=style(a),end=style(b);
     Object.assign(proxy.style,{left:to.x+'px',top:to.y+'px',width:to.w+'px',height:to.h+'px'});
     stage.append(proxy);
     for(const n of [a,b])n.setAttribute('data-carried','');
     const flight=proxy.animate([{...origin,transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px) scale('+(from.w/to.w)+','+(from.h/to.h)+')'},
       {...end,transform:'none'}],{duration:680,easing:'cubic-bezier(.19,.78,.18,1)',fill:'both'});
     transfer={a,b,proxy,flight};flight.onfinish=()=>{if(transfer?.flight===flight)stop()}
   });
   for(const event of ['resize','hashchange'])window.addEventListener(event,stop);
   document.addEventListener('qm:motion',stop);document.addEventListener('visibilitychange',stop);
   one('.qm-hide')?.addEventListener('click',stop)
 }

})();
