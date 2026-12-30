#!/usr/bin/env python3
"""Build one trusted, editable classroom source directory into a local HTML deck."""
import argparse
import base64
import html
import mimetypes
import re
import json
import subprocess
import shutil
import importlib.util
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, quote

ROOT = Path(__file__).resolve().parents[1]
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
MARK = re.compile(r"\{\{asset:([^{}\r\n]+)\}\}")
TYPES = {".jpg",".jpeg",".png",".gif",".webp",".svg",".avif",".mp4",".webm",".mp3",".wav",".ogg",".vtt",".woff",".woff2",".otf",".ttf",".m4a"}
COUNT = ("data-from", "data-only", "data-through")
RESERVED = {"html","body","head","style","script","base","title","link","meta"}

class Audit(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.path, self.ids, self.scenes, self.go, self.warn = [],set(),{},[],[]
        self.top = None
        self.entries = {}
        self.block = None
        self.parts = False
        self.models = {}
        self.refs=[]
        self.projections=[]
        self.art=[]
        self.material_buttons=[]
        self.explore={}
        self.linked=[]
        self.named_steps={}
        self.options={}
        self.sheets={}
        self.has_live=False
        self.uses_guides=False
        self.phase_maps={}
        self.walks={}
        self.track=None
        self.motifs={}
        self.brush_text=[]
        self.brush_nesting=[]
        self.emblems={}
        self.tags={}
    def check(self,condition,message):
        if not condition: raise ValueError("lesson.html 第 %s 行　%s"%(self.getpos()[0],message))
    def positive(self,v,field):
        self.check(v and re.fullmatch('[1-9][0-9]*',v),field+" 要用从 1 开始的整数")
        return int(v)
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag,attrs)
        if tag not in VOID: self.handle_endtag(tag)
    def handle_data(self,data):
        if self.block: self.entries[self.block][-1] += data
        if self.brush_nesting:self.brush_text.append(data)
        if not self.path:self.check(not data.strip(),"顶层文字请放进 section.scene")
    def handle_starttag(self,tag,attrs):
        d={k:v or '' for k,v in attrs}
        self.check(len(d)==len(attrs),"发现重复属性")
        self.check(tag not in RESERVED or (tag in {'title','style'} and 'svg' in self.path),"只放教学片段，样式和脚本请分文件")
        name=d.get("id","")
        if "data-guide" in d or "data-walk" in d or "data-phase" in d or "data-motif" in d:
            self.uses_guides=True
        if "data-walk" in d:
            self.check(d['data-walk'] in ('browse','sequence'), 'data-walk 只能是 sequence 或 browse')
            self.check(not self.path or 'qm-track' in d.get("class","").split(), 'data-walk 用在整页或 .qm-track 上')
        if "data-motif" in d:
            self.check(not self.path and d["data-motif"].strip(),'data-motif 在页上写同一图标的名字')
            self.motifs[name]=d["data-motif"]
        if "data-ambient" in d:
            self.uses_guides=True
            self.check(not self.path and d["data-ambient"] in ("off","orbit"),'data-ambient 放在页上，填 orbit 或 off')
        if 'qm-emblem' in d.get('class','').split() and self.top in self.motifs:
            self.check(tag=='img' and d.get('src') and self.top not in self.emblems,'共用图标的页只放一张 img.qm-emblem')
            self.emblems[self.top]=d['src']
        if "data-phases" in d or "data-phase" in d or "data-task" in d:
            labels=[v.strip() for v in d.get("data-phases","").split("|")]
            self.check(not self.path and all(labels), "任务阶段写在 section 上，用 data-phases 分隔各阶段")
            phase=self.positive(d.get("data-phase"),"data-phase")
            self.check(phase<=len(labels),"data-phase 超出任务阶段数")
            if d.get("data-task"):
                self.check(labels==self.phase_maps.setdefault(d["data-task"],labels),"同一个 data-task 应使用相同的阶段名和次序")
        if 'qm-track' in d.get('class','').split() and self.top:
            mode=self.tags[self.top][1].get('data-walk')
            if mode or 'data-walk' in d:
                self.check(not self.track and self.top not in self.walks,'同一页只提供一条带做步骤')
                self.check(not mode or mode==d.get('data-walk',mode),'页和步骤列的 data-walk 不一致')
                self.track=len(self.path)+1
                self.walks[self.top]=[]
        if self.track:
            if len(self.path)==self.track and tag=='button':
                self.check('data-go' in d,'步骤列表里每行按钮需要 data-go')
                self.walks[self.top].append([d['data-go'],False])
            if len(self.path)==self.track+1 and self.path[-1]=='button' and tag=='b':
                self.walks[self.top][-1][1]=True
        if "data-part" in d:
            self.check(not self.path and d["data-part"].strip(), "data-part 放在顶层教学页，填写章节名称")
            self.parts=True
        if "data-still" in d:
            self.check(tag=="img" and re.fullmatch(r"[a-z][a-z0-9-]*/[a-z][a-z0-9-]*",d["data-still"]),"data-still 填 教具名/视角，用在 img 上")
            key,v=d["data-still"].split("/")
            self.models.setdefault(key,set()).add(v)
        if 'data-art-from' in d:
            self.check(d['data-art-from'] and self.top,"data-art-from 指向同课中的图片 id")
            self.art.append(d["data-art-from"])
        if 'data-explore' in d:
            self.check(self.top and self.top not in self.explore and 'qm-arc' in d.get('class','').split(),"每页用一个 .qm-arc[data-explore]")
            self.explore[self.top]=d['data-explore']
        for k,store in [('data-pick',self.options),('data-choice',self.sheets)]:
            if k in d:
                keys=store.setdefault(self.top,[])
                self.check(self.top and d[k] and d[k] not in keys,k+' 应在页内且不可为空或重复')
                self.check(k!='data-pick' or (tag=='button' and 'data-go' not in d),'data-pick 用独立 button，不联动主线')
                keys.append(d[k])
        if self.top:
            for field in ("data-take","data-focus","data-detail","data-prediction","data-compare"):
                if field not in d:continue
                n=self.positive(d[field] or ('2' if field in ('data-compare','data-prediction') else ''),field)
                self.check(n<=self.scenes[self.top],field+" 超出了本页步数")
                if field in ('data-take','data-focus','data-detail'):
                    parts=self.named_steps.setdefault((self.top,field),[])
                    if field=='data-take':
                        self.check(n not in parts,'每步只对应一个取景')
                    parts.append(n)
            if 'data-focus' in d:self.check('data-pin' in d,'data-focus 应配合 data-pin 使用')
            if 'data-compare-toggle' in d:
                self.check(tag=='button' and d.get('aria-controls') and re.fullmatch(r'[a-zA-Z][\w-]*',d['data-compare-toggle'],re.ASCII),'data-compare-toggle 需要 button、样式类名和 aria-controls')
                self.linked.append((self.top,d['aria-controls']))
            if 'data-angles' in d and 'qm-orbit' in d.get('class','').split():
                seq=d['data-angles'].replace(',',' ').split()
                self.check(seq and all(re.fullmatch(r'-?(?:\d+|\d*\.\d+)',n) for n in seq),'data-angles 需要可用角度，例如 180 90 0')
        if "data-model" in d:
            self.has_live=True
            key=d["data-model"]
            vals=d.get("data-views","hero").split()
            self.check(re.fullmatch(r"[a-z][a-z0-9-]*",key) and vals and all(re.fullmatch(r"[a-z][a-z0-9-]*",x) for x in vals),"请填有效模型名和视角")
            self.check(d.get("aria-label","").strip(),"教具需要 aria-label")
            self.models.setdefault(key,set()).update(vals+["hero"])
        for ref in ("data-read","data-reset-model","data-replay","data-blind","data-glass","data-glide"):
            if ref in d:
                self.check(tag=="button" and d[ref],"操作要用带目标 id 的 button")
                self.refs.append((ref,d[ref],self.top))
        if "data-matrix-from" in d:
            self.check(d.get("data-project") and d.get("data-grains","").strip() and d["data-matrix-from"],"data-matrix-from 需要 data-project、data-grains 和开场图 id")
            self.refs.append(("data-matrix-from",d["data-matrix-from"],self.top))
        if "data-project" in d:
            key=d["data-project"]
            self.check(key and self.top,"data-project 放在页内，须填写图片 id")
            steps=d.get("data-stops","0 .52 .78 1").replace(","," ").split()
            self.check(len(steps)==self.scenes[self.top] and all(re.fullmatch(r"(?:0?(?:\.\d+)|0|1(?:\.0+)?)",w) for w in steps),"data-stops 每步一个 0 到 1 的进度")
            self.check(float(steps[0])==0 and float(steps[-1])==1,"先展示原始场景，终点展示原图")
            for attr,length in [("data-origin",2),("data-mobile-origin",2),("data-landing",4),("data-mobile-landing",4)]:
                if attr in d:
                    vals=d[attr].replace(","," ").split()
                    self.check(len(vals)==length and all(re.fullmatch(r"\d+(?:\.\d+)?",v) and 0<=float(v)<=100 for v in vals),"位置、宽高请填写 0 到 100 的百分数")
                    if length==4:
                        x,y,w,h=map(float,vals)
                        self.check(0<w<=2*min(x,100-x) and 0<h<=2*min(y,100-y),"请保持整幅画面在屏内")
            self.projections.append(key)
        if "data-pin" in d:
            n=d["data-pin"].replace(","," ").split()
            self.check(len(n)==4 and all(re.fullmatch(r"\d+(?:\.\d+)?",x) for x in n),"data-pin 应为左、上、宽、高四个百分数")
            x,y,w,h=map(float,n)
            self.check(w>0 and h>0 and x+w<=100 and y+h<=100,"data-pin 标注区不能超过原图")

        if "data-open-material" in d:
            self.check(self.top and tag=='button' and d['data-open-material'] and not any(k in d for k in ('data-go','data-next','data-back','data-zoom')),"data-open-material 应放在单独的按钮上")
            self.material_buttons.append((self.top,d['data-open-material']))
        if "data-material-text" in d:
            key=d['data-material-text']
            self.check(tag=="span" and key and not self.block,"资料文本请用独立 span 标记")
            self.block=key
            self.entries.setdefault(key,[]).append("")
        elif self.block:
            self.check(False,"资料原句只用纯文字，分行请另加一个同名 span")
        if 'id' in d:
            self.check(name and not name.startswith('q-') and name not in self.ids,"id 缺失、冲突或使用了 q- 保留前缀 "+name)
            self.ids.add(name)
            self.tags[name]=(tag,d,self.top)
        if not self.path:
            self.check(tag=='section' and 'scene' in d.get("class","").split(),"顶层须为 section.scene")
            self.check(re.fullmatch('[a-z][a-z0-9-]*',name),"教学页需要英文小写字母开头的 id，可加数字和连字符")
            self.check(d.get("data-label","").strip(),"需要中性的目录名 data-label")
            self.check(not any(k in d for k in COUNT),"分步属性应放在页内子元素上")
            self.top=name
            self.scenes[name]=self.positive(d.get('data-steps','1'),'data-steps')
            if self.scenes[name]>12:self.warn.append(name+' 步骤较多，请检查底部步进条和课堂停顿')
        else:self.check('scene' not in d.get('class','').split(),"不能嵌套 scene")
        for field in COUNT:
            if field in d:
                self.check(self.positive(d[field],field)<=self.scenes[self.top],field+' 超出了本页步数')
        self.check(not ('data-only' in d and ('data-from' in d or 'data-through' in d)), "data-only 和范围显示不能并用")
        self.check(int(d.get('data-from',1))<=int(d.get('data-through',self.scenes[self.top])),'步骤范围为空')
        if 'data-clock' in d:self.positive(d['data-clock'],'data-clock')
        for k in ('data-go','data-next','data-back','data-zoom'):
            if k in d:self.check(tag=='button',k+' 请用原生 button')
        if 'data-go' in d:self.go.append(d['data-go'])
        if 'data-zoom' in d:self.warn.append(self.top+' 有放大操作，请实点并按 Esc 返回')
        if tag=='img':self.check('alt' in d,"教学图需写 alt，装饰图可用空 alt")
        if tag in ('img','video','audio','source','track','image','iframe','use'):
            for key in ('src','poster','href','xlink:href'):
                if key not in d:continue
                u=d[key].strip()
                if u.startswith(('data:', '#')) or MARK.fullmatch(u):continue
                if urlsplit(u).scheme in ('https','http') or u.startswith('//'):
                    self.warn.append(self.top+' 依赖外部资源，请准备断网退路')
                else:self.warn.append(self.top+' 依赖相对资源，需随成品另带，或改用 {{asset:文件名}}')
        if 'data-brand' in d:self.brush_text.append(d['data-brand'])
        if tag not in VOID:
            self.path.append(tag)
            if 'data-ink' in d or 'qm-brush' in d.get('class','').split():self.brush_nesting.append(len(self.path))
    def handle_endtag(self,tag):
        self.check(self.path and self.path[-1]==tag,'闭合标签不匹配 '+tag)
        if self.brush_nesting and self.brush_nesting[-1]==len(self.path):self.brush_nesting.pop()
        if len(self.path)==self.track:self.track=None
        self.path.pop()
        if tag=="span":self.block=None
    def finish(self):
        self.close()
        if self.path:raise ValueError("未闭合 "+" / ".join(self.path))
        if not self.scenes:raise ValueError("没有教学页")
        for page,n in self.scenes.items():
            if page in self.walks or 'data-walk' in self.tags[page][1]:
                if self.walks.get(page)!=[[page+'/'+str(k+1),True] for k in range(n)]:
                    raise ValueError(page+' 的 .qm-track 每一步应有一个含 b 标题的直接子按钮，data-go 应从 '+page+'/1 按序写全')
        images={}
        for page,key in self.motifs.items():
            if page not in self.emblems:raise ValueError(page+' 共用图标缺 img.qm-emblem 或 icon')
            if self.emblems[page]!=images.setdefault(key,self.emblems[page]):
                raise ValueError('同名 data-motif 需要引用相同的图标 '+key)
        for ref,target,owner in self.refs:
            if target not in self.ids:raise ValueError(ref+" 找不到关联对象 "+target)
            tag,attrs,page=self.tags[target]
            if ref=="data-matrix-from" and (tag!="img" or page!=owner):raise ValueError("data-matrix-from 必须指向本页 img "+target)
            if ref=="data-glide" and "qm-orbit" not in attrs.get("class","").split():
                raise ValueError("data-glide 必须指向 .qm-orbit 轨道 "+target)
            controls={"data-replay":"data-particles","data-reset-model":"data-model"}
            if ref in controls and controls[ref] not in attrs:
                raise ValueError(ref+" 必须指向带 "+controls[ref]+" 的对象 "+target)
            if ref in (*controls,"data-glide","data-blind") and owner!=page:
                raise ValueError(ref+" 需要与操作对象在同一页 "+target)
            if ref=="data-blind" and any(k in attrs for k in COUNT):
                raise ValueError("用父容器控制分步，避免两个开关同时改变 "+target+" 的可见性")
        for page,target in self.linked:
            if target not in self.tags or self.tags[target][2]!=page:
                raise ValueError(page+" 的对照按钮应控制本页元素 "+target)
        for page in self.options:
            if page not in self.explore:raise ValueError(page+" 的 data-pick 需要 .qm-arc[data-explore]")
        for page,default in self.explore.items():
            choices=self.sheets.get(page,[])
            nodes=self.options.get(page,[])
            if len(nodes)<2 or set(nodes)!=set(choices) or (default and default not in nodes):
                raise ValueError(page+" 的 data-pick、data-choice 须成对出现，data-explore 为空或为其中一个选项")
        for target in self.art:
            if target not in self.ids or self.tags[target][0]!='img':raise ValueError("data-art-from 必须指向已有 img "+target)
        for target in self.projections:
            if target not in self.ids or self.tags[target][0]!="img":raise ValueError("data-project 必须指向已有图片 "+target)
        for go in self.go:
            key,sep,t=go.partition('/')
            if key not in self.scenes or (sep and (not re.fullmatch('[1-9][0-9]*',t) or int(t)>self.scenes[key])):
                raise ValueError("找不到页或步骤 "+go)

