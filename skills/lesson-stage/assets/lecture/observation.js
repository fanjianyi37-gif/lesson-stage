/* One source image. Each data-focus matches one data-detail in the same scene.
   Labels, crops and leader endpoints share the coordinates of data-pin.
   Navigation remains the stage's job. CSS owns interrupted and reversed moves. */
(() => {
  'use strict';
  const svg = 'http://www.w3.org/2000/svg';
  const visible = (el, on) => {
    el.toggleAttribute('data-open', on);
    el.toggleAttribute('inert', !on);
    el.setAttribute('aria-hidden', String(!on));
  };
  for (const wrap of document.querySelectorAll('#q-stage .scene [data-observe]')) {
    const page = wrap.closest('.scene'), target = wrap.querySelector('.qm-study .qm-target');
    const src = target?.querySelector('.qm-surface > img');
    if (!src) continue;
    const details = [...wrap.querySelectorAll('.qm-details > [data-detail]')];
    const marks = [];
    for (const pin of target.querySelectorAll('[data-pin][data-focus]')) {
      const n = pin.dataset.focus;
      const [x,y,w,h] = pin.dataset.pin.trim().split(/[\s,]+/).map(Number);
      if (!(x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= 100 && y+h <= 100)) continue;
      const crop = details.find(d => d.dataset.detail === n)?.querySelector('.qm-crop');
      if (!crop) { marks.push({pin,n}); continue; }
      // Fixed viewBox maps to the complete, uncropped photograph. The last
      // 16 units cross the entire gutter. The crop starts at 116%.
      const line = document.createElementNS(svg, 'svg');
      line.setAttribute('aria-hidden','true');
      line.setAttribute('viewBox','0 0 116 100');
      line.setAttribute('preserveAspectRatio','none');
      line.classList.add('qm-pointer');
      const trace = document.createElementNS(svg,'path');
      const right = x+w, middle = y+h/2;
      trace.setAttribute('d',`M${right} ${middle}H101L111 50H116`);
      trace.setAttribute('vector-effect','non-scaling-stroke');
      line.append(trace); target.append(line);
      marks.push({pin,n,line,crop,x,y,w,h});
    }
    let generation=0,queued=false;
    const ordinal=[...document.querySelectorAll('#q-stage>.scene')].indexOf(page)+1;
    const near=()=>{const active=window.LessonStage.current().page;return active>0&&Math.abs(active-ordinal)<=1};
    function prime(){
      if(queued||!near()||!src.naturalWidth)return;
      const image=src[Symbol.for('qm-image')],owner=++generation;
      const items=marks.filter(m=>m.crop);
      if(!image||!items.length||items.length>10||!window.createImageBitmap)return;
      // The source remains available, including the zoom view. A tiny cached
      // raster prevents decoding the entire photograph when a crop first moves.
      queued=true;
      const create=async()=>{
        let full;
        try{
          if(owner!==generation||!near()){queued=false;return}
          full=await createImageBitmap(image);
          if(owner!==generation)return;
          for (const {crop,x,y,w,h} of items) {
            if(crop.childElementCount)continue;
            const tile=document.createElement('canvas');
            const dw=full.width*w/100,dh=full.height*h/100;
            const scale=Math.min(1,1024/Math.max(dw,dh));
            tile.width=Math.max(1,Math.round(dw*scale));tile.height=Math.max(1,Math.round(dh*scale));
            tile.setAttribute('aria-hidden','true');
            const ctx=tile.getContext('2d');
            if(!ctx)continue;
            ctx.drawImage(full,full.width*x/100,full.height*y/100,dw,dh,0,0,tile.width,tile.height);
            Object.assign(tile.style,{display:'block',width:'100%',height:'100%',pointerEvents:'none'});
            crop.append(tile);crop.style.backgroundImage='none'
          }
        }catch(_){/* CSS background is still valid. */}
        finally{full?.close()}
      };
      if(window.requestIdleCallback)requestIdleCallback(create,{timeout:950});else setTimeout(create,180)
    }
    const prepare = () => {
      if (!src.naturalWidth || !src.naturalHeight) return;
      for (const {crop,x,y,w,h} of marks) {
        if (!crop) continue;
        // CSS percentage positions are relative to the unused width/height.
        const dx = w===100 ? 0 : 100*x/(100-w), dy = h===100 ? 0 : 100*y/(100-h);
        crop.style.backgroundImage = 'url(' + JSON.stringify(src.currentSrc || src.src) + ')';
        crop.style.backgroundPosition = dx+'% '+dy+'%';
        crop.style.backgroundSize = 10000/w+'% '+10000/h+'%';
        crop.style.setProperty('--crop-ratio',String((src.naturalWidth*w)/(src.naturalHeight*h)));
      }
      prime()
    };
    src.addEventListener('load',prepare);
    document.addEventListener('q:show',prime);
    if (src.complete) prepare();
    page.addEventListener('q:show', ({detail:{step}}) => {
      const key = String(step);
      for (const {pin,n,line} of marks) {
        pin.toggleAttribute('data-open',key===n);
        line?.toggleAttribute('data-open',key===n);
      }
      for (const panel of details) visible(panel,panel.dataset.detail === key);
    });
  }

  // Keep the first subject mounted at the same size while it makes room for
  // the second. Optional local experiment changes only the nominated element.
  for (const wrap of document.querySelectorAll('#q-stage .scene [data-compare]')) {
    const page = wrap.closest('.scene'), second = wrap.querySelector('.qm-pair > :nth-child(2)');
    if (!second) continue;
    const reveal = Number(wrap.dataset.compare || 2), reset = [];
    for (const button of wrap.querySelectorAll('button[data-compare-toggle][aria-controls]')) {
      const target = document.getElementById(button.getAttribute('aria-controls'));
      const name = button.dataset.compareToggle, label = button.textContent.trim();
      if (!target || !wrap.contains(target) || !/^[a-zA-Z][\w-]*$/.test(name)) continue;
      const apply = pressed => {
        target.classList.toggle(name,pressed);
        button.setAttribute('aria-pressed',String(pressed));
        button.textContent = pressed && button.dataset.restore ? button.dataset.restore : label;
      };
      button.addEventListener('click',() => apply(button.getAttribute('aria-pressed')!=='true'));
      reset.push(() => apply(false));
    }
    page.addEventListener('q:show', ({detail:{step,lastStep,entering}}) => {
      visible(second,step >= reveal);
      wrap.toggleAttribute('data-both', step >= reveal);
      if (entering || lastStep!==step) reset.forEach(restore=>restore());
    });
  }
})();
