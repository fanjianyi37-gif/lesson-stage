#!/usr/bin/env node
// Screenshot pairs of trusted, local HTML decks. No source files, selectors or paths embedded.
'use strict';
const fs=require('node:fs'), path=require('node:path'), {pathToFileURL,fileURLToPath}=require('node:url');
const os=require('node:os');
const {inspectDetail}=require('./detail_check.cjs');
const [planFile,output,...rest]=process.argv.slice(2);
const usage=`node visual_check.cjs 对照.json 新报告.html
仅用于可信的本地课件。安装 Playwright 或设置 PLAYWRIGHT_PATH 指向该包。
{"title":"机位对照","sizes":["1280x720","535x795"],"cases":[
 {"name":"改了机位，哪里跟着变？","note":"比较机位和结果能否同屏。",
  "left":{"label":"参考页","file":"原课/index.html","hash":"#p16","actions":["ArrowRight","ArrowRight","ArrowRight"],"visible":".cm14-m.on"},
  "right":{"label":"新课","file":"投影.html","hash":"#prompt/1","actions":[{"click":"#q-next"}],"expect":"#prompt/2"}}]}
文件相对 JSON 定位。顶层可配 motion 为 normal 或 reduce，默认 normal。某组写 record:true 时附两边静音播放实录，需要 Playwright 的 ffmpeg。可选 tail 为截图后继续录制的毫秒数。只录公开的演示内容，先核对版权和隐私。每侧可单独配 motion、内嵌画面的 frame CSS 选择器、hash、按键、点击、悬停或拖动序列 actions、每次操作后等待的毫秒数 settle（默认 1300）、期望终点 expect、最终应在屏内的 CSS 选择器 visible。鼠标操作须命中唯一元素。drag 可另写 held 和 released 两个 CSS 选择器，检查按住与松手两刻的反馈。可写 {"hover":".part"} 或 {"drag":"canvas","from":[0.4,0.6],"to":[0.7,0.4],"ms":850,"hold":180}，坐标取控件宽高的 0 至 1 倍。报告不包含原文件及路径，请勿在标题和说明中放个人信息。`;
if(require.main===module&&(planFile==='--help'||!planFile||!output||rest.length)){console.log(usage);process.exit(planFile==='--help'?0:1)}
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg)};
const esc=s=>String(s).replace(/(?:file:\/\/|\/(?:Users|home|tmp|Volumes|private|var)\/|[A-Za-z]:[\\/])[^\s]*/gi,'〔本机路径〕').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const str=s=>typeof s==='string'&&s.trim().length>0;
const names=(obj,fields)=>requireThat(obj&&typeof obj==='object'&&Object.keys(obj).every(k=>fields.includes(k)),'配置中存在未知字段，检查 '+fields.join('、'));
function side(v,baseMotion,record){
  names(v,['file','label','hash','actions','settle','expect','visible','motion','frame','tail']);
  const {file,label,actions=[],settle=1300,expect,visible}=v;
  const tail=v.tail??500;
  requireThat(Number.isInteger(tail)&&tail>=0&&tail<=30000,'tail 需要 0 到 30000 的整数');
  const motion=v.motion||baseMotion,frame=v.frame;
  requireThat(['normal','reduce'].includes(motion),'motion 要用 normal 或 reduce');
  requireThat(!frame||str(frame),'frame 需要 iframe 的 CSS 选择器');
  requireThat(str(file)&&str(label),'每侧要写 file 和 label');
  const local=file.startsWith('file://')?new URL(file):null,hash=v.hash??local?.hash??'';
  const source=local?fileURLToPath(local):path.resolve(path.dirname(planFile),file);
  requireThat(/\.html?$/i.test(source)&&fs.statSync(source).isFile(),'仅支持本机 HTML 文件');
  requireThat(Number.isInteger(settle)&&settle>=0&&settle<=30000,'settle 应为 0 至 30000 毫秒的整数');
  requireThat([hash,expect].every(x=>x===undefined||x===''||(str(x)&&/^#[^\s]+$/.test(x))),'hash 和 expect 要以 # 开头');
  requireThat(!visible||str(visible),'visible 需要可见元素的 CSS 选择器');
  requireThat(Array.isArray(actions),'actions 应为数组');
  for(const a of actions){
    if(str(a))requireThat(/^(Arrow(Left|Right|Up|Down)|PageUp|PageDown|Enter|Tab|Space|Escape|Home|End|Backspace|[a-zA-Z0-9])$/.test(a),'请用单个按键名，如 ArrowRight');
    else if(a?.drag){
      names(a,['drag','from','to','ms','hold','held','released']);
      requireThat(str(a.drag)&&[a.from,a.to].every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1)),'drag 需要选择器、from 和 to 两组 0 至 1 的数对');
      requireThat([a.held,a.released].every(x=>x===undefined||str(x)),'held 和 released 需要 CSS 选择器');
      const ms=a.ms??620,hold=a.hold??100;
      requireThat(Number.isInteger(ms)&&ms>=50&&ms<=5000&&Number.isInteger(hold)&&hold>=0&&hold<=3000,'拖动 50–5000 毫秒，按住 0–3000 毫秒');
    }
    else if(a?.hover){names(a,['hover']);requireThat(str(a.hover),'悬停要写 hover 选择器')}
    else {names(a,['click']);requireThat(str(a.click),'点击要写 click 选择器')}
  }
  const url=pathToFileURL(source);url.hash=hash;
  return {label,url,actions,settle,motion,frame,record,tail,expect:expect??(!actions.length&&hash?hash:undefined),visible};
}
function readPlan(){
  requireThat(/\.html?$/i.test(output)&&!fs.existsSync(output),'请填写新的 .html 报告路径，不覆盖已有文件');
  const data=JSON.parse(fs.readFileSync(planFile,'utf8').replace(/^\uFEFF/,''));
  names(data,['title','sizes','cases','motion']);
  const {title='课堂画面对照',sizes=['1280x720'],cases}=data;
  requireThat(str(title)&&Array.isArray(sizes)&&sizes.length&&Array.isArray(cases)&&cases.length,'需要非空 cases 数组，sizes 可省略');
  const views=[...new Set(sizes)].map(s=>{
    const [width,height]=String(s).split('x').map(Number);
    requireThat(/^\d+x\d+$/.test(s)&&Math.min(width,height)>=250&&Math.max(width,height)<=4096,'尺寸用 1280x720 这样的格式，每边 250 到 4096 像素');
    return {width,height}
  });
  return {title,views,cases:cases.map(c=>{
    names(c,['name','note','left','right','record']);
    requireThat(c.record===undefined||typeof c.record==='boolean','record 填 true 或 false');
    requireThat(str(c.name)&&(!c.note||str(c.note)),'要为每组写 name，可另加一句 note');
    return {name:c.name,note:c.note||'',left:side(c.left,data.motion||'normal',c.record),right:side(c.right,data.motion||'normal',c.record)}
  })};
}
async function launch(){
  let chromium;
  try{({chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'))}
  catch{throw Error('需要 Playwright，或设置 PLAYWRIGHT_PATH 指向已安装的 playwright 包。')}
  const opts={headless:true,args:['--mute-audio']};
  return chromium.launch(opts).catch(()=>chromium.launch({...opts,channel:'chrome'}));
}
function videoSize(viewport){
  const scale=Math.min(1,960/viewport.width,960/viewport.height);
  return {width:2*Math.round(viewport.width*scale/2),height:2*Math.round(viewport.height*scale/2)};
}
// Keep the real input sequence and the visible-result checks identical in
// the side-by-side recorder and the separate measurement without recording.
async function perform(p,viewport,v,notes,events,settle,keepFailedCapture=false){
    const scope=v.frame?p.frameLocator('css='+v.frame):p;
    for(const action of v.actions){
      if(typeof action==='string'){
        await p.keyboard.press(action);
        events.push(({ArrowRight:'→',ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓'})[action]||action);
      }else if(action.hover){
        await scope.locator('css='+action.hover).hover();events.push('悬停');
      }else if(action.drag){
        const el=scope.locator('css='+action.drag);
        await el.scrollIntoViewIfNeeded();
        const box=await el.boundingBox();
        requireThat(box?.width&&box.height,'拖动起点不可见');
        const from=action.from,to=action.to,ms=action.ms??620,steps=Math.max(4,Math.ceil(ms/22));
        const move=u=>p.mouse.move(box.x+box.width*(from[0]+u*(to[0]-from[0])),box.y+box.height*(from[1]+u*(to[1]-from[1])));
        await move(0);await p.waitForTimeout(80);await p.mouse.down();
        const feedback=async(selector,phase)=>{
          if(!selector)return;
          const q=scope.locator('css='+selector);
          await q.waitFor({state:'visible',timeout:2400}).catch(()=>{throw Error(phase+'未观察到要求的画面')});
          await q.evaluate(el=>new Promise((done,fail)=>{
            const start=performance.now();
            function check(){
              let shown=el.isConnected;
              for(let e=el;e&&shown;e=e.parentElement){
                const s=getComputedStyle(e);
                shown=s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>.25
              }
              const r=el.getBoundingClientRect();
              if(shown&&r.width>0&&r.height>0&&r.left<innerWidth&&r.right>0&&r.top<innerHeight&&r.bottom>0){done();return}
              if(performance.now()-start>1500){fail(Error('目标未在画面内出现'));return}
              requestAnimationFrame(check)
            }
            check()
          }))
        };
        try{
          const start=Date.now();
          for(let i=1;i<=steps;i++){
            const t=i/steps;
            await p.waitForTimeout(Math.max(0,start+Math.round(ms*t)-Date.now()));
            await move(t*t*(3-2*t))
          }
          await p.waitForTimeout(action.hold??100);
          await feedback(action.held,'拖动时');
        }finally{await p.mouse.up()}
        await feedback(action.released,'松开后');
        events.push('拖动并松开');
      }else{
        const el=scope.locator('css='+action.click);
        const label=await el.evaluate(n=>(n.getAttribute('aria-label')||n.innerText||n.title||'').trim().replace(/\s+/g,' ').slice(0,20));
        await el.click();
        events.push(label&&!/[/\\]/.test(label)?'点击「'+label+'」':'点击');
      }
      await settle();
    }
    if(v.visible){
      const node=scope.locator('css='+v.visible);
      await node.waitFor({state:'visible'});
      const coverage=await node.evaluate(n=>{
        const r=n.getBoundingClientRect();
        for(let e=n;e;e=e.parentElement)if(getComputedStyle(e).opacity==='0')return 0;
        const x=Math.max(0,Math.min(r.right,innerWidth)-Math.max(0,r.left));
        const y=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(0,r.top));
        return x*y/(r.width*r.height);
      });
      const rect=await node.boundingBox();
      requireThat(rect&&rect.x<viewport.width&&rect.y<viewport.height&&rect.x+rect.width>0&&rect.y+rect.height>0,'核查的区域不在窗口内');
      requireThat(coverage>0,'目标元素未进入可见画面');
      if(coverage<0.98)notes.add('要求核查的元素部分出屏');
    }
    const info=await p.evaluate(async()=>{
      await Promise.race([document.fonts.ready,new Promise(done=>setTimeout(done,3000))]);
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const root=document.documentElement;
      return {hash:location.hash,x:root.scrollWidth-innerWidth,y:root.scrollHeight-innerHeight,top:Math.round(scrollY)};
    });
    if(v.expect!==undefined){const end=new URL(v.url);end.hash=v.expect;requireThat(info.hash===end.hash,'终点不符，预期 '+v.expect+'，实际 '+info.hash)}
    if(info.x>2)notes.add('横向多出 '+info.x+' px');
    if(info.y>2)notes.add('纵向多出 '+info.y+' px，当前滚动 '+info.top+' px');
    const detail=await (v.frame?scope.locator('html').evaluate(inspectDetail):p.evaluate(inspectDetail));
    for(const m of detail.warn)notes.add(m);
    if(detail.fail.length){
      const reason='画面细节检查失败，'+detail.fail.join('、');
      if(!keepFailedCapture)throw Error(reason);
      notes.add(reason);info.failed=true
    }
    return info;
}
async function capture(browser,viewport,v){
  const temp=v.record?fs.mkdtempSync(path.join(os.tmpdir(),'lesson-stage-clip-')):null;
  const size=videoSize(viewport);
  let ctx;
  try{
    ctx=await browser.newContext({viewport,...(temp?{recordVideo:{dir:temp,size}}:{}),deviceScaleFactor:1,offline:true,serviceWorkers:'block',acceptDownloads:false,reducedMotion:v.motion==='reduce'?'reduce':'no-preference',locale:'zh-CN'});
    const p=await ctx.newPage(),notes=new Set(),events=[];
    p.setDefaultTimeout(6000);
    p.on('pageerror',err=>notes.add(/serviceworker|service worker/i.test(err.message)?'浏览器拒绝在本地文件注册离线缓存':'页面脚本报错，请核对实机画面'));
    p.on('requestfailed',r=>{if(/^file:/i.test(r.url())&&r.failure()?.errorText!=='net::ERR_ABORTED')notes.add('有本地资源加载失败')});
    p.on('request',r=>{if(/^https?:/i.test(r.url()))notes.add('已阻止联网')});
    p.on('popup',q=>q.close().catch(()=>{}));
    p.on('dialog',d=>{notes.add('已关闭弹框');d.dismiss().catch(()=>{})});
    await p.goto(v.url.href,{waitUntil:'domcontentloaded',timeout:20000});
    const settle=async()=>{
      await p.waitForTimeout(v.settle);
      const u=new URL(p.url());
      requireThat(u.protocol==='file:'&&fileURLToPath(u)===fileURLToPath(v.url),'离开了原文件，请把新文件单独列为一个用例');
    };
    await settle();
    const info=await perform(p,viewport,v,notes,events,settle,true);
    if(info.failed)process.exitCode=1;
    const image=await p.screenshot({type:'jpeg',quality:94,fullPage:false});
    const safeHash=h=>/^#[a-zA-Z0-9._-]+(\/\d+)?$/.test(h)?h:'';
    const trace=[safeHash(v.url.hash),...events,info.hash!==v.url.hash?safeHash(info.hash):''].filter(Boolean).join(' ')||'打开页面';
    if(notes.size)console.warn(v.label,[...notes].join('，'));
    let clip='';
    if(v.record){
      const video=p.video();
      await p.waitForTimeout(v.tail);
      await ctx.close();ctx=null;
      const data=fs.readFileSync(await video.path());
      requireThat(data.length>1024,'录像太小，未验证操作。请重试或去掉 record');
      clip=`<video hidden playsinline controls muted preload="none" aria-label="${esc(v.label)} 操作回放" src="data:video/webm;base64,${data.toString('base64')}"></video>`
    }
    return `<figure><figcaption>${esc(v.label)}</figcaption><button class="shot" aria-label="放大查看 ${esc(v.label)}"><img alt="${esc(v.label)}" width="${viewport.width}" height="${viewport.height}" src="data:image/jpeg;base64,${image.toString('base64')}"></button>${clip}<p>${esc(trace)} · ${v.motion==='reduce'?'减弱动态':'正常动效'}</p>${notes.size?'<small>'+esc([...notes].join(' · '))+'</small>':''}</figure>`;
  }finally{await ctx?.close().catch(()=>{});if(temp)fs.rmSync(temp,{recursive:true,force:true})}
}
function report(title,rows){
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><style>
*{box-sizing:border-box}body{margin:0 auto;padding:clamp(16px,3vw,50px);max-width:1980px;background:#111214;color:#f5f3eb;font:16px/1.56 "PingFang SC",system-ui,sans-serif;overflow-wrap:anywhere;color-scheme:dark}
header,dialog div,.skip{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.skip{max-width:100%;display:grid;grid-template-columns:auto minmax(0,1fr) auto}button:disabled{cursor:default;opacity:.35}header{padding-bottom:18px;border-bottom:1px solid #424349}strong,small{color:#ffcc43}strong{font-size:17px}h1{font-size:clamp(24px,2.7vw,48px);margin:22px 0 8px;line-height:1.26}p,footer{color:#bdc0c9;margin:5px 0}footer{font-size:14px;margin-top:26px;border-top:1px solid #424349;padding-top:14px}
button,select{font:inherit;background:#22242a;color:inherit;border:1px solid #56565c;padding:6px 12px;border-radius:4px;cursor:pointer;max-width:100%}button:hover,select:hover{border-color:#ffcc43}button:focus-visible,select:focus-visible{outline:2px solid #ffcc43}
section div{display:grid;grid-template-columns:1fr 1fr;gap:2vw;margin:20px 0}figure{margin:0;min-width:0}figcaption{font-weight:600;margin-bottom:9px}.shot{cursor:zoom-in;border-radius:0;display:block;padding:0;background:#090a0c;width:100%}img{display:block;width:100%;height:auto;max-height:68vh;object-fit:contain}figure p,small{font-size:14px}
[hidden]{display:none!important}section .watch{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:18px 0 6px}section video{width:100%;max-height:68vh;display:block;background:#060606;border:1px solid #555;object-fit:contain}section .watch .play{background:#ffd05c;color:#171207;border-color:#ffcf50;font-weight:700}section .watch .visit{margin-left:auto}section .watch small{color:#cfc8b8}figcaption{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}section a{font-size:14px;color:#ffcc43;text-underline-offset:.3em}
dialog{background:#101112;color:inherit;width:98vw;max-width:none;max-height:98dvh;padding:0;border:none}dialog::backdrop{background:#000e}dialog div{padding:10px}dialog b{font-size:15px;margin-right:auto}dialog main{overflow:auto;height:min(76dvh,62vw);background:#040406}dialog main.tall,dialog main.zoom{height:76dvh}dialog img{height:100%;max-height:none;cursor:zoom-in}dialog .zoom img{cursor:zoom-out;height:auto;width:150%;min-width:1280px}dialog .zoom.tall img{min-width:535px}
@media(max-width:760px){section div{grid-template-columns:1fr;gap:20px}select{width:100%}dialog button{font-size:14px}}
</style><header><strong>${esc(title)}</strong><div class="skip"><button aria-label="上一组" id="prev">←</button><select aria-label="选择对照画面">${rows.map((r,i)=>`<option value="${i}">${esc(r.name)}　·　${r.size}</option>`).join('')}</select><button aria-label="下一组" id="next">→</button></div></header>
${rows.map((r,i)=>`<section${i?' hidden':''}><h1>${esc(r.name)}</h1><p>${esc(r.note)}</p>${r.record?'<div class="watch"><button class="play">同时播放两边</button><button class="freeze" hidden>回到停帧</button><button class="rate" aria-pressed="false">半速看</button><small>自动操作实录 · '+r.clipSize+' · 两边节奏不同</small></div>':''}<div>${r.left}${r.right}</div></section>`).join('')}
<footer>同尺寸采集静帧，点图可放大。按左右键切组。静音录屏可同时播放，也可分别拖动。操作间隔由测试脚本设定，不能据此推断讲师授课速度或实际学习效果。</footer>
<dialog aria-label="放大截图"><div><b></b><button id="zoom">查看细节</button><button id="exit">关闭</button></div><main tabindex="0"><img alt=""></main></dialog>
<script>
const $=s=>document.querySelector(s),box=$('dialog'),stage=$('dialog main'),big=$('dialog img'),zoom=$('#zoom');
const menu=$('select'),prev=$('#prev'),next=$('#next');
function reset(section){
 const btn=section.querySelector('.play');if(!btn)return;
 section.querySelectorAll('video').forEach(v=>{v.pause();v.hidden=true});
 section.querySelectorAll('.shot').forEach(b=>b.hidden=false);
 section.querySelector('.freeze').hidden=true;btn.textContent='同时播放两边'
}
document.querySelectorAll('section').forEach(section=>{
 const play=section.querySelector('.play');if(!play)return;
 const back=section.querySelector('.freeze'),speed=section.querySelector('.rate'),help=section.querySelector('.watch small');
 const vids=[...section.querySelectorAll('video')],tip=help.textContent;
 let slow=false;
 speed.onclick=()=>{slow=!slow;speed.textContent=slow?'恢复原速':'半速看';speed.setAttribute('aria-pressed',String(slow));for(const v of vids)v.playbackRate=slow?.5:1};
 play.onclick=async()=>{
   help.textContent=tip;
   if(vids.some(v=>!v.paused)){vids.forEach(v=>v.pause());play.textContent='同时继续';return}
   const start=vids.some(v=>v.hidden)||vids.every(v=>v.ended);
   back.hidden=false;play.textContent='同时暂停';
   section.querySelectorAll('.shot').forEach(b=>b.hidden=true);
   const ps=vids.map(v=>{
     v.hidden=false;v.muted=true;
     if(start)v.currentTime=0;else if(v.ended)return Promise.resolve();
     v.playbackRate=slow?.5:1;return v.play()
   });
   try{await Promise.all(ps)}catch(err){if(err.name!=='AbortError'){reset(section);help.textContent='录屏无法播放，请用支持 WebM 的浏览器或直接打开演示。'}}
 };
 for(const v of vids)for(const event of ['playing','pause','ended']){
   v.addEventListener(event,()=>{if(!v.hidden)play.textContent=vids.every(x=>x.ended)?'从头再看':vids.some(x=>!x.paused)?'同时暂停':'同时继续'})
 }
 back.onclick=()=>reset(section)
});
function show(index){
 const i=Number.isInteger(index)?Math.max(0,Math.min(menu.length-1,index)):0;
 menu.selectedIndex=i;prev.disabled=i===0;next.disabled=i===menu.length-1;
 document.querySelectorAll('section').forEach((s,j)=>{if(j!==i&&!s.hidden)reset(s);s.hidden=j!==i});
 try{history.replaceState(null,'','#'+(i+1))}catch(e){}
}
menu.onchange=()=>show(menu.selectedIndex);
prev.onclick=()=>show(menu.selectedIndex-1);next.onclick=()=>show(menu.selectedIndex+1);
const route=()=>show(Number(location.hash.slice(1))-1);route();window.addEventListener('hashchange',route);
document.addEventListener('keydown',e=>{if(box.open||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey||e.target===menu||e.target.closest('video,audio'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(menu.selectedIndex+(e.key==='ArrowRight'?1:-1))}
});
function size(on){stage.classList.toggle('zoom',on);zoom.textContent=on?'看全图':'查看细节';stage.scrollTo(0,0)}
document.querySelectorAll('.shot').forEach(b=>b.onclick=()=>{const img=b.querySelector('img');$('dialog b').textContent=big.alt=img.alt;big.src=img.src;stage.classList.toggle('tall',img.naturalHeight>img.naturalWidth);size(false);box.showModal()});
zoom.onclick=big.onclick=()=>size(!stage.classList.contains('zoom'));$('#exit').onclick=()=>box.close();
</script></html>`;
}
module.exports={side,perform};
if(require.main===module)(async()=>{
  const {title,views,cases}=readPlan(),rows=[],browser=await launch();
  try{
    for(const c of cases)for(const viewport of views){
      const size=viewport.width+' × '+viewport.height;
      console.log(c.name,size);
      // Recording a pair of large WebGL scenes concurrently can starve both.
      // Collect the two sides separately, then play them back side by side.
      const read=v=>capture(browser,viewport,v).catch(e=>{throw Error(v.label+' · '+e.message)});
      const [left,right]=c.left.record?[await read(c.left),await read(c.right)]:await Promise.all([read(c.left),read(c.right)]);
      const clipSize=Object.values(videoSize(viewport)).join(' × ');
      rows.push({name:c.name,note:c.note,size,left,right,record:c.left.record,clipSize});
    }
    fs.writeFileSync(output,report(title,rows),{flag:'wx'});
    console.log('已写入 '+rows.length+' 组对照，请打开报告核对画面。');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message.replace(/data:[^ ][^\n ]*/gi,'[内嵌文件]').slice(0,550));process.exitCode=1});
