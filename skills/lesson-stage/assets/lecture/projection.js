/* A reversible reveal. Draw motes only inside the picture's aperture.
 * 0 = scene, .52 = luminous halftone, .78 = clean value study, 1 = full colour.
 * Large cover art can use a cached colour plate. Sampling stops at rest.
 */
(() => {
 'use strict';
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const ramp=(a,b,t)=>smooth((t-a)/(b-a)),compact=matchMedia('(max-width:759px),(max-aspect-ratio:6/5),(max-height:480px)');
 const values=(s,d)=>(s||d).trim().split(/[\s,]+/).map(Number);
 for(const layer of document.querySelectorAll('[data-project]')){
   const scene=layer.closest('.scene'),source=document.getElementById(layer.dataset.project);
   const stops=values(layer.dataset.stops,'0 .52 .78 1'),initial=scene.querySelector('[data-before]');
   const words=layer.querySelector('.qm-observation'),depart=initial?.querySelector('[data-depart]');
   const skip=scene.querySelector('[data-skip]'),aperture=document.createElement('div'),field=document.createElement('canvas');
   aperture.className='qm-plate';aperture.setAttribute('aria-hidden','true');
   const gray=document.createElement('img');
   let color=document.createElement('img'),prepared=false;
   for(const i of [gray,color]){i.alt='';i.decoding='async';i.draggable=false;i.src=source.srcset?(source.currentSrc||source.src):source.src}
   const ctx=field.getContext('2d'),grains=[...(layer.dataset.grains||'')].slice(0,32);
   const glyphs=document.createElement('canvas');
   glyphs.className='qm-halftone';glyphs.style.opacity='0';
   const veil=document.createElement('i');veil.className='qm-veil';veil.setAttribute('aria-hidden','true');
   aperture.append(gray,color,field);if(grains.length)aperture.append(glyphs);
   const missing=document.createElement('p');missing.className='qm-no-sampling';missing.hidden=true;
   missing.id=scene.id+'-sampling-unavailable';
   const description=layer.getAttribute('aria-describedby')||'';
   missing.textContent='此处无法显示点阵。请按下一步继续。';
   aperture.append(missing);
   const flash=document.createElement('i');flash.className='qm-flash';flash.setAttribute('aria-hidden','true');
   layer.prepend(veil,aperture,flash);
   let w=0,h=0,ratio=1,padX=0,padY=0,ox=0,oy=0,x=0,goal=0,frame=0,groups=[],ready=false,warm=false;
   const base=values(layer.dataset.origin,'50 50'),desktop=values(layer.dataset.landing,'70 50 49 74'),mobile=values(layer.dataset.mobileLanding,'50 33 81 60');
   const still=()=>!window.QLecture.motion()||document.hidden;
   // A dot or glyph stop is part of the lesson even for reduced motion.
   const sampledStop=stops.some(t=>t>0&&t<.745);
   const needsSample=()=>!still()||sampledStop;
   // Let the class see the whole opening scene as light values first.
   // One atlas and one cached image, never a live text grid or full-frame blur.
   const backdrop=layer.dataset.matrixFrom&&document.getElementById(layer.dataset.matrixFrom);
   let matrix=null,creating=false;
   async function prepareMatrix(){
     if(!backdrop||!ctx||creating||matrix||still()||!grains.length)return;
     creating=true;
     try{
       const file=backdrop[Symbol.for('qm-image')];
       if((!file||!backdrop.naturalWidth)&&backdrop.decode)await backdrop.decode();
       if(!backdrop.naturalWidth||still())return;
       const aspect=backdrop.naturalWidth/backdrop.naturalHeight;
       const N=Math.min(136,Math.max(6,Math.round(Math.sqrt(7400*aspect))));
       const M=Math.min(112,Math.max(6,Math.round(N/aspect)));
       const grid=document.createElement('canvas');grid.width=N;grid.height=M;
       const c=grid.getContext('2d',{willReadFrequently:true});if(!c)return;
       let bitmap;
       try{
         if(typeof createImageBitmap==='function'){
           try{bitmap=await createImageBitmap(file||backdrop,{resizeWidth:N,resizeHeight:M,resizeQuality:'high'})}catch(_){}
         }
         c.drawImage(bitmap||backdrop,0,0,N,M)
       }finally{bitmap?.close()}
       const pixels=c.getImageData(0,0,N,M).data;
       // Leave room for the first painted frame before building the atlas.
       await new Promise(requestAnimationFrame);
       if(still())return;
       const l=Float32Array.from({length:N*M},(_,i)=>
         (.28*pixels[4*i]+.62*pixels[4*i+1]+.1*pixels[4*i+2])*pixels[4*i+3]/65025);
       const mean=l.reduce((a,b)=>a+b,0)/l.length;
       // Preserve dark silhouettes, catching edges and highlights as warm sparks.
       const cell=16,levels=28,atlas=document.createElement('canvas');
       atlas.width=grains.length*cell;atlas.height=levels*cell;
       const ink=atlas.getContext('2d');if(!ink)return;
       ink.font='900 16px monospace';ink.textAlign='center';ink.textBaseline='middle';
       for(let i=0;i<levels;i++){
         const r=i/(levels-1);
         ink.fillStyle='rgb('+Math.round(385*r)+','+Math.round(267*r*r)+','+Math.round(180*r**3)+')';
         grains.forEach((ch,j)=>ink.fillText(ch,(j+.5)*cell,(i+.5)*cell+.5))
       }
       const pic=document.createElement('canvas');
       pic.width=N*cell;pic.height=M*cell;
       const g=pic.getContext('2d');if(!g)return;
       const gain=1/Math.max(.40,Math.min(1.1,mean*3.3));
       for(let j=0;j<l.length;j++){
         const a=l[j],x=j%N,y=Math.floor(j/N);
         const avg=((x?l[j-1]:a)+(x<N-1?l[j+1]:a)+(y?l[j-N]:a)+(y<M-1?l[j+N]:a))*.25;
         const edge=Math.max(0,a-avg);
         const power=clamp((a-mean*.49)*gain+edge*3.8);
         const v=Math.round(power**1.15*(levels-1));
         if(!v)continue;
         const digit=Math.round((grains.length-1)*clamp(power*.8+((j*41)%113)/565));
         g.drawImage(atlas,digit*cell,v*cell,cell,cell,x*cell,y*cell,cell,cell)
       }
       // A dim, coarse copy underneath the sharp figures supplies the glow.
       const bloom=document.createElement('canvas');bloom.width=N*2;bloom.height=M*2;
       const halo=bloom.getContext('2d');
       if(halo){
         halo.imageSmoothingQuality='high';halo.drawImage(pic,0,0,bloom.width,bloom.height);
         g.globalCompositeOperation='lighter';g.globalAlpha=.91;
         g.drawImage(bloom,0,0,pic.width,pic.height)
       }
       pic.setAttribute('aria-hidden','true');pic.className='qm-environment';
       pic.style.objectPosition=getComputedStyle(backdrop).objectPosition;
       pic.style.opacity='0';aperture.before(pic);matrix=pic
     }catch(_){ /* A plain reveal remains possible without a backdrop. */ }
     finally{creating=false}
   }

   function size(){
     if(scene.hidden||layer.hidden||!source.naturalWidth)return;
     const W=scene.clientWidth,H=scene.clientHeight;
     if(matrix)matrix.style.objectPosition=getComputedStyle(backdrop).objectPosition;
     if(!W||!H)return;
     const [X,Y,MW,MH]=compact.matches?mobile:desktop,aspect=source.naturalWidth/source.naturalHeight;
     w=Math.min(W*MW,H*MH*aspect)/100;h=w/aspect;
     const left=W*X/100-w/2,top=H*Y/100-h/2;
     layer.classList.toggle('qm-dark-margin',!compact.matches&&left>=W*.48);
     Object.assign(aperture.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'});
     const origin=compact.matches?values(layer.dataset.mobileOrigin,'66 52'):base;
     flash.style.left=origin[0]+'%';flash.style.top=origin[1]+'%';
     ox=W*origin[0]/100-left;oy=H*origin[1]/100-top;
     // The sparks may travel beyond the finished picture, but never repaint a full-screen surface.
     padX=Math.max(w*.42,-ox+24,ox-w+24);padY=Math.max(h*.26,-oy+24,oy-h+24);
     const fw=w+2*padX,fh=h+2*padY;
     Object.assign(field.style,{left:-padX+'px',top:-padY+'px',width:fw+'px',height:fh+'px'});
     ratio=Math.min(devicePixelRatio||1,1.5,1344/Math.max(fw,fh));
     const rw=Math.max(1,Math.round(fw*ratio)),rh=Math.max(1,Math.round(fh*ratio));
     if(field.width!==rw||field.height!==rh){field.width=rw;field.height=rh}
     ctx?.setTransform(ratio,0,0,ratio,padX*ratio,padY*ratio)
   }
   // A scale change can cause a second decode at a different raster size,
   // even after img.decode(). Keep a single full-resolution plate for the
   // cover push. Leave the IMG path intact on small screens and older engines.
   async function warmPlate(){
     const file=source[Symbol.for('qm-image')],a=source.naturalWidth,b=source.naturalHeight;
     if(prepared||!file||compact.matches||still()||scene.dataset.look!=='cover'||
        scene.dataset.transition==='none'||a*b<600000||a*b>3600000||Math.max(a,b)>2048||
        typeof createImageBitmap!=='function')return;
     prepared=true;
     let bitmap;
     try{
       const plate=document.createElement('canvas'),surface=plate.getContext('bitmaprenderer');
       if(!surface)return;
       bitmap=await createImageBitmap(file);
       if(bitmap.width!==a||bitmap.height!==b||compact.matches||still())return;
       plate.width=a;plate.height=b;
       surface.transferFromImageBitmap(bitmap);
       plate.className='qm-colour';
       plate.style.opacity=color.style.opacity||'0';
       color.replaceWith(plate);color=plate
     }catch(_){ /* The original image still occupies the plate. */ }
     finally{bitmap?.close()}
   }
   async function sample(){
     if(!ready||warm||!ctx)return;warm=true;
     warmPlate();prepareMatrix();
     let seed=22387;
     const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
     try{
       const aspect=source.naturalWidth/source.naturalHeight;
       const n=Math.max(6,Math.min(132,Math.round(Math.sqrt((grains.length?2520:3850)*aspect)))),m=Math.max(6,Math.min(132,Math.round(n/aspect)));
       const grid=document.createElement('canvas');grid.width=n;grid.height=m;
       const c=grid.getContext('2d',{willReadFrequently:true});
       // Decoding the original inside the first keypress can block presentation.
       // Sample a small, asynchronously resized bitmap while the cover is still.
       let bitmap;
       if(typeof createImageBitmap==='function'){
         try{
           const file=source[Symbol.for('qm-image')];
           if(!file&&source.decode)await source.decode().catch(()=>{});
           bitmap=await createImageBitmap(file||source,{resizeWidth:n,resizeHeight:m,resizeQuality:'medium'})
         }catch(_){}
       }
       if(!bitmap&&source.decode)await source.decode().catch(()=>{});
       try{c.drawImage(bitmap||source,0,0,n,m)}finally{bitmap?.close()}
       const data=c.getImageData(0,0,n,m).data;
       // A single reusable glyph plate, created once from this image.
       const g=grains.length?glyphs.getContext('2d'):null;
       if(grains.length&&!g)throw Error('no glyph surface');
       if(g){
         glyphs.width=n*18;glyphs.height=m*18;
         g.font='900 18px monospace';g.textAlign='center';g.textBaseline='middle'
       }
       // Sort the motes once. Only a small fraction need individual letterforms.
       groups=Array.from({length:16},(_,i)=>({ink:grains.length?
         'rgb('+(50+13.7*i)+','+(24+13.9*i)+','+(11+10.8*i)+')':
         'rgb('+(44+14*i)+','+(42+13.4*i)+','+(38+12.6*i)+')',dots:[]}));
       for(let j=0;j<n*m;j++){
         const k=j*4;if(data[k+3]<46)continue;
         const l=(data[k]*.25+data[k+1]*.65+data[k+2]*.1)/255;
         const u=(j%n+.5)/n,v=(Math.floor(j/n)+.5)/m;
         let glyph='';
         if(g){
           // Let the brightness of the source choose the digit and its light.
           // A little variation prevents rows of identical marks in pale skies.
           const strength=clamp(Math.pow(Math.max(0,(l-.16)/.79),1.43));
           const red=27+280*strength,green=8+232*strength*strength,blue=6+142*strength**3;
           glyph=grains[Math.round(clamp(strength*.85+random()*.15)*(grains.length-1))];
           g.fillStyle='rgb('+red+','+green+','+blue+')';
           g.fillText(glyph,(j%n+.5)*18,(Math.floor(j/n)+.5)*18)
         }
         const dist=random(),angle=random()*Math.PI*2;
         groups[Math.round(15*l)].dots.push([u,v,.63*dist*Math.cos(angle),.55*dist*Math.sin(angle),random(),
           (g ? .18+l*.36 : .47+l*.47)/n,g&&j%6===0?glyph:''])
       }
     }catch(_){layer.dataset.static='true';groups=[]}
     if(!scene.hidden&&!layer.hidden&&!frame&&goal>0)paint(goal)
   }
   function paint(t){
     x=t;
     const shutter=ramp(.012,.28,t),blossom=ramp(.005,.07,t)*(1-ramp(.07,.32,t));
     // Text has a teaching cue, not a wall-clock delay. Reverse or interrupt at
     // any point without an obsolete caption appearing over the cover.
     if(depart)depart.style.opacity=(1-ramp(0,.108,t)).toFixed(3);
     if(words){
       const cutoff=Math.min(grains.length ? .53 : .39,goal*.68);
       const bright=goal===0?0:ramp(cutoff,Math.min(goal,cutoff+.15),t);
       words.style.opacity=bright.toFixed(3);
       if(words.inert!==(bright<.55))words.inert=bright<.55
     }
     const wide=matrix&&!still();
     const lit=wide?ramp(.03,.135,t)*(1-ramp(.228,.46,t)):0;
     if(matrix)matrix.style.opacity=lit.toFixed(3);
     veil.style.opacity=(wide?ramp(.002,.148,t):shutter).toFixed(3);
     flash.style.opacity=blossom.toFixed(3);
     flash.style.transform='translate(-50%,-50%) scale('+(.35+blossom).toFixed(3)+')';
     if(!ready||!w||!h)return;
     const halftone=grains.length&&groups.length;
     // A prediction stop must never silently reveal the answer on a device
     // that cannot sample pixels. Keep the next key and the final image usable.
     const lost=!ctx||layer.dataset.static==='true';
     const waitingForDots=goal>0&&goal<.745;
     const warn=lost&&waitingForDots&&t>.01;
     if(missing.hidden===warn){
       missing.hidden=!warn;
       if(warn||description)layer.setAttribute('aria-describedby',warn?(description+' '+missing.id).trim():description);
       else layer.removeAttribute('aria-describedby')
     }
     const clarity=waitingForDots?0:groups.length?ramp(halftone ? .55 : .44,.745,t):t<.745?0:shutter;
     const made=halftone?ramp(.355,.46,t):0;
     if(grains.length)glyphs.style.opacity=(made*(1-clarity)).toFixed(3);
     const tint=ramp(.785,.987,t);
     gray.style.opacity=(tint>.999?0:clarity).toFixed(3);
     color.style.opacity=tint.toFixed(3);
     if(!ctx||t<.004||t>=.745||made>=1||!groups.length){field.hidden=true;return}
     field.hidden=false;ctx.clearRect(-padX,-padY,w+2*padX,h+2*padY);
     ctx.globalAlpha=ramp(.015,.14,t)*(1-clarity)*(1-made)*(1-.82*lit);
     const travel=Math.min(1,t/.445);
     if(halftone){
       ctx.font='bold '+Math.max(7,Math.min(15,Math.round(w*.025)))+'px monospace';
       ctx.textAlign='center';ctx.textBaseline='middle'
     }
     for(const group of groups){
       ctx.fillStyle=group.ink;
       for(const p of group.dots){
         const q=ramp(.09*p[4],.68+.31*p[4],travel),s=1-q;
         const swirl=4*q*s,d=Math.max(.65,w*p[5]*(.28+.68*q));
         const a=(p[0]+p[2]*swirl)*w*q+ox*s-d/2,b=(p[1]+p[3]*swirl)*h*q+oy*s-d/2;
         if(p[6]&&q>.06)ctx.fillText(p[6],a+d/2,b+d/2);
         else ctx.fillRect(a,b,d,d)
       }
     }
     ctx.globalAlpha=1
   }
   function cancel(){cancelAnimationFrame(frame);frame=0}
   function finish(){
     cancel();paint(goal);layer.hidden=goal===0;
     if(initial){initial.inert=goal!==0;initial.style.visibility=goal===0?'':'hidden'}
     if(words){words.inert=!goal;words.style.opacity=goal?'1':'0'}
   }
   function show(n,immediate){
     cancel();const origin=x;goal=stops[Math.min(n-1,stops.length-1)];
     if(initial){
       initial.inert=goal!==0;if(goal===0)initial.style.visibility='';
       for(const el of initial.querySelectorAll('[data-model]')){
         const api=QLecture.model(el);if(!goal)api?.resume();else api?.pause()
       }
       if(goal&&initial.contains(document.activeElement))scene.focus({preventScroll:true})
     }
     if(!warm&&needsSample()&&ready)sample();
     if(goal===0&&origin===0){finish();return}
     layer.hidden=false;size();
     if(immediate||still()||!ready||Math.abs(goal-origin)<.0001){finish();return}
     const duration=goal>=.77&&origin>=.77?660:Math.min(1530,435+Math.abs(goal-origin)*(grains.length?1370:1190));
     let then;
     const move=now=>{
       if(scene.hidden||still()){finish();return}
       if(then==null)then=now;
       const p=clamp((now-then)/duration);
       if(p===1){finish();return}
       // Give the dot plate a visible beat between diffusion and the photograph.
       let f=.27*p+.73*smooth(p);
       if(grains.length&&origin===0&&goal>=.77){
         const t0=.46/goal, t1=.55/goal;
         const u=p<.48?t0*smooth(p/.48):p<.66?t0+(t1-t0)*smooth((p-.48)/.18):t1+(1-t1)*smooth((p-.66)/.34);
         f=.86*u+.14*f
       }
       paint(origin+(goal-origin)*f);
       frame=requestAnimationFrame(move)
     };
     paint(origin);frame=requestAnimationFrame(move)
   }
   function prepare(){
     if(ready||!source.naturalWidth)return;
     ready=true;
     if(needsSample()&&!scene.hidden)sample();
     if(!scene.hidden&&goal>0){size();finish()}
   }
   source.addEventListener('load',prepare,{once:true});
   source.addEventListener('error',()=>{
     layer.dataset.unavailable='true';
     const msg=document.createElement('p');msg.className='qm-missing-scene';
     msg.textContent='图片无法显示。请跳过这段演示。';layer.append(msg)
   },{once:true});
   if(source.complete)prepare();
   scene.addEventListener('q:show',e=>show(e.detail.step,e.detail.entering||e.detail.skip));
   scene.addEventListener('q:leave',()=>{cancel();x=0;goal=0});
   if(skip)document.addEventListener('keydown',e=>{
     if(e.key!=='Escape'||e.defaultPrevented||e.repeat||document.querySelector('dialog[open]')||scene.hidden||skip.hidden||e.target.closest?.('input,textarea,[data-local-keys]'))return;
     e.preventDefault();skip.click()
   });
   new ResizeObserver(()=>{if(!scene.hidden&&!layer.hidden){size();paint(x)}}).observe(scene);
   document.addEventListener('qm:motion',()=>{if(!scene.hidden){
     if(ready&&!warm&&needsSample())sample();
     if(ready&&!still()){warmPlate();prepareMatrix()}
     finish()
   }});
   document.addEventListener('visibilitychange',()=>{if(document.hidden&&frame)finish()});
   new MutationObserver(()=>{if(frame&&document.querySelector('dialog[open]'))finish()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 }
})();
