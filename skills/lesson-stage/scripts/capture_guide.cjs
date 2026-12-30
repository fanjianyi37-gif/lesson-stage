#!/usr/bin/env node
// Optional. Capture a trusted local teaching example, not a logged-in browser.
// All geometry comes from the observed state of the target, in the same crop.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const [source,config,dest,...extra]=process.argv.slice(2);
const ok=(c,m)=>{if(!c)throw new Error(m)};
const usage='node capture_guide.cjs 本机演示.html 取图.json 全新目录\n仅处理有权展示的本地 HTML。例见 assets/example/capture.json。产出图片与 guide.json，加入课源目录后再构建。';
if(source==='--help'){console.log(usage);process.exit(0)}
async function main(){
 ok(source&&config&&dest&&!extra.length&&/\.html?$/i.test(source),usage);
 ok(!fs.existsSync(dest),'请选择尚不存在的新目录');
 ok(fs.existsSync(path.dirname(path.resolve(dest)))&&fs.statSync(path.dirname(path.resolve(dest))).isDirectory(),'输出目录的父目录不存在，请先建立父目录');
 const {hash='',area,steps,size=[1440,810],...guide}=JSON.parse(fs.readFileSync(config,'utf8'));
 ok(typeof area==='string'&&area.trim()&&(!hash||/^#[^\s]+$/.test(hash))&&Array.isArray(steps)&&steps.length,'需要取图的 area 和步骤 steps');
 ok(Array.isArray(size)&&size.length===2&&size.every(n=>Number.isInteger(n)&&n>=240&&n<=3840),'size 需写 CSS 像素宽高');
 let chromium;
 try{({chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'))}
 catch{throw Error('取图需要 Playwright，请安装或用 PLAYWRIGHT_PATH 指向本机的 playwright 包。')}
 const options={headless:true,args:['--mute-audio']};
 const browser=await chromium.launch(options).catch(()=>chromium.launch({...options,channel:'chrome'}));
 const output={...guide,frames:{},steps:[]},pictures=[];
 try{
   const [width,height]=size,page=await browser.newPage({viewport:{width,height},deviceScaleFactor:2,offline:true,acceptDownloads:false,
     serviceWorkers:'block',locale:'zh-CN',reducedMotion:'reduce'});
   page.setDefaultTimeout(5000);
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('popup',p=>{errors.push('取图不应打开新窗口');p.close().catch(()=>{})});
   page.on('dialog',d=>{errors.push('需要先处理弹窗');d.dismiss().catch(()=>{})});
   const url=pathToFileURL(path.resolve(source));url.hash=hash;
   await page.goto(url.href,{waitUntil:'load',timeout:18000});
   const crop=page.locator('css='+area);
   for(const [index,step] of steps.entries()){
     const n=index+1;
     try{
       ok(step&&typeof step==='object'&&!Array.isArray(step),'请逐步填写说明与目标');
       const words=s=>typeof s==='string'&&s.trim();
       const {click=[],expect,alt,caption,frame,avoid=[],pins=[],...row}=step;
       ok(Array.isArray(click)&&click.every(words)&&Array.isArray(pins)&&Array.isArray(avoid)&&
          [expect,alt,row.text,row.label].every(words),'需有 label、text、alt、expect 和合法的操作');
       async function locate(root,field,key){
         const el=root.locator('css='+key);
         try{await el.waitFor({state:'visible'});return el}
         catch(err){
           const count=await el.count().catch(()=>-1);
           const how=count<0?'选择器无效':count===0?'找不到目标':count>1?'匹配到 '+count+' 处，只保留一处':'目标一直未显示';
           throw Error(field+' '+how+'。请检查 '+key)
         }
       }
       for(const key of click){
         const el=await locate(page,'click',key);
         await el.click().catch(()=>{throw Error('click 操作失败，请检查是否被遮挡或禁用 '+key)})
       }
       await page.mouse.move(0,0);
       const expected=await locate(page,'expect',expect);
       await locate(page,'area',area);
       await crop.scrollIntoViewIfNeeded();
       // A visible selector can already match at the start of a transition.
       // Do not let screenshot() fast-forward that transition after measurement.
       await crop.evaluate(async el=>{
         await document.fonts.ready;
         const paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
         await paint();
         const start=performance.now();
         for(;;){
           const running=el.getAnimations({subtree:true});
           for(let p=el.parentElement;p;p=p.parentElement)running.push(...p.getAnimations());
           const finite=running.filter(a=>a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime));
           if(!finite.length)break;
           if(performance.now()-start>5000)throw Error('截图范围内的动画未停，请用 expect 指向稳定的终态');
           await paint()
         }
         const photos=[el,...el.querySelectorAll('img')].filter(v=>v.tagName==='IMG'&&v.getClientRects().length&&
           getComputedStyle(v).visibility==='visible');
         await Promise.all(photos.map(async pic=>{
           if(!pic.complete)pic.loading='eager';
           try{
             await Promise.race([pic.decode(),new Promise((_,reject)=>setTimeout(reject,4000))]);
             if(!pic.complete||!pic.naturalWidth)throw Error()
           }catch{
             const name=pic.id?'#'+pic.id:(pic.alt||pic.getAttribute('src')?.split('/').pop()||'img').slice(0,68);
             throw Error('截图范围内的图片未能打开，请检查本地原图 '+name)
           }
         }));
         await paint()
       });
       const box=await crop.boundingBox();
       ok(box&&box.width>0&&box.height>0,'当前截图区域不可见');
       const measured=[{node:crop,r:box,target:area}];
       const frameBox=async(target,pad,field)=>{
         ok(typeof target==='string'&&target&&Number.isFinite(pad)&&pad>=0,'提供相对于 area 的 target 选择器和非负 pad 像素');
         const node=await locate(crop,field,target);
         const r=await node.boundingBox();
         ok(r&&r.x>=box.x-.5&&r.y>=box.y-.5&&r.x+r.width<=box.x+box.width+.5&&r.y+r.height<=box.y+box.height+.5,
           '定位对象超出截图范围 '+target);
         measured.push({node,r,target});
         const pct=(x,k)=>Math.round(10000*Math.min(1,Math.max(0,x/k)));
         const left=pct(r.x-box.x-pad,box.width),top=pct(r.y-box.y-pad,box.height);
         return [left,top,pct(r.x+r.width-box.x+pad,box.width)-left,pct(r.y+r.height-box.y+pad,box.height)-top].map(x=>x/100)
       };
       const rects=[];
       for(const {target,pad=2,...fields} of pins)rects.push({...fields,rect:await frameBox(target,pad,'pins.target')});
       const zones=[];for(const target of avoid)zones.push(await frameBox(target,1,'avoid'));
       const key='view'+n,file=key+'.jpg';
       const data=await crop.screenshot({type:'jpeg',quality:96,animations:'allow'});
       for(const {node,r,target} of measured){
         const after=await node.boundingBox();
         ok(after&&['x','y','width','height'].every(k=>Math.abs(after[k]-r[k])<.5),
           '截图期间位置发生变化 '+target+'，请用 expect 等到界面和标注目标都稳定')
       }
       ok(await expected.isVisible(),'截图结束时 expect 已失效 '+expect);
       ok(!errors.length,errors.join('，'));
       const meta={alt,frame,caption,...(zones.length?{avoid:zones}:{})};
       const twin=pictures.find(p=>p.data.equals(data)&&p.meta===JSON.stringify(meta));
       if(!twin){
         pictures.push({file,data,meta:JSON.stringify(meta),key});
         output.frames[key]={file:path.basename(path.resolve(dest))+'/'+file,...meta}
       }
       output.steps.push({...row,shot:twin?.key||key,...(rects.length?{pins:rects}:{})})
     }catch(err){throw Error('第 '+n+' 步取图失败。'+err.message.replace(/^locator\.evaluate: Error: /,'').split('\n')[0].slice(0,420))}
   }
 }finally{await browser.close()}
 fs.mkdirSync(dest);
 for(const {file,data} of pictures)fs.writeFileSync(path.join(dest,file),data,{flag:'wx'});
 fs.writeFileSync(path.join(dest,'guide.json'),JSON.stringify(output,null,2)+'\n',{flag:'wx'});
 console.log('已生成 '+pictures.length+' 张界面截图和 guide.json。检查图像、教学目标与遮挡后再构建。')
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
