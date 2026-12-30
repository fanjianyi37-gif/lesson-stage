#!/usr/bin/env node
// For trusted local HTML built by this skill. No external site, account or real clipboard access.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const [projector,handout,report]=process.argv.slice(2);
if(!projector||!handout||!report||projector==='--help'){
 console.log('用法　node student_check.cjs 学生投影.html 学生资料.html 新报告.json');
 process.exit(projector==='--help'?0:1)
}
const check=(value,message)=>{if(!value)throw Error(message)};
const clean=t=>t.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
const summary={localOnly:true,tests:[],failures:[],unverified:['实际系统剪贴板与下载权限','网站、共享权限与扫码','真机、打印和学生独立换题']};
async function launch(){
 let chromium;
 try{({chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'))}
 catch{throw Error('需要 Playwright，或把 PLAYWRIGHT_PATH 设为本机的 playwright 包目录。')}
 const options={headless:true,args:['--mute-audio']};
 return chromium.launch(options).catch(()=>chromium.launch({...options,channel:'chrome'}))
}
async function open(page,filename){
 await page.goto(pathToFileURL(path.resolve(filename)).href,{waitUntil:'domcontentloaded',timeout:20000});
 await page.evaluate(()=>document.fonts.ready)
}
async function width(page){
 const fits=await page.evaluate(()=>{
  const n=document.querySelector('.qr-room');
  return document.documentElement.scrollWidth<=innerWidth+2&&n&&n.scrollWidth<=n.clientWidth+2
 });
 check(fits,'画面或资料面板横向越界')
}
const button=k=>'[data-r="'+k+'"]';
const item=k=>'[data-open="'+k+'"]';
const identifiers=p=>p.locator('.qr-card').evaluateAll(cards=>cards.map(x=>x.dataset.open));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function all(stage){
 await stage.click('#q-materials');
 if(await stage.locator(button('all')).isVisible())await stage.click(button('all'));
 await stage.waitForSelector('.qr-card')
}
async function download(p,k){
 const [d]=await Promise.all([p.waitForEvent('download'),p.click(button(k))]);
 check(!(await d.failure()),'未收到浏览器下载文件');
 const v=fs.readFileSync(await d.path());await d.delete();
 check(v.length>0,'下载了空文件');
 return v
}
async function payload(p){
 const h=p.locator('.qr-article');
 return h.evaluate(el=>({
  title:el.querySelector('h1')?.textContent,edition:el.querySelector('.qr-kicker')?.textContent,
  purpose:el.querySelector('.qr-p')?.textContent,text:el.querySelector('.qr-doc')?.textContent,
  file:el.querySelector('.qr-picture')?.getAttribute('src'),
  site:el.querySelector('a')?.getAttribute('href'),fallback:el.querySelector('.qr-call')?.textContent
 }))
}
async function textUse(p,s,id){
 await p.click(button('copy'));
 await p.waitForSelector('[role=status]:visible');
 check(await p.evaluate(()=>window.testCopy)===s,'模拟复制不完整');
 await p.evaluate(()=>window.allowCopy=false);
 await p.click(button('copy'));
 const manual=p.locator('[role=status] textarea');
 check(clean(await manual.inputValue())===clean(s),'剪贴板被拒时手选内容和原文不同');
 await p.evaluate(()=>window.allowCopy=true);
 const data=await download(p,'save');
 check(data.equals(Buffer.from(s)),'下载文字和原文不同');
 await p.click('.qr-verify summary');
 await p.locator('[data-match]').setInputFiles({name:'check.txt',mimeType:'text/plain',buffer:data});
 await p.waitForFunction(()=>document.querySelector('.qr-result').textContent.includes('全文一致'));
 await p.locator('[data-compare]').fill('!'+s);
 await p.click(button('compare'));
 check((await p.textContent('.qr-result')).includes('第 1 行'),'错版未被识别');
 if(await p.locator(button('edit')).isVisible()){
  await p.click(button('edit'));
  const next=clean(s)+'\n仅供本机检查';
  await p.locator('.qr-edit').fill(next);
  check(clean((await download(p,'save-draft')).toString())===next,'改写副本尾部缺失');
  await p.click(button('original'));
  check((await payload(p)).text===s,'改写覆盖了原文')
 }
}
async function inspect(browser,w,h){
 const ctx=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:w,height:h},acceptDownloads:true,locale:'zh-CN',reducedMotion:'reduce'});
 const errors=[],log={viewport:w+'x'+h,items:0,texts:0,files:0,links:0,returnChecks:0};
 summary.tests.push(log);
 try{
  await ctx.addInitScript(()=>{
   window.allowCopy=true;
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{if(!window.allowCopy)throw Error('mock');window.testCopy=t}}})
  });
  const s=await ctx.newPage(),p=await ctx.newPage();
  for(const page of [s,p]){
   page.setDefaultTimeout(6000);
   page.on('pageerror',()=>errors.push('页面脚本报错'));
   page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push('发现自动联网请求')});
   page.on('dialog',d=>{errors.push('未预期弹窗');d.dismiss().catch(()=>{})})
  }
  await open(s,projector);await open(p,handout);
  check(await s.locator('#q-materials').isVisible(),'投影没有「课堂资料」入口');
  check(await p.locator('main.qr-loose').isVisible(),'第二个文件不是独立学生资料');
  const list=await identifiers(p);
  check(list.length&&new Set(list).size===list.length,'独立资料目录缺失或编号重复');
  check(!await p.locator(button('share')).count(),'独立资料不应带自指领用入口');
  await all(s);
  check(same(list,await identifiers(s)),'投影与学生资料目录不同');
  await width(s);await width(p);
  const scope=await s.evaluate(()=>LessonStage.current());
  for(const [i,id] of list.entries()){
   try{
    await s.click(item(id));await p.click(item(id));
    await p.waitForSelector('.qr-article');await s.waitForSelector('.qr-article');
    const a=await payload(p),b=await payload(s);
    check(same(a,b),'标题、课名、版本、用途、页码或内容不一致');
    await width(s);await width(p);
    if(a.text!==undefined){
     await textUse(p,a.text,id);
     log.texts++
    }else if(a.site){
     check(/^https:\/\//.test(a.site)&&a.fallback?.includes('断网时'),'外链缺少 HTTPS 或断网办法');
     check(await p.locator('.qr-article a').getAttribute('target')==='_blank','外链会替换资料');
     await p.click(button('copy'));check(await p.evaluate(()=>window.testCopy)===a.site,'复制的链接不对应');
     log.links++
    }else{
     const bytes=await download(p,'save');
     if(a.file){
      check(Buffer.from(a.file.slice(a.file.indexOf(',')+1),'base64').equals(bytes),'下载与画面中的文件不同');
      await p.waitForFunction(()=>{
       const x=document.querySelector('.qr-picture');
       return x.tagName==='IMG'?x.naturalWidth>0:x.readyState>=1&&x.videoWidth>0&&x.duration>0
      })
     }else check(bytes.subarray(0,5).toString()==='%PDF-'&&bytes.equals(await download(s,'save')),'PDF 文件头或内容不同');
     log.files++
    }
    log.items++;
    for(const page of [s,p]){await page.locator(button('back')).first().click();await page.waitForSelector('.qr-card')}
   }catch(e){throw Error('第 '+(i+1)+' 项　'+e.message.split('\n')[0].slice(0,140))}
  }
  await s.locator(button('close')).first().click();
  await s.waitForFunction(()=>!document.querySelector('dialog[open]')&&!history.state?.qmLayer);
  check(same(scope,await s.evaluate(()=>LessonStage.current())),'关闭资料后丢失起始步骤');
  // Exercise the entry and physical Back action on a later step if present.
  const sample=await s.evaluate(()=>{
   const pages=[...document.querySelectorAll('#q-stage>.scene')];
   const step=pages.find(e=>+e.dataset.steps>1)||pages.at(-1);
   return [step.id,+step.dataset.steps||1]
  });
  await s.evaluate(args=>LessonStage.goto(...args),sample);
  const prev=await s.evaluate(()=>LessonStage.current());
  await all(s);await s.click(item(list[0]));await s.goBack();
  await s.waitForFunction(()=>!document.querySelector('dialog[open]'));
  check(same(prev,await s.evaluate(()=>LessonStage.current())),'浏览器后退后没有回到原步骤');
  log.returnChecks=2;
  check(!errors.length,errors[0])
 }finally{await ctx.close()}
}
(async()=>{
 check(/\.json$/i.test(report)&&!fs.existsSync(report),'请选择新的报告 JSON 文件，不覆盖已有文件。');
 for(const f of [projector,handout])check(/\.html?$/i.test(f)&&fs.statSync(f).isFile(),'请选择本地成品 HTML 文件。');
 const browser=await launch();
 try{
  for(const [w,h] of [[1280,720],[390,844]]){
   try{await inspect(browser,w,h)}
   catch(error){summary.failures.push(w+'×'+h+' '+error.message.split('\n')[0].slice(0,200));process.exitCode=1}
  }
 }finally{await browser.close()}
 fs.writeFileSync(report,JSON.stringify(summary,null,2)+'\n',{encoding:'utf8',flag:'wx'});
 console.log(JSON.stringify(summary))
})().catch(e=>{console.error(e.message.split('\n')[0]);process.exitCode=1});

