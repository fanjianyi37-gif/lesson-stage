#!/usr/bin/env node
// Time real inputs on one trusted local deck. Keep this separate from recording.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{fileURLToPath}=require('node:url');
const {side,perform}=require('./visual_check.cjs');
const [deck,plan,dest,dim='1440x810x2',...rest]=process.argv.slice(2);
const check=(ok,why)=>{if(!ok)throw Error(why)};
const use='node action_check.cjs 课堂.html 操作.json 新记录.json [1440x810x2]';
if(deck==='--help'){console.log(use+'\n操作示例在 assets/example/actions.json。另看 references/checks.md。');process.exit(0)}
const round=n=>Math.round(n*10)/10;
function stats(times){
 const gaps=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b);
 return {samples:gaps.length,p95Ms:gaps.length?round(gaps[Math.ceil(.95*gaps.length)-1]):null,
    maxMs:gaps.length?round(gaps.at(-1)):null,over50:gaps.filter(n=>n>50).length,over100:gaps.filter(n=>n>100).length}
}
async function main(){
 check(deck&&plan&&dest&&!rest.length,use);
 check(/\.json$/i.test(dest)&&!fs.existsSync(dest),'请选择新的 .json 记录文件');
 const [width,height,dpr=1]=dim.split('x').map(Number);
 check(/^\d{3,4}x\d{3,4}(?:x[123](?:\.\d+)?)?$/.test(dim)&&width>=250&&height>=250&&width<=4096&&height<=4096&&dpr<=3&&width*height*dpr*dpr<=32000000,'尺寸格式如 1440x810x2');
 const items=JSON.parse(fs.readFileSync(plan,'utf8').replace(/^\uFEFF/,''));
 check(Array.isArray(items)&&items.length,'请写一组或多组操作，用数组包起来');
 const runs=items.map(t=>{
   check(t&&Object.keys(t).every(k=>['label','hash','actions','expect','visible','text','settle'].includes(k)),'支持 label、hash、actions、expect、visible、text、settle');
   const {text,...plan}=t;
   check(text===undefined||(typeof text==='string'&&text.trim()&&plan.visible),'text 需要完整的期望文字和 visible 目标');
   const v=side({...plan,file:path.resolve(deck)},'normal',false);
   check(v.actions.length&&v.settle>=100&&v.url.hash&&v.expect,'请写起点 hash、实际 actions、终点 expect，每次操作要停留至少 100 毫秒');
   check(v.expect!==v.url.hash||v.visible,'地址不变时，请用 visible 指定操作后可见的结果');
   return {...v,text}
 });
 let chromium;
 try{({chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'))}catch{throw Error('需要 Playwright，或设置 PLAYWRIGHT_PATH')}
 const opts={headless:true,args:['--mute-audio']},browser=await chromium.launch({...opts,channel:'chrome'}).catch(()=>chromium.launch(opts));
 const viewport={width,height},out={file:path.basename(deck),testedUTC:new Date().toISOString(),viewport,dpr,browser:browser.version(),errors:[],runs:[],
   method:'离线单独开页，等初始画面安定，从操作前最后一次画面回调到终点检查结束，记录相邻回调间隔。每个动作中每类事件首次出现至第二次回调的时间另列。包含输入与等待，不含冷开、截图或录屏。按动作分别统计三维回执，在同一动作中主动停住也会拉长回执间隔。渲染回执与屏幕刷新分别判断。'};
 try{
  for(const v of runs){
    const p=await browser.newPage({viewport,deviceScaleFactor:dpr,offline:true,serviceWorkers:'block',acceptDownloads:false,reducedMotion:'no-preference',locale:'zh-CN'});
    const notes=new Set(),events=[],error=s=>out.errors.push(v.label+'　'+s);
    p.setDefaultTimeout(5300);
    p.on('pageerror',()=>error('页面脚本报错'));
    p.on('request',r=>{if(/^https?:/i.test(r.url()))notes.add('已阻止联网')});
    p.on('popup',q=>{error('此操作打开另一窗口');q.close().catch(()=>{})});
    p.on('dialog',d=>{error('出现交互对话框');d.dismiss().catch(()=>{})});
    try{
     await p.addInitScript(()=>{
       const trial=window.__qAction={frames:[],rendered:{},input:1,entered:{},before:null,stageMoves:[],hidden:false,active:false};
       document.addEventListener('DOMContentLoaded',()=>document.documentElement.setAttribute('data-qm-timing',''),{once:true});
       document.addEventListener('scroll',e=>{
         if(!trial.active||e.target?.id!=='q-stage'||!document.body.classList.contains('qm'))return;
         if(matchMedia('(max-aspect-ratio:6/5),(max-width:759px),(max-height:480px)').matches)return;
         if(e.target.scrollLeft||e.target.scrollTop)trial.stageMoves.push({input:trial.input,x:e.target.scrollLeft,y:e.target.scrollTop})
       },true);
       document.addEventListener('visibilitychange',()=>{if(document.hidden&&trial.active)trial.hidden=true});
       document.addEventListener('qm:frame',e=>{
         if(!trial.active)return;
         const key=[trial.input,e.target.id||e.target.dataset.model,e.detail.view,e.detail.engine].join('/');
         (trial.rendered[key]||=[]).push(performance.now())
       });
       // Keep the preceding callback. Otherwise a stalled first frame can disappear from the result.
       const tick=()=>{const now=performance.now();if(trial.active)trial.frames.push(now);else trial.before=now;requestAnimationFrame(tick)};
       for(const type of ['keydown','pointerover','pointerdown','pointerup','click'])addEventListener(type,()=>{
         if(!trial.active)return;
         const id=trial.input+'/'+type;
         if(trial.entered[id])return;
         const event=trial.entered[id]={input:trial.input,type,at:performance.now()};
         requestAnimationFrame(()=>requestAnimationFrame(()=>{event.end=performance.now()}))
       },true);
       requestAnimationFrame(tick)
     });
     await p.goto(v.url.href,{waitUntil:'domcontentloaded',timeout:35000});
     await p.waitForTimeout(Math.max(1500,v.settle));
     check(new URL(p.url()).hash===v.url.hash,'起点与计划不一致');
     if(v.visible&&await p.locator('css='+v.visible).isVisible())notes.add('目标在操作前已经可见。改用能区分前后的状态，或另核实操作的中间反馈。');
     await p.evaluate(()=>{
       if(!window.LessonStage||document.hidden||document.body.classList.contains('qm-static'))throw Error('需要可见并启用完整动效的标准舞台');
       const q=window.__qAction;
       if(q.before==null)throw Error('操作前尚无画面回调');
       q.frames=[q.before];q.active=true
     });
     const settle=async()=>{
       await p.waitForTimeout(v.settle);
       if(events.length<v.actions.length)await p.evaluate(()=>window.__qAction.input++);
       const u=new URL(p.url());
       check(u.protocol==='file:'&&fileURLToPath(u)===fileURLToPath(v.url),'操作离开原文件')
     };
     const info=await perform(p,viewport,v,notes,events,settle);
     if(v.text!==undefined){
       const actual=await p.locator('css='+v.visible).innerText();
       const tidy=s=>s.trim().replace(/\s+/g,' ');
       check(tidy(actual)===tidy(v.text),'结果文字不符，请核对选择和实际反馈')
     }
     const probe=await p.evaluate(()=>{
       const q=window.__qAction;q.active=false;
       return {...q,normal:!document.hidden&&!document.body.classList.contains('qm-static'),
         moving:!!document.querySelector('.qm-outgoing,.scene:not([hidden]) [data-model][data-moving="true"]')}
     });
     check(probe.normal&&!probe.hidden&&probe.frames.length>5,'采样不足、页面转入后台或动效被关闭');
     if(probe.stageMoves.length)error('投影整体滚动，检查焦点及标注位置。起始偏移 '+JSON.stringify(probe.stageMoves[0]));
     if(probe.moving)notes.add('在切页或教具运动中结束，可适当延长 settle');
     const frames=stats(probe.frames),modelFrames=Object.entries(probe.rendered).map(([key,ts])=>{
        const split=key.indexOf('/');
        return {input:+key.slice(0,split),name:key.slice(split+1),count:ts.length,intervals:stats(ts)}
     });
     const responses=Object.values(probe.entered).map(e=>({input:e.input,type:e.type,toSecondRafMs:e.end==null?null:round(e.end-e.at)}));
     if(responses.some(e=>e.toSecondRafMs==null))notes.add('有事件未等到第二次画面回调，需延长等待');
     if(frames.over50)notes.add('有超过 50 毫秒的间隔，检查最慢的一步和首次操作');
     out.runs.push({label:v.label,from:v.url.hash,to:info.hash,inputs:v.actions.length,settle:v.settle,frames,responses,modelFrames,stageMoves:probe.stageMoves,notes:[...notes]});
     console.log(v.label,'最长',frames.maxMs,'ms，超过 100 ms',frames.over100,'次',...notes)
    }catch(e){error(e.message.split('\n')[0].slice(0,230))}
    finally{await p.close()}
  }
  fs.writeFileSync(dest,JSON.stringify(out,null,2)+'\n',{flag:'wx'});
  if(out.errors.length){console.error(out.errors.join('\n'));process.exitCode=1}
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1})

