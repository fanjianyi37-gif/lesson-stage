(()=>{
'use strict';
const $=id=>document.getElementById(id),S=QSchema,P=QProgram,{e}=P,nav=document.querySelector('.rail nav'),
 sample=JSON.parse($('sample').textContent),lib=JSON.parse($('bundle').textContent);
const clone=o=>JSON.parse(JSON.stringify(o)),pad=i=>String(i).padStart(2,'0'), join=(a,f)=>a.map(f).join(''),
  older=[],later=[], desk=$('form'),frame=$('view');
let project=clone(sample),pos=0,isTeacher=false,previewWait=0,dirty=false,requestRev=-1,rev=0,checked=0,stamp=0,lastChange='',lastEdit=0,ready=false;
const tips={
 opening:['请先说出你看到的一处细节，再说自己的判断。','换一张图，能把看见的事实和猜测分开。'],
 orbit:['背面应该是什么？先画一笔，再转过去查。','切正面、侧面、背面和拆解，复位后让对方指出依据。'],
 map:['先看中心，再点一条分支。它在解决哪个问题？','换一个例子归类，并说出一条不属于它的材料。'],
 steps:['老师先做一步，说出为什么停。下一步由学生接手。','给新材料，确认他能独立做出中间结果。'],
 layers:['从成品出发，一次只亮一层。哪个现象提示先查这一层？','换一种故障。指出先查处，并用操作验证。'],
 focus:['先定位，再加标记。最后回到全图。','收起辅助线，能在另一张图上找到等效位置。'],
 pair:['先别揭示。给两人各十秒，说自己的选择和证据。','调换材料，能指出差别改变了哪个结果。'],
 vote:['人人先选并写理由。核对后追问，哪条证据会改变选择？','换一个容易误判的条件，重新判断并解释。'],
 branch:['请先说你实际看见什么，再走相应的一支。','走过错路，能回到同一位置再次核对。'],
 network:['改一项前，先让学生猜多几条。对照实际连线数。','换两边的数量，验证新结果并解释简化模型的局限。'],
 timeline:['标时间再说动作。把上一镜结尾和下一镜开头接起来。','换一个故事，时间相加正确，动作接得上。'],
 media:['先完整放一次，定格找到一处证据。六帧拆解可以追踪同一格里的变化。','能说出哪一秒发生什么，并回到附近重验。'],
 recipe:['把笼统要求改成一句可核实的指令。改一处以后检查关联条件。','搭档只读改后的版本能按要求操作。'],
 order:['先说不能颠倒的两步是哪两步，再排序。','换一件事，说清前提，避免把一条做法当唯一顺序。'],
 recall:['不点答案，先收一次口头回答，再翻开。','再盖住答案，换一个条件让学生说明。'],
 practice:['等大家都有材料再计时。到点先看作品。','收一个能复验的结果。只有倒计时结束不能证明学会。'],
 write:['先存草稿，给同学复述。独自练习时遮住原文自查。','重开文件，说出首稿改了什么，如何确认有效。']
};
const icons={
 opening:'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M16 8h.1',
 orbit:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
 map:'M2 9h6v6H2zM16 3h6v5h-6zM16 16h6v5h-6zM8 12h4M16 5h-4v13h4',
 steps:'M3 6h2m4 0h12M3 12h2m4 0h9M3 18h2m4 0h6',
 layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 focus:'M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5m6-3h6m-3-3v6',
 pair:'M3 4h7v16H3zM14 4h7v16h-7z',vote:'M3 4h18v16H3zM7 12l3 3 7-7',
 branch:'M12 21v-7L4 6m0 6V6h6m2 8 8-8m-6 0h6v6',
 network:'M5 4l14 5L5 19M5 4l14 15M5 19l14-15M5 4h.1M19 4h.1',
 timeline:'M2 6h20v12H2zM9 6v12m6-12v12',media:'M3 4h18v16H3zM10 8l6 4-6 4z',
 recipe:'M12 3v6m0 6v6m-9-9h6m6 0h6M9 9h6v6H9z',
 order:'M6 4v16m-3-3 3 3 3-3m3-11h8m-8 6h6m-6 6h4',
 recall:'M12 4H4v16h16V4h-8v16m3-11h2m-2 4h2',
 practice:'M12 5a8 8 0 1 0 .1 0M9 2h6m-3 6v5l3 2m2-8 3-3',
 write:'M3 20l1-5L16 3l5 5L9 20zM14 5l5 5M3 21h17'
};
const icon=key=>`<span class="icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg></span>`;
const current=()=>project.slides[pos], opt=(data,k)=>join(Object.entries(data),([id,v])=>`<option value="${e(id)}" ${id===k?'selected':''}>${e(v)}</option>`);
function notify(t,bad=false){let x=$('notice');x.hidden=false;x.className=bad?'bad':'';x.textContent=t;clearTimeout(stamp);stamp=setTimeout(()=>x.hidden=true,bad?6500:3300)}
function state(){
 $('mat-count').textContent=project.resources?.items?.length||'';
 $('state').textContent=dirty?(requestRev===rev?'下载待核实':'修改未存到文件'):rev?'本机工程':'内置示例';
 $('undo').disabled=!older.length;$('redo').disabled=!later.length;
 $('content').setAttribute('aria-pressed',String(!isTeacher));$('teacher').setAttribute('aria-pressed',String(isTeacher))
}
function unique(pre){let j=1,ids=new Set(project.slides.map(s=>s.id));while(ids.has(pre+'-'+j))j++;return pre+'-'+j}
function list(scroll=false){
 $('amount').textContent=project.slides.length+' 页';
 const old=nav.scrollTop,x=nav.scrollLeft;
 nav.innerHTML=join(project.slides,(s,i)=>`<button data-id="${i}" aria-current="${pos===i}" title="${e(s.title)}"><b>${pad(i+1)}</b><span><strong>${e(s.label||'未填短名')}</strong><small>${e(S.titleOf(s))}${S.howMany(s)>1?' · '+S.howMany(s)+' 步':''}</small></span></button>`);
 nav.scrollTop=old;nav.scrollLeft=x;
 if(scroll){const b=nav.querySelector('[aria-current=true]');if(b){let cr=b.getBoundingClientRect(),br=nav.getBoundingClientRect();if(cr.bottom>br.bottom)nav.scrollTop+=cr.bottom-br.bottom;if(cr.top<br.top)nav.scrollTop-=br.top-cr.top;if(cr.right>br.right)nav.scrollLeft+=cr.right-br.right;if(cr.left<br.left)nav.scrollLeft-=br.left-cr.left}}
}
function teach(){
 const s=current(),t=tips[s.type];
 $('teach').innerHTML=`<div class="blockhead"><h2>这页怎么带</h2><button class="text" id="goto-hand">编辑手卡 ↗</button></div><p>${e(s.cue||t[0])}</p><p class="mini"><span>放手让学生试　</span>${e(s.proof||t[1])}</p>`;
 $('goto-hand').onclick=()=>{isTeacher=true;state();form();desk.querySelector('textarea')?.focus()}
}
function counts(){
 let all=project.slides.reduce((a,x)=>a+S.howMany(x),0);
 return project.slides.length+' 页 · '+all+' 个主线画面'
}

function embed(id,channel,allowDraft=false){
 let input=project;
 if(channel!==-7||allowDraft){
  // Draft-only preview: keep valid pages editable even while an unrelated page is unfinished.
  const slides=project.slides.slice(),seen=new Set();input={...project,title:project.title.trim()||'未命名课程',slides};
  // Unfinished handouts stay in the draft, never in a public file or preview.
  let missing='';
  while(true){try{S.check(input);break}catch(err){
    if(input.resources){
     try{QMaterials.check(input)}
     catch(materialError){missing=materialError.message;delete input.resources;continue}
    }
    const at=Number(err.message.match(/^第 (\d+) 页/)?.[1])-1;
    if(!slides[at]||seen.has(at))throw err;seen.add(at);
    const t=slides[at];slides[at]={...S.make('opening',t.id),label:'这页未完',title:'待补内容',body:err.message};
   }}
  $('edit-resources').classList.toggle('rm-unfinished',!!missing);
  $('edit-resources').title=missing?'资料暂不试放。'+missing:'课堂资料';
  if(missing)notify('资料暂不试放，请到「课堂资料」补全。'+missing,true)
 }
 // about:srcdoc inherits the editor's base URL. Never navigate it to a fragment of the parent file.
 const index=project.slides.findIndex(s=>s.id===id),tag=Number(channel);
 const sync="window.addEventListener('message',ev=>{if(ev.source!==parent||ev.data?.tag!=="+tag+")return;const q=ev.data;if(q.key==='goto')LessonStage.goto(q.id,1);else if(q.key==='next')LessonStage.next();else if(q.key==='prior')LessonStage.prior()});document.addEventListener('q:show',()=>parent.postMessage({tag:"+tag+",state:LessonStage.current()},'*'));";
 const stage=lib.stage.replace('if (location.hash!==key)', 'if (false)').replace('()=>show(...readURL()),{once:true}', '()=>show('+Math.max(0,index)+',1),{once:true}');
 if(stage===lib.stage||stage.includes('location.replace(key)')&&!stage.includes('if (false)'))throw Error('预览版导航无法初始化。');
 return P.project(input,{...lib,stage,play:lib.play+'\n;'+sync})
}
function tell(key,id){
 if(!ready)return;
 frame.contentWindow.postMessage({tag:checked,key,id},'*')
}
addEventListener('message',ev=>{
 if(ev.source!==frame.contentWindow||ev.data?.tag!==checked||!ev.data.state)return;
 ready=true;where(ev.data.state)
});
function where(s){
 if(!ready||!s||s.page<1||s.page>project.slides.length)return;
 $('preview-pos').textContent=pad(s.page)+' / '+pad(s.total)+(s.steps>1?'　·　'+s.step+' / '+s.steps+' 步':'');
 $('before').disabled=s.page===1&&s.step===1;$('after').disabled=s.page===s.total&&s.step===s.steps;
 if(pos!==s.page-1){pos=s.page-1;list(true);form();teach()}
}
function invalid(msg){
 ready=false;$('block').textContent=msg;$('block').hidden=false;
 $('preview-pos').textContent='检查内容';$('before').disabled=true;$('after').disabled=true
}
function preview(){
 clearTimeout(previewWait);const token=++checked;

 let html;
 try{html=embed(current().id,token)}catch(err){invalid(err.message);return}
 ready=false;$('block').hidden=true;
 frame.srcdoc=html;
}
function schedule(){
 clearTimeout(previewWait);ready=false;checked++;
 previewWait=setTimeout(preview,480)
}
function choose(i){
 if(!project.slides[i])return;pos=i;list(true);form();teach();if(ready)tell('goto',current().id);else preview()
}
nav.onclick=ev=>{const b=ev.target.closest('[data-id]');if(b)choose(+b.dataset.id)};
$('before').onclick=()=>tell('prior');$('after').onclick=()=>tell('next');$('refresh').onclick=preview;
function play(cur){
 let page=$('stage').querySelector('iframe'),id=cur?current().id:project.slides[0].id;
 try{
  const h=embed(id,-7,cur);$('stage').showModal();
  page.onload=()=>page.focus();
  page.srcdoc=h
 }catch(err){notify(err.message+'　未完稿可先点“从此页试放”。',true)}
}
$('show').onclick=()=>play(false);$('here').onclick=()=>play(true);
$('stage').addEventListener('close',()=>{
 const f=$('stage').querySelector('iframe');f.onload=null;f.removeAttribute('srcdoc')
});
const inspectorInfo={time:'停多久',cue:'先问什么，老师怎么操作',proof:'学生交出什么，凭什么往下走',rescue:'卡住、误翻、断网怎么办'};
function input(f,value,key=f.id,placeholder=''){
 if(f.id==='correct')f={...f,max:current().rows.length};
 const data=' data-field="'+e(key)+'"',name=e(f.name),t=e(value),ph=e(placeholder);
 let html='';
 if(f.kind==='rows'){
  return `<div class="rowgroup"><div class="blockhead"><h3>${current().type==='order'?'按正确顺序填写':current().type==='timeline'?'镜头和时长':'逐项内容'}</h3><button class="line" data-op="more" ${value.length>=f.max?'disabled':''}>＋ 加一项</button></div>${join(value,(a,i)=>`<section class="row"><div class="rowhead"><span>${pad(i+1)}</span><button data-op="rise" data-at="${i}" aria-label="上移第 ${i+1} 项" ${!i?'disabled':''}>↑</button><button data-op="fall" data-at="${i}" aria-label="下移第 ${i+1} 项" ${i===value.length-1?'disabled':''}>↓</button><button data-op="cut" data-at="${i}" aria-label="移除第 ${i+1} 项" ${value.length<=f.min?'disabled':''}>移除</button></div>${join(a,(v,j)=>input({name:f.labels[j],kind:j===a.length-1?'area':'text',small:true},v,'rows.'+i+'.'+j,'请输入'+f.labels[j]))}</section>`)}</div>`
 }else if(f.kind==='page'){
  html='<select'+data+'>'+opt(Object.fromEntries([['','不显示回看按钮'],...project.slides.filter(t=>t.id!==current().id).map(t=>[t.id,t.label])]),value)+'</select>'
 }else if(f.kind==='select')html='<select'+data+'>'+opt(f.options,value)+'</select>';
 else if(f.kind==='image'||f.kind==='video'){
  const pic=f.kind==='image';return `<div class="file"><label>${name}<input type="file" data-file="${key}" accept="${pic?'image/png,image/jpeg,image/webp':'video/webm,video/mp4'}"></label>${value?`<div class="thumb">${pic?`<img src="${t}" alt="">`:''}已嵌入 ${Math.ceil(value.length*.75/1024)} KB<button data-op="discard" data-item="${key}">移除</button></div>`:''}</div>`
 }else if(f.kind==='area'||key==='title'){
   const rows=f.small?2:['cue','proof','rescue'].includes(key)?4:2;
   html=`<textarea ${data} rows="${rows}" placeholder="${ph}">${t}</textarea>`
 }else html=`<input ${data} ${f.kind==='number'?'type="number" min="'+f.min+'" max="'+f.max+'"':'type="text"'} value="${t}" placeholder="${ph}">`;
 return '<label>'+name+html+'</label>'
}
function form(scroll=false){
 const old=desk.scrollTop,s=current(),type=S.catalog[s.type],idx=pos+1,fields=type.fields;
 let h=`<div class="head">${icon(s.type)}<h2>${pad(idx)}　${e(type.name)}</h2></div>`;
 if(isTeacher){
   h+=' <div class="part"><b>仅在手卡和工程中保留</b>动作示例只用于备课参考。要带入手卡，请填写本课实际问题与可见证据。</div>';
   h+=join(Object.entries(inspectorInfo),([key,title])=>input({name:title,id:key,kind:key==='time'?'text':'area'},s[key],key,({cue:tips[s.type][0],proof:tips[s.type][1],rescue:'准备一个换条件的新问题。',time:'例如 2 分钟'})[key]))
 }else{
   h+='<div class="split">'+input({name:'目录短名',id:'label'},s.label)+input({name:'底色',id:'tone',kind:'select',options:S.allTone},s.tone)+'</div>';
   h+=join(fields.filter(f=>!/^shot[0-9]$/.test(f.id)||+f.id.slice(4)<=s.rows.length),f=>input(f,s[f.id]));
   if(s.type==='focus')h+='<p class="part">左上角为横 0、纵 0。中心填 50 和 50。在预览中打开辅助线，翻步核对标记。</p>';
   if(s.type==='media')h+='<p class="part">这里选用的短片随工程保存。预览中临时换片只影响本轮。视频限 10 MB，使用可在目标浏览器播放的文件。</p>';
   if(s.type==='orbit')h+='<p class="part">从上到下对应 '+(s.object==='camera'?'机身、镜筒、遮光罩':'观测头、车身、车轮')+'。只有“观察与拆解”显示三处提示。切换模型后请同步修改问题。</p>';
   h+=`<div class="ops"><button data-op="prev" class="line" ${!pos?'disabled':''}>上移</button><button data-op="next" class="line" ${pos===project.slides.length-1?'disabled':''}>下移</button><button data-op="copy" class="line">复制</button><button data-op="remove" class="remove line" ${project.slides.length<2?'disabled':''}>删除</button></div>`
 }
 desk.innerHTML=h;desk.scrollTop=scroll?old:0;
}
function snapshot(){return {project:clone(project),pos}}
function remember(key='',keepShare=false){
 const now=Date.now();
 if(!key||key!==lastChange||now-lastEdit>900){older.push(snapshot());if(older.length>22)older.shift()}
 if(!keepShare&&project.resources?.verifiedFor)delete project.resources.verifiedFor;
 later.length=0;lastEdit=now;lastChange=key;dirty=true;rev++;state()
}
function retrieve(from,to){
 if(!from.length)return;to.push(snapshot());let prev=from.pop();project=prev.project;pos=prev.pos;
 dirty=true;rev++;lastChange='';render()
}
function render(){
 materials.refresh();
 $('lesson').value=project.title;$('palette').innerHTML=opt(S.themes,project.theme);
 state();list(true);form();teach();preview()
}
$('undo').onclick=()=>retrieve(older,later);$('redo').onclick=()=>retrieve(later,older);
$('lesson').oninput=ev=>{remember('lesson');project.title=ev.target.value;schedule()};
$('palette').onchange=ev=>{remember();project.theme=ev.target.value;preview()};
const cameraCues=['背屏在相机背面，顶部有一枚橙色按钮。','正面的镜筒伸出机身。','最外圈是遮光罩，可以和镜筒分开。'];
desk.addEventListener('input',ev=>{
 const el=ev.target,key=el.dataset.field;if(!key||el.type==='file')return;
 const s=current(),v=el.type==='number'?(el.value===''?'':Number(el.value)):el.value;
 remember(s.id+'-'+key);
 if(key.startsWith('rows.')){
  const [,i,j]=key.split('.');s.rows[i][j]=v
 }else if(key==='object'&&s.object!==v){
  const orig=S.make('orbit','base'),rover=[orig.part1,orig.part2,orig.part3],old=s.object==='camera'?cameraCues:rover,next=v==='camera'?cameraCues:rover;
  s.object=v;
  for(let i=0;i<3;i++)if(s['part'+(i+1)]===old[i])s['part'+(i+1)]=next[i];
  form(true)
 }else s[key]=v;
 if(['title','label'].includes(key))list();
 if(isTeacher){teach();return}
 schedule()
});
function rowOp(key,i){
 const s=current(),a=s.rows,f=S.catalog[s.type].fields.find(x=>x.kind==='rows');if(!f)return;
 const shots=a.map((v,j)=>s['shot'+(j+1)]||''),oldRight=a[s.correct-1];
 if(key==='more'&&a.length<f.max){
  const line=f.labels.map(()=>'');
  if(s.type==='media'&&a.at(-1)[0]!==''&&Number.isFinite(Number(a.at(-1)[0])))line[0]=String(Number(a.at(-1)[0])+1);
  if(s.type==='timeline')line[0]='1';
  if(s.type==='focus')line[1]=line[2]='50';
  a.push(line);shots.push('')
 }else if(key==='cut'&&a.length>f.min){
  a.splice(i,1);shots.splice(i,1)
 }else if(['rise','fall'].includes(key)){
  const z=i+(key==='rise'?-1:1);if(z<0||z>=a.length)return;
  [a[i],a[z]]=[a[z],a[i]];[shots[i],shots[z]]=[shots[z],shots[i]]
 }
 if(s.type==='timeline')for(let j=0;j<5;j++)s['shot'+(j+1)]=shots[j]||'';
 if(s.type==='vote'){
  const right=a.indexOf(oldRight);s.correct=right<0?'':right+1;
  if(right<0)notify('已删除正确项，请重新指定答案。',true)
 }
}
desk.addEventListener('click',ev=>{
 const btn=ev.target.closest('button[data-op]');if(!btn||btn.disabled)return;
 const key=btn.dataset.op,s=current(),all=project.slides;
 if(key==='copy'&&all.length>=250){notify('最多 250 页，请分课。',true);return}
 if(key==='remove'&&!confirm('删除本页“'+s.label+'”？可以撤销。'))return;
 remember();
 if(key==='remove'){materials.detach(s);all.splice(pos,1);for(const v of all)if(v.review===s.id)v.review='';pos=Math.min(pos,all.length-1)}
 else if(key==='copy'){const k=clone(s);k.id=unique(s.type);materials.copyBindings(s.id,k.id);all.splice(++pos,0,k)}
 else if(key==='prev'||key==='next'){const j=pos+(key==='prev'?-1:1);[all[pos],all[j]]=[all[j],all[pos]];pos=j}
 else if(key==='discard')s[btn.dataset.item]='';
 else rowOp(key,+btn.dataset.at);
 const keep=['more','cut','fall','rise','discard'].includes(key);
 if(keep){list();form(true);teach();preview()}else render()
});
function readFile(f){return new Promise((resolve,reject)=>{const a=new FileReader();a.onload=()=>resolve(a.result);a.onerror=()=>reject(Error('无法读取文件'));a.readAsDataURL(f)})}
desk.addEventListener('change',async ev=>{
 const input=ev.target,k=input.dataset.file;if(!k)return;
 const f=input.files[0],s=current();if(!f)return;
 try{
  const video=k==='clip';
  if(video?!['video/mp4','video/webm'].includes(f.type):!['image/jpeg','image/png','image/webp'].includes(f.type))throw Error('文件格式不支持，请按入口提示选择');
  if(f.size>(video?10000000:3850000))throw Error(video?'视频请小于 10 MB。大文件可以上课时临时选择。':'图片请先缩至 3.8 MB 以内。');
  const value=await readFile(f);
  if(!video){const im=new Image();im.src=value;await im.decode()}
  if(current()!==s)throw Error('已切换课页，请重新选择。');
  remember();s[k]=value;form(true);preview()
 }catch(err){input.value='';notify(err.message,true)}
});
$('kinds').innerHTML=join(S.library,f=>`<button type="button" data-kind="${f.key}">${icon(f.key)}<b>${e(f.name)}<em>${e(f.group)}</em></b><small>${e(f.summary)}</small></button>`);
$('insert').onclick=$('attach').onclick=()=>{$('add').showModal();$('add').scrollTop=0};
$('kinds').onclick=ev=>{
 const t=ev.target.closest('button')?.dataset.kind;if(!t)return;
 $('add').close();if(project.slides.length>=250){notify('最多 250 页，请分课。',true);return}
 remember();const s=S.make(t,unique(t));project.slides.splice(++pos,0,s);isTeacher=false;render();
 if(innerWidth<930)document.querySelector('.bench').scrollIntoView({block:'start'})
};
$('content').onclick=()=>{isTeacher=false;state();form()};$('teacher').onclick=()=>{isTeacher=true;state();form()};
$('guide').onclick=()=>$('help').showModal();
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
function replaceAll(p,blank=false){
 if(dirty&&!confirm(requestRev===rev?'浏览器已收到下载请求，工作台无法确认是否保存成功。请先在下载目录核实最新工程。确定要替换当前内容吗？':'修改还没有保存。确定要替换当前工程吗？'))return;
 requestRev=-1;
 project=clone(p);dirty=blank;rev=blank?1:0;pos=0;older.length=later.length=0;lastChange='';isTeacher=false;render()
}
$('new').onclick=()=>replaceAll({version:1,title:'我的第一节课',theme:'midnight',slides:[S.make('opening','start')]},true);
$('example').onclick=()=>replaceAll(sample);$('math').onclick=()=>replaceAll(JSON.parse($('math-data').textContent));
$('load').onclick=()=>$('pick').click();
$('pick').onchange=async ev=>{
 const file=ev.target.files[0];if(!file)return;ev.target.value='';
 try{
   if(file.size>45000000)throw Error('工程文件超过 45 MB，请先分课。');
   const p=JSON.parse((await file.text()).replace(/^\uFEFF/,'')),isDraft=p?.draft===true;
   if(isDraft)delete p.draft;S.check(p,isDraft);replaceAll(p);if(!dirty){rev=1;state();notify('已打开'+(isDraft?'未完成的草稿':'工程')+'，共 '+p.slides.length+' 页。')}
 }catch(err){notify('未更换工程。'+err.message,true)}
};
function download(name,text,type){
 const u=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'})),t=document.createElement('a');
 t.href=u;t.download=(project.title.replace(/[\\/:*?"<>|]/g,'-').replace(/\s+/g,' ').trim().slice(0,56)||'我的课')+'_'+name;document.body.append(t);t.click();t.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)
}
function save(kind){
 try{
  if(kind==='data'){
   try{S.check(project)}catch(problem){
    S.check(project,true);
    download('未完稿.json',JSON.stringify({...project,draft:true},null,2),'application/json');
    requestRev=rev;state();notify('已请求下载未完稿，请到下载目录确认。导出前请补全 '+problem.message,true);return
   }
  }else S.check(project);
  if(kind==='data'){download('工程.json',JSON.stringify(project,null,2),'application/json');requestRev=rev;state()}
  if(kind==='html')download('学生投影.html',P.project(project,lib),'text/html');
  if(kind==='materials')download('学生资料.html',P.resources(project,lib),'text/html');
  if(kind==='notes')download('教师手卡.html',P.notes(project),'text/html');
  const msg='已请求下载'+({html:'学生投影',data:'工程',notes:'教师手卡',materials:'学生资料'})[kind]+'。请到下载目录重开核对。';
  if($('outputs').open)$('how-many').textContent=msg;else notify(msg)
 }catch(err){if($('outputs').open)$('how-many').textContent=err.message;else notify(err.message,true)}
}
function examplePages(){
 const examples=[sample,JSON.parse($('math-data').textContent)];
 return project.slides.flatMap((s,i)=>{
   const models=examples.flatMap(x=>x.slides.filter(v=>v.type===s.type));
   if(models.some(x=>x.title===s.title&&x.body===s.body&&x.label===s.label&&JSON.stringify(x.rows)===JSON.stringify(s.rows)))return [];
   models.push(S.make(s.type,'factory'));
   const same=models.some(x=>S.catalog[s.type].fields.some(({id,kind})=>{
    if(kind==='rows')return s.rows.some(a=>x.rows.some(b=>JSON.stringify(a)===JSON.stringify(b)));
    if(kind==='image'||kind==='video')return !!x[id]&&s[id]===x[id];
    return ['title','body','why','left','right','done','hint'].includes(id)&&x[id]?.length>=6&&s[id]===x[id]
   }));
   return same?[String(i+1)]:[]
 })
}
$('export').onclick=()=>{
 try{
  S.check(project);$('export-status').textContent=project.title+'　/　'+counts();
  const review=examplePages();
  $('template-check').hidden=!review.length;
  $('template-check').textContent=review.length?'请复核第 '+review.slice(0,12).join('、')+(review.length>12?' 等 '+review.length+' ':'')+' 页。发现与示例相同的内容，确认题目、材料和反馈匹配后再用。':'';
  const empty=project.slides.filter(s=>!s.cue?.trim()||!s.proof?.trim()||!s.rescue?.trim()).length;
  const withItems=!!project.resources?.items?.length;
  $('student-materials').hidden=!withItems;
  $('how-many').textContent=(empty?empty+' 页将用通用手卡提醒。':'')+(withItems?'学生资料可独立发放。'+(project.resources.verifiedFor?'请再用学生设备试扫。':'按离线方式交付，投影不显示领用码。'):'未添加资料，导出三种文件。需要附件时先点“课堂资料”。');
  $('outputs').showModal()
 }catch(err){notify(err.message,true)}
};
$('student-materials').onclick=()=>save('materials');$('download').onclick=()=>save('html');$('source').onclick=$('save').onclick=()=>save('data');$('printnotes').onclick=()=>save('notes');
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&!e.repeat){e.preventDefault();save('data')}});
addEventListener('beforeunload',ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}});
new ResizeObserver(()=>{frame.style.transform='scale('+frame.parentNode.getBoundingClientRect().width/1280+')'}).observe(frame.parentNode);
const materials=setupCourseMaterials({$,S,P,e,read:()=>project,current,remember,preview,state});
render()
})();
