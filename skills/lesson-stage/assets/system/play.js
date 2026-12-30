/* State belongs to its scene. All components are local. No answer is sent or graded externally. */
(()=>{
'use strict';
const $$=(r,s)=>Array.from(r.querySelectorAll(s)), $=(r,s)=>r.querySelector(s);
const act=(r,key)=>$(r,'[data-do="'+key+'"]'),pressed=(x,b)=>x.setAttribute('aria-pressed',String(b));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), reduced=matchMedia('(prefers-reduced-motion: reduce)');
function note(r,msg){let n=$(r,'.response');n.textContent=msg}
function dl(text,file){
 const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),link=document.createElement('a');
 link.href=u;link.download=file;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(u),15000)
}
let shared,canvas,active,disabled=false;
function ensure(){
 if(disabled)return false;
 if(shared)return true;
 try{
  canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
  shared=QSpace.createRenderer(canvas);
  canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();disabled=true;active?.staticMode()});
  return true
 }catch{disabled=true;return false}
}
function space(r){
 const v=$(r,'.model-window'),model=r.dataset.object,isHero=r.classList.contains('hero-object'),
   data=QViews[model],key=act(r,'mode'),desc=$(r,'.observation'),help=$(r,'.handle-help');
 const home=model==='camera'?-32:36,
   angles={start:[home,18,0],front:[0,0,0],back:[180,0,0],side:[90,0,0],open:[49,17,1],a:[49,17,1],b:[49,17,1],c:[49,17,1]};
 const labels={start:'斜看',front:'正面',back:'背面',side:'侧面',open:'拆开',a:'拆开',b:'拆开',c:'拆开'};
 const titles=QSpace.specs[model].pieces;
 const status={name:model,yaw:home,tilt:18,split:0,pick:-1};
 let down=null,flat=false,view='start',tween=0,redraw=0,visited=false;
 const pic=document.createElement('img');pic.decoding='sync';pic.draggable=false;
 const visible=()=>active===api&&!r.hidden;
 function stop(){cancelAnimationFrame(tween);cancelAnimationFrame(redraw);tween=redraw=0}
 function prepare(){
  key.hidden=disabled;
  key.textContent=flat?'返回 3D':'看静帧';
  v.dataset.mode=flat?'stills':'live';v.tabIndex=flat?-1:0;
  v.setAttribute('aria-label',QSpace.specs[model].title+(flat?'固定视图。点左侧视角切换。':'教学模型。拖动或用方向键转动，按 0 复位。按 Esc 退出。'));
  help.textContent=flat?'固定静帧 · 角度可能不同':(isHero?'拖动旋转 · Esc 退出':'拖动或点部件 · Esc 退出');
  v.replaceChildren(flat?pic:canvas)
 }
 function info(){
   $$(r,'[data-view]').forEach(x=>pressed(x,x.dataset.view===view||x.dataset.view==='open'&&status.pick>=0));
   $$(r,'[data-part]').forEach(x=>pressed(x,+x.dataset.part===status.pick));
   $$(r,'[data-tip]').forEach(x=>x.hidden=+x.dataset.tip!==status.pick||isHero);
   const signed=Math.round(((status.yaw%360)+360)%360)%360;
   desc.textContent=(status.pick>=0&&!isHero?'':flat?'固定视图　/　'+labels[view]:'水平 '+signed+'°　·　'+(status.tilt<0?'仰角 ':'俯角 ')+Math.round(Math.abs(status.tilt))+'°'+(status.split?'　/　分解示意':''));
   v.dataset.angle=signed+','+Math.round(status.tilt);
   v.dataset.state=view;v.dataset.piece=status.pick;
 }
 function paint(){
   redraw=0;if(!visible())return;
   if(flat){
     const k=data[view]?view:'start';
     if(pic.dataset.frame!==k){pic.src=data[k];pic.dataset.frame=k;pic.alt=QSpace.specs[model].title+' · '+labels[k]+(status.pick>=0?' · '+titles[status.pick]:'')}
   }else{
     try{shared.paint(status,v.clientWidth,v.clientHeight,Math.min(devicePixelRatio||1,1.8))}
     catch{disabled=true;return staticMode()}
   }
   info()
 }
 function schedule(){
   if(!redraw&&visible())redraw=requestAnimationFrame(paint)
 }
 function go(k,animate=true){
   stop();const next=angles[k];if(!next)return;
   view=k;status.pick=['a','b','c'].indexOf(k);
   const [to,tilt,amount]=next,from={...status},span=((to-status.yaw)%360+540)%360-180;
   function end(){status.yaw=to;status.tilt=tilt;status.split=amount;paint()}
   if(flat||!animate||reduced.matches||document.hidden){end();return}
   let first=0;
   function step(t){
    if(!visible())return;
    if(!first)first=t;
    const f=clamp((t-first)/440,0,1),ease=f*f*(3-2*f);
    status.yaw=from.yaw+span*ease;status.tilt=from.tilt+(tilt-from.tilt)*ease;status.split=from.split+(amount-from.split)*ease;
    if(f===1||document.hidden||$(document,'dialog[open]')){tween=0;end();return}
    paint();tween=requestAnimationFrame(step)
   }
   tween=requestAnimationFrame(step)
 }
 function staticMode(){stop();flat=true;if(!data[view]){
  const diff=k=>Math.abs(((angles[k][0]-status.yaw)%360+540)%360-180)+Math.abs(angles[k][1]-status.tilt)*.4;
  view=status.pick>=0?'abc'[status.pick]:status.split>.5?'open':['start','front','side','back'].sort((a,b)=>diff(a)-diff(b))[0];
 }prepare();go(view,false)}
 function start(){
   active=api;
   if(flat||!ensure())staticMode();
   else{
    prepare();
    if(!visited&&isHero&&!reduced.matches){status.yaw=home-16;status.tilt=10;paint();go('start')}
    else paint()
   }
   visited=true;observer.observe(v)
 }
 function leave(){
  stop();down=null;observer.disconnect();if(active===api)active=null;
  if(angles[view]){[status.yaw,status.tilt,status.split]=angles[view]}
  v.replaceChildren()
 }
 const observer=new ResizeObserver(schedule),api={start,leave,staticMode};
 const begin=act(r,'begin');if(begin&&!r.nextElementSibling?.classList.contains('scene'))begin.hidden=true;
 key.onclick=()=>{if(flat&&ensure()){flat=false;prepare();go(view,false)}else staticMode()};
 act(r,'restore').onclick=()=>go('start');
 $$(r,'[data-view]').forEach(x=>x.onclick=()=>go(x.dataset.view));
 $$(r,'[data-part]').forEach(x=>x.onclick=()=>go(+x.dataset.part===status.pick?'open':'abc'[+x.dataset.part]));
 const free=()=>{if(status.pick<0)view='drag';status.split=Math.round(status.split)};
 v.addEventListener('pointerdown',e=>{
   if(flat||!e.isPrimary||e.button!==0)return;
   if(tween&&angles[view])go(view,false);v.setPointerCapture(e.pointerId);v.focus({preventScroll:true});
   down={id:e.pointerId,x:e.clientX,y:e.clientY,a:status.yaw,b:status.tilt,moved:false};
   v.classList.add('held')
 });
 v.addEventListener('pointermove',e=>{
  if(!down||down.id!==e.pointerId||flat)return;
  const x=e.clientX-down.x,y=e.clientY-down.y;
  if(!down.moved&&Math.hypot(x,y)<5)return;
  down.moved=true;free();
  status.yaw=down.a-x*220/v.clientWidth;status.tilt=clamp(down.b+y*125/v.clientHeight,-62,76);schedule()
 });
 v.addEventListener('pointerup',e=>{
   if(!down||down.id!==e.pointerId)return;
   const click=!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<5;
   down=null;v.classList.remove('held');if(v.hasPointerCapture(e.pointerId))v.releasePointerCapture(e.pointerId);
   if(!flat&&click&&!isHero){
    const b=v.getBoundingClientRect(),k=shared.hit((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);
    if(k!==-1)go(k===status.pick?'open':'abc'[k])
   }
 });
 for(const k of ['lostpointercapture','pointercancel'])v.addEventListener(k,()=>{down=null;v.classList.remove('held')});
 v.addEventListener('keydown',e=>{
  if(flat)return;
  if(e.key==='Escape'){e.preventDefault();r.focus({preventScroll:true});return}
  if(e.key==='0'){go('start');return}
  const move={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[e.key];
  if(!move)return;
  e.preventDefault();e.stopPropagation();if(tween&&angles[view])go(view,false);stop();free();status.yaw+=move[0];status.tilt=clamp(status.tilt+move[1],-62,76);schedule()
 });
 r.addEventListener('q:show',start);r.addEventListener('q:leave',leave)
}
function vote(r){
 let val=-1;const opts=$$(r,'[data-opt]'),check=act(r,'judge');
 function set(i){
  val=i;opts.forEach((o,j)=>pressed(o,i===j));check.disabled=i===-1;
  note(r,i===-1?'':'先和同桌交换理由，再核对。');r.removeAttribute('data-result')
 }
 opts.forEach((o,j)=>o.onclick=()=>set(j));
 check.onclick=()=>{
   if(val===-1)return;const good=val===+$(r,'.answers').dataset.answer;
   r.dataset.result=good?'yes':'no';
   note(r,(good?'有依据。':'再想想。')+$(r,'[data-reply="'+val+'"]').innerText)
 };
 act(r,'again').onclick=()=>set(-1)
}
function network(r){
 const box=$(r,'.network-control'),a0=+box.dataset.a,b0=+box.dataset.b;
 let a=a0,b=b0,via=false;
 function draw(){
  const outputs=$$(box,'output');outputs[0].textContent=a;outputs[1].textContent=b;
  const p=(n,i)=>n<2?144:28+i*232/(n-1);
  const list=(n,x,c)=>Array.from({length:n},(_,i)=>'<circle cx="'+x+'" cy="'+p(n,i)+'" r="11" fill="var(--bg)" stroke="'+c+'" stroke-width="3"/>').join('');
  const line=(x,y,x2,y2)=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" stroke="currentColor" stroke-width="1.8" opacity="'+(via?.9:.62)+'"/>';
  let lines='',n=0;
  for(let i=0;i<a;i++)if(via){lines+=line(34,p(a,i),235,144);n++}else for(let j=0;j<b;j++){lines+=line(34,p(a,i),436,p(b,j));n++}
  if(via)for(let j=0;j<b;j++){lines+=line(235,144,436,p(b,j));n++}
  $(r,'.netlines').innerHTML='<svg viewBox="0 0 470 288" aria-hidden="true">'+lines+list(a,34,'var(--accent)')+list(b,436,'currentColor')+
   (via?'<rect x="211" y="120" width="48" height="48" rx="10" fill="var(--accent)"/><path d="M224 144h22m-11-11v22" stroke="var(--on-accent)" stroke-width="3"/>':'')+'</svg>';
  $(r,'.counts').textContent=a+(via?' ＋ ':' × ')+b+' ＝ '+n+' 条线';
  act(r,'via').textContent=via?'撤去中转':'加入中转';pressed(act(r,'via'),via);
  ['decA','incA','decB','incB'].forEach((k,i)=>act(r,k).disabled=[a===1,a===7,b===1,b===7][i])
 }
 act(r,'decA').onclick=()=>{a--;draw()};act(r,'incA').onclick=()=>{a++;draw()};act(r,'decB').onclick=()=>{b--;draw()};act(r,'incB').onclick=()=>{b++;draw()};
 act(r,'via').onclick=()=>{via=!via;draw()};act(r,'reset-net').onclick=()=>{via=false;a=a0;b=b0;draw()};draw()
}
function recipe(r){
 const fields=$$(r,'textarea'),keys=$$(r,'[data-chunk]');
 const highlight=k=>{fields.forEach((f,j)=>f.parentNode.classList.toggle('lit',k===j));keys.forEach((b,j)=>pressed(b,j===k))};
 keys.forEach((b,i)=>b.onclick=()=>{highlight(i);fields[i].focus();fields[i].select()});
 fields.forEach((f,i)=>{f.onfocus=()=>highlight(i);f.oninput=()=>{const left=f.maxLength-f.value.length;note(r,left<=20?'还能填写 '+left+' 个字符。':'');f.classList.toggle('edited',f.value!==f.defaultValue)}});
 fields.forEach(f=>{
  const longTip=()=>document.querySelector('#q-materials')?'长文用学生资料的「改写副本」或文本编辑器。':'长文请用文本编辑器。';
  f.addEventListener('beforeinput',ev=>{
   if(f.maxLength>0&&ev.cancelable&&ev.inputType.startsWith('insert')&&ev.data!=null&&ev.data.length+f.value.length-(f.selectionEnd-f.selectionStart)>f.maxLength){
    ev.preventDefault();note(r,'本栏最多 '+f.maxLength+' 字符，未写入。'+longTip())
   }
  });
  f.addEventListener('paste',ev=>{
   if(!ev.clipboardData||f.maxLength<1)return;
   const pasted=ev.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n');
   if(pasted.length+f.value.length-(f.selectionEnd-f.selectionStart)>f.maxLength){
    ev.preventDefault();
    note(r,'本栏最多 '+f.maxLength+' 字符，未粘贴。'+longTip())
   }
  })
 });
 const revert=act(r,'revert');
 if(revert){highlight(0);revert.onclick=()=>{fields.forEach(f=>{f.value=f.defaultValue;f.classList.remove('edited')});highlight(0);note(r,'已还原示范。')}}
 const draft=act(r,'draft');
 function read(partial=false){
  const missing=fields.find(x=>!x.value.trim());
  if(!fields.some(x=>x.value.trim())){fields[0].focus();note(r,'先写下你的第一句话。');return ''}
  if(!partial&&missing){missing.focus();note(r,'请补全'+fields.filter(x=>!x.value.trim()).map(x=>'“'+x.getAttribute('aria-label')+'”').join('、')+'。');return ''}
  return fields.map(x=>x.getAttribute('aria-label')+'　'+(x.value.trim()||'（待补）')).join('\n')
 }
 const title=r.dataset.label.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_');
 if(draft)draft.onclick=()=>{const text=read(true);if(text){dl(text+'\n',title+'-v1-草稿.txt');note(r,'请先重开草稿核对，然后请搭档复述。')}};
 act(r,'save').onclick=()=>{const text=read();if(text){dl(text+'\n',title+(draft?'-v2-修订稿':'')+'.txt');note(r,'请到下载目录重开，逐行核对。')}};
 act(r,'copy').onclick=async()=>{
  const text=read();if(!text)return;
  try{await navigator.clipboard.writeText(text);note(r,'已复制。请粘贴后核对。')}
  catch{note(r,'剪贴板不可用，请保存文字再打开。')}
 }
}
function order(r){
 const el=$(r,'.sequence'),items=()=>$$(el,'[data-order]');
 function show(){
  note(r,'');const all=items();
  all.forEach((x,i)=>{$(x,'b').textContent=i+1;act(x,'up').disabled=!i;act(x,'down').disabled=i===all.length-1})
 }
 for(const x of items())for(const k of ['up','down']){
  act(x,k).onclick=()=>{
   if(k==='up'&&x.previousElementSibling)x.previousElementSibling.before(x);
   else if(k==='down'&&x.nextElementSibling)x.nextElementSibling.after(x);
   show();const dest=act(x,k);(dest.disabled?act(x,k==='up'?'down':'up'):dest).focus()
  }
 }
 act(r,'verify').onclick=()=>{
   const all=items(),j=all.findIndex((x,i)=>+x.dataset.order!==i);
   if(j===-1)note(r,'顺序相符。挑相邻两步，解释为什么不能颠倒。');
   else note(r,'先回到第 '+(j+1)+' 格。'+$(all[j],'span[hidden]').textContent)
 };
 act(r,'shuffle').onclick=()=>{
  const a=items(),before=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  for(let j=0;j<2&&[a.every((x,i)=>i===+x.dataset.order),a.every((x,i)=>x===before[i])].some(Boolean);j++)a.push(a.shift());
  el.replaceChildren(...a);show()
 };show()
}
function media(r){
 const player=$(r,'video'),file=$(r,'input'),marks=$$(r,'[data-seek]'),time=$(r,'output');
 const controls=$$(r,'button[data-do]:not([data-do="unload"])');
 const initial=player.getAttribute('src')||'',poster=player.getAttribute('poster')||'';
 let url=initial,guided=false,usable=false,current=-1;
 function ready(b){
  usable=b;controls.forEach(x=>x.disabled=!b);
  marks.forEach(x=>{const valid=b&&+x.dataset.seek<player.duration;x.disabled=!valid;
   x.title=b&&!valid?'超过片段时长':'';if(!b)pressed(x,false)})
 }
 function update(force=false){
   const t=player.currentTime;time.textContent=url&&usable?(Math.floor(t*100+.00011)/100).toFixed(2)+' 秒':'';
   if(!url||!usable)return;
   let j=-1;marks.forEach((x,i)=>{if(!x.disabled&&t+.0000011>=+x.dataset.seek)j=i});
   if(!force&&j===current)return;current=j;
   marks.forEach((x,i)=>pressed(x,j===i&&guided));
   if(initial&&url!==initial)note(r,'临时片段。时点和原题仅适用于原样片。');
   else if(guided&&j>=0)note(r,$(r,'[data-cue="'+j+'"]').textContent);
   else note(r,marks.some(x=>x.disabled)?'灰色时点超出片长。':'先完整看一遍。点时刻看观察任务。')
 }
 function clear(reset=true){
  player.pause();player.removeAttribute('poster');player.removeAttribute('src');player.load();
  if(url.startsWith('blob:'))URL.revokeObjectURL(url);
  url='';guided=false;current=-1;time.textContent='';file.value='';ready(false);act(r,'unload').disabled=true;
  note(r,'材料仅在本窗口使用。');
  if(reset&&initial){if(poster)player.poster=poster;url=initial;player.src=url;player.load()}
 }
 file.onchange=()=>{
   const f=file.files[0];if(!f)return;
   clear(false);url=URL.createObjectURL(f);player.src=url;player.load();act(r,'unload').disabled=false;note(r,'正在读取本机片段…')
 };
 player.addEventListener('loadedmetadata',()=>{if(!url||player.currentSrc!==url)return;ready(true);update(true)});
 player.addEventListener('error',()=>{if(url){ready(false);note(r,'无法读取这个视频，请试浏览器支持的 MP4 或 WebM。')}});
 for(const evt of ['timeupdate','seeked','seeking','pause','ended','loadeddata'])player.addEventListener(evt,()=>update());
 marks.forEach(x=>x.onclick=()=>{guided=true;player.pause();player.currentTime=+x.dataset.seek;update(true)});
 for(const [k,t] of [['normal',1],['slow',.5]])act(r,k).onclick=()=>{
   player.playbackRate=t;player.play().catch(e=>{if(e.name!=='AbortError')note(r,'浏览器暂停了播放，可点画面下方播放。')})
 };
 act(r,'frames').onclick=()=>QFrames(r,player,()=>{guided=true;update(true)});
 act(r,'pause').onclick=()=>{player.pause();update(true)};act(r,'unload').onclick=()=>clear();
 addEventListener('pagehide',e=>{if(!e.persisted&&url.startsWith('blob:'))URL.revokeObjectURL(url)});
 if(url&&player.readyState>=1)player.dispatchEvent(new Event('loadedmetadata'));else note(r,url?'正在读取样片…':'材料仅在本窗口使用。')
}

const goBack=document.createElement('button');goBack.className='q-return';goBack.textContent='↩ 回到排错';goBack.hidden=true;
 document.querySelector('.q-head').insertBefore(goBack,document.querySelector('#q-full'));
 let returnTo=null;
 document.addEventListener('q:show',ev=>{
  if(returnTo&&ev.target.id!==returnTo.target)returnTo=null;
  goBack.hidden=!returnTo;
 });
 goBack.onclick=()=>{if(returnTo)LessonStage.goto(returnTo.from)};
const install={orbit:space,vote,network,media,order,write:recipe,recipe,
 focus(r){const b=act(r,'grid'),z=$(r,'.thirds');b.onclick=()=>{z.hidden=!z.hidden;b.textContent=z.hidden?'显示辅助线':'收起辅助线';pressed(b,!z.hidden)}},
 pair(r){const b=act(r,'reason'),z=$(r,'.because');b.onclick=()=>{z.hidden=!z.hidden;b.textContent=z.hidden?'看判断依据':'收起依据';b.setAttribute('aria-expanded',String(!z.hidden))}},
 branch(r){const target=$(r,'[data-review]');
   if(target)target.onclick=()=>{returnTo={from:r.id,target:target.dataset.review};LessonStage.goto(returnTo.target)};
   const bs=$$(r,'[data-branch]');function run(k){
    $(r,'.branch-blank').hidden=k!==-1;bs.forEach((b,j)=>pressed(b,k===j));$$(r,'[data-route]').forEach((v,j)=>v.hidden=j!==k)
   }bs.forEach((b,j)=>b.onclick=()=>run(j));$$(r,'[data-do="reroute"]').forEach((b,j)=>b.onclick=()=>{run(-1);bs[j].focus()})},
 recall(r){const bs=$$(r,'[data-flip]');function flip(b,open){b.setAttribute('aria-expanded',String(open));$(b,'.reverse').hidden=!open}
   bs.forEach(b=>b.onclick=()=>flip(b,$(b,'.reverse').hidden));act(r,'conceal').onclick=()=>bs.forEach(b=>flip(b,false))}
};
for(const r of $$(document,'.scene.system')){
 install[r.dataset.kind]?.(r);
 r.addEventListener('q:show',e=>{
  const n=e.detail.step;
  $$(r,'[data-go]').forEach(x=>pressed(x,x.dataset.go===r.id+'/'+n));
  $$(r,'[data-plane]').forEach(x=>x.classList.toggle('is-lit',n===1||+x.dataset.plane===n-2));
  $$(r,'.filmline i').forEach((x,j)=>x.classList.toggle('is-lit',j===n-1))
 })
}
})();