def lecture_tools(folder, audit, values):
    """Bundle the shared stage separately from subject-specific objects and local code."""
    root=ROOT/'assets'/'lecture'
    read=lambda name:(root/name).read_text(encoding="utf-8")
    parts=[read("stage.js")]
    # Embed OFL display faces in a separate sheet. Keep long font URLs out of the
    # frequently-changing page styles. Use the complete brush font for new glyphs.
    def face(name,filename,lic):
        uri=base64.b64encode((root/"type"/filename).read_bytes()).decode("ascii")
        return ('/* '+read("type/"+lic+"-OFL.txt").replace("*/","* /")+
                ' */\n@font-face{font-family:"'+name+'";font-weight:100 1000;font-display:swap;src:url("data:font/woff2;base64,'+uri+'") format("woff2")}\n')
    type_css=face("Lecture Figures","anton.woff2","anton")
    if any(key in values['SCENES'] for key in ('data-ink','qm-brush','data-brand')):
        core=root/"type"/"core.txt"
        text=''.join(audit.brush_text)
        subset=core.is_file() and set(re.findall('[一-鿿]',text)).issubset(set(core.read_text(encoding="utf-8")))
        type_css+=face("Lecture Brush","core.woff2" if subset else "mashanzheng.woff2","mashanzheng")
    values["SKIN"]=type_css+values["SKIN"]
    defs=folder/"models.json"
    models={}
    if defs.is_file() and audit.models:
        if defs.is_symlink():raise ValueError("请用目录内的模型清单")
        models=json.loads(defs.read_text(encoding="utf-8-sig"))
        if not isinstance(models,dict):raise ValueError("models.json 需要按名称列出每个教具")
    def source(name):
        if not isinstance(name,str) or not name or Path(name).is_absolute():raise ValueError("教具请用项目内相对路径")
        loc=(folder/name).resolve()
        if folder not in loc.parents or not loc.is_file():raise ValueError("找不到项目内教具文件 "+name)
        return loc
    stills={}
    if audit.models:
        if audit.has_live:
            # The same local code is available to an offscreen worker and the staged
            # main thread fallback. A static lesson incurs neither engine nor syntax cost.
            parts.extend(["function loadLectureThree(){\n"+read("../system/three.min.js")+"\nreturn QThree;}",
                          read("object-worker.js"),read("object.js")])
        for k,views in audit.models.items():
            if k in models:
                o=models[k]
                if not isinstance(o,dict) or not isinstance(o.get("stills"),dict):raise ValueError(k+" 需要 script 和 stills")
                code=source(o.get("script"))
                if code.suffix!=".js":raise ValueError("教具脚本须为项目内的 .js")
                if audit.has_live:parts.append(code.read_text(encoding="utf-8-sig"))
                files={v:source(o["stills"].get(v)) for v in sorted(views)}
            elif k=="projector":
                if audit.has_live:parts.append(read("projector.js"))
                files={v:root/("projector-"+v+".webp") for v in sorted(views)}
            else:raise ValueError("新教具须在 models.json 提供模型脚本和各视角静帧 "+k)
            stills[k]={}
            for v,img in files.items():
                if img.suffix.lower() not in (".png",".webp",".jpg",".jpeg") or not img.is_file():
                    raise ValueError("缺少固定视图 "+k+" "+v)
                mime="image/webp" if img.suffix.lower()==".webp" else mimetypes.guess_type(img.name)[0]
                stills[k][v]="data:"+mime+";base64,"+base64.b64encode(img.read_bytes()).decode("ascii")
        parts.append("window.QObjectStills="+json.dumps(stills,separators=(",",":"))+";")
    parts.extend([read("effects.js"),read("interact.js")])
    if re.search(r'\bdata-(?:observe|compare)\b',values["SCENES"]):
        parts.append(read('observation.js'))
        values["SKIN"]=read('observation.css')+"\n"+values["SKIN"]
    parts.append(read("guide.js"))
    stroke = read("stroke.svg")
    guide_css = read("guide.css").replace("__STROKE__",quote(stroke)).replace("__DARK_STROKE__",quote(stroke.replace("#ffc200","#241a0e")))
    if audit.projections:parts.append(read("projection.js"))
    if any(re.search(r"</script\b",p,re.I) for p in parts):raise ValueError("脚本不要包含 HTML 结束标签")
    values["SKIN"]=read("stage.css")+"\n"+read("effects.css")+"\n"+read("identity.css")+"\n"+read("interact.css")+"\n"+guide_css+"\n"+values["SKIN"]
    values["LAB"]="\n;\n".join(parts+[values["LAB"]])
    return '<body class="qm" data-lecture-version="2">'

