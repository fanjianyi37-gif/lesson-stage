#!/usr/bin/env node
/* Build offline student projections, a teacher-only sheet, or the local visual editor. Node 18+. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const base=fs.realpathSync(path.join(__dirname,'..')),L=path.join(base,'assets','system');
const read=k=>fs.readFileSync(path.join(L,k),'utf8').replace(/^\uFEFF/,'');
const {QSchema:S}=require(path.join(L,'schema.js')), {QProgram:P}=require(path.join(L,'program.js'));
function pack(){
 return {materialJS:read('material-view.js'),materialCSS:read('materials.css'),stage:read('../stage.html'),skin:read('system.css'),frameJS:read('frames.js'),frameCSS:read('frames.css'),play:read('play.js'),space:read('space.js'),three:read('three.min.js'),views:JSON.parse(read('views.json'))}
}
function demo() {
 const t=JSON.parse(read('moon.json')),lib=JSON.parse(read('moon-media.json'));
 for(const s of t.slides)for(const f of S.catalog[s.type].fields)
  if(['image','video'].includes(f.kind)&&s[f.id]?.startsWith('@'))s[f.id]=lib[s[f.id].slice(1)];
 for(const a of t.resources?.items||[])if(a.data?.startsWith('@'))a.data=lib[a.data.slice(1)];
 return S.check(t)
}
function samples(){
 const slides=S.library.map(f=>S.make(f.key,'try-'+f.key)),src=demo();
 for(const k of ['timeline','media']){
  const page=slides.find(x=>x.type===k);
  Object.assign(page,src.slides.find(x=>x.type===k),{id:'try-'+k,label:S.catalog[k].name})
 }
 Object.assign(slides.find(x=>x.type==='steps'),{
  title:'网页写完，怎么检查？',body:'先做一步，找到结果再往下走。说出哪一步可以确定它真的能用。',
  rows:[['找文件','先看下载目录。找到刚保存的文件，确认文件名末尾是 .html。'],['重开核对','关闭预览，从目录双击文件。在网页上找物品、位置和归还要求。'],['交给新同学','让同学只看网页，指出量杯放在哪里、用完怎么放回。卡住就改一句再验。']]
 });
 slides.find(x=>x.type==='branch').review='try-steps';
 return S.check({title:'互动页型试用',version:1,theme:'midnight',slides,
  resources:{items:[{id:'try-source',kind:'recipe',from:'try-recipe',title:'带练原文',purpose:'先试改一句，再对照原文核对其余条件。',pages:['try-recipe']}]}})
}
function makeApp(bundle,p){
 const fields={MATERIALS:read('qr.js')+'\n;'+read('materials.js'),BUNDLE:P.safe(bundle),SAMPLE:P.safe(p),MATH:P.safe(S.check(JSON.parse(read('math.json')))),SCHEMA:read('schema.js'),PROGRAM:read('program.js'),STUDIO_CSS:read('desk.css')+'\n'+read('material-desk.css'),DESK:read('material-desk.js')+'\n;'+read('desk.js')};
 for(const id of ['SCHEMA','PROGRAM','DESK','MATERIALS'])if(/<\/script\b/i.test(fields[id]))throw Error('请检查脚本结束标记');
 return read('desk.html').replace(/@@(BUNDLE|SAMPLE|MATH|SCHEMA|PROGRAM|STUDIO_CSS|DESK|MATERIALS)@@/g,(_,s)=>fields[s])
}
function load(file){
 if(file==='--demo')return demo();
 if(file==='--catalog')return samples();
 if(path.extname(file).toLowerCase()!=='.json'||fs.statSync(file).size>45000000)throw Error('输入应为不超过 45 MB 的工作台工程 JSON');
 return S.check(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')))
}
const help='用法　node studio.cjs [--demo | --catalog | 工程.json] 新输出目录 [--desk]\n'+
 '或　　node studio.cjs --desk 工作台.html\n'+
 '或　　node studio.cjs --types\n'+
 '默认写入 学生投影.html、教师手卡.html、工程.json。有材料时另写学生资料.html。可加 --desk 写入内含该课的备课工作台。不会覆盖现有文件。';
function main(args){
 if(!args.length||args.includes('--help')){console.log(help);return}
 if(args.length===1&&args[0]==='--types'){console.log(JSON.stringify(S.library.map(f=>({type:f.key,name:f.name,summary:f.summary,example:S.make(f.key,'example')})),null,2));return}
 if(args.length!==2&&!(args.length===3&&args[2]==='--desk'&&args[0]!=='--desk'))throw Error(help);
 const [src,out]=args,desk=src==='--desk',dest=path.resolve(out),result=desk?path.dirname(dest):dest;
 if(desk&&path.extname(out).toLowerCase()!=='.html')throw Error('工作台输出要用 .html');
 let parent=result;
 while(!fs.existsSync(parent)&&parent!==path.dirname(parent))parent=path.dirname(parent);
 const real=fs.realpathSync(parent);if(real===base||real.startsWith(base+path.sep))throw Error('请在技能目录之外新建工程');
 const sample=desk?demo():load(src),lib=pack();
 const files=desk?[[path.basename(dest),makeApp(lib,sample)]]:[
  ['学生投影.html',P.project(sample,lib)],['教师手卡.html',P.notes(sample)],['工程.json',JSON.stringify(sample,null,2)]];
 if(!desk&&sample.resources?.items?.length)files.push(['学生资料.html',P.resources(sample,lib)]);
 if(!desk&&args.includes('--desk'))files.push(['备课工作台.html',makeApp(lib,sample)]);
 for(const [n] of files)if(fs.existsSync(path.join(result,n)))throw Error(n+' 已存在，请另选空目录或新文件名。');
 fs.mkdirSync(result,{recursive:true});
 for(const [n,data] of files){const p=path.join(result,n);fs.writeFileSync(p,data,{encoding:'utf8',flag:'wx'});console.log(p)}
 console.log(sample.slides.length+' 页，'+sample.slides.reduce((sum,s)=>sum+S.howMany(s),0)+' 个主线画面。请在浏览器复验自由交互。')
}
if(require.main===module)try{main(process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
module.exports={pack,demo,makeApp,samples,load};
