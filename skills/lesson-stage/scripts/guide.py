"""Expand trusted, local step descriptions to ordinary, editable lesson markup."""
import html
import json
import math
import re
from decimal import Decimal
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

IMAGE = {'.png', '.jpg', '.jpeg', '.webp', '.avif', '.svg', '.gif'}
MEDIA = {'.webm', '.mp4'}
KEY = re.compile(r'[\w-]+')
escape = html.escape


def require(ok, message):
    if not ok:
        raise ValueError(message)


def text(value, key):
    require(isinstance(value, str) and value.strip() and '\x00' not in value, key+' 必须是非空文字')
    # Asset references belong to file/image fields, never the student's prose.
    require('{{asset:' not in value, key+' 请用纯文字')
    return escape(value.strip())


def allowed(item, fields, name):
    require(isinstance(item, dict), name+' 请用对象')
    extra = set(item) - set(fields.split())
    require(not extra, name+' 有未识别字段 '+', '.join(sorted(extra)))


def path_in(folder, name, kinds):
    require(isinstance(name, str) and name == name.strip() and name and
            not any(c in name for c in '"<>{}\r\n') and not Path(name).is_absolute(),
            '请用本课内的相对文件名')
    src = (folder/name).resolve()
    require(src.suffix.lower() in kinds and folder in src.parents and src.is_file(),
            '本课中找不到这种类型的文件 '+name)
    return src


def unique(pairs):
    item = {}
    for key, value in pairs:
        require(key not in item, '重复字段 '+key)
        item[key] = value
    return item


def render(folder, name, scene, attrs):
    source = path_in(folder, name, {'.json'})
    require(source.stat().st_size < 8000000, '步骤说明过大，图片请单独引用')
    cfg = json.loads(source.read_text(encoding='utf-8-sig'), object_pairs_hook=unique)
    allowed(cfg, 'title icon iconFit kicker mode frames steps outcome zoom', '带做页')
    mode = cfg.get('mode', 'sequence')
    require(mode in ('sequence', 'browse'), 'mode 选 sequence 或 browse')
    zoom = cfg.get('zoom', 'marked')
    require(zoom in ('marked', 'clean'), 'zoom 选 marked 或 clean')
    frames, steps = cfg.get('frames'), cfg.get('steps')
    require(isinstance(frames, dict) and frames, 'frames 需要列出界面图')
    require(isinstance(steps, list) and steps, 'steps 至少要有一步')
    def asset(path, kinds=IMAGE):
        path_in(folder, path, kinds)
        return '{{asset:'+path+'}}'

    def rectangle(r, prefix):
        require(isinstance(r, list) and len(r) == 4 and all(
            type(x) in (int, float) and 0 <= x <= 100 and math.isfinite(x) for x in r
        ), prefix+' 需左、上、宽、高四个百分数')
        x, y, w, h = r
        require(w > 0 and h > 0 and x+w <= 100 and y+h <= 100, prefix+' 超出界面图或为空')
        return ' '.join(format(Decimal(str(x)), 'f') for x in r)

    def pin(p, n):
        prefix = f'第 {n} 步的标注'
        allowed(p, 'rect label side', prefix)
        rect = rectangle(p.get('rect'),prefix)
        side = p.get('side', 'auto')
        require(side in ('auto','top','bottom','left','right'), prefix+' 的 side 不可用')
        label = ''
        if p.get('label'):
            label = '<span class="qm-tag">'+text(p['label'], prefix+'短签')+'</span>'
        return f'<span data-pin="{rect}" data-focus="{n}" data-side="{side}">{label}</span>'

    title = text(cfg.get('title'), 'title')
    header = ''
    if cfg.get('kicker'):
        header += '<div class="qm-prelude">'+text(cfg['kicker'],'kicker')+'</div>'
    header += '<div class="qm-guide-heading">'
    if cfg.get('icon'):
        fit=cfg.get('iconFit','tile')
        require(fit in ('tile','full'), 'iconFit 选 tile 或 full')
        header += f'<img class="qm-emblem" data-icon-fit="{fit}" alt="" src="{asset(cfg["icon"])}"/>'
    else:
        require('iconFit' not in cfg, 'iconFit 请配合 icon 使用')
    header += '<h2>'+title+'</h2></div>'
    marks, rows, hints = {}, [], []
    for n, step in enumerate(steps, 1):
        key = f'第 {n} 步'
        allowed(step, 'label text shot pins note wide link', key)
        shot = step.get('shot')
        require(isinstance(shot, str) and KEY.fullmatch(shot) and shot in frames, key+' 找不到 shot 对应的界面图')
        label, body = text(step.get('label'), key+' label'), text(step.get('text'), key+' text')
        pins = step.get('pins', [])
        require(isinstance(pins, list), key+' 的 pins 应为数组')
        require(isinstance(step.get('wide',False), bool), key+' 的 wide 请用 true 或 false')
        wide = ' data-expand' if step.get('wide') else ''
        if wide:
            require(mode=='sequence' and not step.get('note'), key+' 全图展示仅供顺讲，请把提醒写在 text 里')
        marks.setdefault(shot, []).extend(pin(p, n) for p in pins)
        if step.get('note'):
            hints.append(f'<p data-only="{n}" data-caution data-ink>'+text(step['note'],key+' note')+'</p>')
        extra_link=''
        if 'link' in step:
            link=step['link']
            require(not wide,key+' 全图时不另挂链接')
            allowed(link,'label href resource go', key+' link')
            phrase=text(link.get('label'),key+' link.label')
            dest=[field for field in ('href','resource','go') if field in link]
            require(len(dest)==1,key+' link 选 href、resource 或 go 一种')
            field=dest[0]
            value=text(link[field],key+' link.'+field)
            if field=='href':
                uri=urlsplit(link[field])
                require(uri.scheme=='https' and uri.hostname and uri.username is None and
                        not any(v.isspace() for v in link[field]),key+' 外链请用完整 HTTPS 地址')
                el=f'<a href="{value}" target="_blank" rel="noopener noreferrer">{phrase}　↗</a>'
            else:
                attr='data-open-material' if field=='resource' else 'data-go'
                el=f'<button type="button" {attr}="{value}">{phrase}　↗</button>'
            extra_link=f'<div data-only="{n}" class="qm-step-link">{el}</div>'
        rows.append(f'<button type="button" data-go="{scene}/{n}" data-shot="{shot}"{wide}><b><i>{label}</i></b><small>{body}</small></button>'+extra_link)
    require(set(frames)==set(marks), '未使用的界面图 '+', '.join(sorted(set(frames)-set(marks))))
    assets = []
    for shot, frame in frames.items():
        allowed(frame, 'file alt frame poster caption avoid', shot)
        caption = text(frame.get('alt'), shot+' alt')
        kind = frame.get('frame','corners')
        require(kind in ('none','plain','corners'), shot+' 的 frame 选 corners、plain 或 none')
        path = frame.get('file')
        require(isinstance(path, str), shot+' 缺 file')
        if Path(path).suffix.lower() in MEDIA:
            require(not marks[shot], shot+' 视频不要叠静态框，请另取一帧带做')
            poster = ' poster="'+asset(frame['poster'])+'"' if frame.get('poster') else ''
            content = (f'<video controls playsinline preload="metadata" aria-label="{caption}"'
                       f'{poster} src="{asset(path,MEDIA)}"></video>')
        else:
            require('poster' not in frame, shot+' 只有视频可配 poster')
            content = (f'<button type="button" class="qm-surface" data-zoom="{zoom}" aria-label="放大{caption}">'
                       f'<img decoding="async" src="{asset(path)}" alt="{caption}"/>'
                       + ''.join(marks[shot])+'</button>')
        credit=' data-credit="'+text(frame['caption'],shot+' caption')+'"' if frame.get('caption') else ''
        avoid=frame.get('avoid',[])
        require(isinstance(avoid,list),shot+' avoid 请填矩形数组')
        zones=';'.join(rectangle(r,shot+' 避让区') for r in avoid)
        zones=f' data-avoid="{zones}"' if zones else ''
        assets.append(f'<div class="qm-target" data-frame="{kind}" data-shot="{shot}"{credit}{zones} hidden>{content}</div>')
    tail = ''
    if mode=='browse' and len(steps)>1:
        tail += '<p class="qm-choice-tip">点步骤看配图　·　← → 逐步演示</p>'
    if cfg.get('outcome'):
        require(not steps[-1].get('wide'), '最后一步有过关标准时须留出步骤栏')
        tail += ('<div class="qm-pass" hidden><strong>过关标准</strong><span>'+
                 text(cfg['outcome'],'outcome')+'</span></div>')
    page = header+f'''
<div class="qm-body qm-guide">
  <div class="qm-instructions">
    <div class="qm-track" data-walk="{mode}">{''.join(rows)}</div>{tail}
  </div>
  <div class="qm-evidence" data-hold>
    <div class="qm-screen">{''.join(assets)}</div><div class="qm-credit" hidden></div>
    {''.join(hints)}
  </div>
</div>'''
    props = {'data-steps':str(len(steps)), 'data-walk':mode}
    if 'data-edition' not in attrs:
        props['data-edition']='workshop'
    require('data-steps' not in attrs or attrs['data-steps']==str(len(steps)), 'data-steps 与实际步骤数不同')
    require('data-walk' not in attrs or attrs['data-walk']==mode, 'data-walk 与 mode 不一致')
    return ''.join(f' {key}="{v}"' for key, v in props.items() if key not in attrs), page