def compile_deck(folder,title,materials=None,style="auto"):
    folder=folder.resolve()
    def read(name,required=False):
        p=folder/name
        if not p.exists() and not required:return ''
        if p.is_symlink():raise ValueError("请用项目内真实文件 "+name)
        return p.read_text(encoding='utf-8-sig')
    src=read('lesson.html',True)
    if 'data-guide' in src:
        spec=importlib.util.spec_from_file_location('_lesson_stage_guide', ROOT/'scripts'/'guide.py')
        guide=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(guide)
        src=guide.expand(src,folder)
    skin=read('skin.css')
    lab=read('lab.js')
    if re.search(r'</style\b',skin,re.I) or re.search(r'</script\b',lab,re.I):
        raise ValueError('独立文件不要带 HTML style 或 script 结束标签')
    a=Audit();a.feed(src);a.finish()
    used={}
    def asset(match):
        k=match.group(1).strip()
        if not k or Path(k).is_absolute():raise ValueError('资源须为相对路径 '+k)
        p=(folder/k).resolve()
        if folder not in p.parents or not p.is_file() or p.suffix.lower() not in TYPES:
            raise ValueError("资源不存在、越出当前课目录或格式不支持 "+k)
        if p not in used:
            mime=mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
            used[p]='data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode('ascii')
        return used[p]
    values={'TITLE':html.escape(title),'SKIN':MARK.sub(asset,skin),'SCENES':MARK.sub(asset,src),'LAB':lab}
    manifest=folder/"resources.json"
    if (a.entries or a.material_buttons) and not manifest.exists():raise ValueError("课堂资料需要同目录 resources.json")
    if manifest.exists() and materials is not None:
        if manifest.stat().st_size>45000000:raise ValueError("资料过大，请分课。")
        r=json.loads(read("resources.json",True))
        if not isinstance(r,dict) or not isinstance(r.get("items"),list):raise ValueError("resources.json 需要 items 列表。")
        markers=set(a.entries)
        for item in r["items"]:
            if not isinstance(item,dict) or not isinstance(item.get("id"),str):raise ValueError("资料缺少编号")
            key=item["id"]
            if key in a.entries:
                if "body" in item:raise ValueError("不要为同一项同时写正文和 data-material-text "+key)
                item["body"]="\n".join(a.entries[key])
                markers.discard(key)
        if markers:raise ValueError("找不到这些资料编号 "+", ".join(sorted(markers)))
        for page,key in a.material_buttons:
            if not any(row.get("id")==key and (not row.get("pages") or page in row.get("pages",[])) for row in r["items"]):
                raise ValueError("本页未关联该材料 "+page+" / "+key)
        node=shutil.which('node')
        if not node:raise ValueError('带课堂资料的项目需要 Node.js 18 或更高版本。')
        data=dict(title=title,resources=r,slides=[dict(id=key) for key in a.scenes])
        run=subprocess.run([node,str(ROOT/'scripts'/'resources.cjs')],text=True,encoding='utf-8',input=json.dumps(data,ensure_ascii=False),capture_output=True)
        if run.returncode:raise ValueError(run.stderr.strip() or "课堂资料构建失败。")
        out=json.loads(run.stdout)
        values["SKIN"]+=out['SKIN']
        values["LAB"]+=out['LAB']
        materials.append(out["handout"])
    for loc in used:
        if loc.suffix.lower()=='.svg' and re.search(rb'<(?:feTurbulence|feDisplacementMap|feGaussianBlur)\b',loc.read_bytes(),re.I):
            a.warn.append(loc.name+' 含高开销滤镜。若是静态底图，先用 scripts/render_static.cjs 烘焙静帧，保留 SVG 源稿，再按正常动效测试。')
    template=(ROOT/'assets'/'stage.html').read_text(encoding='utf-8')
    if style=="lecture" or (style=="auto" and (a.parts or a.models or a.projections or a.uses_guides)):
        template=template.replace("<body>",lecture_tools(folder,a,values),1)
    elif a.models or a.projections or a.uses_guides:raise ValueError("带做、内置教具与粒子画面须配合 --style lecture")
    output=re.sub(r'@@(TITLE|SKIN|SCENES|LAB)@@',lambda m:values[m.group(1)],template)
    print('%s 页，%s 个主线画面，内嵌 %s 份不同资源。'%(len(a.scenes),sum(a.scenes.values()),len(used)))
    for item in dict.fromkeys(a.warn):print('请核对　'+item)
    return output

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('source',type=Path,help='含 lesson.html，可含 skin.css、lab.js 和本课素材的目录')
    ap.add_argument('output',type=Path,help='新建 .html 文件')
    ap.add_argument('--title',default=None,help='浏览器标题和目录名')
    ap.add_argument('--style',choices=['auto','lecture','plain'],default='auto',help='含章节、教具、投影或带做步骤时自动启用课堂舞台，plain 为基础外壳')
    ap.add_argument('--replace',action='store_true',help='覆盖自己已生成的该份课件')
    a=ap.parse_args()
    try:
        source=a.source.resolve();target=a.output.resolve()
        if a.output.is_symlink() or target.suffix.lower()!='.html' or target==source/'lesson.html' or ROOT in target.parents:
            raise ValueError('请在技能包外另取新 HTML 文件名，不能覆盖源文件或符号链接')
        if target.exists() and not a.replace:raise ValueError('文件已存在。请换文件名或确认仅更新自己的输出后加 --replace')
        materials=[]
        out=compile_deck(source,a.title or source.name,materials,a.style)
        handout=target.with_name(target.stem+'_学生资料.html')
        if materials and (handout.is_symlink() or (handout.exists() and not a.replace)):
            raise ValueError('学生资料输出已存在或为符号链接，请另取新名称。')
        target.parent.mkdir(parents=True,exist_ok=True)
        with target.open('w' if a.replace else 'x',encoding='utf-8') as f:f.write(out)
        print('已构建 '+str(target))
        if materials:
            with handout.open('w' if a.replace else 'x',encoding='utf-8') as f:f.write(materials[0])
            print("已构建 "+str(handout))
    except (OSError,ValueError) as e:ap.error(str(e))

if __name__=='__main__':
    main()
