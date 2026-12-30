/* Shared by the installed CLI and the standalone local editor. */
(function(g){
'use strict';
const RM=typeof module==='object'?require('./materials.js').QMaterials:g.QMaterials;
const S=typeof module==='object'?require('./schema.js').QSchema:window.QSchema;
const e=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const say=s=>e(s).replace(/\r?\n/g,'<br>');
const safe=x=>JSON.stringify(x).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const d=i=>String(i).padStart(2,'0');
const svg=(content,view='0 0 100 100')=>`<svg aria-hidden="true" viewBox="${view}" fill="none" stroke="currentColor">${content}</svg>`;
const cross=svg('<circle cx="50" cy="50" r="36"/><path d="M50 0v24m0 52v24M0 50h24m52 0h24"/>');
function button(text,key,val,cls='qt',extra=''){
 return `<button type="button" class="${cls}" data-${key}="${e(val)}" ${extra}>${text}</button>`}
const btn=(name,fn,cls='qt',extra='')=>button(e(name),'do',fn,cls,extra);
const mark=(s,i)=>`<span class="chapter"><i></i>${e(s.label)} <b> / ${d(i+1)}</b></span>`;
const lead=s=>`<p class="question">${say(s.body)}</p>`;
const head=(s,i)=>mark(s,i)+`<h2>${say(s.title)}</h2>`;
const head2=(s,i)=>head(s,i)+lead(s);
const controls=(s,off=0)=>s.rows.map(([k],j)=>button(`<b>${d(j+1)}</b><span>${say(k)}</span>`,'go',s.id+'/'+(j+1+off),'track')).join('');
const draw=(list,fn)=>list.map(fn).join('');
const orig=`<svg width="720" height="480" viewBox="0 0 720 480" xmlns="http://www.w3.org/2000/svg">
<rect width="720" height="480" fill="#112035"/><g stroke="#51667b"><path d="M0 240H720M360 0V480"/></g>
<circle cx="180" cy="120" r="52" fill="#ffc074"/><path d="M540 62l62 107H478z" fill="#dbeef4"/>
<path d="M180 293l69 67-69 67-69-67z" fill="#dbeef4"/><rect x="485" y="305" width="110" height="110" rx="6" fill="#ff844f"/></svg>`;
const placeholder='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(orig);
const col=(copy,visual,cls='')=>`<div class="layout ${cls}"><div class="copy">${copy}</div><div class="visual">${visual}</div></div>`;
const heading=(s,i)=>mark(s,i)+`<h1>${say(s.title)}</h1>`+lead(s);
const arrow=(a)=>`<span aria-hidden="true">${a}</span>`;
const seed=(o)=>o==='camera'?['机身','镜筒','遮光罩']:['观测头','车身','车轮'];
const picture=(src,alt)=>`<button type="button" data-zoom aria-label="放大${e(alt)}"><img alt="${e(alt)}" src="${e(src)}"></button>`;
const feedback=()=>`<div class="response" role="status"></div>`;
const controls2=(o,items,cls='qt')=>draw(items,([v,t])=>button(e(t),o,v,cls,'aria-pressed="false"'));
function orbit(s,i) {
 const isHero=s.layout==='hero';
 const modes=[['start','斜看'],['front','正面'],['side','侧面'],['back','背面'],['open','拆开']];
 const views=controls2('view',modes,'qview');
 const parts=seed(s.object).map((name,k)=>button(e(name),'part',k,'qt','aria-pressed="false"')).join('');
 const tips=[s.part1,s.part2,s.part3].map((t,j)=>`<span data-tip="${j}" hidden>${say(t)}</span>`).join('');
 const intro=isHero?heading(s,i):head2(s,i);
 return `<div class="cosmos" aria-hidden="true"><div class="starfield"></div><div class="aureole"><i></i><i></i></div></div>`+
 col(intro+`<div class="viewlist">${views}</div>`+
 (isHero?'':`<div class="partlist">${parts}</div>`)+
 `<div class="readout" role="status"><span class="observation"></span>${tips}</div>`+
 (isHero?btn('开始观察　→','begin','solid','data-next'):''),
 `<div class="scan-ring" aria-hidden="true"></div><div class="model-window" tabindex="0" role="group" aria-label="${s.object==='camera'?'相机':'月球车'}教学模型。拖动或用方向键旋转，按零键复位，按 Esc 退出。"></div>
 <div class="space-bar"><span class="handle-help"></span>${btn('看静帧','mode','textkey')}${btn('复位','restore','textkey')}</div>`,isHero?'qhero':'qlab')
}
const scene={
 opening(s,i){
 if(!s.image&&!s.feature?.trim())return '<div class="plain-cover">'+heading(s,i)+'</div>';
 return col(heading(s,i),s.image?picture(s.image,'开场图'):'<div class="feature">'+say(s.feature)+'</div>','qhero')},
 orbit,
 map(s,i){
 const a=s.rows.map(([k,desc],j)=>`<div class="fork-item"><span></span>${button(`<b>${d(j+1)}</b>${say(k)}`,'go',s.id+'/'+(j+2),'track')}</div>`).join('');
 return head(s,i)+`<div class="map-shell"><div class="root-node">${button(e(s.root),'go',s.id+'/1','root-label')}</div><div class="fork">${a}</div><div class="map-note"><div data-only="1">${lead(s)}</div>${draw(s.rows,([k,t],j)=>`<div data-only="${j+2}"><b>${say(k)}</b><p>${say(t)}</p></div>`)}</div></div>`},
 steps(s,i){
 const z=draw(s.rows,([k,t],j)=>`<div data-only="${j+1}" class="step-tile"><div class="seqno">${d(j+1)} <small>／ ${d(s.rows.length)}</small></div><h3>${say(k)}</h3><p>${say(t)}</p></div>`);
 return col(head2(s,i)+`<div class="tracks">${controls(s)}</div>`,z)},
 layers(s,i){
 const n=s.rows.length;
 return col(head(s,i)+`<div class="stack-caption"><div data-only="1">${lead(s)}</div>${draw(s.rows,([k,ink,t],j)=>`<div data-only="${j+2}"><b>${say(k)}</b><p>${say(t)}</p></div>`)}</div><div class="row">${button('合看','go',s.id+'/1','qt')}${draw(s.rows,([k],j)=>button(say(k),'go',s.id+'/'+(j+2),'qt'))}</div>`,
 `<div class="slab-space" style="--ct:${n}"><div class="slab-assembly">${draw(s.rows,([k],j)=>`<div class="slab" style="--slot:${(n-1)/2-j}" data-plane="${j}"><strong>${say(s.rows[j][1])}</strong><b>${d(j+1)}</b></div>`)}</div>${draw(s.rows,([k],j)=>`<span class="slablabel" data-plane="${j}" style="--slot:${(n-1)/2-j}">${d(j+1)}　${say(k)}</span>`)}</div>`)},
 focus(s,i){
 return col(head(s,i)+`<div class="focus-caption"><div data-only="1">${lead(s)}</div>${draw(s.rows,([k,x,y,t],j)=>`<div data-only="${j+2}"><b>${say(k)}</b><p>${say(t)}</p></div>`)}</div><div class="row">${button('全图','go',s.id+'/1','qt')}${draw(s.rows,([k],j)=>button(say(k),'go',s.id+'/'+(j+2),'qt'))}</div>${btn('显示辅助线','grid','textkey','aria-pressed="false"')}`,
 `<div class="focus-frame">${picture(s.image||placeholder,s.alt)}<div class="thirds" hidden></div>${draw(s.rows,([k,x,y],j)=>`<div class="target" data-only="${j+2}" style="left:${+x}%;top:${+y}%">${cross}</div>`)}</div>`)},
 pair(s,i){
 return head2(s,i)+`<div class="pairing ${s.imgA||s.imgB?'illustrated':''}">${draw([[s.imgA,s.left],[s.imgB,s.right]],([im,k],j)=>`<div><b>${'甲乙'[j]}</b>${im?picture(im,'材料'+('甲乙'[j])):''}<p>${say(k)}</p></div>`)}</div>
 <div class="row afterpair">${btn('看判断依据','reason','solid','aria-expanded="false"')}<p class="because" hidden>${say(s.why)}</p></div>`},
 vote(s,i){
 return col(head2(s,i)+feedback(),`<div class="answers" data-answer="${s.correct-1}">${draw(s.rows,([k,t],j)=>button(`<b>${String.fromCharCode(65+j)}</b><span>${say(k)}</span>`,'opt',j,'option','aria-pressed="false"')+`<span hidden data-reply="${j}">${say(t)}</span>`)}</div><div class="row">${btn('核对理由','judge','solid','disabled')}${btn('重新判断','again','qt')}</div>`)},
 branch(s,i){
 return col(head2(s,i)+`<div class="tracks">${draw(s.rows,([k],j)=>button(`<b>${d(j+1)}</b><span>${say(k)}</span>`,'branch',j,'track','aria-pressed="false"'))}</div>${s.review?button('↶　回看示范','review',s.review,'textkey'):''}`,
 `<div class="branch-blank"><i aria-hidden="true">↳</i>先选一种现象</div>${draw(s.rows,([k,a,b],j)=>`<div data-route="${j}" hidden><b>先查这里</b><p>${say(a)}</p><span class="dir" aria-hidden="true">↓</span><b>再试一遍</b><p>${say(b)}</p>${btn('返回选路','reroute','textkey')}</div>`)}`)},
 network(s,i){
 return col(head2(s,i)+`<div class="network-control" data-a="${s.a}" data-b="${s.b}">${draw([s.left,s.right],(k,j)=>`<div><span>${say(k)}</span>${btn('−',j?'decB':'decA','qt','aria-label="减少'+e(k)+'数量"')}<output>${j?s.b:s.a}</output>${btn('＋',j?'incB':'incA','qt','aria-label="增加'+e(k)+'数量"')}</div>`)}</div><div class="row">${btn('加入中转','via','solid','aria-pressed="false"')}${btn('复位','reset-net')}</div>`,
 `<div class="netlines"></div><div class="counts" role="status"></div>`)},
 timeline(s,i){
 let sum=0;const vals=s.rows.map(([x,k,t],j)=>{const start=sum;sum=Math.round((+x+sum)*100)/100;return {x:+x,k,t,start,end:sum}});
 return head2(s,i)+`<div class="frames">${draw(vals,({k,t,start,end},j)=>`<div data-only="${j+1}" class="frame-content"><div><span>${start} — ${end} 秒</span><h3>${say(k)}</h3><p>${say(t)}</p></div>${s['shot'+(j+1)]?picture(s['shot'+(j+1)],'镜头 '+(j+1)):''}</div>`)}</div><div class="filmline" aria-hidden="true">${draw(vals,({x})=>`<i style="width:${x/sum*100}%"></i>`)}</div><div class="beats">${draw(vals,({x,k},j)=>button(`<b>${x} s</b>${say(k)}`,'go',s.id+'/'+(j+1),'beat'))}</div>`},
 media(s,i){
 return col(head2(s,i)+`<div class="row pick-file"><label class="${s.clip?'qt':'solid'}">选本地视频<input type="file" accept="video/*"></label>${btn(s.clip?'恢复样片':'清除','unload','qt','disabled')}</div><div class="tracks">${draw(s.rows,([t,k,a],j)=>button(`<b>${+t}s</b>${say(k)}`,'seek',+t,'track','aria-pressed="false" disabled')+`<span data-cue="${j}" hidden>${say(a)}</span>`)}</div>`,
 `<div class="monitor"><video playsinline preload="metadata" controls aria-label="本机片段"${s.poster?' poster="'+e(s.poster)+'"':''}${s.clip?' src="'+e(s.clip)+'"':''}></video></div><div class="row">${btn('正常速度','normal','solid','disabled')}${btn('半速','slow','qt','disabled')}${btn('定格','pause','qt','disabled')}${btn('六帧拆解','frames','qt','disabled')}<output></output></div>${feedback()}`)},
 recipe(s,i){
 return col(head2(s,i)+`<div class="recipe-keys">${controls2('chunk',s.rows.map(([k],j)=>[j,k]))}</div><div class="row">${btn('抄到剪贴板','copy','solid')}${btn('保存文字','save')}${btn('还原示范','revert','textkey')}</div>${feedback()}`,
 `<div class="recipe-paper">${draw(s.rows,([k,t],j)=>`<label><span>${say(k)}</span><textarea maxlength="240" data-line="${j}" rows="2" aria-label="${e(k)}">${e(t)}</textarea></label>`)}</div>`)},
 order(s,i){
 return col(head2(s,i)+feedback(),`<div class="sequence">${[...s.rows.keys()].slice(1).concat([0]).map(j=>`<div data-order="${j}"><b></b><span>${say(s.rows[j][0])}</span>${btn('↑','up','qr','aria-label="上移'+e(s.rows[j][0])+'"')}${btn('↓','down','qr','aria-label="下移'+e(s.rows[j][0])+'"')}<span hidden>${say(s.rows[j][1])}</span></div>`).join('')}</div><div class="row">${btn('核对第一处','verify','solid')}${btn('打乱再排','shuffle')}</div>`)},
 practice(s,i){
 return col(head2(s,i)+`<details><summary>卡住了，给我一个提示</summary><p>${say(s.hint)}</p></details>`,`<div data-clock="${s.seconds}"></div><div class="checkline"><b>做到这一步</b><p>${say(s.done)}</p></div>`)},
 write(s,i){
 return col(head2(s,i)+`<div class="row">${btn('存草稿','draft','qt')}${btn('保存修订稿','save','solid')}${btn('抄到剪贴板','copy','textkey')}</div><div class="draft-note">未保存的输入会在刷新后清空。</div>${feedback()}`,`<div class="write-paper">${draw(s.rows,([k,t],j)=>`<label>${say(k)}<textarea maxlength="500" rows="2" data-line="${j}" aria-label="${e(k)}" placeholder="${e(t)}"></textarea></label>`)}</div>`)},
 recall(s,i){
 return head2(s,i)+`<div class="flips">${draw(s.rows,([k,t],j)=>button(`<b>${d(j+1)}</b><span>${say(k)}</span><span class="reverse" hidden>${say(t)}</span>`,'flip',j,'flip','aria-expanded="false"'))}</div>${btn('全部收起','conceal','textkey')}`}
};
function render(s,i) {
 const type=s.type, n=S.howMany(s);
 return `<section id="${e(s.id)}" class="scene system s-${type}${s.layout==='hero'?' hero-object':''}" data-kind="${type}" data-label="${e(s.label)}" data-tone="${s.tone}" data-steps="${n}"${type==='orbit'?' data-object="'+s.object+'"':''}>${scene[type](s,i)}</section>`
}
function project(p,bundle) {
 S.check(p);
 const set=new Set(p.slides.filter(s=>s.type==='orbit').map(s=>s.object));
 const views=Object.fromEntries([...set].map(k=>[k,bundle.views[k]]));
 const spatial=set.size?(bundle.three+'\n;\n'+bundle.space+'\n;window.QViews='+safe(views)+';\n'):'';
 const film=p.slides.some(s=>s.type==='media');
 const parts={TITLE:e(p.title),SKIN:bundle.skin+(film?'\n'+bundle.frameCSS:''),SCENES:draw(p.slides,render),LAB:spatial+(film?bundle.frameJS+'\n;':'')+bundle.play};
 if(p.resources)RM.enrich(p,bundle,parts);
 if(/<\/script\b/i.test(parts.LAB))throw Error('脚本中出现未处理的结束标签');
 return bundle.stage.replace('<body>',`<body data-palette="${p.theme}">`).replace(/@@(TITLE|SKIN|SCENES|LAB)@@/g,(_,a)=>parts[a])
}
function notes(p){
 S.check(p);
 let list=draw(p.slides,(s,i)=>`<article><header><b>${d(i+1)}　${e(s.label)}</b> <span>${e(s.time||'按班级调整')}　 / 　${e(S.titleOf(s))}　·　${S.howMany(s)} 步</span></header><h2>${say(s.title)}</h2><p class="lead">${say(s.body)}</p>
 ${draw([['带课动作',s.cue||'读问题，先听学员独立判断，再操作。'],['怎么判断',s.proof||'另取一份材料，请学员独立解释并复验。'],['卡住或误翻',s.rescue||'改用白纸另出一题，暂不展示答案。']],([label,t])=>`<div><strong>${label}</strong><p>${say(t)}</p></div>`)}
 ${s.type==='vote'?'<div><strong>核对</strong><p>'+e(s.rows[s.correct-1][0])+'。'+e(s.rows[s.correct-1][1])+'</p></div>':''}
 ${s.type==='order'?'<div><strong>参考顺序</strong><p>'+s.rows.map(a=>e(a[0])).join(' → ')+'</p></div>':''}
 </article>`);
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>教师手卡 · ${e(p.title)}</title><style>
 *{box-sizing:border-box}body{color:#152c35;background:#f5f3ed;max-width:860px;margin:auto;padding:5vw 4vw 90px;font:17px/1.7 system-ui,"PingFang SC",sans-serif;overflow-wrap:anywhere}header,div{display:flex;align-items:baseline;justify-content:space-between;gap:16px;flex-wrap:wrap}header{color:#135951;font-size:15px}h1{line-height:1.2}h2{margin:10px 0 4px;font-size:24px;line-height:1.3}article{background:white;padding:26px;border-top:2px solid #265c57;margin:22px 0;break-inside:avoid}p{margin:4px 0;flex:1 1 220px}.lead{color:#4c636a;margin-bottom:16px}strong{width:98px;font-size:15px;color:#834414}button{border:0;padding:11px 19px;background:#143b3b;color:white;border-radius:5px;font:inherit;cursor:pointer}@media(max-width:480px){div{gap:0;display:block}article{padding:16px}header{row-gap:4px}}@page{size:A4;margin:13mm}@media print{body{background:white;margin:0;max-width:none;padding:0;font-size:10.3pt}article{padding:3mm 0;margin:4mm 0}h2{font-size:14pt}h1{font-size:18pt}button{display:none}p{line-height:1.55}header{font-size:10pt}.lead{margin-bottom:3px}strong{font-size:10pt}}</style><header>教师手卡　 /　请单独阅读<button onclick="print()">打印 / 存为 PDF</button></header><h1>${e(p.title)}</h1><p>共 ${p.slides.length} 页。投影用前后方向键逐步切换，点目录可跳页。自由交互要用按钮、触控或 Tab 与回车。输入框、视频与模型获得焦点后，用 Tab 移开再翻页。模型上也能按 PageDown 翻页。回退无法取消已经看见的答案。纸笔可作备用，独立作品另验。</p>${p.resources?RM.notes(p):""}${list}</html>`
}
function resources(p,lib){S.check(p);return RM.standalone(p,lib)}
g.QProgram={project,notes,e,safe,render,resources};
})(typeof module==='object'?module.exports:window);
