/* Original mechanical prop. The optical axis points towards -X.
 * Exploding the lenses, top reels and base is a teaching view, not an assembly plan. */
(function installProjector(g){
'use strict';
const panel=(width,height)=>{
  if(typeof document==='undefined')return new OffscreenCanvas(width,height);
  const c=document.createElement('canvas');c.width=width;c.height=height;return c
};
function* build({T,root,scene,renderer}){
  const pi=Math.PI,tau=2*pi;
  let seed=6042;
  function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  function add(p,obj,x=0,y=0,z=0){obj.position.set(x,y,z);p.add(obj);return obj}
  function group(p,...v){return add(p,new T.Group(),...v)}
  function key(hex,power,x,y,z){return add(scene,new T.DirectionalLight(hex,power),x,y,z)}
  renderer.toneMappingExposure=1.08;scene.environmentIntensity=.74;
  key(0xffebc5,2.65,-3,6,4);
  key(0xd4e1ff,1.34,6,2,1);
  key(0xffb344,3.8,-3,4,-5);
  key(0xffd89b,1.3,4,-1,-2);
  key(0x7486ae,.7,-2,-5,1);
  function tex(w,h,draw,color=false){
    const c=panel(w,h);
    draw(c.getContext('2d'),w,h);
    const texture=new T.CanvasTexture(c);
    if(color)texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;return texture
  }
  const hide=tex(512,512,(c,w,h)=>{
    const data=c.createImageData(w,h);
    for(let j=0;j<data.data.length;j+=4){
      const v=125+(rand()-.5)*95;
      data.data[j]=data.data[j+1]=data.data[j+2]=v;data.data[j+3]=255
    }
    c.putImageData(data,0,0)
  });
  yield;
  const satin=tex(256,256,(c,w,h)=>{
    c.fillStyle='#aaa';c.fillRect(0,0,w,h);
    for(let j=0;j<h;j++){let v=Math.round(185+rand()*55);c.fillStyle='rgb('+[v,v,v]+')';c.fillRect(0,j,w,1)}
  });
  function metal(color,m=.8,r=.3,opts={}){return new T.MeshStandardMaterial({color,metalness:m,roughness:r,...opts})}
  function solid(color,extra={}){return new T.MeshBasicMaterial({color,toneMapped:false,...extra})}
  const black=metal(0x191b1d,.74,.31), charcoal=metal(0x343839,.75,.37),
    leather=metal(0x21282a,.15,.7,{bumpMap:hide,bumpScale:.005}),
    rubber=metal(0x111214,.11,.73), groove=metal(0x070708,.3,.59),
    brass=metal(0xe0ae60,.88,.32,{roughnessMap:satin}),
    bronze=metal(0xa06935,.84,.37), cream=metal(0xf9d892,.74,.32),
    nickel=metal(0xb2adaa,.91,.31), pewter=metal(0x666665,.87,.32),
    copper=metal(0x955030,.83,.4), ivory=metal(0xffe5b5,.46,.35),
    film=metal(0x2e221d,.32,.47), cable=metal(0x231b16,.18,.5);
  const cache=new Map();
  function geometry(k,...args){
    const id=k+args.join('/');
    if(!cache.has(id))cache.set(id,new T[k](...args));
    return cache.get(id)
  }
  function mesh(p,geom,mat,...pos){return add(p,new T.Mesh(geom,mat),...pos)}
  const block=(p,m,x,y,z,w,h,d,r=0)=>mesh(p,r?geometry('RoundedBoxGeometry',w,h,d,2,r):geometry('BoxGeometry',w,h,d),m,x,y,z);
  function ball(p,m,x,y,z,r){return mesh(p,geometry('SphereGeometry',r,40,24),m,x,y,z)}
  function disc(p,m,x,y,z,r,depth,axis='z',n=48,r2=r){
    const o=mesh(p,geometry('CylinderGeometry',r,r2,depth,n),m,x,y,z);
    if(axis==='z')o.rotation.x=pi/2;
    if(axis==='x')o.rotation.z=pi/2;
    return o
  }
  function ring(p,m,x,y,z,r,wire,axis='z',n=72){
    const o=mesh(p,geometry('TorusGeometry',r,wire,8,n),m,x,y,z);
    if(axis==='x')o.rotation.y=pi/2;
    if(axis==='y')o.rotation.x=pi/2;
    return o
  }
  function post(p,m,a,b,r){
    const first=new T.Vector3(...a),d=new T.Vector3(...b).sub(first),ctr=first.addScaledVector(d,.5);
    const o=disc(p,m,...ctr.toArray(),r,d.length(),'y',18);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o
  }
  function screw(p,x,y,z,r=.04){
    disc(p,black,x,y,z,.99*r,.018,'z',20);disc(p,nickel,x,y,z+.012,.81*r,.015,'z',20);
    block(p,groove,x,y,z+.020,1.16*r,.18*r,.002).rotation.z=rand()*pi
  }
  function radial(w,h,stops){
    return tex(w,h,(c,w,h)=>{
      c.translate(w/2,h/2);c.scale(w/2,h/2);
      const fade=c.createRadialGradient(0,0,0,0,0,1);
      for(const [offset,value]of stops)fade.addColorStop(offset,value);
      c.fillStyle=fade;c.fillRect(-1,-1,2,2)
    },true)
  }
  function veil(p,w,h,map,x,y,z,opacity=1){
    return mesh(p,geometry('PlaneGeometry',w,h),solid(0xffffff,{map,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,opacity}),x,y,z)
  }
  const shadowMap=radial(256,128,[[0,'#000e'],[.44,'#000b'],[.78,'#0004'],[1,'#0000']]);
  const base=group(root),body=group(root),front=group(root),assembly=group(root),optics=group(root),lamp=group(root);
  veil(base,5.1,2.25,shadowMap,.04,-1.962,.05).rotation.x=-pi/2;
  for(const x of [-1.07,1.1])for(const z of [-.49,.49]){
    disc(base,rubber,x,-1.87,z,.123,.16,'y',30,.145);
    disc(base,brass,x,-1.842,z,.129,.039,'y');
    disc(base,black,x,-1.767,z,.104,.102,'y')
  }
  // Cast plinth with two brass pinstripes and threaded adjustment feet.
  block(base,black,.02,-1.70,0,2.81,.22,1.36,.068);
  block(base,bronze,.02,-1.609,0,2.78,.052,1.33,.024);
  block(base,charcoal,.02,-1.554,0,2.75,.102,1.30,.037);
  block(base,rubber,.02,-1.510,0,2.64,.072,1.22,.030);
  for(const x of [-1.10,-.76,.83,1.13])screw(base,x,-1.69,.68,.033);
  block(body,black,.09,-.674,0,2.45,1.77,1.09,.153);
  block(body,bronze,.09,-.671,-.465,2.4,1.72,.161,.076);
  block(body,leather,.09,-.674,-.486,2.37,1.67,.165,.077);
  block(body,charcoal,.09,-.671,.334,2.438,1.756,.377,.137);
  block(body,brass,.09,-.671,.473,2.398,1.706,.165,.080);
  block(body,black,.09,-.671,.498,2.373,1.673,.171,.082);
  block(body,leather,.09,-.671,.572,2.288,1.578,.065,.031);
  for(const x of [-.973,1.149])for(const y of [-1.357,.014])screw(body,x,y,.602);
  // Rear air grille and power inlet.
  for(let j=0;j<12;j++)block(body,groove,.27,-1.29+j*.087,-.573,1.34,.035,.017,.007);
  const tail=group(body,1.321,-.645,0);tail.rotation.y=pi/2;
  block(tail,bronze,0,0,0,.863,1.325,.066,.032);
  block(tail,black,0,0,.024,.819,1.285,.057,.028);
  for(let j=0;j<7;j++){
    const y=.417-j*.104;
    block(tail,groove,0,y,.052,.675,.072,.018,.008);
    block(tail,brass,0,y+.026,.077,.653,.033,.058,.015).rotation.x=.25
  }
  for(const x of [-.346,.346])for(const y of [-.56,.56])screw(tail,x,y,.052,.044);
  block(tail,groove,-.126,-.427,.067,.306,.166,.042,.019);
  for(const x of [-.208,-.042])disc(tail,pewter,x,-.427,.108,.027,.051);
  disc(tail,bronze,.156,-.427,.081,.112,.06);
  disc(tail,black,.156,-.427,.133,.087,.062);
  block(tail,ivory,.156,-.394,.167,.02,.062,.012);
  yield;
  // Opening the service plate exposes the shutter, small drive and regulator.
  const works=group(body,.328,-.667,.61);
  block(works,charcoal,0,0,.006,1.537,1.211,.026,.012);
  block(works,groove,0,0,.021,1.414,1.098,.019,.009);
  function gear(x,y,r,n){
    disc(works,bronze,x,y,.045,r,.031);
    for(let j=0;j<n;j++){
      const a=j*tau/n;
      block(works,brass,x+(r+.015)*Math.cos(a),y+(r+.015)*Math.sin(a),.046,.046,.04,.026).rotation.z=a
    }
    ring(works,cream,x,y,.061,r*.8,.009);
    for(let i=0;i<5;i++)disc(works,groove,x+r*.54*Math.cos(i*tau/5),y+r*.54*Math.sin(i*tau/5),.062,r*.169,.009,'z',18);
    disc(works,pewter,x,y,.069,r*.3,.032);screw(works,x,y,.087,.04)
  }
  gear(-.27,.15,.314,26);gear(.217,.04,.145,14);
  disc(works,pewter,-.423,-.346,.059,.151,.037);
  disc(works,black,-.423,-.346,.083,.114,.022);
  screw(works,-.423,-.346,.102,.065);
  block(works,bronze,.485,.248,.057,.182,.314,.059,.026);
  block(works,black,.244,-.321,.054,.712,.268,.055,.026);
  for(let j=-3;j<=3;j++)block(works,copper,.244+j*.079,-.321,.091,.038,.233,.052,.018);
  for(const x of [-.705,.705])for(const y of [-.554,.554])screw(works,x,y,.028,.029);
  // Two polished stand-offs and grip between the reel arms.
  for(const x of [-.38,.56]){
    block(body,bronze,x,.225,-.293,.197,.095,.295,.041);
    block(body,brass,x,.323,-.293,.093,.234,.132,.036)
  }
  block(body,leather,.09,.437,-.293,1.06,.123,.22,.055);
  for(const x of [-.418,.597])block(body,cream,x,.437,-.293,.046,.125,.224,.021);
  // Recessed enamel control plate.
  block(front,black,.377,-.648,.601,1.645,1.342,.058,.028);
  block(front,bronze,.377,-.648,.629,1.594,1.314,.052,.026);
  block(front,charcoal,.377,-.648,.642,1.564,1.279,.057,.026);
  for(let i=0;i<10;i++){
    const y=-.18-i*.074;
    block(front,groove,.779,y,.677,.526,.043,.018,.009);
    block(front,pewter,.779,y+.019,.689,.527,.012,.028,.006)
  }
  yield;
  // Knurled controls, index ticks and indicator lamp.
  function dial(p,x,y,z,r){
    disc(p,groove,x,y,z,r*1.15,.04);disc(p,bronze,x,y,z+.025,r*1.08,.035);
    disc(p,black,x,y,z+.107,r,.155);ring(p,pewter,x,y,z+.184,r*.926,r*.035);
    for(let j=0;j<32;j++){
      const a=j*tau/32;
      block(p,pewter,x+r*Math.cos(a),y+r*Math.sin(a),z+.112,r*.051,r*.039,.108).rotation.z=a
    }
    disc(p,brass,x,y,z+.19,r*.75,.019);
    ring(p,cream,x,y,z+.20,r*.68,r*.026);
    disc(p,bronze,x,y,z+.20,r*.59,.012);
    block(p,ivory,x+r*.222,y+r*.504,z+.215,r*.065,r*.64,.014).rotation.z=-.41
  }
  dial(front,.043,-.518,.679,.246);
  dial(front,-.055,-1.093,.68,.122);
  for(let j=-11;j<=11;j++){
    const a=j*.152;
    block(front,j%5?nickel:cream,.043+.375*Math.sin(a),-.518+.375*Math.cos(a),.675,.013,j%5?.031:.078,.011).rotation.z=-a
  }
  const indicator=metal(0xff5a09,.13,.31,{emissive:0xff4d03,emissiveIntensity:2.0});
  block(front,black,.742,-1.085,.691,.682,.246,.076,.038);
  for(let j=0;j<4;j++){
    const x=.497+.165*j;
    block(front,j===0?bronze:pewter,x,-1.08,.74,.13,.147,.071,.02);
    block(front,j===0?indicator:rubber,x,-1.064,.778,.075,.034,.011)
  }
  for(const x of [-.326,1.09])for(const y of [-1.228,-.077])screw(front,x,y,.677,.027);
  // Film gate, feeder and guide wheels.
  block(body,black,-.826,-.661,.638,.34,1.181,.113,.041);
  block(body,bronze,-.826,-.638,.701,.272,.657,.075,.029);
  for(const y of [-1.053,-.208]){
    disc(body,bronze,-.812,y,.699,.157,.165);
    disc(body,brass,-.812,y,.792,.147,.04);
    ring(body,groove,-.812,y,.816,.098,.018);
    screw(body,-.812,y,.835,.07)
  }
  for(const y of [-.468,-.798])block(body,black,-.834,y,.756,.222,.109,.048,.018);
  yield;
  // Barrel faces left. Polished stepped flanges alternate with black paint and fins.
  block(body,leather,-1.145,-.515,.157,.344,1.145,.735,.101);
  block(body,bronze,-1.248,-.518,.157,.149,1.095,.724,.064);
  for(let j=0;j<6;j++)block(body,brass,-1.148,-1.32+j*.062,.004,.033,.026,.562,.012);
  const lx=-1.247,ly=-.417,lz=.158;
  for(const [d,r,w,m,r2] of [
    [.078,.424,.151,black],[.164,.416,.061,bronze],[.21,.396,.046,cream],[.289,.333,.142,brass,.38],
    [.353,.366,.039,groove],[.413,.355,.122,brass],[.581,.345,.225,black],[.709,.356,.054,nickel],
    [.758,.389,.051,bronze],[.84,.394,.121,black],[.938,.422,.108,brass,.38],
    [1.012,.434,.057,bronze],[1.036,.423,.04,cream],[1.066,.388,.049,black],
    [1.093,.352,.014,groove]
  ])disc(optics,m,lx-d,ly,lz,r,w,'x',72,r2);
  for(let j=0;j<48;j++){
    const a=tau*j/48;
    block(optics,pewter,lx-.58,ly+.347*Math.cos(a),lz+.347*Math.sin(a),.167,.029,.02,.008).rotation.x=a
  }
  for(const [d,r,s,m]of [[.196,.417,.012,brass],[.333,.341,.012,copper],[.744,.382,.013,cream],[.91,.398,.01,nickel],[1.093,.378,.011,bronze],[1.102,.295,.009,brass],[1.103,.262,.008,pewter]])ring(optics,m,lx-d,ly,lz,r,s,'x');
  const glass=metal(0x183058,.74,.135,{emissive:0xffa436,emissiveIntensity:1});
  const iris=ball(optics,glass,lx-1.105,ly,lz,.274);iris.scale.x=.22;
  const lightCore=solid(0xfffadb,{transparent:true,opacity:1,depthWrite:false});
  const bulb=disc(optics,lightCore,lx-1.169,ly,lz,.174,.008,'x',64);
  const coating=tex(384,384,(canvas,w,h)=>{
    canvas.translate(w/2,h/2);canvas.scale(w/2,h/2);
    const glow=canvas.createRadialGradient(-.06,-.08,0,0,0,1);
    for(const [p,col] of [[0,'#050811'],[.34,'#091529'],[.56,'#17353a'],[.75,'#2f5372'],[.92,'#090e1e'],[1,'#03050a']])glow.addColorStop(p,col);
    canvas.beginPath();canvas.arc(0,0,1,0,tau);canvas.fillStyle=glow;canvas.fill();
    for(const [r,a,b,k] of [[.84,3.41,4.64,'#a1c6d6'],[.68,.16,1.94,'#c77b8c'],[.54,1.82,3.17,'#9ac7ab']]){
      canvas.beginPath();canvas.arc(0,0,r,a,b);canvas.strokeStyle=k;canvas.lineWidth=.025;canvas.stroke()
    }
    for(const [x,y,r] of [[-.35,-.37,.135],[.31,.24,.054],[-.15,-.56,.043]]){
      canvas.fillStyle='#fbfff2';canvas.beginPath();canvas.arc(x,y,r,0,tau);canvas.fill()
    }
  },true);
  const optic=veil(optics,.536,.536,coating,lx-1.17,ly,lz);optic.rotation.y=-pi/2;
  const flashMap=radial(256,256,[[0,'#fffceb'],[.13,'#fff5cfff'],[.23,'#ffd570ce'],[.4,'#ffbf4459'],[.71,'#ffa84518'],[1,'#ff8b2200']]);
  const flash=veil(lamp,1.82,1.82,flashMap,lx-1.18,ly,lz);
  // Keep texture randomness identical even when the lamp never turns on.
  const dust=Array.from({length:160},()=>[rand(),rand(),rand(),rand()]);
  const makeBeam=()=>tex(700,412,(c,w,h)=>{
    // The cone softly fades at the edge, with a denser axis and a little airborne dust.
    const data=c.createImageData(w,h);
    for(let x=0;x<w;x++){
      const d=1-x/(w-1),v=Math.pow(1-d,1.35);
      for(let y=0;y<h;y++){
        const q=(x+y*w)*4,r=Math.abs(2*y/h-1)/(.078+.921*d);
        const lum=(.58+.36*Math.exp(-r*r*3))*(1-Math.pow(Math.min(r,1),9));
        data.data[q]=255;data.data[q+1]=209+30*v;data.data[q+2]=109+45*v;
        data.data[q+3]=255*Math.min(1,v*(.36+.64*Math.exp(-2.5*d))*lum)
      }
    }
    c.putImageData(data,0,0);
    for(const [x,v,brightness,radius] of dust){
      const y=h*(.5+(.5-v)*(.06+.76*(1-x)));
      c.beginPath();c.fillStyle='rgba(255,239,181,'+(brightness*.65+.13)*x+')';c.arc(x*w,y,.45+radius*.9,0,tau);c.fill()
    }
  },true);
  const beam=veil(lamp,3.58,3.97,null,lx-1.147-1.79,ly,lz);
  const flare=veil(lamp,2.25,.104,flashMap,lx-1.205,ly,lz,.72);
  const filament=add(lamp,new T.PointLight(0xffba55,1.65,2),lx-1.26,ly,lz);
  flash.renderOrder=3;flare.renderOrder=4;beam.renderOrder=2;
  // Metal reel flanges with real through-holes. Holes are extruded, not painted.
  const reelR=1.03,holeR=.243,offset=.638,holes=7;
  const flange=new T.Shape();flange.absarc(0,0,reelR,0,tau,false);
  for(let j=0;j<holes;j++){
    const a=j*tau/holes,f=new T.Shape();f.absarc(offset*Math.cos(a),offset*Math.sin(a),holeR,0,tau,true);flange.holes.push(f)
  }
  yield;
  const flangeGeo=new T.ExtrudeGeometry(flange,{depth:.022,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.008,bevelThickness:.008,curveSegments:26});
  // Brushed brass in local space, with radial tool marks at the lip and around the hub.
  yield;
  const patina=yield* brushed();
  function* brushed(){
    const w=768,h=768,surface=panel(w,h);
    const c=surface.getContext("2d");
    const data=c.createImageData(w,h);
    for(let i=0;i<h;i++){
      if(i&&!(i%32))yield;
      const y=(i-h/2)/(h*.48);
      for(let j=0;j<w;j++){
        const x=(j-w/2)/(w*.48),q=x*x+y*y,r=Math.sqrt(q);
        // Triple and quadruple angle identities avoid atan2 and two trig calls per texel.
        const cos=r?x/r:1,cos3=cos*(4*cos*cos-3),sin4=q?4*x*y*(x*x-y*y)/(q*q):0;
        let v=215+10*Math.sin(r*840)+19*cos3+13*sin4+9*rand();
        if(r<.421)v-=65*Math.min(1,(.421-r)*14);
        if(r>.924)v+=16;
        const n=(i*w+j)*4;
        data.data[n]=v;data.data[n+1]=v;data.data[n+2]=v;data.data[n+3]=255
      }
    }
    c.putImageData(data,0,0);
    const texture=new T.CanvasTexture(surface);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    return texture
  }
  patina.offset.set(.5,.5);patina.repeat.set(.48,.48);
  const spool=metal(0xf1be77,.84,.29,{map:patina,roughnessMap:satin});
  const wheels=[];
  for(const side of [-1,1]){
    yield;
    const x=.104+side*1.107,y=1.359,z=.746;
    const unit=group(assembly,x,y,z);wheels.push(unit);
    // Swing arm rests behind each spool.
    const arm=group(assembly,x,y,-.149);
    const dx=(.136+.594*side)-x,dy=.164-y;
    const o=block(arm,bronze,dx/2,dy/2,0,.232,Math.hypot(dx,dy)+.189,.18,.067);o.rotation.z=-Math.atan2(dx,dy);
    block(o,black,0,0,.094,.109,1.045,.022,.01);
    disc(arm,black,0,0,.348,.157,.846);disc(arm,brass,0,0,.072,.213,.107);
    disc(arm,pewter,dx,dy,.17,.17,.31);
    for(const direction of [-1,1]){
      const dz=.153*direction;
      mesh(unit,flangeGeo,direction>0?spool:bronze,0,0,dz-.011);
      ring(unit,cream,0,0,dz+.016*direction,1.003,.018,'z',112);
      ring(unit,bronze,0,0,dz+.012*direction,.942,.011,'z',100);
      ring(unit,bronze,0,0,dz+.023*direction,.897,.008,'z',100);
      for(let j=0;j<holes;j++){
        const a=j*tau/holes,b=a+pi/holes;
        ring(unit,bronze,offset*Math.cos(a),offset*Math.sin(a),dz+.012*direction,holeR+.035,.011,'z',40);
        if(direction>0)disc(unit,bronze,.818*Math.cos(b),.818*Math.sin(b),dz+.016,.018,.018,'z',14)
      }
    }
    const tapeR=side===1?.612:.917;
    disc(unit,film,0,0,0,tapeR,.214,'z',96);
    disc(unit,rubber,0,0,.104,tapeR*.985,.02,'z',96);
    for(let j=0;j<(side===1?4:10);j++)ring(unit,j%3===0?film:groove,0,0,.119,.411+j*.052,.006,'z',80);
    for(const [rad,depth,pos,m]of [[.356,.067,.184,bronze],[.311,.071,.218,black],[.223,.036,.268,copper],[.168,.088,.311,brass],[.105,.036,.371,black],[.058,.024,.4,nickel]])disc(unit,m,0,0,pos,rad,depth);
    ring(unit,cream,0,0,.257,.279,.009);
    for(let j=0;j<4;j++)screw(unit,.25*Math.cos(tau*j/4),.25*Math.sin(tau*j/4),.259,.027);
    block(unit,groove,0,0,.413,.084,.019,.006).rotation.z=.43;
    disc(unit,black,0,0,-.22,.251,.146);
    ring(unit,nickel,0,0,-.30,.189,.024);
    screw(unit,0,0,-.308,.085)
  }
  const band=group(root);
  // Film exits via guide rollers; a film strip travels into the gate.
  function span(a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const o=block(band,film,(a[0]+b[0])/2,(a[1]+b[1])/2,.746,Math.hypot(dx,dy),.017,.151);
    o.rotation.z=Math.atan2(dy,dx)
  }
  span([-.16,1.004],[-.955,-.143]);
  span([-.973,-.209],[-.973,-1.053]);
  span([-.653,-1.111],[-.514,.081]);
  span([-.405,.125],[.732,1.023]);
  for(const [y,start,end]of [[-.208,pi,pi-.523],[-1.053,pi,2*pi-.23]]){
    for(let i=0;i<12;i++){
      const f=i=>[-.812+.161*Math.cos(start+(end-start)*i/12),y+.161*Math.sin(start+(end-start)*i/12)];
      span(f(i),f(i+1))
    }
  }
  disc(body,black,-.436,.025,.692,.092,.21);
  disc(body,brass,-.436,.025,.807,.091,.036);screw(body,-.436,.025,.837,.041);
  yield;
  yield* consolidate(T,root,[base,body,works,front,assembly,...wheels,optics,band]);
  cache.clear();
  const movement=[[assembly,[0,1.007,0]],[base,[0,-.659,0]],[front,[1.29,-.242,1.36]],[optics,[-.884,0,0]]];
  return {
    views:{
      hero:{yaw:-28,pitch:9,height:5.30,width:5.61,x:-.115,y:.239,spread:0,power:1},
      side:{yaw:0,pitch:0,height:5.08,width:5.30,x:-.05,y:.218,spread:0,power:0},
      front:{yaw:-90,pitch:0,height:5.48,width:2.85,x:.06,y:.295,z:.187,spread:0,power:0},
      back:{yaw:90,pitch:0,height:5.48,width:2.85,x:.06,y:.295,z:.187,spread:0,power:0},
      explode:{yaw:-31,pitch:14,height:7.44,width:7.89,x:.036,y:.45,spread:1,power:0}
    },
    dragBounds:{default:{width:6.46,height:6.12},explode:{width:9.24,height:8.58}},
    entrance:{yaw:-70,pitch:12,height:6.14,power:0},
    runFor:{hero:4.3},
    duration:{side:.78,explode:.81},
    ease:t=>t*t*(3-2*t),
    update(s,t,camera){
      for(const [part,offset]of movement)part.position.set(offset[0]*s.spread,offset[1]*s.spread,offset[2]*s.spread);
      band.visible=s.spread<.03;works.visible=s.spread>.14;
      const fraction=t/4.3,spin=(1-(1-fraction)**2)*4.89;
      wheels[0].rotation.z=.2-spin;wheels[1].rotation.z=1.36-spin*1.5;
      const p=clamp(s.power*(1+.023*Math.sin(t*13)),0,1);
      flash.quaternion.copy(camera.quaternion);flare.quaternion.copy(camera.quaternion);
      flash.material.opacity=p;beam.material.opacity=p;flare.material.opacity=p*.63;
      filament.intensity=p*1.27;
      lightCore.opacity=p;glass.emissiveIntensity=p*1.84;optic.material.opacity=1-p;
      lamp.visible=bulb.visible=p>.001;
      if(lamp.visible&&!beam.material.map){beam.material.map=makeBeam();beam.material.needsUpdate=true}
    }
  };
  function clamp(x,a,b){return Math.max(a,Math.min(x,b))}
}
// The compact Three build does not include BufferGeometryUtils. Merge opaque
// geometry by material *within* each independent rigid body. Keep all holes,
// texture coordinates and original indices, and leave alpha planes independent.
function* consolidate(T,root,owners){
  const moving=new Set(owners);
  root.updateMatrixWorld(true);
  for(const owner of owners){
    const inverse=owner.matrixWorld.clone().invert(),buckets=new Map();
    function visit(node){
      if(node!==owner&&moving.has(node))return;
      if(node.isMesh&&!node.material.transparent){
        const list=buckets.get(node.material)||[];
        list.push(node);buckets.set(node.material,list)
      }
      for(const child of node.children)visit(child)
    }
    visit(owner);
    for(const [material,nodes] of buckets){
      if(nodes.length===1&&nodes[0].parent===owner)continue;
      let count=0,size=0;
      for(const {geometry:g} of nodes){
        count+=g.attributes.position.count;size+=g.index?.count??g.attributes.position.count
      }
      const positions=new Float32Array(count*3),normals=new Float32Array(count*3),uvs=new Float32Array(count*2);
      const indices=new Array(size);
      let cursor=0,start=0;
      for(const mesh of nodes){
        const transform=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
        const m=transform.elements,n=transform.clone().invert().transpose().elements;
        const {attributes:{position,normal,uv},index}=mesh.geometry;
        const p=position.array,v=normal.array;
        for(let i=0,j=start*3;i<p.length;i+=3,j+=3){
          const x=p[i],y=p[i+1],z=p[i+2];
          positions[j]=m[0]*x+m[4]*y+m[8]*z+m[12];
          positions[j+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
          positions[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
          const a=v[i],b=v[i+1],c=v[i+2];
          const dx=n[0]*a+n[4]*b+n[8]*c,dy=n[1]*a+n[5]*b+n[9]*c,dz=n[2]*a+n[6]*b+n[10]*c;
          const scale=1/(Math.sqrt(dx*dx+dy*dy+dz*dz)||1);
          normals[j]=dx*scale;normals[j+1]=dy*scale;normals[j+2]=dz*scale
        }
        if(uv)uvs.set(uv.array,start*2);
        if(index){for(let i=0;i<index.count;i++)indices[cursor++]=index.array[i]+start}
        else{for(let i=0;i<position.count;i++)indices[cursor++]=start+i}
        start+=position.count;
        mesh.removeFromParent()
      }
      const attr=nodes[0].geometry.attributes.position.constructor;
      const merged=new T.BufferGeometry();
      merged.setAttribute('position',new attr(positions,3));
      merged.setAttribute('normal',new attr(normals,3));
      merged.setAttribute('uv',new attr(uvs,2));
      merged.setIndex(indices);merged.computeBoundingSphere();
      const obj=new T.Mesh(merged,material);obj.matrixAutoUpdate=false;owner.add(obj);
      yield
    }
    yield
  }
}

g.QObject.register('projector',opts=>{
  const job=build(opts);
  if(opts.incremental)return job;
  for(;;){const part=job.next();if(part.done)return part.value}
},{reuse:true,worker:installProjector,ease:t=>t*t*(3-2*t)});
})(window);
