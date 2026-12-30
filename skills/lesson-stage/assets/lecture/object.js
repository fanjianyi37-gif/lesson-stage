/* Lazy prop host. Public factory contract:
 * QObject.register(name, ({T,root,scene,camera,renderer}) => ({views,update,dispose?})).
 * An optional generator can yield between CPU-heavy operations. Only explicitly
 * reusable props may transfer their GPU resources between hidden pages.
 */
(function(g){
'use strict';
const registry=new Map(),mounted=new WeakMap(),parked=new Map();
const defaults={yaw:0,pitch:0,height:5,width:6,x:0,y:0,z:0};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const has=(obj,k)=>Object.prototype.hasOwnProperty.call(obj||{},k);
function register(name,make,options={}){
  if(!name||typeof make!=='function')throw Error('需要模型名称和建模方法');
  registry.set(name,{make,reuse:!!options.reuse,worker:options.worker,ease:options.ease})
}
function dispose(unit){
  if(!unit||unit.closed)return;
  unit.closed=true;
  const {canvas,renderer,model,scene,environment}=unit;
  if(unit.worker){unit.worker.terminate();unit.worker=null}
  clearTimeout(unit.guard);
  clearTimeout(unit.timeout);if(unit.url)URL.revokeObjectURL(unit.url);
  canvas.removeEventListener('webglcontextlost',unit.lost);
  model?.dispose?.();
  const items=new Set();
  scene?.traverse(node=>{
    if(node.geometry)items.add(node.geometry);
    if(node.material)for(const m of [].concat(node.material)){
      items.add(m);for(const v of Object.values(m))if(v?.isTexture)items.add(v)
    }
  });
  for(const o of items)o.dispose?.();
  environment?.dispose();
  renderer?.dispose();
  if(!unit.loss)renderer?.forceContextLoss?.()
}
function mount(host,name){
  const entry=registry.get(name);
  if(!entry)throw Error('未注册的教具 '+name);
  mounted.get(host)?.destroy();
  const supported=typeof loadLectureThree==='function'||!!g.QThree;
  const stills=()=>g.QObjectStills?.[name]||{},reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const on=new AbortController(),bind=(target,key,fn)=>target.addEventListener(key,fn,{signal:on.signal});
  const image=document.createElement('img');
  const sheet=host.closest('.scene'),views=(host.dataset.views||'hero').trim().split(/[,\s]+/);
  const first=clamp((+sheet?.dataset.current||1)-1,0,views.length-1);
  const initialTouch=host.style.touchAction,initialCursor=host.style.cursor;
  const label=host.parentElement?.querySelector(':scope>.qm-static-label'),labelHidden=label?.hidden;
  let view=views[first]||'hero',imageView='',unit=null,paused=false,dead=false,failed=false;
  let pose=null,travel=null,drag=null,manual=null,last=0,elapsed=0,clock=0;
  let raf=0,workFrame=0,nextWork=null,building=false,dirty=true,requestedMotion=true;
  const off=()=>reduce.matches||document.body.classList.contains('qm-static');
  const runnable=()=>!dead&&!paused&&!failed&&!document.hidden&&!off()&&host.isConnected&&host.clientWidth>0&&host.clientHeight>0;
  const active=()=>unit?.ready&&!unit.closed;
  const setMoving=flag=>{const s=String(flag);if(host.dataset.moving!==s)host.dataset.moving=s};
  const noWork=Symbol('stopped');
  function styleSurface(node){
    Object.assign(node.style,{display:'block',width:'100%',height:'100%',objectFit:'contain',userSelect:'none'})
  }
  styleSurface(image);
  image.alt=host.getAttribute('aria-label')||'教具固定视图';image.draggable=false;
  function ready(state){
    if(host.dataset.ready===state)return;
    host.dataset.ready=state;
    host.dataset.mode=state==='live'?'live':'stills';
    if(label)label.hidden=state==='loading'||labelHidden;
    if(state!=='live')delete host.dataset.draws;
    host.style.touchAction=state==='stills'?initialTouch:'none';
    host.style.cursor=state==='stills'?initialCursor:drag?'grabbing':'grab'
  }
  function clear(){
    cancelAnimationFrame(raf);raf=0;last=0;
    cancelAnimationFrame(workFrame);workFrame=0;
    setMoving(false)
  }
  function stopDrag(){
    if(drag&&host.hasPointerCapture?.(drag.id))host.releasePointerCapture(drag.id);
    drag=null;host.style.cursor=host.dataset.ready==='stills'?initialCursor:'grab'
  }
  function preview(state='stills'){
    const url=stills()[view];
    if(url){
      if(imageView!==view){image.src=url;imageView=view}
      if(image.parentNode!==host)host.replaceChildren(image)
    }else if(state==='stills'){
      const caption=document.createElement('span');
      caption.textContent='没有可用的固定视图';host.replaceChildren(caption)
    }
    host.dataset.view=view;ready(state)
  }
  function unpark(){if(parked.get(entry)===give)parked.delete(entry)}
  function give(){
    unpark();
    if(!paused||dead||!active()||!host.closest('[hidden]'))return null;
    const transfer=unit;unit=null;transfer.fail=null;
    pose=travel=manual=null;preview();
    return transfer
  }
  function detach(){
    unpark();const u=unit;unit=null;
    if(nextWork){const done=nextWork;nextWork=null;done()}
    dispose(u)
  }
  function unavailable(err){
    if(dead||failed)return;
    failed=true;clear();stopDrag();preview();detach();
    if(err)console.warn('3D 改用固定视图',err.message)
  }
  // The poster stays visible during every build slice. Never let a hidden page
  // consume the next slice or request a WebGL context in advance.
  function pump(){
    if(nextWork&&!workFrame&&runnable()){
      workFrame=requestAnimationFrame(()=>{
        workFrame=0;
        if(!runnable())return;
        const done=nextWork;nextWork=null;done?.()
      })
    }
  }
  async function yieldFrame(u){
    await new Promise(done=>{nextWork=done;pump()});
    if(dead||unit!==u||u.closed)throw noWork
  }
  async function populate(u){
    building=true;
    try{
      await yieldFrame(u);
      await yieldFrame(u);
      const canvas=u.canvas;
      const T=g.QThree||(g.QThree=loadLectureThree());
      host.dataset.renderer='main';
      const options={alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'default'};
      const context=canvas.getContext('webgl2',options);
      if(!context)throw Error('WebGL2 不可用');
      const renderer=u.renderer=new T.WebGLRenderer({canvas,context,...options});
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
      renderer.setClearColor(0,0);
      const scene=u.scene=new T.Scene(),camera=u.camera=new T.PerspectiveCamera(23,1,.1,90);
      const root=new T.Group();scene.add(root);
      await yieldFrame(u);
      const room=new T.RoomEnvironment(),bake=new T.PMREMGenerator(renderer);
      try{
        u.environment=bake.fromScene(room,.03,.1,100,{size:128});
        scene.environment=u.environment.texture;scene.environmentIntensity=.82
      }finally{room.dispose?.();bake.dispose()}
      await yieldFrame(u);
      const result=entry.make({T,root,scene,camera,renderer,incremental:true});
      if(typeof result?.next==='function'){
        let start=performance.now();
        for(;;){
          const step=result.next();
          if(step.done){u.model=step.value;break}
          if(performance.now()-start>=5){await yieldFrame(u);start=performance.now()}
        }
      }else u.model=result;
      const model=u.model;
      if(!model?.views?.hero||typeof model.update!=='function')throw Error('模型缺少初始视角或更新方法');
      if(!has(model.views,view))throw Error('不存在的教具视图 '+view);
      await yieldFrame(u);
      // Compile for the requested view, in particular its actual lighting rig.
      const target={...defaults,...model.views[view]};
      orient(camera,target,host.clientWidth/host.clientHeight);
      model.update(target,0,camera,view);
      if(renderer.compileAsync)await renderer.compileAsync(scene,camera);
      if(dead||unit!==u||u.closed)return;
      await yieldFrame(u);
      u.ready=true;
      startView(requestedMotion,true)
    }catch(err){
      if(err!==noWork&&unit===u)unavailable(err)
    }finally{building=false}
  }
  // A host that cannot launch a local worker keeps the same view and controls.
  let local=false;
  function surface(u,draws,drawnView=view){
    if(dead||unit!==u||u.closed||!runnable())return;
    if(u.canvas.parentNode!==host)host.replaceChildren(u.canvas);
    ready('live');
    if(document.documentElement.hasAttribute('data-qm-timing')){
      host.dispatchEvent(new CustomEvent('qm:frame',{bubbles:true,detail:{view:drawnView,engine:host.dataset.renderer}}))
    }
    const count=String(draws);
    if(host.dataset.draws!==count)host.dataset.draws=count
  }
  function offscreen(u){
    const fallback=reason=>{
      if(dead||unit!==u||u.closed)return;
      if(u.ready){unavailable(Error(reason));return}
      // The worker may be disabled by a viewer, sandbox or unsupported API.
      // The original canvas has been transferred and cannot be re-used.
      local=true;clear();detach();activate()
    };
    try{
      const js='('+lectureObjectRenderer.toString()+')('+loadLectureThree.toString()+','+entry.worker.toString()+','+orient.toString()+');';
      u.url=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
      u.worker=new Worker(u.url,{name:'lecture-'+name});
      const panel=u.canvas.transferControlToOffscreen();
      host.dataset.renderer='worker';
      u.worker.onerror=e=>{e.preventDefault();fallback(e.message)};
      u.worker.onmessage=({data:m})=>{
        if(u.closed||unit!==u||dead)return;
        if(m.op==='error'){fallback(m.text);return}
        if(m.op==='lost'){unavailable(Error(m.text));return}
        if(m.op==='ready'){
          clearTimeout(u.timeout);URL.revokeObjectURL(u.url);u.url='';
          u.model={...m.params,ease:entry.ease};u.ready=true;startView(requestedMotion,true);
          return
        }
        if(m.op!=='shown')return;
        clearTimeout(u.guard);u.busy=false;u.retry=false;
        if(!runnable()){u.queued=null;return}
        if(m.token===u.token||host.dataset.ready==='live')surface(u,m.draws,m.view);
        if(u.queued){
          const q=u.queued;u.queued=null;sendFrame(u,q)
        }else if(!raf)setMoving(false)
      };
      u.timeout=setTimeout(()=>fallback('离屏教具未能就绪'),7000);
      u.worker.postMessage({op:'init',canvas:panel,view,name,aspect:host.clientWidth/host.clientHeight},[panel])
    }catch(e){fallback(e.message)}
  }
  function sendFrame(u,packet){
    if(u.busy&&!u.retry){u.queued=packet;return}
    u.retry=false;
    u.busy=true;
    clearTimeout(u.guard);
    u.guard=setTimeout(()=>{
      if(unit===u&&!u.closed&&u.busy){
        if(!runnable()){u.retry=true;return}
        unavailable(Error('实时视图未完成，已切换到当前步骤的固定视图'))
      }
    },2000);
    u.worker.postMessage(packet)
  }
  function activate(){
    if(dead)return;
    unpark();
    if(off()||failed||!supported){
      clear();stopDrag();travel=manual=null;preview();return
    }
    if(!runnable())return;
    if(!active()&&host.dataset.ready==='stills')preview('loading');
    if(unit){if(active())schedule();else pump();return}
    if(building)return;
    const recycled=entry.reuse?parked.get(entry)?.():null;
    if(recycled){
      unit=recycled;unit.fail=unavailable;dirty=true;
      startView(requestedMotion,true);return
    }
    preview('loading');
    const canvas=document.createElement('canvas');styleSurface(canvas);
    canvas.setAttribute('aria-hidden','true');
    const u=unit={canvas,fail:unavailable};
    u.lost=e=>{
      if(u.closed)return;
      e.preventDefault();u.loss=true;u.fail?.(Error('WebGL 上下文丢失'))
    };
    canvas.addEventListener('webglcontextlost',u.lost);
    if(!local&&entry.worker&&typeof loadLectureThree==='function'&&typeof Worker==='function'&&typeof canvas.transferControlToOffscreen==='function'&&host.dataset.render!=='main'){
      u.token=0;offscreen(u)
    }else populate(u)
  }
  function schedule(){
    if(!raf&&active()&&runnable()){
      setMoving(true);raf=requestAnimationFrame(paint)
    }
  }
  function orient(camera,p,aspect){
    const rad=Math.PI/180;
    const a=p.yaw*rad,b=p.pitch*rad;
    camera.aspect=aspect;
    const distance=Math.max(p.height,p.width/aspect)*.5/Math.tan(camera.fov*rad*.5);
    camera.position.set(p.x+distance*Math.sin(a)*Math.cos(b),p.y+distance*Math.sin(b),p.z+distance*Math.cos(a)*Math.cos(b));
    camera.lookAt(p.x,p.y,p.z);camera.updateProjectionMatrix()
  }
  function paint(now){
    raf=0;
    if(!active()||!runnable()){last=0;setMoving(false);return}
    const {canvas,model,camera,renderer,scene}=unit,w=host.clientWidth,h=host.clientHeight;
    const dt=last?clamp((now-last)*.001,0,.15):0;last=now;
    if(!drag&&!manual)elapsed+=dt;
    if(travel){
      travel.t+=dt;
      const x=clamp(travel.t/travel.d,0,1);
      const f=travel.ease?travel.ease(x):1-(1-x)**4;
      for(const [k,v] of Object.entries(travel.to))pose[k]=(travel.from[k]??v)*(1-f)+v*f;
      if(x>=1)travel=null
    }
    // A drag can steer the camera without snapping the mechanism to its end pose.
    if(manual){
      pose.yaw=manual.yaw;pose.pitch=manual.pitch;
      const span=model.dragBounds?.[view]||model.dragBounds?.default;
      if(span){
        const base=model.views[view],dx=((manual.yaw-(base.yaw||0))%360+540)%360-180;
        const room=clamp(Math.hypot(dx,manual.pitch-(base.pitch||0))/24,0,1);
        const mix=room*room*(3-2*room);
        for(const k of ['width','height']){
          const rest=travel?pose[k]:(base[k]??defaults[k]);
          pose[k]=rest+(Math.max(span[k]??rest,rest)-rest)*mix
        }
      }
    }
    try{
      const ratio=Math.min(g.devicePixelRatio||1,2,1800/Math.max(w,h));
      const width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio));
      if(unit.worker){
        sendFrame(unit,{op:'render',w:width,h:height,view,token:unit.token,aspect:w/h,pose:{...pose},t:Math.min(elapsed,clock)});
        dirty=false
      }else{
      if(dirty||canvas.width!==width||canvas.height!==height){
        if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
        dirty=false
      }
      orient(camera,pose,w/h);
      model.update(pose,Math.min(elapsed,clock),camera,view);
      renderer.render(scene,camera);
      if(unit?.canvas!==canvas)return;
      surface(unit,renderer.info.render.calls)
      }
    }catch(err){unavailable(err);return}
    if(travel||(!manual&&!drag&&elapsed<clock))schedule();
    else{last=0;if(!unit.worker||!unit.busy)setMoving(false)}
  }
  function startView(animate,initial){
    const model=unit.model;
    if(unit.worker){unit.token++;unit.queued=null}
    if(!has(model.views,view)){clear();preview();return}
    const dest={...defaults,...model.views[view]};
    if(manual?.offset){
      manual.yaw+=dest.yaw;manual.pitch=clamp(manual.pitch+dest.pitch,-35,50);delete manual.offset
    }
    last=0;travel=null;clock=model.runFor?.[view]||0;elapsed=animate?0:clock;
    const enter=initial&&view==='hero'&&model.entrance;
    if(animate&&!off()&&!manual&&(enter||(!initial&&pose))){
      const start=enter?{...dest,...model.entrance}:{...pose};
      if(Math.abs(dest.yaw-start.yaw)>180)start.yaw=dest.yaw+((start.yaw-dest.yaw)%360+540)%360-180;
      pose={...start};
      if(Object.keys(dest).some(k=>start[k]!==dest[k])){
        travel={from:start,to:dest,t:0,d:model.duration?.[view]||(view==='hero'?1.18:.94),ease:model.ease};
        if(!initial)last=performance.now()
      }
    }else pose=dest;
    schedule()
  }
  function set(which,animate=true){
    if(dead)return;
    if(active()&&!has(unit.model.views,which)&&!has(stills(),which))throw Error('不存在的教具视图 '+which);
    const previous=view;view=which;host.dataset.view=view;requestedMotion=animate;
    if(active()||previous!==which){stopDrag();manual=null}
    if(off()||failed||!supported){clear();preview();return}
    if(!active()){preview('loading');activate();return}
    startView(animate,host.dataset.ready!=='live')
  }
  function pause(){
    paused=true;clear();stopDrag();
    if(unit?.worker){unit.queued=null;unit.token++}
    if(entry.reuse&&active()&&!unit.worker)parked.set(entry,give)
  }
  function resume(){
    if(dead)return;
    const was=paused;paused=false;
    if(!active()||was||dirty||host.dataset.ready!=='live')activate()
  }
  function destroy(){
    if(dead)return;
    dead=true;clear();stopDrag();on.abort();observer.disconnect();detach();
    host.replaceChildren();host.style.touchAction=initialTouch;host.style.cursor=initialCursor;
    if(label)label.hidden=labelHidden;
    for(const k of ['mode','ready','view','moving','draws','renderer'])delete host.dataset[k];
    mounted.delete(host)
  }
  bind(host,'pointerdown',e=>{
    if(e.button!==0||drag||!runnable()||host.dataset.ready==='stills')return;
    e.stopPropagation();
    const p=manual||pose||unit?.model?.views?.[view]||{};
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:p.yaw,b:p.pitch,width:host.clientWidth,view};
    host.setPointerCapture(e.pointerId);host.style.cursor='grabbing'
  });
  bind(host,'pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)<2&&!drag.moved)return;
    if(!drag.moved&&pose){drag.a=pose.yaw;drag.b=pose.pitch}
    drag.moved=true;
    const scale=190/Math.max(260,drag.width);
    const base=unit?.model?.views?.[drag.view];
    manual={yaw:(drag.a??base?.yaw??0)-dx*scale,pitch:clamp((drag.b??base?.pitch??0)+dy*scale,-35,50)};
    if(drag.a==null&&!base)manual.offset=true;
    schedule()
  });
  const up=e=>{
    if(drag?.id!==e.pointerId)return;
    stopDrag();last=0;schedule()
  };
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])bind(host,ev,up);
  bind(host,'click',e=>e.stopPropagation());
  bind(document,'visibilitychange',()=>{if(document.hidden){clear();stopDrag()}else activate()});
  const switchMotion=()=>{
    if(dead)return;
    if(off()){clear();stopDrag();travel=manual=null;preview()}
    else if(!paused&&host.dataset.ready==='stills'){
      if(active())startView(false,true);else{preview('loading');activate()}
    }
  };
  bind(reduce,'change',switchMotion);bind(document,'qm:motion',switchMotion);
  const observer=new ResizeObserver(()=>{dirty=true;if(!paused)activate()});observer.observe(host);
  const api=Object.freeze({set,pause,resume,reset:()=>set(view,true),destroy});
  mounted.set(host,api);setMoving(false);preview(off()||!supported?'stills':'loading');activate();return api
}
// Preserve the global for lessons that explicitly read the original engine.
if(typeof loadLectureThree==='function'&&!g.QThree){
  Object.defineProperty(g,'QThree',{configurable:true,get(){
    const value=loadLectureThree();Object.defineProperty(g,'QThree',{value,writable:true,configurable:true});return value
  }})
}
g.QObject=Object.freeze({register,mount})
})(window);

