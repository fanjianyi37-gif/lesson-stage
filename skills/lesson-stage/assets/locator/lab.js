(()=>{
  'use strict';
  const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s));
  const el=(tag,str,cls)=>{
    let x=document.createElement(tag);if(str!==null)x.textContent=str;if(cls)x.className=cls;return x;
  };
  const notice=(node,text)=>{
    node.textContent=text;
    if(!node.getClientRects().length)return;
    requestAnimationFrame(()=>{
      const r=node.getBoundingClientRect(),foot=document.querySelector('.q-foot').getBoundingClientRect();
      if(r.bottom>foot.top-6||r.top<0)node.scrollIntoView({block:'center',behavior:'instant'});
    });
  };
  const labels=[['画笔','美术架上格'],['量杯','实验柜二层'],['放大镜','实验柜一层']];
  const set=(first=false)=>({title:'教室物品去哪找？',facts:labels.map(([name,pos])=>[name,first&&name==='量杯'?'实验柜':pos]),file:first?'find-v1.html':'find-v2.html'});
  const first=set(true),second=set();
  function render(container,info,check=false,mark=false){
    const title=el('h3',info.title);
    container.replaceChildren(title);
    for(const [name,place] of info.facts){
      const line=el(check?'button':'div',null,'itemline');
      line.append(el('span',name),el('b',place));
      if(check){
        line.setAttribute('aria-pressed','false');
        line.onclick=()=>{
          all('#old-sheet .itemline').forEach(b=>b.setAttribute('aria-pressed',String(b===line)));
          const wanted=labels.find(([what])=>what===name)[1];
          notice($('line-response'),wanted===place?name+'的位置和记录一致。再看看哪件物品只写了柜名。':'你找到了。原记录写到哪一层？先说出来，再按下一步。');
        };
      }
      if(mark && name==='量杯')line.classList.add('marked');
      container.append(line);
    }
    container.append(el('p','借用前，请先向值日生登记。'));
  }
  function source(info) {
    const doc=document.implementation.createHTMLDocument('');
    const meta=doc.createElement('meta');meta.setAttribute('charset','utf-8');doc.head.prepend(meta);
    doc.documentElement.lang='zh-CN';doc.title=info.title;
    const viewport=doc.createElement('meta');viewport.name='viewport';viewport.content='width=device-width, initial-scale=1';
    const css=doc.createElement('style');
    css.textContent='*{box-sizing:border-box}body{margin:0;background:#e8eee5;color:#113d33;font:clamp(19px,3vw,27px)/1.5 "PingFang SC","Microsoft YaHei",sans-serif;padding:8vh 4vw}main{margin:auto;max-width:25em;background:#fffcf2;box-shadow:0 12px 40px #09281915;padding:clamp(20px,5vw,52px)}h1{font-size:1.45em;margin:0 0 .85em;overflow-wrap:anywhere}div{display:flex;justify-content:space-between;gap:.65em;padding:.7em .28em;border-top:1px solid #72857e77}p{background:#184a3e;color:#fff8de;padding:.8em .94em;font-size:.86em;margin:.93em 0 0}b{text-align:right}';
    doc.head.append(viewport,css);
    const main=doc.createElement('main');render(main,info);
    const h=doc.createElement('h1');h.textContent=info.title;main.firstChild.replaceWith(h);
    doc.body.append(main);return '<!doctype html>\n'+doc.documentElement.outerHTML;
  }
  function download(info){
    const url=URL.createObjectURL(new Blob([source(info)],{type:'text/html;charset=utf-8'}));
    const a=el('a',info.file);a.href=url;a.download=info.file;document.body.append(a);
    a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),12000);
  }
  let current=second;
  function swap(v){
    current=v;
    $('view-one').setAttribute('aria-pressed',String(v===first));
    $('view-two').setAttribute('aria-pressed',String(v===second));
    $('which-file').textContent=v.file;
    render($('new-sheet'),v,false,true);
  }
  $('view-one').onclick=()=>swap(first);
  $('view-two').onclick=()=>swap(second);
  $('choose-file').onclick=()=>download(current);
  all('[data-dl]').forEach(b=>{b.onclick=()=>download(first)});
  $('copy-ask').onclick=async()=>{
    const payload=all('#good-copy p span').map(t=>t.textContent).join('\n');
    try{await navigator.clipboard.writeText(payload);
      notice($('copy-reply'),'要求已复制，尚未发送。先读一遍，再决定交给谁。');
    }catch(_){
      let range=document.createRange();range.selectNodeContents($('good-copy'));
      let selection=getSelection();selection.removeAllRanges();selection.addRange(range);
      notice($('copy-reply'),'浏览器不允许自动复制。已选中文字，可手动复制。');
    }
  };
  const goal=new Map([['跳绳','红箱'],['哨子','蓝筐'],['球拍','灰架']]);
  const names=all('#maker input[data-field]');
  let lastDraft=null,version=0;
  const idle=$('made').textContent;
  const reset=()=>{all('#maker input').forEach(i=>i.removeAttribute('aria-invalid'));$('made').textContent=idle};
  $('maker').onreset=()=>{reset();lastDraft=null;version=0};
  $('maker').oninput=reset;
  $('priority').onchange=reset;
  $('maker').onsubmit=e=>{
    e.preventDefault();reset();
    const title=$('mine').value.trim(),facts=names.map(i=>[i.dataset.field,i.value.trim()]);
    const wrong=names.find(i=>i.value.trim()!==goal.get(i.dataset.field));
    if(!title||wrong){
      const bad=title?wrong:$('mine');
      bad.setAttribute('aria-invalid','true');bad.focus({preventScroll:true});
      notice($('made'),title?'先对照原始材料，查一查'+wrong.dataset.field+'的位置。用材料里的两个字。':'请先写一个让新同学知道用途的标题。');
      return;
    }
    const lead=$('priority').querySelector('input:checked').value;
    const take=facts.findIndex(row=>row[0]===lead);
    if(take>0)facts.unshift(...facts.splice(take,1));
    const draft=JSON.stringify([title,facts]);
    if(lastDraft!==draft){version++;lastDraft=draft}
    const file='sports-v'+version+'.html';
    download({title,facts,file});
    notice($('made'),'已请求下载 '+file+'。从下载位置打开，请同学看标题、找物品、说借前动作。');
  };
  document.addEventListener('q:show',e=>{
    const id=e.target.id,n=e.detail.step;
    if(id==='wire'){
      const list=all('#wire button'),following=list.includes(document.activeElement);
      list.forEach((b,j)=>{if(j===n-1)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
      if(following)list[n-1].focus({preventScroll:true});
    }
    if(id==='review'){
      $('line-response').textContent='先自己找，再与同桌核对。';
      render($('old-sheet'),first,n===1,n===2);
    }
    if(id==='again'&&e.detail.entering)swap(second);
    if(id==='request'&&n===3)$('copy-reply').textContent='可交给获准的工具。接下来用预制样本练习，课堂不必联网。';
  });
})();
