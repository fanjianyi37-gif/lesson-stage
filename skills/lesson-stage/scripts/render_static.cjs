#!/usr/bin/env node
// Efficient runtime representation of a trusted, self-contained static SVG.
// Preserve the source. No file URLs or network resources are loaded by the renderer.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const [input,out,side='2048']=process.argv.slice(2);
if(!input||!out||input==='--help'){
 console.log('node render_static.cjs 静态纹理.svg 新文件.webp [长边像素，默认 2048]');
 process.exit(input==='--help'?0:1)
}
(async()=>{
 if(!/\.svg$/i.test(input)||!/\.(webp|png)$/i.test(out))throw Error('请提供独立的静态 SVG，输出新 WebP 或 PNG');
 if(!/^\d+$/.test(side)||+side<64||+side>4096)throw Error('长边需为 64 至 4096 像素');
 if(fs.existsSync(out))throw Error('输出已存在，请选择新文件名');
 const src=fs.readFileSync(input);
 if(/<(?:script|foreignObject|animate(?:Motion|Transform)?|set)\b|@keyframes|@import\b|(?:href\s*=\s*["']|url\s*\(\s*["']?)(?:https?:|file:|\.\.?\/|\/\/)/i.test(src.toString('utf8')))throw Error('请保留动态、交互、外部依赖的图，单独导出静态背景');
 const pw=require(process.env.PLAYWRIGHT_PATH||'playwright');
 const opts={headless:true,args:['--mute-audio']};
 const browser=await pw.chromium.launch({...opts,channel:'chrome'}).catch(()=>pw.chromium.launch(opts));
 try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block'});
  const mime=/\.png$/i.test(out)?'image/png':'image/webp';
  const data=await page.evaluate(async ([src,side,mime])=>{
   const i=new Image();i.src='data:image/svg+xml;base64,'+src;await i.decode();
   const c=document.createElement('canvas'),ctx=c.getContext('2d'),s=side/Math.max(i.naturalWidth,i.naturalHeight);
   if(!i.naturalWidth||!i.naturalHeight)throw Error('源文件没有可用的长宽比');
   c.width=Math.max(1,Math.round(i.naturalWidth*s));c.height=Math.max(1,Math.round(i.naturalHeight*s));ctx.drawImage(i,0,0,c.width,c.height);
   const data=c.toDataURL(mime,.93);if(!data.startsWith('data:'+mime+';'))throw Error('浏览器不支持当前格式');
   const check=new Image();check.src=data;await check.decode();
   return {size:[check.width,check.height],encoded:data.split(',')[1]}
  },[src.toString('base64'),Number(side),mime]);
  const bytes=Buffer.from(data.encoded,'base64');
  fs.writeFileSync(out,bytes,{flag:'wx'});console.log(path.basename(out),data.size.join('×'),bytes.length,'bytes')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
