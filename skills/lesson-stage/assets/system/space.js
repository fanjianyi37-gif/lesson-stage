/* Original procedural teaching objects. One renderer per projection, shared across slides. */
(function(g){
'use strict';
const specs={
 rover:{title:'月球车',pieces:['观测头','车身','车轮'],gap:[[0,1.0,0],[0,0,0],[0,-.77,0]],scale:5.78,apart:6.68},
 camera:{title:'取景相机',pieces:['机身','镜筒','遮光罩'],gap:[[0,0,-.81],[0,0,.04],[0,0,1.02]],scale:5.24,apart:6.4}
};
const rad=Math.PI/180;
function createRenderer(canvas){
 const T=g.QThree,gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 if(!T||!gl)throw Error('WebGL2');
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,canvas,context:gl,preserveDrawingBuffer:true});
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 renderer.setClearColor(0x050e1b,0);
 const world=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
 const studio=new T.RoomEnvironment(),bake=new T.PMREMGenerator(renderer),env=bake.fromScene(studio,.04);
 world.environment=env.texture;world.environmentIntensity=.81;
 bake.dispose();studio.dispose?.();
 function key(hex,p,x,y,z){const l=new T.DirectionalLight(hex,p);l.position.set(x,y,z);world.add(l)}
 key(0xfff1d9,2.25,-3,5,4);key(0xff8e4a,3.3,-4,3,-6);key(0x8edbff,2.45,3,2,-3);key(0xb6ccff,.45,2,-5,3);
 function mat(c,m=.32,r=.43,more={}){return new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,...more})}
 const white=mat(0xe5ecef,.48,.36),pearl=mat(0xf5eedc,.43,.31),steel=mat(0x8393a5,.84,.24),black=mat(0x131c2a,.65,.35),carbon=mat(0x212935,.56,.4),grip=mat(0x0b111b,.24,.71),blue=mat(0x142954,.22,.6);
 const rust=mat(0xf24604,.4,.31),orange=mat(0xff680a,.52,.28),gold=mat(0xe6973c,.67,.3),teal=mat(0x058dcd,.5,.28);
 const light=mat(0x73e7ff,.45,.17,{emissive:0x0dbfff,emissiveIntensity:2.3}),red=mat(0xff3a17,.28,.3,{emissive:0xff2a10,emissiveIntensity:1.1});
 const glass=mat(0x052652,.77,.115,{emissive:0x041c44,emissiveIntensity:.7});
 const cache=new Map(),geo=(type,params)=>{const k=type+params.join(',');if(!cache.has(k))cache.set(k,new T[type](...params));return cache.get(k)};
 function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
 const group=(...a)=>put(a.shift(),new T.Group(),...a);
 function part(p,geom,m,x,y,z){return put(p,new T.Mesh(geom,m),x,y,z)}
 function box(p,m,x,y,z,w,h,d,r=0){return part(p,r?geo('RoundedBoxGeometry',[w,h,d,3,r]):geo('BoxGeometry',[w,h,d]),m,x,y,z)}
 function cyl(p,m,x,y,z,r,d,axis='y',n=48,r2=r){
   let v=part(p,geo('CylinderGeometry',[r,r2,d,n]),m,x,y,z);
   if(axis==='z')v.rotation.x=Math.PI/2;if(axis==='x')v.rotation.z=-Math.PI/2;return v}
 function ring(p,m,x,y,z,r,b,axis='z'){
   const v=part(p,geo('TorusGeometry',[r,b,9,56]),m,x,y,z);
   if(axis==='y')v.rotation.x=Math.PI/2;if(axis==='x')v.rotation.y=Math.PI/2;return v}
 function rod(p,m,a,b,r){
   let v=new T.Vector3(...b).sub(new T.Vector3(...a)),mid=new T.Vector3(...a).addScaledVector(v,.5);
   let o=cyl(p,m,mid.x,mid.y,mid.z,r,v.length(),'y',12);
   o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 function badge(p,word,x,y,z,w,h,rot=0,color='#102032'){
   const c=document.createElement('canvas');c.width=640;c.height=256;const d=c.getContext('2d');
   d.fillStyle=color;d.textAlign='center';d.textBaseline='middle';d.font='900 244px Helvetica Neue,Arial,sans-serif';d.fillText(word,320,143,630);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const o=part(p,geo('PlaneGeometry',[w,h]),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}),x,y,z);
   o.rotation.y=rot;return o}
 function optic(p,x,y,z,r){
   cyl(p,black,x,y,z,r,.13,'z',56);
   ring(p,steel,x,y,z+.064,r*.85,r*.064);
   cyl(p,glass,x,y,z+.09,r*.77,.052,'z');
   ring(p,teal,x,y,z+.115,r*.58,r*.032);
   cyl(p,black,x,y,z+.119,r*.46,.015,'z');
   const lens=part(p,geo('SphereGeometry',[r*.395,28,16]),glass,x,y,z+.127);lens.scale.z=.24;
   cyl(p,light,x-r*.23,y+r*.19,z+.132+r*.074,.063*r,.01,'z',18)}
 function rover(p,wrong=false) {
   const [mast,hull,drive]=p,signal=wrong?teal:orange;
   box(hull,carbon,0,-.29,0,2.41,.59,3.19,.12);
   box(hull,steel,0,-.46,0,2.5,.19,3.3,.06);
   box(hull,pearl,0,.082,0,2.49,.83,3.16,.135);
   box(hull,black,0,.487,0,2.58,.12,3.26,.056);
   box(hull,white,0,.556,0,2.57,.11,3.26,.041);
   box(hull,pearl,0,.05,1.57,2.26,.7,.16,.11);
   badge(hull,'07',0,.09,1.654,.65,.39);
   for(const s of [-1,1]){
     box(hull,signal,.97*s,.093,1.57,.37,.78,.25,.066);
     box(hull,black,.82*s,.08,1.687,.32,.21,.062,.034);
     box(hull,light,.82*s,.085,1.727,.216,.068,.022,.01);
     cyl(hull,steel,s*.9,-.38,1.692,.126,.18,'z');
     cyl(hull,black,s*.9,-.38,1.79,.076,.02,'z');
     box(hull,signal,1.22*s,.074,1.02,.135,.79,.41,.036);
     box(hull,carbon,1.247*s,.12,-.76,.09,.553,1.34,.04);
     for(let i=0;i<11;i++)box(hull,steel,1.297*s,.131,-1.32+.11*i,.037,.39,.044,.017);
     badge(hull,'07',1.253*s,.123,.388,.625,.37,s*Math.PI/2);
     box(hull,black,s*.59,.624,-.49,1.11,.06,1.82,.024);
     for(let j=0;j<4;j++)for(let k=0;k<3;k++)box(hull,blue,s*.59+.266*(k-1),.658,-1.09+.403*j,.25,.027,.39);
     box(hull,signal,s*.98,.08,-1.593,.29,.681,.109,.033);
     box(hull,red,s*.91,.025,-1.664,.273,.099,.04,.018);
     for(const z of [-1.28,.04,1.36]){cyl(hull,steel,s*1.12,.62,z,.046,.03);cyl(hull,black,s*1.12,.641,z,.022,.02,'y',6)}
     cyl(drive,steel,s*1.33,-.464,.02,.178,.63,'x');
     rod(drive,carbon,[1.28*s,-.811,-1.36],[1.28*s,-.811,1.36],.062);
     const armZ=[-1.38,0,1.38];
     for(const dz of armZ){
       rod(drive,steel,[1.26*s,-.416,.02],[1.57*s,-.88,dz],.104);
       rod(drive,carbon,[1.39*s,-.365,.02],[1.61*s,-.82,dz],.04);
       cyl(drive,black,s*.747,-.908,dz,.097,1.50,'x');
       const wheel=group(drive,1.595*s,-.908,dz);
       cyl(wheel,grip,0,0,0,.506,.51,'x');ring(wheel,carbon,s*.206,0,0,.436,.075,'x');
       for(let t=0;t<24;t++){const a=t*Math.PI/12;let b=box(wheel,carbon,0,Math.cos(a)*.515,Math.sin(a)*.515,.51,.069,.084,.022);b.rotation.x=a;b.rotateY(.2*s)}
       cyl(wheel,black,s*.252,0,0,.408,.044,'x');
       ring(wheel,steel,s*.285,0,0,.357,.018,'x');
       cyl(wheel,rust,s*.28,0,0,.223,.048,'x');
       cyl(wheel,steel,s*.307,0,0,.141,.052,'x');
       cyl(wheel,black,s*.342,0,0,.086,.039,'x',6);
       for(let t=0;t<8;t++){let a=t*Math.PI/4;cyl(wheel,white,s*.295,.268*Math.sin(a),.268*Math.cos(a),.022,.034,'x',8)}
     }
   }
   for(let k=0;k<6;k++)box(hull,black,0,-.19+.095*k,-1.59,1.15,.042,.05);
   box(hull,black,0,-.39,1.6,1.3,.176,.146,.025);
   for(let t=-4;t<=4;t++)box(hull,steel,t*.137,-.384,1.681,.047,.13,.027);
   const pole=group(mast,0,.595,.656);
   cyl(pole,black,0,.08,0,.359,.12);cyl(pole,signal,0,.156,0,.27,.085);
   cyl(pole,steel,0,.444,0,.144,.55);cyl(pole,black,0,.59,0,.195,.115);
   for(const s of [-1,1])rod(pole,carbon,[s*.26,.08,0],[s*.111,.544,0],.038);
   box(pole,pearl,0,.883,0,1.428,.577,.703,.096);
   box(pole,signal,-.438,.883,-.027,.223,.59,.7,.062);
   box(pole,black,0,.883,.286,1.294,.475,.186,.072);
   for(const s of [-1,1]){optic(pole,s*.354,.883,.401,.221);cyl(pole,steel,.721*s,.89,0,.194,.05,'x');cyl(pole,black,.759*s,.89,0,.113,.053,'x',6)}
   for(let k=0;k<3;k++)cyl(pole,light,-.062+.062*k,.89,.391,.014,.031,'z');
   box(pole,black,0,.894,-.35,.603,.205,.04,.018);box(pole,red,0,.894,-.375,.39,.07,.02);
   cyl(hull,carbon,.901,.809,-1.087,.112,.363);
   cyl(hull,steel,.901,1.273,-1.087,.023,.902);
   cyl(hull,rust,.901,1.751,-1.087,.057,.125);
   const dish=group(hull,-.833,.823,-.887);dish.rotation.z=.48;dish.rotation.x=-.6;
   cyl(dish,steel,0,.037,0,.06,.491);cyl(dish,pearl,0,.225,0,.414,.144,'y',42,.14);
   cyl(dish,black,0,.34,0,.051,.18);ring(dish,orange,0,.306,0,.394,.022,'y');
 }
 function photo(p){
  const [body,lens,shade]=p;
  box(body,carbon,0,0,-.58,3.89,2.315,1.17,.234);
  box(body,pearl,0,.786,-.582,3.91,.731,1.185,.146);
  box(body,steel,0,-1.024,-.58,3.877,.304,1.145,.106);
  box(body,grip,-1.507,-.226,-.037,.87,1.507,.66,.211);
  for(let i=0;i<11;i++)box(body,carbon,-1.767+i*.05,-.223,.278,.02,1.162,.039,.008);
  badge(body,'FIELD',1.4,.825,.018,.7,.201);box(body,orange,1.399,.622,.014,.72,.067,.04,.01);
  box(body,steel,0,1.165,-.655,.977,.272,1.029,.058);
  for(const i of [-1,1]){
    cyl(body,black,i*1.328,1.174,-.617,.369,.139);
    for(let k=0;k<24;k++){let a=k*Math.PI/12;cyl(body,steel,i*1.328+.358*Math.cos(a),1.18,-.617+.358*Math.sin(a),.017,.095)}
    cyl(body,i===-1?rust:steel,i*1.328,1.284,-.617,.21,.106);
    cyl(body,steel,i*1.947,.355,-.607,.126,.157,'x')
  }
  box(body,black,-.12,1.105,-.045,.76,.265,.185,.024);
  box(body,glass,-.13,1.105,.042,.55,.194,.064,.019);
  box(body,black,.357,-.02,-1.183,2.31,1.528,.059,.08);
  box(body,glass,.357,-.02,-1.22,2.089,1.329,.032,.043);
  for(let z of [-1,1])cyl(body,z===-1?steel:orange,-1.206,z*.522,-1.215,.171,.112,'z');
  cyl(body,black,-1.2,0,-1.216,.275,.1,'z');
  const m=group(body,.14,.015,.014);
  cyl(m,steel,0,0,.032,.972,.173,'z');cyl(m,black,0,0,.113,.791,.055,'z');
  for(let t=0;t<6;t++){let a=t*Math.PI/3;cyl(m,black,.87*Math.cos(a),.87*Math.sin(a),.124,.048,.031,'z',8)}
  const l=group(lens,.14,.015,.02);
  cyl(l,carbon,0,0,.631,.854,.976,'z');ring(l,orange,0,0,.279,.85,.061);
  for(let t=0;t<64;t++){let a=t*Math.PI/32;const o=box(l,black,.865*Math.sin(a),.865*Math.cos(a),.71,.04,.046,.62);o.rotation.z=-a}
  optic(l,0,0,1.176,.844);
  const c=group(shade,.14,.015,1.283);
  for(let j=0;j<44;j++){let a=j*Math.PI/22;const o=box(c,carbon,.919*Math.sin(a),.919*Math.cos(a),.114,.137,.073,.278,.014);o.rotation.z=-a}
  ring(c,steel,0,0,.247,.913,.043);ring(c,black,0,0,.259,.858,.043)
 }
 const models={},centers={rover:[0,.135,0],camera:[0,.055,-.14]};
 function modelFor(name){
   if(!models[name]){
     const root=group(world,0,0,0), object=group(root,...centers[name].map(x=>-x)),parts=[group(object),group(object),group(object)];
     if(name==='rover')rover(parts);else photo(parts);
     parts.forEach((part,i)=>{part.traverse(o=>{if(o.isMesh)o.userData.n=i})});
     models[name]={root,parts}
   }
   for(const k in models)models[k].root.visible=k===name;
   return models[name]
 }
 const ray=new T.Raycaster(),cursor=new T.Vector2();
 let last;
 function paint(s,w,h,ratio=1){
    if(!w||!h)return;
    w=Math.round(w*ratio);h=Math.round(h*ratio);const spec=specs[s.name],m=modelFor(s.name);last=m;
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false);
    const length=(spec.scale+(spec.apart-spec.scale)*s.split)*(s.zoom||1);
    const hw=length*.5*Math.max(1,w/h),hh=length*.5*Math.max(1,h/w);
    Object.assign(camera,{left:-hw,right:hw,top:hh,bottom:-hh});camera.updateProjectionMatrix();
    const a=s.yaw*rad,b=s.tilt*rad;
    camera.position.set(14*Math.sin(a)*Math.cos(b),14*Math.sin(b),14*Math.cos(a)*Math.cos(b));camera.lookAt(0,0,0);
    m.parts.forEach((part,i)=>{
      part.position.set(...spec.gap[i].map(x=>x*s.split));
      if(part.userData.dim!==(s.pick!==-1&&i!==s.pick)){
        part.userData.dim=s.pick!==-1&&i!==s.pick;
        part.traverse(o=>{
          if(!o.isMesh)return;
          if(!o.userData.mat)o.userData.mat=o.material;
          if(!o.userData.dark){
            const x=o.userData.mat.clone();x.color.multiplyScalar(.165);x.roughness=.83;x.metalness=.28;x.envMapIntensity=.26;if(x.emissive)x.emissive.set(0);o.userData.dark=x
          }
          o.material=part.userData.dim?o.userData.dark:o.userData.mat
        })
      }
    });
    renderer.render(world,camera)
 }
 function hit(x,y){if(!last)return -1;cursor.set(2*x-1,1-2*y);ray.setFromCamera(cursor,camera);return ray.intersectObjects(last.parts,true)[0]?.object?.userData.n??-1}
 return {paint,hit,release(){env.dispose();renderer.dispose()}}
}
g.QSpace={createRenderer,specs};
})(window);
