/* This function is bundled once. A self-contained prop may opt into the local
   renderer. The slide, controls, pointer handling and timing remain on the page.
   Rendering requests have back pressure (one drawing + one latest pose). */
function lectureObjectRenderer(makeThree,install,orient){
 'use strict';
 let renderer,camera,scene,model,stopped=false;
 const send=v=>self.postMessage(v);
 const failure=(reason,mode='error')=>{
   if(!stopped)send({op:mode,text:String(reason?.message||reason).slice(0,160)});stopped=true
 };
 self.onmessage=async e=>{
   if(stopped)return;
   const msg=e.data;
   try{
     if(msg.op==='init'){
       const {canvas,name,view}=msg;
       const opts={alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'default'};
       const gl=canvas.getContext('webgl2',opts);
       if(!gl){failure('当前环境无法离屏渲染');return}
       canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failure('3D 上下文丢失','lost')});
       const T=makeThree();
       let factory;
       install({QObject:{register(key,fn){if(key===name)factory=fn}}});
       if(!factory)throw Error('教具没有提供可独立运行的模型');
       renderer=new T.WebGLRenderer({canvas,context:gl,...opts});
       renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
       renderer.toneMappingExposure=1.03;renderer.setClearColor(0,0);
       scene=new T.Scene();camera=new T.PerspectiveCamera(23,1,.1,90);
       const root=new T.Group();scene.add(root);
       const room=new T.RoomEnvironment(),bake=new T.PMREMGenerator(renderer);
       try{
         scene.environment=bake.fromScene(room,.03,.1,100,{size:128}).texture;
         scene.environmentIntensity=.82
       }finally{room.dispose?.();bake.dispose()}
       const product=factory({T,root,scene,camera,renderer,incremental:false});
       if(typeof product?.next==='function'){
         let item=product.next();while(!item.done)item=product.next();model=item.value
       }else model=product;
       if(!model?.views?.hero||!model.views[view]||typeof model.update!=='function')throw Error('视角定义不完整');
       const {views,entrance,runFor,duration,dragBounds}=model;
       const pose={yaw:0,pitch:0,height:5,width:6,x:0,y:0,z:0,...views[view]};
       orient(camera,pose,msg.aspect);model.update(pose,0,camera,view);
       if(renderer.compileAsync)await renderer.compileAsync(scene,camera);
       if(!stopped)send({op:'ready',params:{views,entrance,runFor,duration,dragBounds}})
     }else if(msg.op==='render'){
       const {w,h,aspect,pose,view,t,token}=msg;
       if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
       orient(camera,pose,aspect);
       model.update(pose,t,camera,view);
       renderer.render(scene,camera);
       send({op:'shown',view,token,draws:renderer.info.render.calls})
     }
   }catch(e){failure(e)}
 }
}
