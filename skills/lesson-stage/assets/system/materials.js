/* One public resource manifest for the stage, student handout and teaching notes. */
(function(g){
'use strict';
const qr=typeof module==='object'?require('./qr.js').QMCourseQR:g.QMCourseQR;
const kinds={prompt:'长提示词',guide:'讲义',recipe:'引用拼写指令',link:'网站或在线文档',image:'图片',video:'视频',pdf:'PDF 文档'};
const files={image:'image/png,image/jpeg,image/webp',video:'video/mp4,video/webm',pdf:'application/pdf'};
const e=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const safe=x=>JSON.stringify(x).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const test=(ok,msg)=>{if(!ok)throw Error(msg)};
const baseName=s=>String(s).replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').slice(0,60).trim();
function address(value,share=false){
 const msg='请填学生可读的 HTTPS 网页地址，不能用本机路径、内网、编辑入口或含口令的链接。';
 test(typeof value==='string'&&value===value.trim()&&/^https:\/\//i.test(value)&&!/[\\\s\x00-\x1f<>"]/.test(value),msg);
 let u;
 try{u=new URL(value)}catch{throw Error(msg)}
 const h=u.hostname.toLowerCase().replace(/\.$/,'');
 test(u.protocol==='https:'&&!u.username&&!u.password&&h.includes('.')&&!/^\d+\.\d+\.\d+\.\d+$/.test(h)&&!/(^|\.)(localhost|local|internal|lan|home|invalid|test|example|localdomain)$/.test(h)&&/^[a-z0-9.-]+\.[a-z0-9-]+$/.test(h)&&!value.match(/^https:\/\/[^/]*@/i),msg);
 let path=(u.pathname+u.search+u.hash).toLowerCase();
 for(let j=0;j<2;j++){try{path=decodeURIComponent(path)}catch{throw Error('网址编码不完整，请重新复制。')}}
 test(!/[\x00-\x1f\\]/.test(path)&&!/(?:^|[?&#;])(?:[\w-]*token|access_key|accesskey|api[_-]?key|key|auth|password|pwd|secret|signature|x-amz-signature|sig|authorization|session|sessionid|code_verifier|client_secret)=/i.test(path)&&!/(?:^|\/)(?:admin|edit|manage|editor|dashboard)(?:[/?#]|$)/i.test(path)&&!/[?&#](?:mode|action)=edit\b/i.test(path),msg);
 if(share)test(!/(^|\.)example\.(com|net|org)$/.test(h),'示例地址不能用来领资料。请换成实际共享地址。');
 test(u.href.length<=(share?450:2048),share?'领用地址过长，请使用平台自带的短版共享地址。':'网址太长，请缩短到 2048 字符以内。');
 return u.href
}
function payload(kind,data){
 const max=kind==='image'?5200000:13500000;
 test(typeof data==='string'&&data.length<=max,'附件过大，请压缩图片到 3.8 MB、视频或 PDF 到 10 MB 以内。');
 const cut=data.indexOf(','),mime=data.slice(5,cut-7),b=data.slice(cut+1);
 test(own(files,kind)&&files[kind].split(',').includes(mime)&&data.startsWith('data:'+mime+';base64,')&&b.length>=16&&b.length%4===0&&/^[A-Za-z0-9+/]+={0,2}$/.test(b),'附件格式不符，请重新选择文件。');
 const header=atob(b.slice(0,32));
 test(({'application/pdf':header.startsWith('%PDF-'),'image/png':header.startsWith('\x89PNG\r\n\x1a\n'),'image/jpeg':header.startsWith('\xff\xd8\xff'),'image/webp':header.startsWith('RIFF')&&header.slice(8,12)==='WEBP','video/mp4':header.slice(4,8)==='ftyp','video/webm':header.startsWith('\x1a\x45\xdf\xa3')})[mime],'文件内容和类型不符，请重新选择。');
 return mime
}
const allowed={prompt:['body'],guide:['body','preview'],recipe:['from'],link:['url','fallback'],image:['data'],video:['data'],pdf:['data']};
function check(p,draft=false){
 const r=p.resources;
 if(r===undefined)return 0;
 test(record(r)&&Object.keys(r).every(k=>['items','share','verifiedFor','edition'].includes(k)),'课堂资料设置无效。');
 test(Array.isArray(r.items)&&r.items.length<=60,'课堂资料请分成不超过 60 项。');
 const string=(s,max,what,mayEmpty=false)=>test(typeof s==='string'&&s.length<=max&&(draft||mayEmpty||s.trim())&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s),what+' 需要'+(mayEmpty?'':'非空')+'文字，最多 '+max+' 个字符。');
 if(r.edition!==undefined)string(r.edition,32,'资料版本',true);
 if(r.share!==undefined)string(r.share,2048,'领用地址',true);
 if(r.verifiedFor!==undefined)string(r.verifiedFor,2048,'已核对地址',true);
 if(r.share&&!draft)address(r.share,true);
 if(!draft&&r.verifiedFor)test(r.share&&r.share===r.verifiedFor,'领用地址已变，请重新核对或关闭展示。');
 test(draft||r.items.length||!r.share,'先加入学生资料，再填写领用地址。');
 const ids=new Set(),pages=new Map(p.slides.map(s=>[s.id,s]));let bytes=0;
 for(const [i,a] of r.items.entries()){
  const t='资料 '+(i+1)+'　';
  test(record(a)&&typeof a.kind==='string'&&own(allowed,a.kind),t+'资料类型无效。');
  test(Object.keys(a).every(k=>['id','kind','title','purpose','pages',...allowed[a.kind]].includes(k)),t+'含未定义字段。');
  test(typeof a.id==='string'&&/^[a-z][a-z0-9-]{0,60}$/.test(a.id)&&!ids.has(a.id),t+'编号不合法或重复。');ids.add(a.id);
  if(own(a,'preview'))test(typeof a.preview==='boolean',t+'预览开关必须为 true 或 false。');
  string(a.title,60,t+'名称');string(a.purpose,180,t+'用途');
  test(Array.isArray(a.pages)&&a.pages.length===new Set(a.pages).size&&a.pages.every(id=>pages.has(id)),t+'请选择仍然存在的课页。');
  if(a.kind==='link'){
   string(a.url,2048,t+'网址');string(a.fallback,400,t+'断网办法');
   if(!draft)try{address(a.url)}catch(err){throw Error(t+err.message)}
  }else if(a.kind==='recipe'){
   string(a.from,61,t+'引用页');
   test((draft&&!a.from)||pages.get(a.from)?.type==='recipe',t+'请重新选一页「拼写指令」。')
  }else if(own(files,a.kind)){
   if(draft&&a.data==='')continue;
   try{payload(a.kind,a.data)}catch(err){throw Error(t+err.message)}
   bytes+=a.data.length
  }else{
   string(a.body,60000,t+'全文');bytes+=new TextEncoder().encode(a.body).length
  }
 }
 test(bytes<=36000000,'课堂资料超过 36 MB，请压缩或分课。');return bytes
}
function publicData(p,includeShare=false){
 check(p);const source=p.resources;
 if(!source?.items?.length)return null;
 const items=source.items.map(a=>{
  const pages=p.slides.flatMap((s,i)=>a.pages.includes(s.id)?[i+1]:[]);
  const data={id:a.id,kind:a.kind==='recipe'?'prompt':a.kind,title:a.title,purpose:a.purpose,pages};
  if(a.kind==='link'){data.url=address(a.url);data.fallback=a.fallback}
  else if(a.kind==='recipe'){
   const origin=p.slides.find(s=>s.id===a.from);
   data.body=origin.rows.map(([name,t])=>name+'　'+t.trim()).join('\n')
  }else if(own(files,a.kind)){data.data=a.data;data.mime=payload(a.kind,a.data)}
  else data.body=a.body;
  if(a.kind==='guide'&&a.preview===false)data.preview=false;
  return data
 });
 const model={title:p.title,edition:source.edition||'',items};
 if(includeShare&&source.share&&source.verifiedFor===source.share){
  model.share=address(source.share,true);model.qr=qr(model.share)
 }
 return model
}
function code(model,lib,inside){
 const script=';\n('+lib.materialJS.trim()+')('+safe(model)+','+inside+');';
 test(!/<\/script\b/i.test(script),'课堂资料脚本包含未处理的结束标签。');
 return script
}
function standalone(p,lib){
 const data=publicData(p);
 test(data,'请先加入学生资料。');
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${e(p.title)} · 学生资料</title><style>html,body{margin:0;background:#eef1eb;color:#142f34}${lib.materialCSS}</style></head><body><noscript>请用可运行 JavaScript 的浏览器打开这份资料。</noscript><script>${code(data,lib,false)}<\/script></body></html>`
}
function enrich(p,lib,parts){
 const model=publicData(p,true);
 if(model){parts.SKIN+='\n'+lib.materialCSS;parts.LAB+=code(model,lib,true)}
 return parts
}
function notes(p){
 const model=publicData(p);
 if(!model)return '';
 const linked=p.resources.share&&p.resources.share===p.resources.verifiedFor;
 return `<article class="mat-check"><header><b>学生资料　/　${model.items.length} 项　${e(model.edition)}</b></header>
 <h2>让学生在自己的设备上试一次</h2>
 <p>${linked?'投影已按教师确认启用领用码。换一台未登录教师账号的设备复测，不能只看扫码结果。':'本课按离线方式交付。先把学生资料 HTML 放到学生电脑，或给打印件。'} 不要把工作台和工程发给学生。</p>
 <p>留两分钟。让一名同学找到下列材料，取用一项，给同桌看实际结果。关闭资料，回到刚才那一步。没有设备时用纸。共用电脑先各自写，再轮流操作和另存。未试过的动作保留“未测”。</p>
 ${model.items.map(a=>`<div><strong>${a.pages.length?'第 '+a.pages.join('、')+' 页':'全课'}</strong><p>${e(a.title)}　·　${e(a.purpose)}<br>${a.url?'用学生身份到达目标页。断网时，'+e(a.fallback):a.body?'粘贴后看首尾，或重开 TXT 比对。'+(a.kind==='prompt'?'去学生资料改写副本，说明改动。':'留下可复查的一处记录。'):a.kind==='video'?'保存后重开，播放到指定时刻。':'下载后在文件夹重开，指出一个可核对的细节。'}</p></div>`).join('')}
 <h2>匿名复核记录</h2><p>日期与设备 __________　学生权限 __________　材料版本 __________</p><p>实际看到的内容 __________________　受阻与替代 __________________</p><p>打开 ____　取用 ____　做一步 ____　返回 ____　复查 ____</p><p>每格填通过、受阻、未测或不适用。不要记录姓名或账号。取到文件和能独立换题分别判断。</p></article>`
}
g.QMaterials={kinds,files,address,payload,check,publicData,standalone,enrich,notes,baseName};
})(typeof module==='object'?module.exports:window);
