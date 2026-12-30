function materialViewer(book,inside){
 'use strict';
 const e=t=>String(t??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const pad=n=>String(n).padStart(2,'0');
 const kinds={prompt:'提示词',guide:'讲义',link:'网站',image:'图片',pdf:'PDF',video:'短片'};
 const glyphs={
  prompt:'M9 6L3 12l6 6M15 6l6 6-6 6M14 3l-4 18',
  guide:'M4 4h16v16H4zM8 8h8M8 12h8M8 16h4',
  link:'M11 4H4v16h16v-7M14 4h6v6M20 4l-10 10',
  image:'M3 4h18v16H3zM3 17l6-6 6 6 3-3 3 3M16 8h.3',
  pdf:'M5 3h9l5 5v13H5zM13 3v6h6M9 13h6M9 17h4',
  video:'M3 5h18v14H3zM10 9l5 3-5 3z',
  book:'M3 4h5c2 0 4 1 4 3v14c0-2-2-3-4-3H3zM21 4h-5c-2 0-4 1-4 3v14c0-2 2-3 4-3h5z',
  qr:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 14v3h3v4M21 14v7M14 20h.4',
  back:'M20 12H4M11 5l-7 7 7 7',copy:'M8 8h13v13H8zM16 4V3H3v13h1',
  save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  read:'M4 12h16M14 6l6 6-6 6'
 };
 const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${glyphs[k]}"/></svg>`;
 const drafts=new Map();
 const items=book.items,host=document.createElement(inside?'dialog':'main');
 let launch,opener,mode='all',active=null,page=0,last=0,returnKey='',prior=null,hist='',histCount=0;
 host.className='qr-room'+(inside?' qr-layer':' qr-loose');
 host.setAttribute('aria-label','课堂资料');
 document.body.append(host);
 const find=s=>host.querySelector(s);
 const attr=(key,label,cls='',ico='')=>`<button type="button" data-r="${key}" class="qr-btn ${cls}">${ico?icon(ico):''}${e(label)}</button>`;
 const kb=a=>{const size=Math.ceil(a.data.split(',')[1].length*.75/1024);return size>=1024?(size/1024).toFixed(1)+' MB':size+' KB'};
 const tip=a=>a.url?new URL(a.url).hostname:a.data?kb(a):(Array.from(a.body).length.toLocaleString('zh-CN')+' 字符');
 const pageHint=a=>{const p=a.pages;return p.length?'第 '+p.slice(0,5).join('、')+' 页'+(p.length>5?' 等 '+p.length+' 页':''):'全课可用'};
 const rows=()=>items.filter(a=>a.pages.includes(page));
 const summary=a=>a.body?Array.from(a.body.trim().replace(/\s+/g,' ')).slice(0,40).join('')+(Array.from(a.body.trim().replace(/\s+/g,' ')).length>40?'…':''):'';
 const stop=()=>host.querySelectorAll('video').forEach(v=>v.pause());
 const focus=b=>{if(!b)return;b.focus({preventScroll:true})};
 const status=msg=>{const n=find('[role=status]');if(n){n.textContent=msg;n.hidden=false;n.scrollIntoView({block:'nearest'})}};
 const pages=a=>`<small class="qr-pages">${e(pageHint(a))}</small>`;
 const action=a=>a.url?'查看网站':a.body?'查看全文':a.kind==='video'?'播放短片':a.kind==='pdf'?'查看文件':'查看大图';
 function card(a){
  const label=a.title;
  return `<li class="qr-item"><button class="qr-card" type="button" data-open="${a.id}" aria-label="${e(action(a)+' · '+label)}"><span class="qr-sign">${icon(a.kind)}</span><span class="qr-card-text"><span class="qr-meta">${kinds[a.kind]}<i></i>${e(tip(a))}${pages(a)}</span><strong>${e(label)}</strong><span class="qr-use">${e(a.purpose)}</span>${a.body&&a.kind==='guide'&&a.preview!==false&&!inside?'<span class="qr-snippet">'+e(summary(a))+'</span>':''}</span><span class="qr-tail">${action(a)}${icon('read')}</span></button></li>`
 }
 const shared=()=>!inside&&drafts.size?`<aside class="qr-shared"><div><strong>这个窗口有 ${drafts.size} 份改稿</strong><p>换人前先下载并重开自己的改稿，再清空这里的副本。</p></div>${attr('clear-drafts','换人前清空副本')}</aside>`:'';
 const close=()=>inside?attr('close','返回课堂','qr-close'):'';
 const header=(inner,sub=false)=>`<div class="qr-top"><div class="qr-brand">${sub?attr('back','资料目录','qr-back','back'):icon('book')+'课堂资料'}</div><div class="qr-bar">${inner}${close()}</div></div>`;
 function draw(html){
  stop();host.innerHTML=html;
  if(inside)host.scrollTop=0;else window.scrollTo(0,0);
  focus(find('.qr-h'))
 }
 function list(restore=false){
  active=null;prior=null;
  if(mode==='here'&&!rows().length)mode='all';
  const local=rows(),chosen=mode==='here'?local:items;
  const tools=book.share?attr('share','扫码领取','qr-key','qr'):'';
  if(inside&&mode==='ready'){
   draw(header(tools)+`<div class="qr-wrap"><p class="qr-kicker">第 ${pad(page)} 页</p><h1 class="qr-h" tabindex="-1">先留下你的判断</h1><p class="qr-p">这页没有指定材料。先写下你的选择和理由，再打开其他步骤的示范核对。</p><div class="qr-actions">${attr('close','回去作答','qr-key','back')}${attr('all','查看全课资料')}</div></div>`);
   return
  }
  const tabs=inside&&local.length?`<div class="qr-tabs" role="group" aria-label="选择范围"><button type="button" data-r="here" aria-pressed="${mode==='here'}">本页 · ${local.length}</button><button type="button" data-r="all" aria-pressed="${mode==='all'}">全部 · ${items.length}</button></div>`:'';
  draw(header(tools)+`<div class="qr-wrap"><div class="qr-title"><div><p class="qr-kicker">${inside?'课堂第 '+pad(page)+' 页':'学生自用'}${book.edition?'　/　'+e(book.edition):''}</p><h1 class="qr-h" tabindex="-1">${e(book.title)}</h1></div>${tabs}</div>
  <div class="qr-line"><span>${inside&&mode==='here'?'这一步要用的材料':'全课资料'} · ${chosen.length} 项</span><span>${inside?'收起后回到原步骤':'保存这份网页，可离线复习'}</span></div>
  ${shared()}<ul class="qr-list">${chosen.map(card).join('')}</ul>
  <p class="qr-foot">${items.some(i=>i.kind==='link')?'标为“网站”的项目需要联网。':''}${inside?'没有个人设备时，和同桌轮流操作或用纸记录。':'打印文字或图片时先打开该项，再点“打印本篇”。'} 操作留在本机，不会提交给老师。</p></div>`);
  if(restore){
   if(!inside&&drafts.size){focus(find('.qr-h'));return}
   if(inside)host.scrollTop=last;else window.scrollTo(0,last);
   focus(returnKey==='@share'?find('[data-r="share"]'):find('[data-open="'+returnKey+'"]'))
  }
 }
 function qrPage(){
  if(!book.share||!book.qr)return;
  active=null;prior='share';
  draw(header('',true)+`<div class="qr-wrap qr-source"><div class="qr-code">${book.qr}</div><div><p class="qr-kicker">${e(book.edition||'学生资料')}</p><h1 class="qr-h" tabindex="-1">扫码领资料</h1><p class="qr-p">打开后先核对「${e(book.title)}」和资料版本。</p><p class="qr-host">${e(new URL(book.share).hostname)}</p><div class="qr-actions">${attr('copy','复制领用链接','qr-key','copy')}<a class="qr-btn" target="_blank" rel="noopener noreferrer" href="${e(book.share)}">打开地址 ↗</a></div><div role="status" hidden></div><p class="qr-foot">扫码失败或没有手机，可向老师领取离线资料。复制链接不会自动发给其他人。</p></div></div>`);
 }
 function doc(a){
  active=a;prior=null;
  const txt=!!a.body,remote=!!a.url;
  let actions=remote?`<a class="qr-btn qr-key" href="${e(a.url)}" target="_blank" rel="noopener noreferrer">打开网站 ${icon('link')}</a>`+attr('copy','复制链接','','copy'):txt?attr('copy','复制全文','qr-key','copy')+attr('save','下载 TXT','','save'):attr('save','下载文件','qr-key','save');
  if(!inside&&a.kind==='prompt')actions+=attr('edit',drafts.has(a.id)?'继续改写':'改写副本');
  if(!inside&&(txt||a.kind==='image'))actions+=attr('print','打印本篇');
  const preview=txt?`<pre class="qr-doc" tabindex="0"></pre>`:
   remote?`<div class="qr-call"><b>需要联网　·　${e(new URL(a.url).hostname)}</b><p>另开标签后，核对网站和目标内容。用完关闭那个标签。</p><strong>断网时</strong><p>${e(a.fallback)}</p></div>`:
   a.kind==='video'?'<video class="qr-picture" preload="metadata" playsinline controls></video>':
   a.kind==='image'?`<img class="qr-picture" alt="${e(a.title)}">`:
   '<div class="qr-call">下载 PDF 后，从文件夹中打开，核对标题和老师指定的小节。打不开时请用课堂打印件。</div>';
  const check=txt?`<details class="qr-verify"><summary>怎样确认全文没有缺字？</summary><p>选刚下载的 TXT，或把复制的内容贴在这里。只在本机逐字比较，换行格式和文件开头的编码标记除外。请勿粘贴账号或密码。</p><label>选择 TXT<input data-match type="file" accept=".txt,text/plain"></label><label>或粘贴本篇全文<textarea data-compare rows="3" maxlength="120001" spellcheck="false" autocomplete="off"></textarea></label>${attr('compare','比对文字')}<p class="qr-result" aria-live="polite"></p></details>`:'';
  draw(header('',true)+`<article class="qr-wrap qr-article"><p class="qr-kicker">${e(book.title)}${book.edition?'　/　'+e(book.edition):''}<br>${kinds[a.kind]}　/　${e(tip(a))}　/　${e(pageHint(a))}</p><h1 class="qr-h" tabindex="-1">${e(a.title)}</h1><p class="qr-p">${e(a.purpose)}</p><div class="qr-actions">${actions}</div><div role="status" hidden></div>${preview}${check}<div class="qr-bottom">${attr('back','回资料目录','','back')}${close()}</div></article>`);
  if(txt){
   find('.qr-doc').textContent=a.body;
   find('[data-match]').onchange=async ev=>{
    const f=ev.target.files[0];if(!f)return;
    const output=find('.qr-result');
    try{if(f.size>500000||!/\.txt$/i.test(f.name))throw Error();const text=await f.text();compare(text,output)}
    catch{output.textContent='请选这份资料下载的 TXT 文件。'}
    ev.target.value=''
   };
   find('[data-compare]').oninput=()=>find('.qr-result').textContent=''
  }else if(!remote&&a.kind!=='pdf'){
   const media=find('.qr-picture');media.onerror=()=>status('浏览器没能打开这份素材，请下载后换播放器或找老师核对原件。');media.src=a.data
  }
 }
 function revise(){
  const a=active;if(inside||!a||a.kind!=='prompt')return;
  draw(header('',true)+`<article class="qr-article qr-wrap"><p class="qr-kicker">改写副本　/　${e(a.title)}</p><h1 class="qr-h" tabindex="-1">改一句，看看影响哪里</h1><p class="qr-p">原文会保留。先挑一个条件改，再说说为什么。副本只在这个窗口，刷新或离开前请下载。共用电脑时，回到资料目录最上方，清空副本再换人。</p><div class="qr-actions">${attr('save-draft','下载改稿','qr-key','save')}${attr('copy-draft','复制改稿','','copy')}${attr('original','回看原文')}</div><div role="status" hidden></div><label>我的版本<textarea class="qr-edit" rows="13" spellcheck="false" autocomplete="off"></textarea></label><p class="qr-change"></p><details class="qr-verify"><summary>对照原文</summary><pre class="qr-doc"></pre></details><div class="qr-bottom">${attr('original','返回原文','','back')}${attr('reset-draft','恢复原文')}</div></article>`);
  const f=find('.qr-edit');
  f.value=drafts.get(a.id)??a.body;find('.qr-doc').textContent=a.body;
  function track(){
   const x=normalize(a.body).split('\n'),y=normalize(f.value).split('\n');
   let j=0;while(j<x.length&&x[j]===y[j])j++;
   const same=j===x.length&&j===y.length;
   if(same)drafts.delete(a.id);else drafts.set(a.id,f.value);
   find('.qr-change').textContent=same?'和原文相同。':('第 '+(j+1)+' 行开始有变化。请同桌说说改动对画面或操作的影响。');
   for(const btn of host.querySelectorAll('[data-r="save-draft"],[data-r="copy-draft"]'))btn.disabled=!f.value.trim();
  }
  f.oninput=()=>{track();find('[role=status]').hidden=true};
  track()
 }
 const normalize=t=>t.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 function compare(text,output){
  if(!output?.isConnected||!active?.body)return;
  const a=normalize(active.body),b=normalize(text);
  if(a===b)output.textContent='全文一致。现在按用途做一步，给同桌看结果。';
  else if(!b)output.textContent='还没有文字。请粘贴全文或选择 TXT。';
  else{
   const lines=a.split('\n'),other=b.split('\n');
   let i=0;while(i<lines.length&&lines[i]===other[i])i++;
   output.textContent='内容不同。先看第 '+(i+1)+' 行，检查是不是旧版、少了一段或多了空格。'
  }
 }
 async function copy(edited=false){
  const a=active,t=edited?find('.qr-edit').value:prior==='share'?book.share:a?.body||a?.url;if(!t)return;
  const target=find('[role=status]');
  try{await navigator.clipboard.writeText(t);if(target.isConnected)status(a?.body?'已复制。粘贴后请检查第一句和最后一句。':'已复制链接。请在接收设备上核对内容。')}
  catch{
   if(!target.isConnected)return;
   status(a?.body?'剪贴板不可用。请手动复制选中文字，或下载 TXT。':'剪贴板不可用。请手动复制选中的地址。');
   const area=document.createElement('textarea');area.readOnly=true;area.rows=3;area.value=t;area.setAttribute('aria-label','可手动复制的内容');target.append(area);area.focus();area.select()
  }
 }
 function save(edited=false){
  const a=edited?{title:active.title+'-我的改稿',body:find('.qr-edit').value}:active;if(!a)return;
  const ext=a.body?'txt':a.mime.split('/')[1].replace('jpeg','jpg');
  const b=document.createElement('a');
  const filename=a.title.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').trim();
  try{
   let content;
   if(a.body)content=new Blob([a.body],{type:'text/plain;charset=utf-8'});
   else{
    const s=atob(a.data.slice(a.data.indexOf(',')+1)),bytes=new Uint8Array(s.length);
    for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
    content=new Blob([bytes],{type:a.mime})
   }
   const url=URL.createObjectURL(content);b.href=url;b.download=filename+'.'+ext;
   document.body.append(b);b.click();b.remove();setTimeout(()=>URL.revokeObjectURL(url),45000);
   status('已请求下载「'+b.download+'」。请从下载目录重开核对。'+(a.body&&!edited?'也可在下方比对全文。':''))
  }catch{status('下载未能开始，请向老师索取原件。')}
 }
 function navigate(a){
  if(inside){doc(a);return}
  if(location.hash==='#'+a.id)doc(a);else location.hash=a.id
 }
 host.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  const k=b.dataset.r,id=b.dataset.open;
  if(id||k==='share'){
   last=inside?host.scrollTop:window.scrollY;returnKey=id||'@share';
   if(id)navigate(items.find(a=>a.id===id));else qrPage()
  }else if(k==='close'&&inside)host.close();
  else if(k==='back'){
   if(!inside)try{history.replaceState(null,'',location.href.split('#')[0])}catch{location.hash=''}
   list(true)
  }else if(k==='all'||k==='here'){mode=k;list();focus(find('[data-r="'+mode+'"]'))}
  else if(k==='clear-drafts'&&!inside&&drafts.size){
   if(confirm('已下载并重开需要保留的改稿吗？将清空本窗口的全部 '+drafts.size+' 份副本，不能撤销。示范原文和已经下载的文件会保留。')){
    drafts.clear();list();
    const tip=document.createElement('p');tip.setAttribute('role','status');tip.textContent='已清空这个窗口的改稿。下载目录中的文件仍在，请按班级约定保管。';find('.qr-list').before(tip)
   }
  }
  else if(k==='edit')revise();
  else if(k==='reset-draft'){
   if((!drafts.has(active.id)||confirm('恢复成最初的示例？当前改稿会被替换。'))){drafts.delete(active.id);revise()}
  }
  else if(k==='original')doc(active);
  else if(k==='copy-draft')copy(true);
  else if(k==='save-draft')save(true);
  else if(k==='copy')copy();
  else if(k==='save')save();
  else if(k==='print')window.print();
  else if(k==='compare')compare(find('[data-compare]').value,find('.qr-result'))
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 if(inside){
  launch=document.createElement('button');launch.id='q-materials';launch.type='button';
  const bar=document.querySelector('.q-head');bar.insertBefore(launch,document.getElementById('q-full'));
  const sync=()=>{
   page=window.LessonStage.current().page;
   const count=rows().length;
   launch.innerHTML=icon('book')+'<span>'+(count?'本页资料':'课堂资料')+'</span>'+(count?'<b>'+count+'</b>':'');
   launch.setAttribute('aria-label',count?'打开课堂资料，本页 '+count+' 项':'打开课堂资料');
   launch.title='课堂资料';
  };
  document.addEventListener('q:show',()=>{if(host.open)host.close();sync()});
  launch.onclick=()=>{
   opener=launch;
   window.LessonStage.pause?.();sync();
   const kind=document.querySelector('#q-stage>.scene:not([hidden])')?.dataset.kind;
   mode=rows().length?'here':(['vote','pair','order','write','practice','recall'].includes(kind)?'ready':'all');
   if(window===window.top){
    try{hist='qm-'+Date.now()+'-'+(++histCount);history.pushState({qmLayer:hist},'',location.href)}catch(_){hist=''}
   }
   host.showModal();list()
  };
  // A lesson may place a dedicated, clearly labelled check at its stopping
  // point. It opens the same handout as the library, and returns to this step.
  for(const btn of document.querySelectorAll('#q-stage button[data-open-material]')){
   const target=items.find(item=>item.id===btn.dataset.openMaterial);
   if(!target){btn.hidden=true;continue}
   btn.addEventListener('click',()=>{
    if(host.open)return;
    launch.click();
    if(!host.open)return;
    opener=btn;returnKey=target.id;last=0;navigate(target)
   })
  }
  if(window===window.top)addEventListener('popstate',()=>{
   if(hist&&history.state?.qmLayer!==hist&&host.open){hist='';host.close()}
  });
  host.addEventListener('close',()=>{
   if(host.open)return;
   if(hist&&history.state?.qmLayer===hist){hist='';history.back()}
   stop();host.replaceChildren();active=null;
   if(opener?.isConnected&&opener.getClientRects().length)focus(opener);
   opener=null
  });
  host.addEventListener('click',event=>{
   if(event.target!==host)return;const r=host.getBoundingClientRect();
   if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)host.close()
  });
  if(window.LessonStage.current().page)sync();
 }else{
  const route=()=>{const a=items.find(a=>a.id===location.hash.slice(1));if(a){returnKey=a.id;doc(a)}else list(!!returnKey)};
  window.addEventListener('hashchange',route);route()
 }
}
