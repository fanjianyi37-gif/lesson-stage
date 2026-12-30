'use strict';
// Serialized by Playwright. Only inspect our own settled lecture components.
// CSS geometry is shared by the action recorder and the static projection test.
// Only the latter decodes the JPEG it was already writing to disk.
function inspectDetail(){
  const fail=[],warn=[],probes=[],out={fail,warn,probes};
  const body=document.body;
  if(!body?.matches('body.qm')||!window.LessonStage?.current)return out;
  const v2=body.dataset.lectureVersion==='2',state=LessonStage.current();
  const sc=document.getElementById(state.id),step=String(state.step);
  if(!sc||(!v2&&!sc.querySelector('[data-observe]')))return out;
  const all=(q,n=sc)=>[...n.querySelectorAll(q)],rect=n=>n.getBoundingClientRect(),css=(n,k)=>getComputedStyle(n,k);
  const check=(ok,msg)=>{if(!ok&&!fail.includes(msg))fail.push(msg)};
  const visible=n=>{
    if(!n||!n.getClientRects().length||css(n).visibility!=='visible')return false;
    const r=rect(n);if(r.width<.5||r.height<.5)return false;
    let alpha=1;
    for(let p=n;p;p=p.parentElement)if((alpha*=Number(css(p).opacity))<.05)return false;
    return true
  };
  const opaque=color=>color&&color!=='none'&&!/transparent|^rgba\([^)]+, 0\)$| \/ 0\)$/.test(color);
  const painted=s=>s&&s.display!=='none'&&s.visibility==='visible'&&+s.opacity>.05&&
    !['none','normal'].includes(s.content);
  const bg=s=>s.backgroundImage!=='none'||opaque(s.backgroundColor);
  const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1.5&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1.5;
  const probe=(name,color,x,y,w,h)=>{
    if(color&&[x,y,w,h].every(Number.isFinite)&&w>0&&h>0)probes.push({name,color,x:x+scrollX,y:y+scrollY,w,h});
  };
  // Sampling a transition would misreport an intentional fade as missing ink.
  const moving=n=>n.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect?.getComputedTiming().endTime<Infinity);
  if(document.querySelector('.qm-outgoing')||all('.qm-track,.qm-study,.qm-guide').some(moving)){
    warn.push('切页或标注尚在过渡，延长 settle 再验静止画面');return out
  }
  if(v2){
    const wide=sc.hasAttribute('data-wide');
    const strip=sc.querySelector('.qm-phase-line');
    if(sc.dataset.phase){
      const stops=all('.qm-phase-line span');
      check(wide?!visible(strip):visible(strip)&&stops.length===+sc.dataset.phase&&
        stops.at(-1)?.getAttribute('aria-current')==='step'&&stops.filter(e=>e.hasAttribute('aria-current')).length===1,
        '跨页任务阶段不符或提前显示后续阶段');
      if(visible(strip)){
        const title=sc.querySelector('h2');
        if(visible(title))check(!overlaps(rect(strip),rect(title)),'任务进度压到标题');
      }
    }
    const foot=document.querySelector('.q-foot'),head=document.querySelector('.q-head');
    if(foot&&css(foot).position==='sticky'&&!document.querySelector('dialog[open]')){
      check(css(foot).pointerEvents!=='none','窄窗底栏空白处会点到下层操作');
      for(const button of all('#q-next,#q-prev',foot)){
        const r=rect(button);
        check(r.bottom<=innerHeight+1&&r.top>=-1&&r.right<=innerWidth+1&&r.left>=-1,'窄窗翻页按钮显示不全');
        check(css(foot).bottom!=='auto','窄窗导航没有吸附底边');
      }
    }
    if(foot&&head&&css(foot).position==='absolute'){
      const focus=all('[data-keep-clear],.qm-phase-line,.qm-pass,.qm-guide .qm-step-link,.qm-guide .qm-target,.qm-guide [data-caution]').filter(visible);
      const controls=all('button,a,#q-pages,.qm-term',foot).concat(all('button,a',head)).filter(visible);
      for(const node of focus){
        const box=rect(node);
        check(!controls.some(n=>overlaps(box,rect(n))),'教学主体压住导航 '+(node.id||node.className));
      }
      const column=sc.querySelector('.qm-instructions');
      if(visible(column)&&column.scrollHeight>column.clientHeight+4)warn.push('左侧说明需要滚动，优先精简或拆步，复核最后一行和完成标准');
    }
    if(!wide&&sc.dataset.phase){
      const labels=sc.dataset.phases.split('|'),phase=Number(sc.dataset.phase);
      const parts=all('.qm-phase-line>[role=listitem]');
      check(parts.length===phase&&parts.every((n,i)=>visible(n)&&n.textContent===String(i+1)+labels[i].trim()&&
        (n.getAttribute('aria-current')==='step')===(i+1===phase)),'任务阶段与页内步骤混淆或提前露出下一阶段');
    }
    for(const track of all('.qm-track')){
      const mode=track.dataset.walk||sc.dataset.walk;
      if(!['sequence','browse'].includes(mode))continue;
      const rows=all(':scope>button[data-go]',track);
      if(wide){check(!visible(track),'全图仍露出步骤栏');continue}
      const active=rows.filter(n=>n.getAttribute('aria-current')==='step'),row=active[0];
      check(active.length===1&&row.dataset.go===sc.id+'/'+step,'当前步骤与指令行不符');
      if(!row)continue;
      for(const n of rows){
        const blocked=n.disabled||n.closest('[hidden],[inert]')||css(n).display==='none'||css(n).visibility==='hidden'||
          (n.tabIndex<0&&css(n).pointerEvents==='none');
        if(mode==='sequence'){
          if(Number(n.dataset.go.split('/')[1])>state.step)check(!visible(n),'带练提前显示后续步骤');
          check(blocked,'顺讲步骤仍可直接点击');
        }
        if(mode==='browse')check(visible(n)&&!blocked,'浏览步骤被隐藏或锁定');
        if(n!==row)check(!visible(n.querySelector('small')),'其他步骤的说明没有退出');
      }
      const ink=row.querySelector('b>i'),hint=row.querySelector('small');
      check(visible(row)&&visible(ink),'当前步骤标题不可见');
      if(hint)check(visible(hint)&&hint.scrollHeight<=hint.clientHeight+2,'当前操作说明不可见或被裁切');
      const a=css(row,'::after'),number=css(row,'::before'),r=rect(row);
      check(painted(number)&&opaque(number.color)&&number.content!=='""'&&
        (!row.hasAttribute('data-number')||Number(row.dataset.number)===state.step),'当前步骤编号不可见或与进度不符');
      check(painted(a)&&bg(a)&&parseFloat(a.width)>0&&parseFloat(a.height)>0,'当前步骤竖线不可见');
      if(painted(a))probe('步骤竖线',opaque(a.backgroundColor)?a.backgroundColor:a.color,
        r.left+parseFloat(a.left)-2,r.top+parseFloat(a.top),parseFloat(a.width)+4,parseFloat(a.height));
      if(ink){
        const s=css(ink);
        check(s.backgroundImage!=='none','步骤标题缺少笔刷');
        const lines=[...ink.getClientRects()].filter(q=>q.width>1&&q.height>1);
        if(lines.length>1)check(s.boxDecorationBreak==='clone'||s.webkitBoxDecorationBreak==='clone','换行后笔刷没有逐行绘制');
        const brush=sc.dataset.tone==='action'?'#241a0e':s.getPropertyValue('--qm-gold');
        for(const q of lines)probe('步骤笔刷',brush,q.left,q.top,q.width,q.height);
      }
    }
    for(const pass of all('.qm-pass'))check(visible(pass)===(!wide&&state.step===Number(sc.dataset.steps||1)),'完成提示出现的时机不对');
    for(const guide of all('.qm-guide')){
      const row=sc.querySelector('.qm-track>button[aria-current=step][data-shot]');
      const shots=all('.qm-target[data-shot]',guide).filter(visible);
      check(shots.length===1&&row&&shots[0].dataset.shot===row.dataset.shot,'实际显示的底图与步骤不符');
      check(!!row?.hasAttribute('data-expand')===wide,'当前步骤没有切换到相应的图幅');
      if(wide){
        const tip=guide.querySelector('.qm-explain-button');
        check(visible(tip),'全图没有说明入口');
        if(visible(tip))check(!all('.q-foot button,.q-head button',document).some(b=>visible(b)&&overlaps(rect(tip),rect(b))),'全图说明按钮与导航按钮重叠');
      }
    }
    const drawer=document.querySelector('.qm-drawer'),fold=document.querySelector('.qm-hide');
    if(parseFloat(css(body).paddingLeft)>0&&!body.classList.contains('qm-fold')){
      check(visible(fold)&&visible(drawer),'章节栏或收起按钮没有显示')
    }
    if(visible(fold)){
      const closed=body.classList.contains('qm-fold');
      check(fold.getAttribute('aria-expanded')===String(!closed)&&visible(drawer)!==closed,'章节收放状态不符');
      if(closed){
        const mark=document.querySelector('.qm-mini .qm-mark[aria-current=location]');
        check(visible(mark)&&painted(css(mark,'::before'))&&bg(css(mark,'::before')),'收起后找不到当前章节');
      }
    }
    if(visible(drawer)){
      const parts=all('.qm-part[aria-current=location]',drawer),pages=all('.qm-page[aria-current=page]',drawer),item=pages[0];
      const dot=parts[0]?.querySelector(':scope>i'),badge=parts[0]?.querySelector(':scope>span');
      check(parts.length===1&&visible(dot)&&bg(css(dot))&&css(dot).boxShadow!=='none','当前章节光点不可见');
      check(visible(badge)&&bg(css(badge)),'当前章节标签底色不可见');
      check(pages.length===1&&item.dataset.page===sc.id,'章节栏当前页标识不符');
      if(item&&!item.closest('.qm-items[hidden],.qm-leaves[hidden]')){
        const s=css(item,'::before');
        check(visible(item)&&painted(s)&&bg(s)&&parseFloat(s.width)>0&&parseFloat(s.height)>0,'当前页竖线不可见');
      }
    }
  }

  // Compare to the painted image, not the enclosing button or its letterbox.
  function imageBox(img){
    const q=rect(img),s=css(img),iw=img.naturalWidth,ih=img.naturalHeight;
    let {left:x,top:y,width:w,height:h}=q;
    for(const edge of ['Left','Top','Right','Bottom']){
      const pad=parseFloat(s['padding'+edge])+parseFloat(s['border'+edge+'Width']);
      if(edge==='Left')x+=pad;if(edge==='Top')y+=pad;
      if(edge==='Left'||edge==='Right')w-=pad;else h-=pad;
    }
    if(s.objectFit!=='fill'){
      const k=s.objectFit==='none'?1:s.objectFit==='cover'?Math.max(w/iw,h/ih):
        Math.min(w/iw,h/ih,s.objectFit==='scale-down'?1:Infinity);
      const [ox,oy]=s.objectPosition.split(' ');
      const offset=(v,q)=>v?.endsWith('%')?parseFloat(v)*q/100:parseFloat(v)||0;
      x+=offset(ox,w-iw*k);y+=offset(oy,h-ih*k);w=iw*k;h=ih*k;
    }
    return {x,y,w,h}
  }
  const targets=all('[data-observe] .qm-target,.qm-guide .qm-target');
  const zoom=v2&&document.querySelector('#q-lightbox[open] #q-picture');
  if(zoom){
    const buttons=all('[data-zoom]').filter(visible),button=buttons[0];
    if(buttons.length===1&&button.closest('.qm-study,.qm-guide')){
      const photo=zoom.querySelector('img'),original=button.querySelector('img');
      check(visible(photo)&&photo.naturalWidth&&photo.currentSrc===original?.currentSrc,'放大图不对应当前画面');
      const pins=button.dataset.zoom==='clean'?[]:all('[data-pin][data-open]',button);
      const actual=all('[data-pin]',zoom);
      const key=n=>n.dataset.pin+' '+all('.qm-tag',n).map(t=>t.dataset.full||t.textContent).join(' ');
      check(actual.length===pins.length&&pins.every((n,i)=>key(n)===key(actual[i])),'放大图丢失标注或带入其他步骤的答案');
      if(actual.length)targets.push(zoom);
    }
  }
  for(const target of targets){
    if(target.closest('.qm-guide')&&!visible(target))continue;
    const img=target.querySelector(target===zoom?'img':'.qm-surface>img'),video=target.querySelector(':scope>video');
    const frame=target===zoom?'none':target.closest('[data-frame]')?.dataset.frame;
    const corners=['::before','::after'].map(k=>css(target,k));
    if(!['plain','none'].includes(frame)){
      check(corners.every(s=>painted(s)&&s.backgroundImage!=='none'),'底图取景角缺失');
      const s=corners[0],r=rect(target),x=r.left+parseFloat(s.left),y=r.top+parseFloat(s.top);
      for(const i of [0,1])for(const j of [0,1]){
        probe('取景角'+(j?'下':'上')+(i?'右':'左'),s.color,
          x+(i?parseFloat(s.width)-11:-2),y+(j?parseFloat(s.height)-11:-2),13,13)
      }
    }
    if(video){check(visible(video)&&!video.error&&video.readyState>=1&&video.videoWidth>0,'视频控件或元数据未就绪');continue}
    if(!visible(img)||!img.naturalWidth){check(false,'标注对应的底图未显示');continue}
    const picture=imageBox(img),marks=[],labels=[];
    const plane=target===zoom?zoom.querySelector('.qm-detail-plane'):target;
    const protectedAreas=(plane?.dataset.avoid||'').split(';').filter(Boolean).map(zone=>{
      const [x,y,w,h]=zone.trim().split(/\s+/).map(Number);
      return {left:picture.x+x*picture.w/100,top:picture.y+y*picture.h/100,
              right:picture.x+(x+w)*picture.w/100,bottom:picture.y+(y+h)*picture.h/100}
    });
    for(const pin of all(target===zoom?'[data-pin]':'[data-pin][data-focus]',target)){
      const active=target===zoom||pin.dataset.focus===step;
      check(pin.hasAttribute('data-open')===active,'标记状态与步骤不符');
      if(!active){check(!visible(pin),'其他步骤的框选仍可见');continue}
      if(!visible(pin)){check(false,'当前框选不可见');continue}
      const r=rect(pin),s=css(pin),[x,y,w,h]=pin.dataset.pin.trim().split(/[\s,]+/).map(Number);
      const delta=Math.max(Math.abs(r.x-picture.x-x*picture.w/100),Math.abs(r.y-picture.y-y*picture.h/100),
        Math.abs(r.width-w*picture.w/100),Math.abs(r.height-h*picture.h/100));
      check(delta<=2,'框选偏离底图坐标 '+Math.round(delta)+'px');
      const border=parseFloat(s.borderTopWidth)>0&&!['none','hidden'].includes(s.borderTopStyle)&&opaque(s.borderTopColor);
      const shadow=s.boxShadow.match(/^((?:rgba?|color)\([^)]+\))\s+\S+\s+\S+\s+\S+\s+([.\d]+)px/);
      const outline=s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0&&opaque(s.outlineColor);
      check(border||outline||shadow&&opaque(shadow[1])&&+shadow[2]>0,'框选没有可见描边');
      const color=border?s.borderTopColor:outline?s.outlineColor:shadow?.[1];
      for(const [name,y] of [['上',r.top],['下',r.bottom]])probe('框选'+name+'沿',color,r.left,y-4,r.width,8);
      marks.push(r);
      for(const tag of all('.qm-tag',pin)){
        if(tag.hasAttribute('data-index')){
          const list=target===zoom?zoom:target.closest('.qm-guide');
          check(list&&all('.qm-key-list>span',list).some(n=>visible(n)&&n.textContent===tag.dataset.index+tag.dataset.full),'标签缩为编号后缺少完整图例');
        }else check(visible(tag),'框选标签未显示');
        if(visible(tag))labels.push(rect(tag));
      }
    }
    for(const [i,r] of labels.entries()){
      check(!marks.some(m=>overlaps(m,r)),'标签压住框选区域');
      check(!protectedAreas.some(m=>overlaps(m,r)),'标注文字遮挡读数或操作保护区');
      check(!labels.slice(0,i).some(m=>overlaps(m,r)),'标注文字相互遮挡');
      const panned=target===zoom&&zoom.querySelector('[data-large]');
      const fits=panned?r.left>=picture.x-1&&r.right<=picture.x+picture.w+1&&r.top>=picture.y-1&&r.bottom<=picture.y+picture.h+1:
        r.left>=-1&&r.right<=innerWidth+1&&r.top+scrollY>=-1&&r.bottom+scrollY<=document.documentElement.scrollHeight+1;
      check(fits,'标注文字超出画面');
    }
    const study=target.closest('.qm-study');if(!study)continue;
    const panel=study.querySelector('[data-detail="'+step+'"]');
    if(panel)check(visible(panel),'当前说明或局部图不可见');
    const crop=panel?.querySelector('.qm-crop'),lines=all('.qm-pointer[data-open] path',target);
    if(!crop){check(!lines.length,'无局部图时仍显示引线');continue}
    const tile=crop.querySelector('canvas');
    check(visible(crop)&&(visible(tile)||css(crop).backgroundImage!=='none'),'局部图未显示');
    const line=lines[0],pin=marks[0];
    if(!pin||lines.length!==1||!line.getScreenCTM()||!line.getTotalLength()){check(false,'未找到连接框选与局部图的引线');continue}
    const point=t=>line.getPointAtLength(t*line.getTotalLength()).matrixTransform(line.getScreenCTM());
    const a=point(0),b=point(1),q=rect(crop),s=css(line);
    check(visible(line.closest('svg'))&&s.visibility==='visible'&&+s.opacity>.05&&opaque(s.stroke)&&+s.strokeOpacity>.05&&parseFloat(s.strokeWidth)>0,'引线不可见');
    check(Math.hypot(a.x-pin.right,a.y-pin.top-pin.height/2)<=2&&Math.hypot(b.x-q.left,b.y-q.top-q.height/2)<=2,'引线没有对齐框选与局部图');
  }
  return out
}

