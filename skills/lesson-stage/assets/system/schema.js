/* Slide types, editable fields and validators. HTTPS links are limited to named materials. */
(function(g){
'use strict';
const RM=typeof module==='object'?require('./materials.js').QMaterials:g.QMaterials;
const text=(id,name,value,kind='text',extra={})=>({id,name,value,kind,...extra});
const rows=(labels,value,min=2,max=5)=>text('rows','',value,'rows',{labels,min,max});
const pic=(id,name)=>text(id,name,'','image',{optional:true});
const select=(id,name,value,options)=>text(id,name,value,'select',{options});
const num=(id,name,value,min,max)=>text(id,name,value,'number',{min,max});
const field=(t,d)=>({title:t,body:d});
const catalog={};
function type(key,group,name,summary,copy,fields=[],tone='night'){
 catalog[key]={key,group,name,summary,fields:[text('title','学生看到的标题',copy.title),text('body','问题或动作',copy.body,'area'),...fields],tone}
}
type('opening','引入','场景开篇','先看画面，提出一个能验证的问题。',field('先猜，再找证据','写下一个判断。你会用什么方法检查？'),[text('feature','题眼，短词或数字，可空','','text',{optional:true}),pic('image','右侧主视觉，可空。优先显示图片')]);
type('orbit','引入','3D 观察台','拖转、切正侧背、拆分部件、用同模型静帧复核。',field('转过去，哪里会被挡住？','先画下你的猜想，再切到背面核对。能指给同桌看吗？'),[
 select('object','观察对象','rover',{rover:'月球车',camera:'取景相机'}),
 select('layout','表现方式','lab',{hero:'开场大景',lab:'观察与拆解'}),
 text('part1','第一处观察','上方的两枚镜头朝向车头。'),text('part2','第二处观察','从正面与侧面都能看到 07。'),text('part3','第三处观察','侧面有三只轮，背面只看到两只。')]);
type('map','引入','分支导图','看整体，再点各分支查看同一件作品的不同要求。',field('一张借物页要回答什么？','每个分支都找出一条可以核实的事实。'),[
 text('root','中心词','借量杯'),rows(['分支','内容'],[['物品','要找的是量杯，不能把它写成烧杯。'],['位置','科学角的蓝柜，第二层。'],['归还','用完擦干，放回蓝柜同一层。']])],'paper');
type('steps','示范','逐步带做','从头走一条操作流程。先示范一步，再让学生完成下一步。',field('把一句愿望变成一个动作','读完当前一步，先动手，再点下一步。'),[
 rows(['动作','操作和可见结果'],[['读原句','“月球车很紧张。” 闭上眼，摄影机能拍到哪个动作？'],['改动词','写成“车轮在坑边停下，车头慢慢转开”。'],['验画面','遮住声音，请同学指出停下和转开的先后。']])]);
type('layers','示范','立体拆层','在功能层与故障现象间来回定位。',field('借用按钮，背后有几层？','试着只看一个现象，先决定去哪一层找线索。'),[
 rows(['层名','层上短字','职责或证据'],[['界面','借用','看得到“借用”两个字吗？先检查按钮是否被挡。'],['交互','点击 → 反馈','按一下，画面有没有变化？再试一次键盘。'],['数据','3 → 2','借走一个，还剩几个？刷新后再核数。']],2,4)]);
type('focus','示范','图片定位','原图放大、焦点圈、网格开关，原位讲解。',field('先找到左上方的细节','报出位置，再开标记核对。'),[
 pic('image','观察图片，未选时显示示意图'),text('alt','中性图注','四个位置的示意图'),
 rows(['短名','横向 %','纵向 %','这一步看什么'],[['第一处','25','25','先认左上角，再看它与右下角的距离。'],['第二处','75','75','回到整张图，找对角位置。']],1,5)],'paper');
type('pair','判断','并排对照','对齐两张图或两句文字，学生先判断，按需显示证据。',field('哪一句更容易拍出来？','先选，再说你是从哪个词判断的。'),[
 text('left','甲','小车在月球上很勇敢。','area'),text('right','乙','小车在坑边停了一下，沿坑边绕过去。','area'),pic('imgA','甲图，可不填'),pic('imgB','乙图，可不填'),text('why','揭晓依据','“停”和“绕”都能在画面里被指出来。换个主角再改一次。','area')],'paper');
type('vote','判断','先选再验证','收一个预测，分别给每种选法反馈，可重试。',field('背面没看见车号，要重画吗？','先选一项，等同桌说完理由再检查。'),[
 rows(['选项','选后核对时才出现'],[['一定要补上','先看背面参考图，这里本来有没有号码？'],['要先比同角度的参考图','对。遮挡会让标记暂时看不见，先核对对应面。'],['不用检查','仍要看天线、灯和车轮。缺少证据不能跳过核对。']],2,4),
 num('correct','最有依据的选项，从 1 开始',2,1,4)]);
type('branch','判断','排错分支','按实际现象选路，得到一项检查和一次复验。',field('打开网页，卡在哪一步？','选你真正看到的现象。做完再回来对照。'),[
 rows(['现象','先做一件事','如何复验'],[['文件找不到','回到导出目录，查看最后修改时间和完整后缀。','关掉预览，从文件夹双击。'],['页面能开，内容不对','与原表逐项对照，只改第一处不符。','重开文件，请同桌按地点找物品。'],['能找到物品','让第一次看的人说出借完放回哪里。','若答不出，补上归还位置再试。']],2,4),text('review','回看哪一页','','page',{optional:true})],'paper');
type('network','实验','连线实验','改变两组数量，切换逐对连接与共享中转。',field('接入一台新设备，会多几条线？','先在纸上画一画。这个简化图只统计连接条数。'),[
 text('left','左组名','电脑'),text('right','右组名','设备'),num('a','左侧初始数量',4,1,7),num('b','右侧初始数量',5,1,7)]);
type('timeline','示范','时间轴分镜','按时长排镜头，定格核对动作和衔接。',field('六秒钟，能看见哪三个动作？','先看顺序，再看每个镜头为什么在这里停。'),[
 rows(['秒数','镜头名','动作、机位和衔接'],[['2','驶近','侧面全景。小车从左向右接近坑边。'],['1','停住','侧面近景。轮胎停止转动，车头仍朝右。'],['3','转向','斜后方全景。沿坑边转向远处。']],2,5),...Array.from({length:5},(_,j)=>pic('shot'+(j+1),'第 '+(j+1)+' 镜插图，可不填'))]);
type('media','实验','本地片段','选本地视频，定格、慢放，抽六帧叠放并比较同一格。',field('在哪一秒需要重拍？','用自己的本地视频。先报时间，再定格找证据。'),[
 rows(['起点秒数','时点名','观察任务'],[['0','开头','确认起始位置。'],['2','中间','看动作是否接得上。'],['4','后段','再从上一处看一遍。']],1,5),pic('poster','视频起始图，可不填'),text('clip','内嵌短片，可改为上课时选择','','video',{optional:true})]);
type('recipe','带练','拼写指令','逐句示范要求，改动一项并导出自己的版本。',field('只换一句，画面哪里会变？','点左边的短名，改写这一句。对照完整指令再保存。'),[
 rows(['部分','可直接改写的内容'],[['主角','白色月球车，橙色条纹，编号 07。'],['场景','灰白色环形山，黑色天空。'],['动作','车轮滚两圈，在坑边停住。'],['机位','右侧固定机位，2 秒。'],['保持','保持三只可见的轮子，车头朝右。']],2,6)],'paper');
type('order','带练','排列步骤','用上下移动排先后，再看第一个需要修正的位置。',field('三张卡，哪一步得先做？','顺序只依据本次任务的前提。移动卡片，再核对。'),[
 rows(['按正确顺序填写','这一步的先决条件'],[['核对原材料','先知道有什么，才能决定画面。'],['画草图','要先有材料，才能摆位置。'],['请同学找物品','让同学使用你已经画出的草图。']],3,5)]);
type('recall','复盘','遮住再说','任选一项，独立回忆后翻开，可全部收起。',field('不看例子，还记得吗？','向同桌说明理由，再翻看提示。'),[
 rows(['线索','翻开后的提示'],[['拍什么','把心情改成一个能拍到的动作。'],['看哪里','先对上机位和参考图，再查细节。'],['怎样验','让没看过的人复述动作顺序。']],2,4)],'paper');
type('practice','带练','限时实作','给材料、交付标准和受阻时的提示，计时只管节奏。',field('给同桌写一个镜头','把“他很着急”改成一行能直接画下来的画面。'),[
 text('done','做到哪停','同桌不看原句，能画出动作和方向。','area'),text('hint','按需打开的提示','写清手上拿什么、脚往哪走。'),num('seconds','秒数',90,5,3600)],'action');
type('write','带练','独立交付','收起例子，用空白栏填写、导出，再由同伴核对。',field('换一个主角，自己做一次','给一台送餐车安排一次送达。换同桌复述结束动作。'),[
 rows(['栏名','填写前的提示'],[['开头','写清起点和朝向。'],['变化','写出镜头下看得见的动作。'],['检查','写一处朋友能核实的细节。']],1,4)],'paper');
const themes={midnight:'深蓝与琥珀',moss:'松绿与米白',berry:'靛紫与珊瑚'};
const library=Object.values(catalog),titleOf=s=>catalog[s.type].name;
const baseKeys=['type','id','label','tone','cue','proof','rescue','time'];
const keys=s=>[...baseKeys,...catalog[s.type].fields.map(f=>f.id)];
const allTone={night:'深色',paper:'纸白',action:'练习'};
function make(type,id){
 const c=catalog[type],s={id,type,label:c.name,tone:c.tone,cue:'',proof:'',rescue:'',time:''};
 for(const f of c.fields)s[f.id]=JSON.parse(JSON.stringify(f.value));return s
}
function check(p,draft=false) {
 const ok=(t,msg)=>{if(!t)throw new Error(msg)},has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const str=(s,max,tag,empty=false)=>ok(typeof s==='string'&&s.length<=(draft?Math.max(max,2400):max)&&(draft||empty||s.trim())&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s),tag+' 请填'+(empty?'':'非空')+'文字，最多 '+max+' 个字符');
 ok(obj(p)&&p.version===1&&Array.isArray(p.slides),'需要本工作台的工程 JSON，version 应为 1');
 ok(p.slides.length&&p.slides.length<=250,'工程请保留 1 至 250 页');
 ok(typeof p.theme==='string'&&has(themes,p.theme),'请从工作台选择一个配色');
 str(p.title,72,'课名');ok(Object.keys(p).every(k=>['title','version','slides','theme','resources'].includes(k)),'工程包含未定义的顶层字段');
 const ids=new Set();let bytes=0;
 p.slides.forEach((s,j)=>{
  const r='第 '+(j+1)+' 页　';ok(obj(s)&&typeof s.type==='string'&&has(catalog,s.type),r+'页型不存在');
  ok(typeof s.id==='string'&&/^[a-z][a-z0-9-]{0,60}$/.test(s.id)&&!s.id.startsWith('q-')&&!ids.has(s.id),r+'页 ID 无效或重复');ids.add(s.id);
  ok(typeof s.tone==='string'&&has(allTone,s.tone),r+'底色不存在');
  const extras=Object.keys(s).filter(k=>!keys(s).includes(k));ok(!extras.length,r+'未知字段 '+extras.join('/'));
  str(s.label,26,r+'目录短名');
  for(const k of ['cue','proof','rescue','time'])if(s[k]!==undefined)str(s[k],k==='time'?32:500,r+'教师备注',true);
  for(const f of catalog[s.type].fields){
   let v=s[f.id],what=r+f.name;
   if(f.optional&&(v===undefined||v===''))continue;
   if(f.kind==='number'){
    const max=f.id==='correct'?s.rows.length:f.max;
    if(draft)ok(v===''||Number.isFinite(v),what+' 需要数字或暂时留空');
    else ok(Number.isInteger(v)&&v>=f.min&&v<=max,what+' 请填 '+f.min+' 到 '+max+' 的整数')
   }
   else if(f.kind==='select')ok(typeof v==='string'&&has(f.options,v),what+' 选项无效');
   else if(f.kind==='rows'){
    ok(Array.isArray(v)&&v.length>=f.min&&v.length<=f.max,r+'请填 '+f.min+' 至 '+f.max+' 行');
    for(const [i,a] of v.entries()){ok(Array.isArray(a)&&a.length===f.labels.length,r+'每行需 '+f.labels.length+' 个值');
     a.forEach((x,k)=>str(x,k===0?42:240,r+'第 '+(i+1)+' 项的'+f.labels[k]))}
   }else if(f.kind==='page')ok(typeof v==='string'&&p.slides.some(q=>q?.id===v&&q?.id!==s.id),r+'请重新选择回看目标');
   else if(f.kind==='video'){
    ok(typeof v==='string'&&v.length<=13500000&&/^data:video\/(?:mp4|webm);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)&&v.split(',')[1].length%4===0,what+' 请用 10 MB 以内的 MP4 或 WebM');bytes+=v.length
   }else if(f.kind==='image'){
    ok(typeof v==='string'&&v.length<=5200000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)&&v.split(',')[1].length%4===0,what+' 请选择本地 PNG、JPG 或 WebP。单图编码上限 5.2 MB');bytes+=v.length
   }else str(v,f.kind==='area'?360:120,what)
  }
  if(draft)return;
  if(s.rows)for(const [j,row] of s.rows.entries())
    ok(row.every(x=>!/^(待填写|新项\s+\d+)$/.test(x.trim())),r+'第 '+(j+1)+' 项还有示例占位文字，请换成本课内容');
  if(['vote','order'].includes(s.type))ok(new Set(s.rows.map(a=>a[0].normalize('NFKC').replace(/[\u200b\ufeff]/gu,'').trim().replace(/\s+/gu,' ').replace(/(\d) (?=[\p{Script=Han}％%])/gu,'$1'))).size===s.rows.length,r+'请把选项写得彼此可辨');
  if(s.type==='focus')for(const a of s.rows)for(const n of a.slice(1,3))ok(/^\d{1,3}(\.\d+)?$/.test(n)&&+n<=100,r+'标记位置填 0 到 100 之间的数字');
  if(['media','timeline'].includes(s.type))s.rows.forEach(([a],i)=>{
    const video=s.type==='media';
    ok(/^\d{1,5}(\.\d{1,2})?$/.test(a)&&+a<86400&&(video?+a>=0:+a>=.1),r+'请检查秒数，分镜时长至少 0.1 秒，时点可以从零起');
    if(video&&i)ok(+a>+s.rows[i-1][0],r+'视频时点请从早到晚排，不能重复')
  })
 });if(p.resources!==undefined)bytes+=RM.check(p,draft);ok(bytes<=36000000,'内嵌资源总量偏大，请先压缩或分课');return p
}
const howMany=s=>['steps','map','layers','timeline','focus'].includes(s.type)?s.rows.length+(s.type==='focus'||s.type==='map'||s.type==='layers'?1:0):1;
g.QSchema={catalog,allTone,themes,library,titleOf,make,check,howMany}
})(typeof module==='object'?module.exports:window);
