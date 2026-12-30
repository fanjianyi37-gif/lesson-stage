#!/usr/bin/env node
// Normal-motion, offline key traversal for trusted decks made by build.py.
// No recording, screenshots or CPU throttling. Each key gets its own measurement
// window, so long pauses on a single page cannot disappear into a lesson average.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const args=process.argv.slice(2),[file,report,dim='1440x810x2']=args.filter(x=>!x.startsWith('--'));
const switches=args.filter(x=>x.startsWith('--')),reverse=switches.includes('--reverse'),fallback=switches.includes('--no-webgl');
const hold=Number((switches.find(x=>x.startsWith('--hold='))||'--hold=1650').split('=')[1]);
if(!file||!report||args.includes('--help')){
 console.log('node motion_check.cjs 课堂.html 新报告.json [1440x810x2] [--reverse] [--hold=1650] [--no-webgl]');
 console.log('默认开启正常动画，逐次按右方向键，各停 1650 毫秒。单页可在 scene 加 data-motion-ms 延长采样。');
 console.log('检查帧回调间隔与响应异常。请另看中间画面、实操分支、实机和课堂可读性。');
 process.exit(args.includes('--help')?0:1)
}
const round=x=>Math.round(10*x)/10;
function stats(a){
 const s=[...a].sort((x,y)=>x-y),qt=q=>s.length?round(s[Math.ceil(s.length*q)-1]):null;
 return {samples:a.length,medianMs:qt(.5),p95Ms:qt(.95),maxMs:qt(1),
         over50:a.filter(n=>n>50).length,over100:a.filter(n=>n>100).length}
}
async function main(){
 const [w,h,dpr=1]=dim.split('x').map(Number);
 if(!/^\d{3,4}x\d{3,4}(?:x[123](?:\.\d+)?)?$/.test(dim)||w<250||w>4096||h<250||h>4096||dpr>3||w*h*dpr*dpr>32000000)throw Error('请用 宽x高 或 宽x高x像素比，例如 1440x810x2');
 if(!Number.isInteger(hold)||hold<600||hold>30000||switches.some(s=>!/^--(reverse|no-webgl|hold=\d+)$/.test(s)))throw Error('无效开关或停留时长。运行 --help 查看参数。');
 if(!/\.html?$/i.test(file)||!fs.statSync(file).isFile())throw Error('只接受受信任的本地 HTML 文件');
 if(!/\.json$/i.test(report)||fs.existsSync(report))throw Error('请选择尚不存在的 .json 报告路径');
 let chromium;
 try{({chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'))}
 catch(_){throw Error('请安装 Playwright，或把 PLAYWRIGHT_PATH 指向已有的 playwright 包目录。')}
 const opts={headless:true,args:['--mute-audio',...(fallback?['--disable-gpu','--disable-software-rasterizer','--disable-webgl','--disable-3d-apis']:[])]};
 const browser=await chromium.launch({...opts,channel:'chrome'}).catch(()=>chromium.launch(opts));
 const errors=[],notes=[],runs=[],gaps=[],response=[];
 const output={file:path.basename(file),testedUTC:new Date().toISOString(),browser:browser.version(),viewport:[w,h],dpr,holdMs:hold,
  reverse,webglDisabled:false,normalMotion:true,offline:true,errors,notes,runs,
  method:'相邻 requestAnimationFrame 回调入口的 performance.now() 差值。按键响应从 keydown 捕获到第二次绘制回调。冷开单列，页内和跨页分列。实时模型另计后台绘制回执或主线程渲染调用返回时间。',
  limits:'无头浏览器的调度采样，不能替代物理屏幕帧率、画质、拖动实测或学习效果。没有程序错误也可能发生卡顿。'};
 try{
   const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:dpr,offline:true,locale:'zh-CN',
      reducedMotion:'no-preference',serviceWorkers:'block'});
   page.on('pageerror',e=>errors.push(String(e.message).slice(0,220)));
   page.on('request',r=>{if(/^https?:/i.test(r.url()))notes.push('尝试联网 '+new URL(r.url()).hostname)});
   page.on('dialog',d=>{errors.push('出现未处理弹窗');d.dismiss().catch(()=>{})});
   page.on('popup',pp=>{errors.push('出现新窗口');pp.close().catch(()=>{})});
   await page.addInitScript(()=>{
     const probe=window.__lectureTiming={frames:[],tasks:[],prop:{},start:0,input:null,visible:true};
     document.addEventListener('DOMContentLoaded',()=>{document.documentElement.setAttribute('data-qm-timing','')},{once:true});
     document.addEventListener('qm:frame',e=>{
       const name=[e.target.id||e.target.dataset.model,e.detail.view,e.detail.engine].join('/');
       (probe.prop[name]||=[]).push(performance.now())
     });
     function frame(){probe.frames.push(performance.now());requestAnimationFrame(frame)}
     requestAnimationFrame(frame);
     addEventListener('visibilitychange',()=>{if(document.hidden)probe.visible=false});
     addEventListener('keydown',()=>{
       const act=probe.input={key:performance.now()};
       requestAnimationFrame(()=>requestAnimationFrame(()=>{act.after=performance.now()}))
     },true);
     probe.supportsTasks=!!globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask');
     if(probe.supportsTasks)new PerformanceObserver(events=>{
       for(const e of events.getEntries())probe.tasks.push([e.startTime,e.duration])
     }).observe({type:'longtask',buffered:true})
   });
   await page.goto(pathToFileURL(path.resolve(file)).href,{waitUntil:'domcontentloaded',timeout:45000});
   const order=await page.evaluate(()=>{
      if(!window.LessonStage)return [];
      return [...document.querySelectorAll('#q-stage>.scene')].flatMap(s=>{
         const dwell=Math.min(30000,Math.max(0,Number(s.dataset.motionMs)||0));
         return Array.from({length:Number(s.dataset.steps||1)},(_,i)=>({id:s.id,route:s.id+'/'+(i+1),dwell}))
      })
   });
   if(!order.length)throw Error('未识别本包生成的分步舞台');
   output.states=order.length;
   const line=reverse?[...order,...order.slice(0,-1).reverse()]:order;
   for(let i=0;i<line.length;i++){
     const dest=line[i],prev=line[i-1],key=i<order.length?'ArrowRight':'ArrowLeft';
     if(i){
       await page.evaluate(()=>{
         const v=window.__lectureTiming;v.start=performance.now();v.input=null;v.visible=!document.hidden;
         v.frames=v.frames.slice(-1);v.tasks=[];v.prop={}
       });
       await page.keyboard.press(key)
     }
     const ms=Math.max(i?hold:2400,dest.dwell);
     await page.waitForTimeout(ms);
     const snapshot=await page.evaluate(checkStills=>{
       const v=window.__lectureTiming,s=LessonStage.current(),t=v.input?.key??v.start;
       const frames=v.frames.filter(x=>x>=t),prior=v.frames.findLast(x=>x<t);
       if(prior!==undefined)frames.unshift(prior);
       const node=document.getElementById(s.id);
       const fcp=performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
       const painted=fcp!=null?frames.filter(x=>x>=fcp):[];
       return {fcp,paintedGaps:painted.slice(1).map((x,j)=>x-painted[j]),prop:Object.entries(v.prop).map(([name,times])=>[name,times.filter(n=>n>=t).map(n=>n-t)]),route:s.id+'/'+s.step,elapsed:performance.now()-t,
         gaps:frames.slice(1).map((x,j)=>x-frames[j]),tasks:v.supportsTasks?v.tasks.filter(([x])=>x>=t).map(([,ms])=>ms):null,
         next:v.input?.after!=null?v.input.after-v.input.key:null,visible:v.visible&&!document.hidden,
         static:document.body.classList.contains('qm-static'),outgoing:document.querySelectorAll('.qm-outgoing').length,
         models:[...node.querySelectorAll('[data-model]')].filter(el=>el.offsetWidth).map(el=>{
           const {model,view,renderer,ready,moving,draws}=el.dataset;
           const info={model,view,renderer,ready,moving,draws};
           if(checkStills){
             const seq=(el.dataset.views||'hero').split(/[,\s]+/).filter(Boolean);
             const expected=seq[Math.min(seq.length-1,s.step-1)];
             const img=el.firstElementChild,src=window.QObjectStills?.[model]?.[expected];
             const valid=img?.tagName==='IMG'&&img.complete&&img.naturalWidth>0&&img.naturalHeight>0&&img.src===src;
             const box=img?.getBoundingClientRect();
             const shown=!!box&&box.width>0&&box.height>0&&box.left<innerWidth&&box.right>0&&box.top<innerHeight&&box.bottom>0&&
               (img.checkVisibility?img.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}):getComputedStyle(img).visibility==='visible');
             info.still={expected,valid:!!valid,shown,matched:ready==='stills'&&view===expected&&!!valid&&shown&&
               !el.querySelector('canvas')&&moving!=='true'&&!draws}
           }
           return info
         })}
     },fallback);
     const {route,visible,models,tasks,outgoing}=snapshot;
     const row={kind:!i?'open':prev.id===dest.id?'step':'page',key:i?key:null,from:prev?.route||null,route,windowMs:round(snapshot.elapsed),
       ...stats(snapshot.gaps),keydownToSecondRafMs:snapshot.next==null?null:round(snapshot.next),
       taskDurationsMs:tasks?.map(round)??null,models,outgoing,
       modelFrames:snapshot.prop.filter(([,a])=>a.length).map(([name,a])=>({name,frames:a.length,firstMs:round(a[0]),
          intervals:stats(a.slice(1).map((x,k)=>x-a[k]))}))};
     if(!i){
       row.firstContentfulPaintMs=snapshot.fcp==null?null:round(snapshot.fcp);
       row.afterContentPaint=stats(snapshot.paintedGaps)
     }
     runs.push(row);
     if(route!==dest.route||!visible||!row.samples||snapshot.static||i&&snapshot.next==null){
       errors.push('采样无效，期望 '+dest.route+'，实际 '+route+'，可见 '+visible+'，简化动效 '+snapshot.static);break
     }
     if(fallback&&(models.some(m=>!m.still.matched)||row.modelFrames.length)){
       errors.push(route+' 未见与当前步骤匹配的固定视图，或后台仍在绘制。请检查 models 和 modelFrames。')
     }
     if(i){gaps.push(...snapshot.gaps);response.push(snapshot.next)}
     if(outgoing||models.some(m=>m.ready==='loading'||m.moving==='true'))notes.push(route+' 采样结束时动效或模型仍在进行，请延长当前页的采样时间');
     if(models.some(m=>m.ready==='stills')&&!fallback)notes.push(route+' 使用了固定视图，未测得实时三维');
     console.log(row.kind,route,'p95',row.p95Ms,'max',row.maxMs,'>50',row.over50,'key→raf2',row.keydownToSecondRafMs??'—')
   }
   output.navigation=stats(gaps);output.response=stats(response);
   output.slowest=runs.slice(1).sort((a,b)=>b.maxMs-a.maxMs).slice(0,6).map(({from,route,maxMs,over50})=>({from,route,maxMs,over50}));
   if(fallback){
     // Some Chrome builds accept --disable-webgl for a DOM canvas while a
     // transferred canvas continues to render. Test capabilities *after* timing.
     const gl=await page.evaluate(async()=>{
       const context=el=>{try{return !!el.getContext('webgl2')}catch{return false}};
       const html=context(document.createElement('canvas'));
       const offscreen=typeof OffscreenCanvas==='function'&&context(new OffscreenCanvas(8,8));
       const worker=typeof Worker==='function'&&await new Promise(resolve=>{
         const url=URL.createObjectURL(new Blob(['try{postMessage(typeof OffscreenCanvas==="function"&&!!new OffscreenCanvas(8,8).getContext("webgl2"))}catch{postMessage(false)}'],{type:'text/javascript'}));
         let task,timer;
         const done=res=>{clearTimeout(timer);task?.terminate();URL.revokeObjectURL(url);resolve(res)};
         try{task=new Worker(url);task.onmessage=e=>done(e.data);task.onerror=e=>{e.preventDefault();done(null)};timer=setTimeout(()=>done(null),3000)}
         catch{done(null)}
       });
       return {html,offscreen,worker}
     });
     const flat=runs.flatMap(row=>row.models);
     output.webglDisabled=Object.values(gl).every(ok=>ok===false);
     output.fallback={requested:true,webgl2Available:gl,modelSteps:flat.length,verifiedStills:flat.filter(m=>m.still.matched).length};
     if(!output.webglDisabled)errors.push('没有确认主画布、离屏画布及工作线程均无法创建 WebGL2 上下文。本次不能证明无 WebGL 时可用。');
     if(!flat.length)notes.push('没有在主线中看到可见的模型。这次未测固定视图。')
   }
   output.notes=[...new Set(notes)];
   if(output.navigation.over50)output.notes.push('翻页有超过 50 毫秒的回调间隔，按 slowest 逐个复查并复测。');
   fs.writeFileSync(report,JSON.stringify(output,null,2)+'\n',{flag:'wx'});
   console.log('翻页与步进',output.navigation,'错误',errors.length,'提醒',output.notes.length);
   if(errors.length)process.exitCode=1
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
