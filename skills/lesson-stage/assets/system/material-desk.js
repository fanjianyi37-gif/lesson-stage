/* Teacher-facing editor. All data lives in the current project, including drafts. */
function setupCourseMaterials({$,S,P,e,read,current,remember,preview,state}){
 const dlg=$('materials'),area=$('rm-form'),nav=$('rm-nav'),M=QMaterials;
 let active='',waiting=false,changed=false;
 const r=()=>read().resources,list=()=>r()?.items||[],item=()=>list().find(x=>x.id===active);
 const recipes=()=>read().slides.filter(x=>x.type==='recipe');
 const option=(k,t,on=false)=>`<option value="${e(k)}" ${on?'selected':''}>${e(t)}</option>`;
 const field=(k,t,v,max,ph='',lines=0)=>`<label>${e(t)}${lines?'<textarea rows="'+lines+'"':'<input type="text"'} data-key="${k}" data-limit="${max}" placeholder="${e(ph)}"${lines?'>'+e(v)+'</textarea>':' value="'+e(v)+'">'}</label>`;
 const lengthText=s=>s.length.toLocaleString('zh-CN')+' / 60,000';
 const tooLong=(n,max)=>{
  status('超过 '+max.toLocaleString('zh-CN')+' 字符，未写入，原内容已保留。'+(n.dataset.key==='body'?'请分成几份资料。':'请缩短再试。')+'部分符号占两个位置。',true);
 };
 function protect(ev){
  const n=ev.target,max=Number(n.dataset.limit);
  if(!max||!ev.cancelable)return;
  let raw;
  if(ev.type==='paste')raw=ev.clipboardData?.getData('text/plain');
  else if(ev.inputType?.startsWith('insert'))raw=ev.data??ev.dataTransfer?.getData('text/plain');
  if(typeof raw!=='string')return;
  const extra=raw.replace(/\r\n?/g,'\n').length;
  if(n.value.length+extra-(n.selectionEnd-n.selectionStart)>max){ev.preventDefault();tooLong(n,max)}
 }
 area.addEventListener('paste',protect);
 area.addEventListener('beforeinput',protect);
 $('rm-kind').innerHTML=Object.entries(M.kinds).map(([k,t])=>option(k,t)).join('');
 function status(t,bad=false){
  const n=$('rm-status');n.textContent=t;n.classList.toggle('rm-warn',bad)
 }
 function mode(){
  $('rm-mode').textContent=!list().length?'尚未添加资料':r()?.verifiedFor?'课堂可展示领用码':r()?.share?'地址待核对，投影不出码':'离线分发 · 无需手机';
  $('rm-config').setAttribute('aria-pressed',String(active==='#'));
  $('mat-count').textContent=list().length||'';
 }
 function drawNav(){
  const offset=nav.scrollTop;
  nav.innerHTML=list().map((a,i)=>`<button type="button" aria-pressed="${active===a.id}" data-rid="${a.id}"><small>${String(i+1).padStart(2,'0')}　${M.kinds[a.kind]}</small><strong>${e(a.title||'待填写名称')}</strong></button>`).join('')||'<p>先选一种材料，点「添加」。</p>';
  nav.scrollTop=offset;mode()
 }
 function change(key='',keep=false){
  remember(key,keep);changed=true;
  read().resources??={items:[]};
  status('已改到当前工程。关闭后请保存工程文件。')
 }
 function showQR(){
  const addr=r()?.share||'',box=$('rm-test'),verify=$('rm-verified');
  verify.checked=!!(addr&&r()?.verifiedFor===addr);
  verify.disabled=true;
  if(!addr){box.textContent='不填地址时，导出学生资料后可直接传文件或打印。';return}
  try{
   const url=M.address(addr,true);
   box.innerHTML=`<div class="rm-qr">${QMCourseQR(url)}</div><div><b>先试扫 · 仅供备课</b><p>${e(new URL(url).hostname)}</p><a href="${e(url)}" rel="noopener noreferrer" target="_blank">另开测试 ↗</a></div>`;
   verify.disabled=!list().length
  }catch(err){box.textContent=err.message}
 }
 function show(){
  drawNav();area.scrollTop=0;
  if(active==='#'){
   area.innerHTML=`<h3>领用地址与二维码</h3><p>先把「学生资料.html」通过获准渠道共享。这里只把现有的学生入口转成二维码，不会上传文件或开放权限。</p>
    ${field('edition','资料版本（选填）',r()?.edition||'',32,'例如 第 3 课 · 第 2 版')}
    ${field('share','学生可读的 HTTPS 地址（选填）',r()?.share||'',2048,'不要填本机路径、编辑链接或含口令的网址')}
    <div id="rm-test"></div>
    <label class="rm-check"><input type="checkbox" id="rm-verified"><span>我已用学生权限打开，课名、版本和资料相符，允许在课堂展示该地址。</span></label>
    <p>确认后，投影「课堂资料」中才有「扫码领取」和「复制领用链接」。更改内容后请重发并复查。没有手机时，发文件或用纸。</p>`;
   showQR();return
  }
  const a=item();
  if(!a){area.innerHTML='<h3>学生离开大屏，可以带走什么？</h3><p>添加讲义、工具、示例提示词或原始素材。选择使用页即可在多处取用同一份资料。没有配套材料时，投影不会出现空入口。</p><p>导出的学生资料可以单独发送。所有资料都能从全课目录看到，请勿加入教师手卡、未揭晓答案、密钥或私人信息。</p>';return}
  const index=list().indexOf(a),kind=a.kind;
  let editor='';
  if(kind==='recipe'){
   editor=`<label>引用「拼写指令」页的原始示范<select data-key="from"><option value="">请选择来源页</option>${recipes().map(s=>option(s.id,(read().slides.indexOf(s)+1)+'　'+s.label,s.id===a.from)).join('')}</select></label><p>改来源页会同步更新。试放时学生的改写只留在当次课堂。</p><pre id="rm-ref"></pre>`
  }else if(kind==='link'){
   editor=field('url','网址',a.url,2048,'https://…')+field('fallback','断网或没有权限时怎么办',a.fallback,400,'例如 用发下来的本地照片，找出物体投影的朝向。',2)
  }else if(M.files[kind]){
   editor=`<label>${a.data?'更换':'选择'}${M.kinds[kind]}<input id="rm-file" type="file" accept="${M.files[kind]}"></label>
   <p>${a.data?'已嵌入约 '+Math.ceil(a.data.length*.75/1024)+' KB。':'文件随工程保存。'}${kind==='image'?'支持 PNG、JPG、WebP，建议不超过 3.8 MB。':kind==='video'?'支持 MP4 或 WebM，最大 10 MB。':'仅放可以给学生看的 PDF，最大 10 MB。'}</p>
   ${a.data?(kind==='image'?'<img class="rm-thumb" alt="所选图片" src="'+a.data+'">':kind==='video'?'<video class="rm-thumb" controls preload="metadata" src="'+a.data+'"></video>':''):''}`
  }else{
   editor=`<div class="rm-flex rm-entry"><label for="rm-body">${kind==='guide'?'讲义全文':'完整提示词'}</label>
    <span title="按 UTF-16 计，部分符号占两个位置" id="rm-length">${lengthText(a.body)}</span>
    <label class="rm-filelabel">导入 TXT 或 MD<input id="rm-text" type="file" accept=".txt,.md,text/plain,text/markdown"></label></div>
    <textarea id="rm-body" rows="7" data-key="body" data-limit="60000" aria-describedby="rm-length" placeholder="保留换行和空格。学生能查看、复制和下载。"></textarea>`
  }
  area.innerHTML=`<div class="rm-flex"><h3>${M.kinds[kind]}</h3><div><button data-rmove="-1" class="line" ${index===0?'disabled':''}>上移</button> <button data-rmove="1" class="line" ${index===list().length-1?'disabled':''}>下移</button> <button id="rm-del" class="remove">移除</button></div></div>
   ${field('title','学生看到的名称',a.title,60,'例如 第二镜 · 停在石头前')}
   ${field('purpose','要用它做哪一步',a.purpose,180,'写下动作和能看到的结果。',2)}
   <details class="rm-pages"><summary>关联课页　<span id="rm-pages-preview"></span>　·　点此更改</summary><p>不勾选时只列在全课目录。所有资料都可从第一屏查看，请勿放入答案、教师备注或个人信息。</p><div>${read().slides.map((s,j)=>`<label class="rm-check"><input type="checkbox" data-page="${s.id}" ${a.pages.includes(s.id)?'checked':''}><span>${String(j+1).padStart(2,'0')}　${e(s.label||s.id)}</span></label>`).join('')}</div></details>
   ${editor}`;
  if($('rm-body'))$('rm-body').value=a.body;
  pageLabel();if(kind==='recipe')drawSource()
 }
 function pageLabel(){
  const selected=read().slides.flatMap((s,j)=>item().pages.includes(s.id)?[j+1]:[]);
  $('rm-pages-preview').textContent=selected.length?'第 '+selected.slice(0,6).join('、')+' 页'+(selected.length>6?' 等 '+selected.length+' 页':''):'只进全课目录'
 }
 function drawSource(){
  const s=recipes().find(x=>x.id===item()?.from);
  $('rm-ref').textContent=s?s.rows.map(([k,v])=>k+'　'+v).join('\n'):'请选择已有的「拼写指令」页。'
 }
 function refresh(){
  if(!dlg.open)return;
  if(active!=='#'&&!item())active=list()[0]?.id||'';
  show()
 }
 $('edit-resources').onclick=()=>{
  changed=false;active=list().find(a=>a.pages.includes(current().id))?.id||list()[0]?.id||'';
  status('资料会随工程保存。将独立的学生资料发给学生。');
  dlg.showModal();show();dlg.scrollTop=0
 };
 $('rm-config').onclick=()=>{if(!waiting){active='#';show();area.scrollIntoView({block:'nearest'})}};
 nav.onclick=ev=>{
  const id=ev.target.closest('[data-rid]')?.dataset.rid;
  if(id&&!waiting){active=id;show();area.scrollIntoView({block:'nearest'})}
 };
 $('rm-add').onclick=()=>{
  if(waiting)return;
  if(list().length>=60){status('最多 60 项，请分课。',true);return}
  const kind=$('rm-kind').value,s=current().type==='recipe'?current():recipes()[0];
  if(kind==='recipe'&&!s){status('请先插入一页「拼写指令」，或改选「长提示词」。',true);return}
  let n=1;while(list().some(a=>a.id==='r-'+n))n++;
  const o={id:'r-'+n,kind,title:'',purpose:'',pages:[current().id]};
  if(kind==='recipe'){o.from=s.id;o.title=s.label;o.purpose='读完整指令，选一句来改，说出哪些条件要保留。'}
  else if(kind==='link'){o.url='';o.fallback=''}
  else if(M.files[kind])o.data='';else o.body='';
  change();list().push(o);active=o.id;show();nav.scrollTop=nav.scrollHeight;area.querySelector('[data-key="title"]').focus()
 };
 area.oninput=ev=>{
  const node=ev.target,k=node.dataset.key,a=item();
  if(!k||node.type==='file')return;
  const max=Number(node.dataset.limit);
  if(max&&node.value.length>max){
   node.value=(active==='#'?r():a)?.[k]??'';tooLong(node,max);return
  }
  change('rm-'+active+'-'+k);
  if(active==='#'){
   r()[k]=node.value;mode();showQR();return
  }
  a[k]=node.value;
  if(k==='from')drawSource();
  if(k==='body')$('rm-length').textContent=lengthText(a.body);
  drawNav()
 };
 area.onclick=ev=>{
  if(waiting)return;
  const target=ev.target.closest('button'),a=item();if(!target||!a)return;
  if(target.id==='rm-del'){
   if(!confirm('从全部课页移除这份资料？可以撤销。'))return;
   const at=list().indexOf(a);change();list().splice(at,1);active=(list()[at]||list()[at-1])?.id||'';
   if(!list().length)delete read().resources;
   show()
  }else if(target.dataset.rmove){
   const i=list().indexOf(a),j=i+Number(target.dataset.rmove);
   if(list()[j]){change();const ar=list();[ar[i],ar[j]]=[ar[j],ar[i]];show()}
  }
 };
 area.onchange=async ev=>{
  const target=ev.target,a=item(),k=target.dataset.page;
  if(target.id==='rm-verified'){
   if(target.checked){
    try{M.address(r().share,true);M.check(read());if(!list().length)throw Error('请先添加资料。')}
    catch(err){target.checked=false;status(err.message,true);return}
   }
   change('',true);
   if(target.checked)r().verifiedFor=r().share;else delete r().verifiedFor;
   mode();return
  }
  if(!a)return;
  if(k){
   change();a.pages=target.checked?[...a.pages,k]:a.pages.filter(x=>x!==k);pageLabel();mode();return
  }
  const f=target.files?.[0];if(!f||waiting)return;
  const asText=target.id==='rm-text';
  try{
   if(asText&&a.body&&!confirm('要用这个文件的全文替换当前文字吗？'))return;
   waiting=true;status('正在读取本机文件…');
   if(f.size>(asText?300000:a.kind==='image'?3850000:10000000))throw Error('文件太大，请压缩或分段。');
   let value;
   if(asText){
    value=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
    if(value.length>60000)throw Error('超过 60,000 字符，请分成几份资料。部分符号占两个位置。');
    if(!value.trim()||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value))throw Error('请使用不超过 6 万字符的 UTF-8 文本。')
   }else{
    value=await new Promise((resolve,reject)=>{const x=new FileReader();x.onload=()=>resolve(x.result);x.onerror=()=>reject(Error('读取失败。'));x.readAsDataURL(f)});
    M.payload(a.kind,value);
    if(a.kind==='image'){const pic=new Image();pic.src=value;await pic.decode()}
   }
   if(!dlg.open||a!==item())return;
   const t={...a,[asText?'body':'data']:value};
   if(!a.title)t.title=f.name.replace(/\.[^.]+$/,'').slice(0,60);
   const p=read();S.check({...p,resources:{...p.resources,items:list().map(el=>el===a?t:el)}},true);
   change();Object.assign(a,t);show()
  }catch(err){status('未替换材料。'+err.message,true)}
  finally{waiting=false;target.value=''}
 };
 $('rm-done').onclick=()=>{
  if(waiting)return;
  try{M.check(read());dlg.close()}
  catch(err){
   const n=Number(err.message.match(/^资料 (\d+)/)?.[1])-1;
   active=list()[n]?.id||'#';show();status(err.message+' 还没写完可点右上角关闭，再保存草稿。',true)
  }
 };
 dlg.addEventListener('close',()=>{area.replaceChildren();nav.replaceChildren();state();if(changed)preview()});
 function detach(s){
  for(const a of list()){
   a.pages=a.pages.filter(id=>id!==s.id);
   if(a.kind==='recipe'&&a.from===s.id){
    a.body=s.rows.map(([k,t])=>k+'　'+t.trim()).join('\n');a.kind='prompt';delete a.from
   }
  }
 }
 function copyBindings(old,id){for(const a of list())if(a.pages.includes(old))a.pages.push(id)}
 return {detach,copyBindings,refresh}
}
