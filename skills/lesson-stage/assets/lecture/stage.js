/* Supplemental chapter rail, presenter controls and visual continuity. */
(() => {
 'use strict';
 const body=document.body,stage=document.getElementById('q-stage');
 const $=s=>document.querySelector(s),make=(t,c='',s='')=>{const n=document.createElement(t);n.className=c;n.textContent=s;return n};
 const scenes=[...stage.querySelectorAll(':scope>.scene')],parts=[],where=new Map(),num=i=>String(i).padStart(2,'0');
 const ctrl=(c,s,fn,title)=>{const n=make('button',c,s);n.type='button';n.onclick=fn;if(title)n.title=title;return n};
 // The branch a presenter is previewing is independent of the page on screen.
 const start=scenes[0].dataset, toc=make('nav','qm-drawer'), mini=make('nav','qm-mini');
 const home=make('div','qm-rail-head'),list=make('div','qm-branches'),progress=make('div','qm-position');
 const counter=make('strong'),menu=$('#q-index nav'),links=[...menu.querySelectorAll('button')];
 toc.id='q-rail';toc.setAttribute('aria-label','课程章节');mini.setAttribute('aria-label','节内进度与章节跳转');
 progress.append(counter,make('i'));toc.append(home,list,progress);
 const visit=page=>{if(LessonStage.current().id!==page.id)LessonStage.goto(page.id)};
 const brand=ctrl('qm-name',start.brand||document.title,()=>visit(scenes[0]),'返回开场');
 home.append(brand);
 if(start.courseNumber||start.courseTitle){
   const first=ctrl('qm-start','',()=>visit(scenes[0]),'返回开场');
   if(start.courseNumber)first.append(make('b','',start.courseNumber));
   first.append(make('span','',start.courseTitle||start.label));home.append(first)
 }
 if(start.instructor?.trim()&&start.instructorBio?.trim()){
   const bio=make('dialog','qm-bio'),head=make('div','q-dh'),name=make('b','',start.instructor);
   name.id='q-speaker-name';bio.setAttribute('aria-labelledby',name.id);
   head.append(name,ctrl('','关闭',()=>bio.close()));
   bio.append(head,make('p','',start.instructorBio));body.append(bio);
   const intro=()=>{
     const btn=ctrl('qm-intro','',()=>{LessonStage.pause();bio.showModal()});
     btn.setAttribute('aria-haspopup','dialog');
     btn.append(make('span','','讲师介绍'),make('b','',start.instructor));return btn
   };
   home.append(intro());menu.before(intro());
   addEventListener('hashchange',()=>{if(bio.open)bio.close()})
 }
 let selected,chapter,part,group,branchCount=0,chapterCount=0;
 function setOpen(branch,open){
   branch.items.hidden=!open;
   branch.toggle.setAttribute('aria-expanded',String(open));
   branch.key.setAttribute('aria-expanded',String(open))
 }
 function branch(type,parent,page,name,no){
   const row=make('div','qm-'+type+'-row'),items=make('div',type==='part'?'qm-items':'qm-leaves');
   const peek=()=>{
     rec.preview=!rec.active && items.hidden;
     setOpen(rec,items.hidden)
   };
   const key=ctrl('qm-'+type,'',()=>rec.active?peek():visit(page));
   const toggle=ctrl('qm-'+type+'-toggle','',peek,'展开或收起，保留当前画面');
   const rec={name,no,row,items,key,toggle,active:false,preview:false,count:0,groups:[]};
   items.id='q-branch-'+(++branchCount);items.hidden=true;
   for(const b of [key,toggle]){b.setAttribute('aria-controls',items.id);b.setAttribute('aria-expanded','false')}
   toggle.setAttribute('aria-label','展开或收起「'+name+'」');
   if(type==='part')key.append(make('i'),make('b','',no));
   key.append(make('span','',name));row.append(key,toggle);parent.append(row,items);
   return rec
 }
 function popupHeading(i,kind,text){links[i].before(make('div','qm-index-'+kind,text))}
 for(const [i,page] of scenes.entries()){
   const d=page.dataset,name=d.part?.trim()||'本课',big=d.chapter?.trim()||'',sub=d.group?.trim()||'';
   page.dataset.presentation=d.edition||start.defaultEdition||'base';
   if(chapter?.name!==big){
     const unit=chapter={name:big,count:0};part=null;
     if(big){
       chapterCount++;
       const label=d.chapterTag?.trim()||'第'+chapterCount+'章';
       const ch=ctrl('qm-unit','',()=>{
         if(selected?.part.unit!==unit){visit(page);return}
         setOpen(selected.part,true);if(selected.group)setOpen(selected.group,true);reveal()
       });
       ch.append(make('i'),make('small','',label),make('span','',big));list.append(ch);
       popupHeading(i,'unit',label+'　'+big);mini.append(make('i','qm-divider'))
     }
   }
   if(part?.name!==name){
     const nr=num(++chapter.count),rec=part=branch('part',list,page,name,nr);
     group=null;parts.push(rec);rec.unit=chapter;
     const dot=rec.mark=ctrl('qm-mark','',()=>visit(page));mini.append(dot);
     if(d.part)popupHeading(i,'part',nr+'　'+name);
     dot.addEventListener('pointerenter',()=>hint(dot));
     dot.addEventListener('focus',()=>hint(dot));
     dot.addEventListener('pointerleave',hideHint);dot.addEventListener('blur',hideHint)
   }
   if(sub!==(group?.name||'')){
     group=sub?branch('group',part.items,page,sub,''):null;
     if(group){part.groups.push(group);popupHeading(i,'group',sub)}
   }
   const item=ctrl('qm-page',d.label,()=>visit(page));item.dataset.page=page.id;
   (group||part).items.append(item);
   where.set(page,{part,group,item,within:++part.count})
 }
 // Keep section and page numbers distinct. A filled marker is relative position, not assessment.
 const tip=make('div','qm-rail-hint');tip.hidden=true;tip.setAttribute('aria-hidden','true');
 function hint(dot){
   tip.textContent=dot.getAttribute('aria-label');tip.hidden=false;
   tip.style.top=(dot.getBoundingClientRect().top+dot.offsetHeight/2)+'px'
 }
 function hideHint(){tip.hidden=true}
 mini.addEventListener('scroll',hideHint,{passive:true});
 function reveal(){
   if(!selected)return;
   const {part,group,item}=selected;
   const [box,node]=mini.offsetWidth?[mini,part.mark]:
     [list,part.items.hidden?part.key:group?.items.hidden?group.key:item];
   if(!box.clientHeight||!node.offsetHeight)return;
   const a=node.getBoundingClientRect(),b=box.getBoundingClientRect();
   if(a.top<b.top+4||a.bottom>b.bottom-4){
     const head=part.key.getBoundingClientRect();
     const whole=box===list&&head.height&&a.bottom-head.top<box.clientHeight-16;
     const centered=a.top-b.top-(box.clientHeight-a.height)*.48;
     box.scrollTop+=whole?Math.min(centered,head.top-b.top-8):centered
   }
 }
 function mark(rec,active){
   rec.active=active;
   if(active){rec.key.setAttribute('aria-current','location');rec.preview=false}
   else rec.key.removeAttribute('aria-current');
   setOpen(rec,active||rec.preview)
 }
 function navTo(page,number){
   const here=where.get(page);
   if(selected===here)return;
   hideHint();selected?.item.removeAttribute('aria-current');selected=here;
   here.item.setAttribute('aria-current','page');
   let past=true;
   for(const entry of parts){
     const active=entry===here.part,dot=entry.mark;
     if(active)past=false;
     mark(entry,active);entry.key.classList.toggle('is-past',past);
     for(const g of entry.groups)mark(g,g===here.group);
     if(active)dot.setAttribute('aria-current','location');else dot.removeAttribute('aria-current');
     dot.style.setProperty('--qm-position',past?'100%':!active?'0%':(here.within/entry.count*100).toFixed(2)+'%');
     dot.setAttribute('aria-label',[entry.unit.name,entry.no+' '+entry.name,active?here.within+' / '+entry.count:''].filter(Boolean).join(' · '))
   }
   counter.textContent=num(number)+' / '+num(scenes.length);
   progress.style.setProperty('--qm-position',(100*number/scenes.length).toFixed(2)+'%');
   reveal()
 }
 // Scrolling the chapter tree must never scroll the projection or the page behind a dialog.
 if(typeof ResizeObserver==='function'){
   const fit=new ResizeObserver(reveal);fit.observe(list);fit.observe(mini)
 }
 for(const tree of [toc,mini])tree.addEventListener('keydown',ev=>{
   if(!['ArrowDown','ArrowUp'].includes(ev.key)||ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey)return;
   const keys=[...tree.querySelectorAll('button')].filter(b=>b.offsetWidth);
   const i=keys.indexOf(ev.target);
   if(i>=0){ev.preventDefault();keys[i+(ev.key==='ArrowDown'?1:-1)]?.focus()}
 });

 const trail=make('span','qm-trail'),term=make('span','qm-term');
 $('.q-head').prepend(trail);$('.q-foot').prepend(term);
 const draw=make('div','qm-stroke');draw.setAttribute('aria-hidden','true');
 function inkLine(){
   let edge='M0 9L0 4';
   for(let i=0;i<=180;i++){
    const h=4.5+1.55*Math.sin(i*.39)+1.32*Math.sin(i*.82+1)+.48*Math.sin(i*3.91);
    edge+='L'+(i*8)+' '+h.toFixed(1)
   }
   return '<svg viewBox="0 0 1440 9" preserveAspectRatio="none"><path d="'+edge+'L1440 9Z" fill="currentColor"/></svg>'
 }
 const ink=inkLine();draw.innerHTML='<div style="opacity:.16;height:100%">'+ink+'</div><div class="qm-painted">'+ink+'</div><i></i>';
 // A hand-drawn travelling figure walks only when progress changes.
 const actor=make('span');
 actor.innerHTML='<svg class="qm-stepper" viewBox="0 0 32 36" fill="currentColor" aria-hidden="true"><path d="M14 5Q9 7 6 3q1 5 6 6L9 12l6-3z"/><circle cx="17" cy="6" r="4"/><path d="M14 9Q19 9 20 12L19 21L25 25 20 24 17 22 10 25 5 24Q11 19 12 14Z"/><g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path class="qm-arm" style="--reach:-74deg" d="M16 13L21 18L26 13"/><path class="qm-arm qm-right" style="--reach:72deg" d="M16 13L10 14L7 19"/><path class="qm-leg" style="--reach:-52deg" d="M15 21L12 28 8 33 10 33"/><path class="qm-leg qm-right" style="--reach:50deg" d="M17 21L21 26 22 33 25 33"/></g></svg>';
 const stepper=actor.firstElementChild;actor.className='qm-rider';draw.querySelector('i').replaceWith(actor);
 if(scenes[0].hasAttribute('data-fixed-rail'))body.classList.add('qm-fixed-rail');
 const fold=ctrl('qm-hide','',()=>{
   if(toc.contains(document.activeElement)||mini.contains(document.activeElement))fold.focus({preventScroll:true});
   body.classList.toggle('qm-fold');syncFold();hideHint();reveal()
 },'按 T 收放侧栏');
 fold.setAttribute('aria-controls',toc.id);
 function syncFold(){
   const folded=body.classList.contains('qm-fold');
   fold.textContent=folded?'»':'«';fold.setAttribute('aria-expanded',String(!folded));
   fold.setAttribute('aria-label',folded?'展开章节':'收起章节')
 }
 syncFold();body.prepend(toc,fold,mini);body.append(tip,draw);

 if(scenes.length===1)body.classList.add('qm-compact');
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 let quiet=false;
 const motion=ctrl('qm-motion','',()=>{quiet=!quiet;syncMotion()},'切换动效强度');
 function syncMotion(){
   const off=media.matches||quiet;
   body.classList.toggle('qm-static',off);
   motion.setAttribute('aria-pressed',String(!off));motion.disabled=media.matches;
   motion.textContent=off?'简化动效':'动效 全';motion.title=media.matches?'跟随系统的减弱动态效果':off?'恢复动效':'简化动效';
   document.dispatchEvent(new CustomEvent('qm:motion',{detail:{off}}))
 }
 media.addEventListener('change',syncMotion);$('#q-full').before(motion);syncMotion();
 function insideInput(target){return target.closest?.('input,select,textarea,video,audio,summary,[data-local-keys],[contenteditable=true],[role=slider]')}
 document.addEventListener('keydown',e=>{
   if(e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||insideInput(e.target)||$('dialog[open]'))return;
   const key=e.key.toLowerCase();
   if((key==='arrowup'||key==='arrowdown')&&getComputedStyle($('.q-foot')).position==='absolute'&&
      !e.target.closest('.qm-drawer,.qm-mini,[data-scroll]')&&!e.target.isContentEditable){
     e.preventDefault();if(key==='arrowup')LessonStage.prior();else LessonStage.next();
     return
   }
   if(key==='t'&&fold.offsetWidth){e.preventDefault();fold.click()}
   else if(key==='f'&&!$('#q-full').hidden){e.preventDefault();$('#q-full').click()}
 });
 // As in the reference, a trackpad gesture makes one move. Never hijack scrolling content.
 let spent=false,delta=0,timer;
 stage.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||$('dialog[open]')||insideInput(e.target)||
      getComputedStyle($('.q-foot')).position!=='absolute'||e.target.closest('[data-scroll]'))return;
   for(let n=e.target;n&&n!==stage;n=n.parentElement){
     if(n instanceof HTMLElement && n.scrollHeight>n.clientHeight+2 && /(scroll|auto)/.test(getComputedStyle(n).overflowY))return
   }
   const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?500:1);
   clearTimeout(timer);timer=setTimeout(()=>{spent=false;delta=0},270);
   if(spent||Math.abs(d)<.01)return;
   if(delta*d<0)delta=0;
   delta+=d;
   if(Math.abs(delta)>46){spent=true;if(delta>0)LessonStage.next();else LessonStage.prior()}
 },{passive:true});
 // Optional return path for branching away from an outline. Normal arrows stay linear.
 let origin=null;
 const backToBranch=ctrl('qm-return','',()=>{if(origin){const {id,step}=origin;origin=null;LessonStage.goto(id,step)}});
 backToBranch.hidden=true;$('.q-head').insertBefore(backToBranch,$('#q-open'));
 for(const btn of stage.querySelectorAll('button[data-go][data-return]'))btn.addEventListener('click',()=>{
   const {id,step}=LessonStage.current();origin={id,step,label:btn.dataset.return,to:btn.dataset.go.split('/')[0]}
 },true);
 const total=scenes.reduce((sum,n)=>sum+Number(n.dataset.steps||1),0);
 document.addEventListener('q:show',ev=>{
   const page=ev.target,step=ev.detail.step,{part}=where.get(page);
   if(origin&&page.id===origin.id)origin=null;
   backToBranch.hidden=!origin;
   if(origin)backToBranch.textContent='↩ '+(origin.label||where.get(document.getElementById(origin.id)).item.textContent);
   body.dataset.pageTone=page.dataset.tone||'night';
   body.dataset.look=page.dataset.look||'classic';
   body.dataset.edition=page.dataset.edition||scenes[0].dataset.defaultEdition||'base';
   navTo(page,ev.detail.page);
   trail.replaceChildren(make('strong','',part.no),make('span','',part.name),make('i','','/'),make('span','',page.dataset.label));
   trail.style.visibility=page.dataset.look==='cover'?'hidden':'';
   term.replaceChildren();
   if(page.dataset.term)term.append(make('b','',page.dataset.tag||'专业叫法'),document.createTextNode(page.dataset.term));
   if(page.dataset.termAt)term.hidden=step<+page.dataset.termAt;else term.hidden=false;
   let done=step;
   for(const s of scenes){if(s===page)break;done+=Number(s.dataset.steps||1)}
   const progress=(scenes[0].dataset.progress==='steps'||scenes.length===1)?done/total:ev.detail.page/scenes.length;
   if(draw.style.getPropertyValue('--qp')&&ev.detail.entering&&!body.classList.contains('qm-static')){
     stepper.classList.add('is-moving');
     for(const a of stepper.getAnimations({subtree:true}))if(a.animationName==='qm-walk')a.currentTime=0
   }
   for(const n of page.querySelectorAll('[data-chapter-number]'))n.textContent=part.no;
   for(const n of page.querySelectorAll('[data-page-number]'))n.textContent=num(ev.detail.page);
   for(const n of page.querySelectorAll('[data-step-count]'))n.textContent=num(step)+' / '+num(page.dataset.steps||1);
   draw.style.setProperty('--qp',(progress*100).toFixed(2)+'%');
   for(const b of page.querySelectorAll('[data-go]')){
     if([page.id+'/'+step,step===1?page.id:''].includes(b.dataset.go))b.setAttribute('aria-current','step');
     else b.removeAttribute('aria-current')
   }
   const focused=document.activeElement;
   if(!ev.detail.entering&&focused?.matches('button[data-go],#q-progress>button')&&
      !focused.hasAttribute('aria-current'))page.focus({preventScroll:true});
   if(!ev.detail.entering&&matchMedia('(max-aspect-ratio:6/5),(max-width:759px),(max-height:480px)').matches){
     const keep=page.querySelector('[data-hold]');
     if(keep&&keep.getBoundingClientRect().bottom<0)keep.scrollIntoView({block:'start'})
   }
 },true);
})();
// Keep the actual two pages in one aperture. Never clone a playing page,
// copy WebGL pixels or rebuild its stylesheet. Heading, footer and rail stay outside.
(() => {
 'use strict';
 const stage=document.querySelector('#q-stage'),body=document.body;
 const compact=matchMedia('(max-width:759px),(max-aspect-ratio:6/5),(max-height:480px)');
 const full=stage.querySelector('.scene')?.dataset.pace==='reference';
 let pending=null,cleanup=null;
 const moving=[];
 function clear(){
   const done=cleanup;cleanup=null;pending=null;
   while(moving.length){const a=moving.pop();a.onfinish=null;a.cancel()}
   body.classList.remove("qm-cover-turn");
   done?.();
 }
 function play(el,keys,ms,easing,delay=0){
   const a=el.animate(keys,{duration:ms,easing,fill:'both',delay});moving.push(a);return a
 }
 document.addEventListener('qm:motion',clear);
 window.addEventListener('resize',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
 document.addEventListener('q:leave',e=>{
   // A fast change of mind should never show the interrupted page at full
   // size for one frame. Read the pair once, release the old animations,
   // and continue from the poses that actually reached the screen.
   let take=null,old=e.target;
   if(cleanup&&moving.length){
     const other=stage.querySelector('.qm-outgoing');
     const dest=stage.querySelectorAll(':scope>.scene')[e.detail.nextPage-1];
     if(other){
       const pose=el=>{const s=getComputedStyle(el);return {opacity:+s.opacity,transform:s.transform}};
       let a=pose(old),b=pose(other);
       if(dest!==other&&b.opacity>a.opacity){a=b;old=other}
       const caption=other.querySelector('[data-project]:not([hidden]) .qm-observation');
       const ink=caption?{node:caption,opacity:+getComputedStyle(caption).opacity}:null;
       take={a,b:dest===other?b:null,ink,shaded:body.classList.contains('qm-cover-turn')}
     }
   }
   clear();
   if(e.detail.skip||body.classList.contains('qm-static')||!stage.animate||compact.matches||document.hidden)return;
   const dir=e.detail.nextPage>e.detail.page?1:-1;
   if(old.dataset.transition==='none')return;
   const tone=old.dataset.tone||'night',cover=old.dataset.look==='cover';
   const cs=getComputedStyle(old),inert=old.inert;
   const vars=['--bg','--ink','--sub','--dim','--accent','--hair','--shade','--on-accent','--warn','--highlight'].map(k=>[k,cs.getPropertyValue(k)]);
   const before=[...vars.map(([k])=>k),'background-color','z-index'].map(k=>[k,old.style.getPropertyValue(k),old.style.getPropertyPriority(k)]);
   pending={old,dir,tone,cover,take};
   for(const [k,v] of vars)if(v)old.style.setProperty(k,v);
   old.style.backgroundColor='var(--bg)';old.inert=true;old.classList.add('qm-outgoing');
   cleanup=()=>{
     old.classList.remove('qm-outgoing');old.inert=inert;
     for(const [k,v,priority] of before)old.style.setProperty(k,v,priority)
   };
 },true);
 document.addEventListener('q:show',e=>{
   if(e.detail.skip){clear();return}
   if(!e.detail.entering){
     for(const a of moving)if(a.playState==='running')a.updatePlaybackRate?.(3);
     return
   }
   if(!pending)return;
   const {old,dir,tone,cover,take}=pending;pending=null;
   const page=e.target,deep=dir>0&&cover,cut=tone!==(page.dataset.tone||'night');
   if(page.dataset.transition==='none'||(!body.classList.contains('qm-fixed-rail')&&cover!==(page.dataset.look==='cover'))){
     clear();return
   }
   page.classList.remove('q-in');
   const d=cut?400:deep?(full?1250:1030):full?1050:page.dataset.look==='cinema'?650:760;
   old.style.zIndex=dir>0||cut?'3':'0';
   const formerZ=page.style.zIndex,former=cleanup;page.style.zIndex='1';
   cleanup=()=>{former();page.style.zIndex=formerZ};
   if(take){
     if(take.shaded)body.classList.add('qm-cover-turn');
     const s=take.b||{opacity:0,transform:dir>0?'scale(.963)':'scale(1.04)'};
     const ms=take.b?Math.max(135,Math.min(360,135+(1-s.opacity)*235)):370;
     if(take.ink){
       const {node,opacity}=take.ink;
       if(page.contains(node)||old.contains(node)){
         const end=page.contains(node)?1:0;
         play(node,[{opacity},{opacity:end}],ms*.78,'ease-out')
       }
     }
     play(old,[take.a,{opacity:0,transform:take.a.transform}],ms*.45,'ease-out');
     play(page,[s,{opacity:1,transform:'none'}],ms,'cubic-bezier(.24,.57,.28,1)',take.b?0:ms*.25).onfinish=clear;
     return
   }
   if(cut){
     // Warm paper and the bright practice slide cannot show through each other.
     play(old,[{opacity:1},{opacity:0}],d*.48,'cubic-bezier(.4,0,.8,.35)');
     play(page,[{opacity:0},{opacity:1}],d*.54,'ease-out',d*.46).onfinish=clear;
     return
   }
   const easeOut=deep?'cubic-bezier(.6,0,.3,1)':'cubic-bezier(.55,.05,.35,1)';
   // Push into the picture, not the margin. The reading layer must leave
   // before its first character would cross the edge of the stage.
   const shot=deep&&old.querySelector('[data-project]:not([hidden])');
   let pan=0;
   if(shot){
     const caption=shot.querySelector('.qm-observation');
     if(caption)play(caption,[{opacity:+getComputedStyle(caption).opacity},{opacity:0}],d*.21,'ease-out');
     pan=50-Number((shot.dataset.landing||'70 50 49 74').trim().split(/[\s,]+/)[0])
   }
   if(deep||page.dataset.look==='cover')body.classList.add('qm-cover-turn');
   const end=deep?'scale(1.9) translate('+pan+'%,4%)':dir>0?'scale(1.18)':'scale(.88)';
   const start=deep?'scale(.72)':dir>0?'scale(.88)':'scale(1.18)';
   const easeIn=deep?'cubic-bezier(.2,.6,.2,1)':'cubic-bezier(.25,.6,.2,1)';
   if(full||deep){
     play(old,[{opacity:1,transform:'none'},...(deep?[{opacity:1,offset:.45}]:[]),{opacity:0,transform:end}],d,easeOut);
     play(page,[{opacity:0,transform:start},...(deep?[{opacity:0,transform:start,offset:.3}]:[]),{opacity:1,transform:'none'}],d,easeIn).onfinish=clear
   }else{
     // Cross through the same dark field. Avoid a blank interval and keep
     // the strongest part of the overlap on the illustrations, not the words.
     play(old,[{opacity:1},{opacity:.9,offset:.3},{opacity:0}],d*.61,'cubic-bezier(.38,0,.5,1)');
     play(page,[{opacity:0},{opacity:1}],d*.61,'cubic-bezier(.34,0,.27,1)',d*.27);
     play(old,[{transform:'none'},{transform:end}],d,easeOut);
     play(page,[{transform:start},{transform:'none'}],d,easeIn).onfinish=clear
   }
 });
})();

