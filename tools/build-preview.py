"""Build private offline review artifacts; no network, deployment or real records."""
from pathlib import Path
import argparse, zipfile, base64, re
from urllib.parse import quote
parser=argparse.ArgumentParser()
parser.add_argument("output", type=Path)
a=parser.parse_args()
out=a.output.resolve(); out.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
read=lambda name:(root/name).read_text(encoding="utf-8")
# Branch uses original R02 KEY. An unpacked test build should be served on a different
# localhost origin. The single-file review uses its own key as an additional safeguard.
source=read('app.js').replace("const KEY='homeroom-journey:v1'", "const KEY='homeroom-journey:preview:r03-phase3'")
fixture="""function previewExample(){
  const now=Date.now(),date=n=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now+n*86400000));
  return {...structuredClone(DEFAULT),profile:{...DEFAULT.profile,name:'示例班级'},
    events:[{id:'demo-e1',title:'小组交流',date:date(0),time:'',note:'仅供测试的日程。',done:false},{id:'demo-e2',title:'准备阅读分享',date:date(1),time:'第二节',note:'带上一本想介绍的书。',done:false},{id:'demo-e3',title:'确认下周安排',date:date(3),time:'09:00',note:'仅供测试的日程。',done:false}],
    tasks:[{id:'demo-t1',title:'准备分享提纲',done:false},{id:'demo-t2',title:'核对活动材料',done:false},{id:'demo-t3',title:'整理会议笔记',done:false}],
    resources:[{id:'demo-r1',title:'示例网页',url:'https://example.org/',type:'网页',category:'示例',note:'公开示例网址',favorite:true},{id:'demo-r2',title:'开放街图',url:'https://www.openstreetmap.org/',type:'网页',category:'示例',note:'公开地图',favorite:true}]};
}
"""
source=source.replace('let state=structuredClone(DEFAULT),',fixture+'let state=normalize(previewExample()),').replace("savedData=false;","savedData=true;",1)
source=re.sub(r'^import [^\n]+$','',source,flags=re.M)
alljs='\n'.join(re.sub(r'^import [^\n]+$', '', read(f), flags=re.M).replace('export function','function') for f in ['icons.js','home-model.mjs','home-view.js','workspace-model.mjs','workspace-view.js'])+'\n'+source
html=read('index.html'); html=re.sub(r'<link rel="stylesheet"[^>]+>','',html)
html=re.sub(r'<script type="module"[^>]+></script>','',html)
html=html.replace('href="icon.svg"', 'href="data:image/svg+xml;base64,'+base64.b64encode(read('icon.svg').encode()).decode()+'"')
html=html.replace('</head>','<style>'+read('style.css')+'\n'+read('home.css')+'\n'+read('workspace.css')+'</style></head>')
html=html.replace('</body>', '<script>\n(()=>{\n'+alljs+'\n})();\n</script></body>')
(out/'R03-班导师之旅-全站交互测试.html').write_text(html,encoding='utf-8')
guide="""# 班导师之旅 · R03 全站测试版

无需连接正式站点。不要导入真实校内资料。

* 快速试看：在支持执行本地 HTML 脚本的浏览器打开 R03-班导师之旅-全站交互测试.html。显示虚构资料及随打开日期生成的日程；单档使用独立测试储存名称。手机系统「文件」只预览 HTML 时可能不会运行按钮，须在浏览器打开测试站。文件不会读取正式站资料。
* 以原应用空态启动：将压缩档完整解开，在 site/ 运行 python3 -m http.server 8765 --bind 127.0.0.1，再在浏览器打开 http://localhost:8765/。应用使用原有 schema 1 与资料格式；请使用全新测试端口、独立浏览器资料夹或无痕窗口，不要放在正式站同一 origin。此命令只开放给本机。可直接使用单文件在其他支持本地脚本的浏览器测试；不建立公开链接。不要上传备份或测试包到公开网站。
* 试试看：点黄色下一项打开时间及备注；勾选待办再撤销；手机右上加号新增三类项目；资料页交叉筛选分类、类型和收藏并清除筛选；日程页切到待办、完成后撤销；设置中用合成记录演练导出、恢复、取消。
* 复核：node --test tests/*.test.mjs （在 site/ 下执行）。技术比对与独立验收结果另附。不包含任何真实学生、校内链接或本机存档。
"""
(out/'测试说明.md').write_text(guide,encoding='utf-8')
with zipfile.ZipFile(out/'HomeroomJourney-R03-test.zip','w',zipfile.ZIP_DEFLATED) as z:
 for name in ['index.html','style.css','home.css','icons.js','home-model.mjs','home-view.js','app.js','icon.svg','robots.txt','LICENSE-lucide.txt','README.md','workspace-view.js','workspace-model.mjs','workspace.css','tests/workspace.test.mjs','tests/home.test.mjs','tools/build-preview.py']:
  z.write(root/name,'site/'+name)
 for name in ['R03-班导师之旅-全站交互测试.html','测试说明.md']:
  z.write(out/name,name)
