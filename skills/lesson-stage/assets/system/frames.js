/* Local six-sample viewer for lessons. The player and its exact time stay intact until a sample is chosen. */
(()=>{
'use strict';
const label=['并排看','叠起来','切成格','比同一格'];
const task=['哪两张之间变化最大？','下一个时刻，要往哪边找？','选一个格子，猜里面会出现什么。','同一格里，一直是同一件东西吗？'];
const cue=['从左到右，先看完一行，再看下一行。说出你看到的变化。','时间从前往后排。拖动这叠画面换个角度，看看每一层。','给每张图按同样的行列切开。下面挑一个位置，下一步只比这里。','换一个位置，比较下方的六个局部。点击时刻回原片检查。'];
const a=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const clip=(x,l,h)=>Math.max(l,Math.min(h,x));
function wait(v,evt,signal,start){
 return new Promise((resolve,reject)=>{
  if(signal.aborted)return reject(Error('cancelled'));
  const finish=ok=>{clearTimeout(alarm);v.removeEventListener(evt,yes);v.removeEventListener('error',no);
   signal.removeEventListener('abort',no);ok?resolve():reject(Error('decode'))};
  const yes=()=>finish(true),no=()=>finish(false),alarm=setTimeout(no,5500);
  v.addEventListener(evt,yes);v.addEventListener('error',no);signal.addEventListener('abort',no);start()
 })
}
async function samples(src,signal,progress){
 const v=document.createElement('video'),c=document.createElement('canvas'),ctx=c.getContext('2d');
 v.playsInline=true;v.muted=true;v.preload='auto';
 try{
  await wait(v,'loadeddata',signal,()=>{v.src=src;v.load()});
  const ratio=v.videoWidth/v.videoHeight,d=v.duration;
  if(!Number.isFinite(d)||!ratio||d<.1||!ctx)throw Error('duration');
  c.width=Math.round(Math.min(704,560*ratio));c.height=Math.round(c.width/ratio);
  const pictures=[];
  for(const i of a(6,i=>i)){
   const at=(i+.5)*d/6;
   await wait(v,'seeked',signal,()=>{v.currentTime=at});
   if(signal.aborted)throw Error('cancelled');
   ctx.drawImage(v,0,0,c.width,c.height);
   pictures.push({at,src:'url("'+c.toDataURL('image/jpeg',.9)+'")'});progress(i+1)
  }
  return {pictures,ratio,d}
 }finally{v.removeAttribute('src');v.load()}
}
window.QFrames=async function(r,player,onReturn){
 if(!player.currentSrc||document.querySelector('.fr-lab[open]'))return;
 player.pause();
 const modal=document.createElement('dialog'),abort=new AbortController();
 modal.className='fr-lab';modal.setAttribute('aria-label','六帧拆解');
 modal.innerHTML=`<div class="fr-head"><b>六帧拆解</b><span class="fr-stats"></span><button type="button" class="fr-close" autofocus>回到视频　×</button></div>
 <p class="fr-wait" role="status">正在读取当前视频…</p>
 <div class="fr-body" hidden>
 <div class="fr-middle">
  <div class="fr-tell">
    <div class="fr-tabs">${a(4,i=>'<button type="button" data-phase="'+i+'"><small>0'+(i+1)+'</small>'+label[i]+'</button>').join('')}</div>
    <div aria-live="polite"><h2></h2><p class="fr-task"></p></div>
    <div class="fr-selector" hidden><div class="fr-grid" role="group" aria-label="选择每张图上的同一位置"></div><select aria-label="按行和列选位置"></select></div>
  </div>
  <div class="fr-exhibit"><div class="fr-case" role="group"><div class="fr-world" aria-hidden="true"></div></div>
    <div class="fr-bar"><span></span><button type="button" class="fr-home">复位角度</button></div>
  </div>
 </div>
 <div class="fr-foot"><span class="fr-foot-note"></span><div class="fr-strip"></div></div>
 </div>`;
 document.body.append(modal);
 const q=key=>modal.querySelector(key),many=key=>Array.from(modal.querySelectorAll(key));
 const close=()=>{if(modal.open)modal.close()};
 const observer=new ResizeObserver(()=>layout());
 const stop=()=>{abort.abort();observer.disconnect();r.removeEventListener('q:leave',close);modal.remove()};
 let layout=()=>{};
 modal.addEventListener('close',stop,{once:true});q('.fr-close').onclick=close;
 r.addEventListener('q:leave',close,{once:true});
 modal.showModal();
 try{
  const {pictures,ratio,d}=await samples(player.currentSrc,abort.signal,n=>q('.fr-wait').textContent='正在从本机取样　'+n+' / 6');
  if(!modal.open||abort.signal.aborted)return;
  const grid=q('.fr-grid'),sel=q('.fr-selector'),stage=q('.fr-case'),deck=q('.fr-world'),strip=q('.fr-strip'),reset=q('.fr-home');
  const C=ratio>=1?4:3,R=12/C;
  let phase=0,square=C+Math.floor(C/2),yaw=-46,tilt=14,down=null;
  const asTime=t=>Number(t.toFixed(2))+' 秒';
  const coord=i=>'第 '+(Math.floor(i/C)+1)+' 行，第 '+(i%C+1)+' 列';
  q('.fr-stats').textContent='片长 '+asTime(d)+'　·　六等分，各取中点';
  q('.fr-wait').hidden=true;q('.fr-body').hidden=false;
  const rect=(n,cls,target)=>a(n,i=>{const b=document.createElement('div');b.className=cls;target.append(b);return b});
  function button(to,text,fn){
    const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;to.append(b);return b
  }
  function fill(el,i,j){
    el.style.backgroundImage=pictures[i].src;
    el.style.backgroundSize=j<0?'100% 100%':C*100+'% '+R*100+'%';
    el.style.backgroundPosition=j<0?'center':(j%C)/(C-1)*100+'% '+Math.floor(j/C)/(R-1)*100+'%'
  }
  grid.style.gridTemplateColumns='repeat('+C+',1fr)';grid.style.aspectRatio=ratio;
  grid.style.setProperty('--fr-aspect',ratio);grid.style.gridTemplateRows='repeat('+R+',minmax(0,1fr))';
  fill(grid,0,-1);
  const choose=sel.querySelector('select');
  for(let i=0;i<12;i++)choose.add(new Option(coord(i),String(i)));
  choose.onchange=()=>{square=Number(choose.value);highlight()};
  const targets=a(12,j=>{const b=button(grid,'',()=>{square=j;highlight()});b.setAttribute('aria-label',coord(j));return b});
  const panel=rect(6,'fr-plane',deck);
  panel.forEach((p,i)=>p.style.setProperty('--original',pictures[i].src));
  const tiles=panel.map((p,i)=>rect(12,'fr-tile',p).map((v,j)=>{
     v.style.width='calc('+100/C+'% + .35px)';v.style.height='calc('+100/R+'% + .35px)';
     v.style.left=j%C/C*100+'%';v.style.top=Math.floor(j/C)/R*100+'%';
     fill(v,i,j);return v
  }));
  const thumbs=pictures.map(({at},i)=>{
   const b=button(strip,'',()=>{player.pause();player.currentTime=at;onReturn();close()});
   b.setAttribute('aria-label','回到约 '+asTime(at));b.innerHTML='<i></i><b>'+asTime(at)+'</b>';return b.firstElementChild
  });
  const mark=rect(6,'fr-marker',stage);mark.forEach((x,i)=>x.textContent='0'+(i+1));
  function highlight(){
   choose.value=String(square);
   targets.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===square)));
   tiles.forEach(row=>row.forEach((b,j)=>b.classList.toggle('fr-chosen',j===square)));
   thumbs.forEach((el,i)=>{el.style.setProperty('--fr-aspect',ratio*(phase===3?R/C:1));fill(el,i,phase===3?square:-1)})
  }
  let bounds=null;
  function turn(){
    if(!phase||!bounds){deck.style.transform='none';return}
    const [w,h,cw,ch,depth]=bounds,a=Math.abs(yaw)*Math.PI/180,b=Math.abs(tilt)*Math.PI/180;
    const dim=phase>1?1.12:1,needW=dim*cw*Math.cos(a)+depth*Math.sin(a);
    const needH=dim*ch*Math.cos(b)+Math.sin(b)*(dim*cw*Math.sin(a)+depth*Math.cos(a));
    const z=Math.min(1,(w-10)/needW,(h-10)/needH);
    deck.style.transform='scale3d('+z+','+z+','+z+') rotateX('+tilt+'deg) rotateY('+yaw+'deg)'
  }
  layout=()=>{
    const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    const cols=w/h<ratio*.82?2:3,rows=6/cols;
    const gap=.08,rows0=h/rows,cols0=w/cols;
    const targetH=Math.min(rows0*(1-gap*2),cols0*(1-gap)/ratio);
    const length=Math.min(w*.50,h*.93),ch=Math.min(length/ratio,h*.59),cw=ch*ratio;
    const fw=phase?cw:targetH*ratio,fh=phase?ch:targetH;
    const pitch=Math.min(w*.114,h*.191);bounds=[w,h,cw,ch,5*pitch];
    for(let i=0;i<6;i++){
     const p=panel[i],x=phase?0:(((i%cols)+.5)*cols0-w/2),y=phase?0:(Math.floor(i/cols)+.5)*rows0-h/2;
     p.style.width=fw+'px';p.style.height=fh+'px';
     p.style.marginLeft=-fw/2+'px';p.style.marginTop=-fh/2+'px';
     p.style.transform='translate3d('+x+'px,'+y+'px,'+(phase?(2.5-i)*pitch:0)+'px)';
     mark[i].hidden=!!phase;mark[i].style.left=w/2+x-fw/2+'px';mark[i].style.top=h/2+y-fh/2+'px';
     for(let j=0;j<12;j++){
      const xgap=phase>=2?(j%C-(C-1)*.5)*fw/C*.14:0,ygap=phase>=2?(Math.floor(j/C)-(R-1)*.5)*fh/R*.14:0;
      tiles[i][j].style.transform='translate('+xgap+'px,'+ygap+'px)'
     }
    }
    turn()
  };
  function show(n){
   phase=n;down=null;stage.classList.remove('fr-held');modal.dataset.phase=n;
   sel.hidden=n<2;reset.hidden=!n;stage.tabIndex=n?0:-1;
   stage.setAttribute('aria-label',n?'拖转叠放的六帧，或用方向键旋转，按零复位':'从左到右排列的六个时刻');
   many('[data-phase]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
   q('h2').textContent=task[n];q('.fr-task').textContent=cue[n];
   q('.fr-bar span').textContent=n?'拖动或方向键转动　·　前早后晚':'每张图只代表一个时刻';
   q('.fr-foot-note').textContent=(n===3?'同一格':'六张全图')+'　/　选时刻回影片复看，取样时间为近似值。';
   highlight();layout()
  }
  const reorient=()=>{yaw=-46;tilt=14;turn()};reset.onclick=reorient;
  many('[data-phase]').forEach((b,j)=>b.onclick=()=>show(j));
  function angle(a,b){yaw=clip(a,-84,84);tilt=clip(b,-53,53);turn()}
  stage.onpointerdown=e=>{
   if(!phase||!e.isPrimary||e.button!==0)return;
   stage.setPointerCapture(e.pointerId);stage.focus({preventScroll:true});stage.classList.add('fr-held');
   down={x:e.clientX,y:e.clientY,a:yaw,b:tilt,id:e.pointerId}
  };
  stage.onpointermove=e=>{
   if(!down||e.pointerId!==down.id)return;
   angle(down.a+174*(e.clientX-down.x)/stage.clientWidth,down.b-106*(e.clientY-down.y)/stage.clientHeight)
  };
  stage.onpointercancel=stage.onlostpointercapture=stage.onpointerup=()=>{down=null;stage.classList.remove('fr-held')};
  modal.onkeydown=e=>{
   if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
   if(e.target===choose&&e.key!=='Escape')return;
   const u=e.key,d={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,8],ArrowDown:[0,-8]}[u];
   if(e.target===stage&&phase&&(d||u==='0')){
    e.preventDefault();e.stopPropagation();d?angle(yaw+d[0],tilt+d[1]):reorient()
   }else if(['ArrowLeft','ArrowRight','PageUp','PageDown'].includes(u)){
     e.preventDefault();e.stopPropagation();show(clip(phase+(['ArrowLeft','PageUp'].includes(u)?-1:1),0,3))
   }
  };
  show(0);observer.observe(stage);
 }catch{
   if(!abort.signal.aborted){q('.fr-body').hidden=true;q('.fr-wait').hidden=false;q('.fr-wait').textContent='这段视频暂时无法取样。请回到视频，用“定格”比较两个时刻。'}
 }
};
})();

