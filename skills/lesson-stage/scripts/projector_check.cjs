#!/usr/bin/env node
// Local, optional Playwright smoke test for trusted decks made with assets/stage.html.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const {pathToFileURL} = require('node:url');
const {inspectDetail,sampleDetail,navigationCheck}=require('./detail_check.cjs');
const [file, dir, ...sizes] = process.argv.slice(2);
if (!file || !dir || file === '--help') {
  console.log('node projector_check.cjs 课件.html 新检查目录 [1280x720 1024x768 390x844 ...]');
  process.exit(file === '--help' ? 0 : 1);
}
function dimension(s) {
  const v = /^(\d{3,4})x(\d{3,4})$/.exec(s);
  if (!v || +v[1] < 250 || +v[2] < 250 || +v[1] > 4096 || +v[2] > 4096) throw Error('无效尺寸 '+s);
  return { width:+v[1], height:+v[2] };
}
async function launch(){
  let chromium;
  try { ({chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright')); }
  catch(err){throw Error('需 Node.js 和 Playwright。可将 PLAYWRIGHT_PATH 指向已安装的 playwright 包，或改用人工走查。')}
  const opts={headless:true,args:['--mute-audio']};
  try { return await chromium.launch(opts); }
  catch(err) {
    try { return await chromium.launch({...opts,channel:'chrome'}); }
    catch(second){throw Error('找不到可用的 Chromium 或 Chrome。请在已配置的电脑运行，或人工走查。'+second.message.slice(0,250))}
  }
}
async function inspect(browser,url,size,report) {
  const p=await browser.newPage({viewport:dimension(size),offline:true,locale:'zh-CN',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
    p.setDefaultTimeout(4500);
    const faults=new Set(), alerts=new Set();
    p.on('pageerror',e=>faults.add(e.message.slice(0,220)));
    p.on('request',r=>{if(/^https?:/i.test(r.url()))alerts.add('尝试联网 '+new URL(r.url()).hostname)});
    p.on('requestfailed',r=>{if(/^file:/i.test(r.url()))alerts.add('本地资源请求失败 '+r.url().split('/').at(-1).slice(0,100))});
    p.on('dialog',d=>{alerts.add('演示出现未处理弹框');d.dismiss().catch(()=>{})});
    p.on('popup',q=>q.close().catch(()=>{}));
    await p.goto(url,{waitUntil:'domcontentloaded',timeout:15000});
    const order=await p.evaluate(()=>{
      if(!window.LessonStage)return [];
      return [...document.querySelectorAll('#q-stage > .scene')].flatMap(el=>Array.from({length:Number(el.dataset.steps||1)},(_,j)=>[el.id,j+1]));
    });
    if(!order.length)throw Error('未检测到本技能的 stage.html 演示框架。其他课件请用相应的实测方式。');
    const results=[], destination=path.join(dir,size);
    fs.mkdirSync(destination);
    for(let j=0;j<order.length;j++){
      const [id,step]=order[j], expected='#'+id+'/'+step;
      if(j)await p.locator('#q-next').click();
      const info=await p.evaluate(async()=>{
        const sc=document.querySelector('#q-stage>.scene:not([hidden])'), r=e=>e.getBoundingClientRect();
        if(!sc)return {hash:location.hash,fail:['找不到可见课页'],warn:[]};
        await document.fonts.ready;
        const shown=el=>Boolean(el.getClientRects().length && getComputedStyle(el).visibility!=='hidden');
        const pics=[...sc.querySelectorAll('img')].filter(i=>shown(i)||i.closest('.qm-guide .qm-target:not([hidden])'));
        const wait=pics.map(i=>i.decode());
        for(const video of sc.querySelectorAll('.qm-guide .qm-target:not([hidden]) video')){
          if(!video.error&&!video.readyState)wait.push(new Promise(done=>{
            for(const event of ['loadedmetadata','error'])video.addEventListener(event,done,{once:true})
          }));
        }
        await Promise.race([Promise.allSettled(wait),new Promise(ok=>setTimeout(ok,1200))]);
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
        const hash=location.hash, fail=[], warn=[], out=LessonStage.current();
        const foot=document.querySelector('.q-foot'), head=document.querySelector('.q-head');
        const fixed=getComputedStyle(foot).position==='absolute', b=r(sc);
        const scroll= Math.max(0,document.documentElement.scrollHeight-innerHeight);
        if(!fixed&&scroll>2&&innerWidth>innerHeight)warn.push('横屏需滚动 '+scroll+'px，请核对首屏和反馈');
        const tag=e=>(e.id?'#'+e.id:e.localName)+' '+(e.innerText||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,25);
        if(document.querySelectorAll('#q-stage>.scene:not([hidden])').length!==1 || out.id!==sc.id)fail.push('可见课页数量或定位错误');
        if(document.documentElement.scrollWidth>innerWidth+2)fail.push('页面横向溢出');
        if(fixed && document.documentElement.scrollHeight>innerHeight+2)fail.push('投影页纵向溢出');
        for(const img of pics)if(!img.naturalWidth)fail.push('图片未显示 '+tag(img));
        // For full-bleed art, test whether it intercepts controls. For true buttons,
        // check the actual visible control, not the bounding box of its entire row.
        const controls=[...document.querySelectorAll('.q-head button,.q-foot button,.q-head a,.q-foot a')].filter(shown);
        for(const click of controls){
          const q=r(click),x=q.left+q.width/2,y=q.top+q.height/2;
          if(!q.width||!q.height||click.disabled)continue;
          if(q.left<-1||q.right>innerWidth+1)warn.push('导航横向越界 '+tag(click));
          if(y<0||y>=innerHeight)continue;
          const hit=document.elementFromPoint(x,y);
          if(!click.contains(hit))warn.push('导航中心可能被遮住 '+tag(click));
        }
        for(const btn of sc.querySelectorAll('.qm-track>button small')){
          if((btn.getAttribute('aria-hidden')==='false')!==btn.closest('button').hasAttribute('aria-current'))fail.push('当前步骤与读屏状态不一致');
        }
        for(const group of sc.querySelectorAll('.qm-road')){
          const bs=[...group.querySelectorAll(':scope>button')],ix=bs.findIndex(q=>q.hasAttribute('aria-current'));
          if(bs.some((q,i)=>q.classList.contains('passed')!==(i<ix)))fail.push('流程节点与当前步骤错位');
        }
        for(const a of sc.querySelectorAll('.qm-arc')){
          const free=a.hasAttribute('data-explore');
          const b=a.querySelector(free?':scope>button[aria-pressed="true"]':':scope>button[aria-current]'),line=a.querySelector('.qm-ray');
          if(free){
            const chosen=[...sc.querySelectorAll('[data-choice]')].filter(n=>!n.hidden);
            if(!b||a.querySelectorAll(':scope>button[aria-pressed="true"]').length!==1||chosen.length!==1||chosen[0].dataset.choice!==b.dataset.pick||a.dataset.selected!==b.dataset.pick)fail.push('总图选项与说明不符');
          }
          if(!b||!line||!shown(b))continue;
          const x=r(a),v=r(b),angle=Math.atan2(v.top+v.height/2-x.top-x.height/2,v.left+v.width/2-x.left-x.width/2);
          const deg=Number(line.style.transform.match(/rotate\(([-.0-9]+)deg/)?.[1]);
          if(line.hidden||!Number.isFinite(deg)||Math.cos(angle-deg*Math.PI/180)<.998)fail.push('导图连线没有指向当前节点');
        }
        const k=String(out.step);
        for(const node of sc.querySelectorAll('[data-observe]')){
          for(const pin of node.querySelectorAll('[data-pin][data-focus]')){
            if(pin.hasAttribute('data-open')!==(pin.dataset.focus===k))fail.push('图上标记与步骤不符');
          }
          for(const detail of node.querySelectorAll('[data-detail]')){
            if(detail.hasAttribute('data-open')!==(detail.dataset.detail===k)||detail.inert===(detail.dataset.detail===k))fail.push('说明和特写状态不符');
          }
        }
        for(const shot of sc.querySelectorAll('[data-take]')){
          if(sc.querySelector('[data-sequence]')&&shot.hidden===(shot.dataset.take===k))fail.push('机位与取景图不符');
        }
        for(const item of sc.querySelectorAll('[data-prediction] button[data-answer]')){
          if(item.disabled!==(out.step>=Number(item.closest('[data-prediction]').dataset.prediction||2)))fail.push('预测按钮的锁定与揭示步不符');
        }
        const bounded=[...sc.querySelectorAll('h1,h2,h3,p,li,td,th,label,button,textarea,input,a,img,video,canvas,svg[role=img],time')].filter(shown);
        for(const el of bounded) {
          const box=r(el);
          if(!box.width||!box.height)continue;
          if(box.left<b.left-2||box.right>b.right+2||box.top<b.top-2||box.bottom>b.bottom+2)warn.push('超出画面 '+tag(el));
          else if(fixed && (box.top<r(head).bottom-1 || box.bottom>r(foot).top+1)){
            const art=el.matches('canvas[aria-hidden=true]')&&getComputedStyle(el).pointerEvents==='none';
            const overlap=controls.some(n=>{const q=r(n);return q.left<box.right&&q.right>box.left&&q.top<box.bottom&&q.bottom>box.top});
            if(!art&&(overlap||!el.matches('button,a')))warn.push('靠近或占用导航区 '+tag(el));
          }
          if(el.matches('button,input,textarea,a')&&shown(el)&&!el.disabled&&!el.closest('[inert]')){
            const x=box.left+box.width/2,y=box.top+box.height/2;
            if(x>=0&&x<innerWidth&&y>=0&&y<innerHeight){
              const hit=document.elementFromPoint(x,y);
              if(!el.contains(hit)&&!hit?.closest('label')?.contains(el)&&!(hit?.closest('.q-foot')&&!fixed))warn.push('操作中心可能被遮挡 '+tag(el));
            }
          }
          if(el.clientWidth && el.scrollWidth>el.clientWidth+3 && !el.matches('svg,input,textarea'))warn.push('内部横向溢出 '+tag(el));
          if(el.matches('p,li,button,label,h1,h2,h3,td,th') && parseFloat(getComputedStyle(el).fontSize)<14)warn.push('正文或操作文字小于14px，请核对 '+tag(el));
        }
        return {hash,page:out.page,step:out.step,scroll,mode:fixed?'projection':'reflow',fail,warn};
      });
      results.push(info);
      if(info.hash!==expected || info.step!==step)faults.add('前进预期 '+expected+' 实际 '+info.hash);
      if(info.scroll>2){
        await p.evaluate(()=>window.scrollTo(0,0));
        await p.screenshot({path:path.join(destination,String(j+1).padStart(3,'0')+'-first.jpg'),type:'jpeg',quality:88});
      }
      const detail=await p.evaluate(inspectDetail);
      info.fail.push(...detail.fail);info.warn.push(...detail.warn);
      const jpeg=await p.screenshot({path:path.join(destination,String(j+1).padStart(3,'0')+'.jpg'),type:'jpeg',quality:88,fullPage:true});
      if(detail.probes.length){
        info.samples=await p.evaluate(sampleDetail,{jpeg:jpeg.toString('base64'),probes:detail.probes});
        const absent=v=>!v||v.hits<Math.min(4,v.area*.02);
        for(const [i,sample] of info.samples.entries()){
          if(!absent(sample))continue;
          // A sticky footer can mask part of a long scrolling capture.
          // Revisit that spot in a real viewport, without hiding any controls.
          const probe=detail.probes[i];
          if(info.mode==='reflow'&&info.scroll>2&&probe&&probe.name===sample.name){
            const offset=await p.evaluate(async y=>{
              scrollTo(0,Math.max(0,y-innerHeight*.45));
              await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
              return scrollY
            },probe.y+probe.h/2);
            if(offset>0){
              const extra=await p.screenshot({type:'jpeg',quality:90});
              const [recheck]=await p.evaluate(sampleDetail,{jpeg:extra.toString('base64'),probes:[{...probe,y:probe.y-offset}]});
              sample.scrolled={offset,hits:recheck?.hits||0};
              await p.evaluate(()=>window.scrollTo(0,0));
              if(!absent(recheck)){
                fs.writeFileSync(path.join(destination,String(j+1).padStart(3,'0')+'-scroll-'+i+'.jpg'),extra);
                continue
              }
            }
          }
          info.warn.push(sample.name+' 在截图中未检出足够的目标色，请检查遮挡、对比和自定义颜色');
        }
      }
      for(const x of info.fail)faults.add(expected+' '+x);
      for(const x of info.warn)alerts.add(expected+' '+x);
    }
    if(!await p.isDisabled('#q-next'))faults.add('末页仍可前进');
    for(let j=order.length-2;j>=0;j--){
      await p.locator('#q-prev').click();
      const expected='#'+order[j].join('/'), got=await p.evaluate(()=>location.hash);
      if(got!==expected)faults.add('回退预期 '+expected+' 实际 '+got);
    }
    if(!await p.isDisabled('#q-prev'))faults.add('第一页仍可回退');
    await p.click('#q-open');
    if(!await p.isVisible('#q-index[open]'))faults.add('目录没有打开');
    await p.keyboard.press('Escape');
    if(await p.isVisible('#q-index[open]'))faults.add('目录未关闭');
    if(order.length>1) {
      await p.keyboard.press('ArrowRight');
      if(await p.evaluate(()=>location.hash)!=='#'+order[1].join('/'))faults.add('右键失败');
      await p.reload({waitUntil:'domcontentloaded'});
      if(await p.evaluate(()=>location.hash)!=='#'+order[1].join('/'))faults.add('刷新位置错误');
    }
    let navigation;
    try{navigation=await navigationCheck(p,faults)}
    catch(e){faults.add('页内步骤保留检查失败 '+e.message.split('\n')[0])}
    report.push({size,states:order.length,failures:[...faults],review:[...alerts],results,navigation});
    console.log(size, order.length+' 主线画面，'+faults.size+' 项错误，'+alerts.size+' 项待肉眼复核');
    for(const m of [...faults,...alerts].slice(0,6))console.log('  '+m);
    if(faults.size)process.exitCode=1;
  }finally{await p.close()}
}
(async()=>{
  const list=[...new Set(sizes.length?sizes:['1280x720','1024x768','390x844'])];list.forEach(dimension);
  if(!fs.statSync(file).isFile() || !/\.html?$/i.test(file))throw Error('需要本地 HTML 文件');
  if(fs.existsSync(dir))throw Error('请另取一个未使用的检查目录');
  const url=pathToFileURL(path.resolve(file)).href, browser=await launch(),report=[];
  try{
    fs.mkdirSync(dir);
    for(const v of list){
      try{await inspect(browser,url,v,report)}
      catch(e){report.push({size:v,failures:[e.message]});console.error(v,e.message);process.exitCode=1}
    }
    fs.writeFileSync(path.join(dir,'results.json'),JSON.stringify(report,null,2),{flag:'wx'});
    console.log('截图和结果已写入 '+path.resolve(dir)+'。请另测自由交互、内容正确性和学习效果。');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