// Take tiny samples from an existing CSS-pixel (DPR 1) full-page capture.
// JPEG chroma subsampling affects hairlines. Require a cluster, allow a wide
// colour tolerance, and leave ambiguous cases to visual review.
async function sampleDetail({jpeg,probes}){
  const img=new Image();img.src='data:image/jpeg;base64,'+jpeg;await img.decode();
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
  const samples=[];
  for(const {name,color,x,y,w,h} of probes){
    const l=Math.max(0,Math.floor(x)),t=Math.max(0,Math.floor(y)),
      width=Math.min(img.naturalWidth,Math.ceil(x+w))-l,height=Math.min(img.naturalHeight,Math.ceil(y+h))-t;
    if(width<1||height<1){samples.push({name,hits:0,area:1});continue;}
    canvas.width=width;canvas.height=height;
    ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
    const [r,g,b]=ctx.getImageData(0,0,1,1).data;
    ctx.drawImage(img,l,t,width,height,0,0,width,height);
    const pixels=ctx.getImageData(0,0,width,height).data;
    let hits=0;
    for(let i=0;i<pixels.length;i+=4){
      const d=Math.hypot(pixels[i]-r,pixels[i+1]-g,pixels[i+2]-b);
      if(d<114)hits++;
    }
    samples.push({name,hits,area:width*height});
  }
  return samples
}

