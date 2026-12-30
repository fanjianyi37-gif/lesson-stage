(() => {
  'use strict';
  const byId=id => document.getElementById(id);
  // 两题的原始数据、图高上界和原图起点。作图按线性刻度计算。
  const race={a:48,b:52,cut:44,top:56,unit:'人',names:['甲班','乙班'],axis:'报名人数'};
  const books={a:92,b:96,cut:90,top:100,unit:'册',names:['第一周','第二周'],axis:'借阅量'};
  function draw(id,d,base,mode='normal') {
    const box=byId(id), floor=368, y=v=>floor-(v-base)*294/(d.top-base);
    const hidden=mode==='blind', guide=mode==='measure';
    const line=(x1,y1,x2,y2,c)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" class="'+c+'"/>';
    const text=(x,y,s,c,anchor='middle')=>'<text x="'+x+'" y="'+y+'" class="'+c+'" text-anchor="'+anchor+'">'+s+'</text>';
    const description=hidden ? '无刻度的运动会报名图。乙班的柱子看起来有甲班的两倍高。':
      d.axis+'，纵轴从 '+base+' 到 '+d.top+' '+d.unit+'。'+d.names[0]+d.a+d.unit+'，'+d.names[1]+d.b+d.unit+'。';
    let svg='<svg viewBox="0 0 570 425" role="img" aria-label="'+description+'">';
    const interval=d.top-base<=12?2:d.top-base<=20?4:d.top-base<=35?5:d.top-base<=60?10:20;
    if(!hidden){
      svg+=text(18,29,d.axis+'（'+d.unit+'）','tick','start');
      for(let v=base+interval;v<=d.top;v+=interval){
        svg+=line(94,y(v),552,y(v),'gridline')+text(81,y(v)+8,v,'tick','end');
      }
      svg+=line(94,74,94,floor,'gridline')+text(81,floor+9,base,'main-tick','end');
    }
    [d.a,d.b].forEach((v,i)=>{
      const x=i?427:218, top=y(v), height=floor-top;
      svg+='<rect data-v="'+v+'" class="block" x="'+(x-65)+'" y="'+top+'" width="130" height="'+height+'"/>';
      svg+=text(x,floor+40,d.names[i],'cat');
      if(!hidden)svg+=text(x,top-13,v,'readout');
      if(hidden){
        if(i===1){
          svg+=line(283,y(d.a),362,y(d.a),'match')+line(362,y(d.a),492,y(d.a),'divider');
          const pointerX=x+80;
          svg+=line(pointerX,top,pointerX,floor,'match');
          svg+=text(pointerX+4,top+height/2+8,'×2','pointer','start');
        }else{
          svg+=text(x-78,top+height/2+8,'×1','pointer','end');
        }
      }
      if(guide){
        if(i===1){
          svg+='<rect class="mark" x="'+(x-65)+'" y="'+top+'" width="130" height="'+(y(d.a)-top)+'"/>';
          svg+=line(283,y(d.a),362,y(d.a),'match');
        }
        svg+=text(x,floor-(floor-y(d.a))/2+8,(d.a-base)+' '+d.unit,'length');
        if(i===1){
          const wide=y(d.a)-top>=37;
          svg+=text(wide?x:x+73,(top+y(d.a))/2+8,'+'+(d.b-d.a),wide?'length':'pointer',wide?'middle':'start');
        }
      }
    });
    svg+=line(94,floor,552,floor,'footline');
    box.innerHTML=svg+'</svg>';
  }
  const range=byId('origin');
  function scale(n) {
    const {a,b,cut}=race;
    range.value=n;
    byId('origin-val').textContent=n;
    byId('zero').setAttribute('aria-pressed',String(n===0));
    byId('cut').setAttribute('aria-pressed',String(n===cut));
    byId('len-a').textContent='甲柱　'+a+' − '+n+' = '+(a-n)+' 人';
    byId('len-b').textContent='乙柱　'+b+' − '+n+' = '+(b-n)+' 人';
    const ratio=(b-n)/(a-n), rounded=Math.round(ratio*100)/100;
    byId('factor').textContent=(ratio===rounded?'= ':'≈ ')+rounded;
    byId('why').textContent=n===0?'从 0 画，整根柱子才代表总人数。乙班只比甲班多 4 人。':
      '两根柱子都少画了 '+n+' 人。起点越高，差距看起来越大。';
    draw('sandbox',race,n,'measure');
  }
  // 改起点时只改变比例尺，运动会报名数据保持不变。
  let frame,goal;
  function setOrigin(n,animate=false) {
    cancelAnimationFrame(frame);
    goal=n;
    const start=range.valueAsNumber, from=performance.now();
    if(!animate || start===n || document.body.classList.contains('qm-static'))return scale(n);
    function advance(now) {
      const t=Math.min(1,(now-from)/520);
      scale(Math.round(start+(n-start)*(t*t*(3-2*t))));
      if(t<1)frame=requestAnimationFrame(advance);
    }
    frame=requestAnimationFrame(advance);
  }
  range.oninput=()=>setOrigin(range.valueAsNumber);
  range.onpointerdown=()=>setOrigin(range.valueAsNumber);
  byId('zero').onclick=()=>setOrigin(0,true);
  byId('cut').onclick=()=>setOrigin(race.cut,true);
  byId('scale').addEventListener('q:leave',()=>cancelAnimationFrame(frame));
  document.addEventListener('qm:motion',e=>{
    if(e.detail.off && goal!=null)setOrigin(goal);
  });
  const votes=[...document.querySelectorAll('.vote')];
  function vote(b){votes.forEach(v=>v.setAttribute('aria-pressed',String(v===b)))}
  votes.forEach(button=>button.onclick=()=>vote(button));

  const task=byId('task'), feedback=byId('verdict'), compare=byId('compare');
  const fields=['multiplier','extra','solution'].map(byId);
  let preview=null,usingPreview=false;
  function original(){
    draw('books-chart',books,books.cut);
    byId('chart-state').textContent='原图';
    compare.textContent='再看改图';
    usingPreview=false;
  }
  function revised(){
    draw('books-chart',books,preview);
    byId('chart-state').textContent='改图';
    compare.textContent='再看原图';
    usingPreview=true;
  }
  function clear(){
    preview=null; compare.hidden=true; original();
    fields.forEach(f=>f.removeAttribute('aria-invalid'));
    feedback.textContent='';
  }
  function retry(){task.reset();clear()}
  byId('retry').onclick=retry;
  task.oninput=clear;
  compare.onclick=()=>usingPreview?original():revised();
  function explain(t,field){
    feedback.textContent=t;
    if(field)field.setAttribute('aria-invalid','true');
    feedback.scrollIntoView({block:'nearest'});
  }
  task.onsubmit=e=>{
    e.preventDefault();
    clear();
    const raw=fields.map(f=>f.value.trim().normalize('NFKC'));
    const bad=raw.findIndex(s=>!/^\d+(\.\d+)?$/.test(s));
    if(bad!==-1)return explain('请在标出的空格里填一个非负数。',fields[bad]);
    const [ratio,delta,base]=raw.map(Number);
    if(!Number.isInteger(base)||base>=books.a)return explain('起点要用小于 92 的整数，让两根柱子都能画出来。',fields[2]);
    if(ratio!==(books.b-books.cut)/(books.a-books.cut))
      return explain('先从每周的册数里减去原图起点，再用右柱高度除以左柱高度。',fields[0]);
    if(delta!==books.b-books.a)
      return explain('要算多借了几册，试试用第二周的册数减去第一周的册数。',fields[1]);
    preview=base;compare.hidden=false;revised();
    if(base!==0)return explain('改图仍少画了 '+base+' 册。想让整根柱子代表总数，应该从哪里画起？',fields[2]);
    explain('原图的柱高比是 6 ÷ 2 = 3。实际只多了 4 册。从 0 画，才能直接用柱高比总数。');
  };
  document.addEventListener('q:show',e=>{
    const id=e.target.id,step=e.detail.step;
    if(id==='guess'){
      if(step===1)vote(null);
      const chosen=votes.findIndex(v=>v.getAttribute('aria-pressed')==='true');
      byId('response-title').textContent=chosen===0?'两倍高的是柱子。报名人数呢？':chosen===1?'刻度补齐了，现在可以算了。':'揭开刻度，看看人数。';
      draw('opening',race,race.cut,step===1?'blind':'normal');
    }
    if(id==='scale')setOrigin(step===1?race.cut:0,!e.detail.entering);
    if(id==='library'&&!byId('books-chart').hasAttribute('data-initialized')){
      original();byId('books-chart').setAttribute('data-initialized','')
    }
  });
})();