class Includes(HTMLParser):
    """Only replace an empty section, never a matching string in a comment, SVG or example."""
    def __init__(self, src, folder):
        super().__init__(convert_charrefs=False)
        self.src, self.folder = src, folder
        self.starts = [0] + [m.end() for m in re.finditer('\n', src)]
        self.current, self.changes = None, []

    def source_index(self):
        row, col = self.getpos()
        return self.starts[row-1]+col

    def handle_starttag(self, tag, attrs):
        params = dict(attrs)
        if 'data-guide' not in params:
            return
        require(tag=='section' and not self.current, 'data-guide 只用于独立空白 section.scene')
        scene = params.get('id') or ''
        require(re.fullmatch('[a-z][a-z0-9-]*', scene), '带做页请填小写英文开头的 id')
        raw = self.get_starttag_text()
        require(not raw.endswith('/>'), '带做页要写 </section>')
        self.current = (self.source_index()+len(raw)-1, scene, params)

    def handle_endtag(self, tag):
        if tag!='section' or not self.current:
            return
        start, scene, params = self.current
        require(not self.src[start+1:self.source_index()].strip(), 'data-guide 页的内容请写入指定的 JSON，section 内留空')
        key = params['data-guide'] or ''
        try:
            extra, value = render(self.folder, key, scene, params)
        except ValueError as e:
            raise ValueError(scene+' '+key+'　'+str(e)) from e
        self.changes.append((start,self.source_index(),extra+'>'+value))
        self.current = None


def expand(src, folder):
    folder=Path(folder).resolve()
    if 'data-guide' not in src:
        return src
    parser=Includes(src,folder)
    parser.feed(src)
    parser.close()
    require(not parser.current, '带做页缺 </section>')
    for start,end,body in reversed(parser.changes):
        src = src[:start]+body+src[end:]
    return src