// Exercise the real controls from an intermediate step after the main run.
// Single-slide decks and narrow layouts need no desktop chapter rail.
async function navigationCheck(page,faults){
  const sample=await page.evaluate(()=>{
    if(!document.body.matches('body.qm[data-lecture-version="2"]'))return;
    const scenes=[...document.querySelectorAll('#q-stage>.scene')].filter(n=>+n.dataset.steps>1);
    const chosen=scenes.find(n=>+n.dataset.steps>=3&&n.querySelector('.qm-guide'))||
      scenes.find(n=>n.querySelector('.qm-guide,.qm-study'))||scenes.find(n=>n.querySelector('.qm-track'))||scenes[0];
    if(!chosen)return;
    const step=[3,2].find(s=>chosen.querySelector('[data-pin][data-focus="'+s+'"]'))||Math.min(3,+chosen.dataset.steps);
    return {id:chosen.id,step}
  });
  if(!sample)return;
  const {id,step}=sample,expected='#'+id+'/'+step,tested=[];
  const restore=()=>page.evaluate(({id,step})=>LessonStage.goto(id,step),sample);
  const assert=async label=>{
    const status=await page.evaluate(async()=>{
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const {id,step}=LessonStage.current();
      return {id,step,hash:location.hash,menu:!!document.querySelector('dialog[open]')}
    });
    tested.push(label);
    if(status.hash!==expected||status.id!==id||status.step!==step||status.menu){
      faults.add(expected+' '+label+' 未保留当前步骤或未关闭目录，实际 '+status.hash);
      if(status.menu)await page.keyboard.press('Escape');
      await restore()
    }
    const {fail}=await page.evaluate(inspectDetail);
    fail.forEach(m=>faults.add(expected+' '+label+' '+m));
  };
  await restore();
  await page.locator('#q-open').click();
  await page.locator('#q-index nav button[aria-current=page]').click();
  await assert('目录重选本页');
  const picture=page.locator('#q-stage>.scene:not([hidden]) :is(.qm-guide,.qm-study) .qm-target:not([hidden]) .qm-surface[data-zoom]').first();
  if(await picture.isVisible()){
    await picture.click();
    if(!await page.locator('#q-lightbox[open]').isVisible())faults.add(expected+' 放大图没有打开');
    else{
      const verifyZoom=async label=>{
        const width=await page.locator('#q-picture img').evaluate(async n=>{
          await n.decode().catch(()=>{});
          // The modal's dimensions are only known after showModal and ResizeObserver.
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
          return n.getBoundingClientRect().width
        });
        const {fail}=await page.evaluate(inspectDetail);
        fail.forEach(m=>faults.add(expected+' '+label+' '+m));tested.push(label);
        return width
      };
      const width=await verifyZoom('核对放大图'),tool=page.locator('#q-lightbox .qm-enlarge');
      if(await tool.count()){
        await tool.click();
        if(await verifyZoom('放大细节')<=width+1)faults.add(expected+' 放大细节没有变大');
        await tool.click();
        if(Math.abs(await verifyZoom('恢复全图')-width)>1)faults.add(expected+' 恢复全图后尺度不符');
      }
      await page.keyboard.press('Escape');await assert('退出放大图')
    }
  }
  const fold=page.locator('.qm-hide');
  if(await fold.isVisible()){
    await page.locator('.qm-page[aria-current=page]').click();
    await assert('章节栏重选本页');
    const active=page.locator('.qm-part[aria-current=location]');
    await active.click();await assert('重选本章');
    if(await active.getAttribute('aria-expanded')==='false'){
      await page.locator('.qm-part[aria-current=location]+.qm-part-toggle').click();
      await assert('展开本章');
      if((await active.getAttribute('aria-expanded'))!=='true')faults.add(expected+' 当前章节未重新展开');
    }
    const preview=page.locator('.qm-part:not([aria-current])+.qm-part-toggle').first();
    if(await preview.isVisible()){
      const before=await preview.getAttribute('aria-expanded');
      await preview.click();await assert('预览其他章节');
      if((await preview.getAttribute('aria-expanded'))===before)faults.add(expected+' 预览开关未响应');
      await preview.click();await assert('关闭预览');
    }
    for(const close of [true,false]){
      await fold.click();
      if((await fold.getAttribute('aria-expanded'))!==String(!close))faults.add(expected+' 章节开关未响应');
      await assert(close?'折起章节':'展开章节')
    }
  }
  return {hash:expected,tested}
}
module.exports={inspectDetail,sampleDetail,navigationCheck};
