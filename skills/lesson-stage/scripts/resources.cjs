#!/usr/bin/env node
/* Add the same validated classroom resource module to an authored stage. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'..','assets','system'),M=require(path.join(dir,'materials.js')).QMaterials;
try{
 const p=JSON.parse(fs.readFileSync(0,'utf8'));
 if(!p.slides?.length||p.resources?.items?.some(a=>a.kind==='recipe'))throw Error('自定义页请在资料中直接提供长提示词。');
 const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
 const lib={materialJS:read('material-view.js'),materialCSS:read('materials.css')};
 const parts=M.enrich(p,lib,{SKIN:'',LAB:''});
 process.stdout.write(JSON.stringify({...parts,handout:M.standalone(p,lib)}));
}catch(err){console.error(err.message);process.exitCode=1}
