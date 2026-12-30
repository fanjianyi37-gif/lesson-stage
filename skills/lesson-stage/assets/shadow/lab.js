(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const all=s=>[...document.querySelectorAll(s)];
  const compact=matchMedia('(max-aspect-ratio:6/5),(max-width:759px),(max-height:480px)');
  const amount=x=>String(Math.round(x*10)/10);
  function height(L,d){return 6*L/d}
  function labelText(x,y,t,size,color='currentColor',align='middle',weight=550) {
    return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'" text-anchor="'+align+'">'+t+'</text>'
  }
  function plot(el,L,d,opts={}){
    const short=opts.short, book=opts.book, small=compact.matches;
    const light=opts.light, side=short||small;
    const ink=light?'#152d3a':'#f5efdf', accent=light?'#96361f':'#ffca79', soft=light?'#34444e':'#c3d2da';
    const W=side?620:980,H=side?314:386, k=side?7.6:12.25;
    const x=side?67:103,y=side?137:163,end=x+k*L,pos=x+k*d,half=3*k,sh=k*height(L,d)/2;
    const text=side?25:27,offset=side?14:19;
    let output='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="侧视图。灯到纸兔 '+d+' 厘米，灯到白幕 '+L+' 厘米。'+(book&&opts.n<3?'请推断影高。':'影子高度 '+amount(height(L,d))+' 厘米。')+'">';
    const line=(ax,ay,bx,by,c,w=2,dash='',opacity=1)=>'<path d="M'+ax+' '+ay+'L'+bx+' '+by+'" stroke="'+c+'" fill="none" stroke-width="'+w+'" stroke-dasharray="'+dash+'" opacity="'+opacity+'"/>';
    if (opts.beams) {
      output+='<path d="M'+x+' '+y+'L'+end+' '+(y-sh)+'V'+(y+sh)+'Z" fill="'+(light?'#cf6317':'#fbb542')+'" opacity="'+(light ? .12 : .14)+'"/>';
      for(const t of [-1,1])output+=line(x,y,end,y+sh*t,accent,side?2.1:2.65);
    }
    output+=line(x,y,end,y,soft,1.45,'7 7',.52);
    if(book&&opts.n>=2) {
      for(let i=1;i<3;i++){
        let mid=x+k*20*i;
        output+=line(mid,y-sh*i/3,mid,y+sh*i/3,accent,2.2,'6 4');
      }
    }
    output+='<circle cx="'+x+'" cy="'+y+'" r="21" fill="#f5ad3a" opacity=".18"/><circle cx="'+x+'" cy="'+y+'" r="8.5" fill="#ffbd4a" stroke="'+ink+'" stroke-width="2"/>';
    output+=labelText(x,y-40,'灯',text,ink);
    output+=line(end,y-13*k,end,y+13*k,soft,4,'',.58)+line(end,y-sh,end,y+sh,accent,side?8:10);
    output+=line(pos,y-half,pos,y+half,ink,side?9:11);
    if(!short)output+=labelText(pos,y-half-24,side?'纸兔 6':'纸兔高 6',text,ink);
    if(short)output+=labelText(pos,y-half-18,'纸兔',text,ink);
    output+=labelText(end+offset,y-3,side?'幕':'白幕',text,ink,'start');
    if(book&&opts.n===3)output+=labelText(x+k*40+14,y+text+8,'12',text,accent,'start',700);
    if(book&&opts.n===3)output+=labelText(end+offset,y+text+8,'18',text+2,accent,'start',700);
    if(short)output+=labelText(end+offset,y+text+8,amount(height(L,d)),text+2,accent,'start',700);
    const base=side?258:330;
    const guide=(a,b,bl,msg,c)=>{
      let q=line(a,bl,b,bl,c,1.65,'',.8);
      for(let xx of [a,b])q+=line(xx,bl-7,xx,bl+7,c,2);
      return q+labelText((a+b)/2,bl+text+6,msg,text,c);
    };
    if(book&&opts.n>1) {
      for(let j=0;j<3;j++)output+=guide(x+j*k*20,x+(j+1)*k*20,base,'20',accent);
    } else {
      const change=short&&opts.n===2;
      output+=guide(x,end,base,(change?'灯到幕 ':'')+L+' 厘米',change?accent:soft);
    }
    if(book||short){
      output+=guide(x,pos,base-(side?63:69),String(d),ink);
    }

    el.innerHTML=output+'</svg>';
  }
  let picked='',showRays=false;
  const setRays=()=>{
    $('rays').setAttribute('aria-pressed',String(showRays));
    $('rays').textContent=showRays?'隐藏光线':'显示光线';
  };
  function live(){
    let d=Number($('distance').value),h=height(60,d);
    $('distance-value').textContent=d;
    $('height-value').textContent=amount(h);
    let marker=$('shadow-on-screen'),size=h*9.8;
    marker.setAttribute('height',size);marker.setAttribute('width',size*240/310);
    marker.setAttribute('x',110-size*120/310);marker.setAttribute('y',123-size/2);
    plot($('live-drawing'),60,d,{beams:showRays});
    all('[data-place]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.place)===d)));
    const reply=d<40 && picked ? (picked==='高'?'符合预测。':'再看预测。') : '';
    $('bench-opinion').textContent=d===40?'换个位置，比较两次读数。':d<40?'比起点更近，影子更高。':'比起点更远，影子更矮。';
    $('compare-vote').textContent=d===40?'现在是起点。试试移到 20 厘米。':reply+'距离 40 → '+d+' 厘米，影高 9 → '+amount(h)+' 厘米。';
  }
  function answer(b) {
    picked=b.dataset.answer;
    all('[data-answer]').forEach(a=>a.setAttribute('aria-pressed',String(a===b)));
    $('vote-status').textContent='你选了“'+b.textContent+'”。说说理由，再试一试。';
  }
  all('[data-answer]').forEach(b=>b.onclick=()=>answer(b));
  $('distance').oninput=live;
  all('[data-place]').forEach(b=>b.onclick=()=>{$('distance').value=b.dataset.place;live()});
  $('rays').onclick=()=>{showRays=!showRays;setRays();live()};
  function proof(n){plot($('proof-drawing'),60,20,{beams:true,book:true,light:true,n})}
  function mistake(n){
    plot($('trial-a'),60,30,{short:true,beams:true,n});
    plot($('trial-b'),n===3?60:40,20,{short:true,beams:true,n});
  }
  let read=false;
  function pair(){
    let d=Number($('pair-distance').value);
    $('pair-d').textContent=d;
    $('pair-h').textContent=read?'影高 '+amount(height(60,d))+' 厘米':'先写预测，再看结果。';
    $('reveal-read').textContent=read?'收起读数':'看读数';
    $('reveal-read').setAttribute('aria-pressed',String(read));
    if(read)plot($('practice-drawing'),60,d,{beams:true,light:true,short:true});
    else $('practice-drawing').innerHTML='<div class="pair-blank">灯到幕 60 厘米，纸兔高 6 厘米。<br>猜一猜，影子现在有多高？</div>';
  }
  function practice(on,focus=true){
    read=false;
    if(!on)$('pair-distance').value=30;
    $('hands').classList.toggle('is-lab',on);
    $('hands').querySelector('.practice-content').hidden=on;
    $('practice-lab').hidden=!on;
    pair();
    if(focus){
      (on?$('pair-distance'):$('practice-open')).focus({preventScroll:true});
      if(compact.matches)requestAnimationFrame(()=>{
        const target=on?$('reveal-read'):$('practice-open');
        const box=target.getBoundingClientRect(),bottom=document.querySelector('.q-foot').getBoundingClientRect().top;
        if(box.bottom>bottom-12||box.top<10)target.scrollIntoView({block:'center',behavior:'instant'});
      });
    }
  }
  $('practice-open').onclick=()=>practice(true);
  $('practice-close').onclick=()=>practice(false);
  $('pair-distance').oninput=()=>{read=false;pair()};
  $('reveal-read').onclick=()=>{read=!read;pair()};
  const msg=$('challenge-output'),guess=$('attempt'),aim=$('aim');
  function clearResult(){
    aim.hidden=false;msg.textContent='目标影高　12 厘米';guess.removeAttribute('aria-invalid');
  }
  guess.oninput=clearResult;
  $('retry').onclick=()=>{guess.value='';clearResult();guess.focus()};
  $('challenge-form').onsubmit=e=>{
    e.preventDefault();
    const v=guess.value.trim().replace(/[０-９]/g,u=>String(u.charCodeAt(0)-65296)), d=Number(v);
    aim.hidden=true;
    if(compact.matches)requestAnimationFrame(()=>{
      const box=msg.getBoundingClientRect(),foot=document.querySelector('.q-foot').getBoundingClientRect();
      if(box.bottom>foot.top-12||box.top<0)msg.scrollIntoView({block:'center',behavior:'instant'});
    });
    if(!/^\d+$/.test(v)||d<1||d>=80) {
      guess.setAttribute('aria-invalid','true');
      msg.textContent=!/^\d+$/.test(v)?'请用数字填一个整数，例如只填距离，不写单位。':'纸兔得放在灯和幕之间。请填 1 到 79 的整数。';return;
    }
    guess.removeAttribute('aria-invalid');
    let h=height(80,d),hit=d===40;
    const b=document.createElement('b');b.textContent=(hit?'正好 ':'影高约 ')+amount(h)+' 厘米';
    msg.replaceChildren(b,document.createTextNode(hit?'80 ÷ 40 = 2，影高正好是纸兔高度的 2 倍。试着画出两条光线。':(h>12?'比目标高。把纸兔放远一点，再试。':'比目标矮。把纸兔移近灯，再试。')));
  };
  function refresh(id,n){
    if(id==='bench'){setRays();live()}
    if(id==='proof')proof(n);
    if(id==='mistake')mistake(n);
    if(id==='hands')pair();
  }
  document.addEventListener('q:show',e=>{
    if(e.target.id==='bench'){
      showRays=e.detail.step===2;
      if(e.detail.entering && e.detail.step===1)$('distance').value=40;
    }
    if(e.target.id==='hands' && e.detail.entering)practice(false,false);
    if(e.target.id==='solo')$('side-question').setAttribute('aria-label',e.detail.step===1?'灯在左边，幕在右边。请画出纸兔的位置。':'纸兔离灯 25 厘米，离白幕 50 厘米。');
    if(e.target.id==='transfer' && e.detail.entering){guess.value='';clearResult()}
    refresh(e.target.id,e.detail.step);
  });
  compact.addEventListener('change',()=>{let v=window.LessonStage.current();if(v)refresh(v.id,v.step)});
})();
