import {workspaceViews} from './workspace-view.js';
import {pickResources,agendaGroups,slicePage} from './workspace-model.mjs';
import { glyph } from './icons.js?v=R02';
import {journalView} from './home-model.mjs';
import {journalHTML} from './home-view.js';
const compactJournal=matchMedia('(max-width: 700px)');
const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const KEY='homeroom-journey:v1';
const DEFAULT={schema:1,profile:{year:'',name:'我的班级',code:'',teacher:'',room:'',sourceDate:''},categories:['班导师手册与规章','班级卫生与值日','集会与活动','班级布置与表格','班导师专用','日常办理','导航'],resources:[],events:[],tasks:[]};
const PAGES={home:'总览',library:'资料导航',tasks:'日程与待办',settings:'管理设置'};
const TYPES=['PDF','表格','表单','网页','其他'];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
const safeUrl=x=>{if(typeof x!=='string'||x.length>2048)return null;try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
const txt=(x,n=500)=>typeof x==='string'?x.trim().slice(0,n):'';
const localDate=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const formatDate=d=>{const [y,m,day]=d.split('-');return y&&m&&day?Number(m)+'月'+Number(day)+'日':'—'};
const dateOK=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
function normalize(raw){if(!raw||raw.schema!==1||!Array.isArray(raw.resources)||!Array.isArray(raw.categories)||!Array.isArray(raw.events)||!Array.isArray(raw.tasks))throw Error('此文件不是有效的工作台备份。');if(raw.resources.length>5000||raw.events.length>2000||raw.tasks.length>2000)throw Error('资料数量超出限制。');
 const ids=new Set();const id=v=>{let k=txt(v,100);if(!k||ids.has(k))k=uid();ids.add(k);return k};let cats=[...new Set(raw.categories.map(c=>txt(c,60)).filter(Boolean))];let profile={};for(const k of Object.keys(DEFAULT.profile))profile[k]=txt(raw.profile?.[k]??DEFAULT.profile[k],100);
 let resources=raw.resources.map(r=>{if(!r||!txt(r.title)||!safeUrl(r.url))throw Error('备份含无效标题或非 HTTPS 链接。');const category=txt(r.category,60)||'未分类';if(!cats.includes(category))cats.push(category);return{id:id(r.id),title:txt(r.title,150),category,url:safeUrl(r.url),type:TYPES.includes(r.type)?r.type:'其他',note:txt(r.note,1500),favorite:r.favorite===true}});
 let events=raw.events.map(e=>{if(!e||!txt(e.title)||!dateOK(e.date))throw Error('备份含无效日程。');return{id:id(e.id),title:txt(e.title,150),date:e.date,time:txt(e.time,50),note:txt(e.note,500),done:e.done===true}});
 let tasks=raw.tasks.map(t=>{if(!t||!txt(t.title))throw Error('备份含无效待办事项。');return{id:id(t.id),title:txt(t.title,150),done:t.done===true}});
 return {schema:1,profile,categories:cats,resources,events,tasks}
}
let state=structuredClone(DEFAULT),storageError='',savedData=false;
try{const raw=localStorage.getItem(KEY);if(raw){state=normalize(JSON.parse(raw));savedData=true}}catch{storageError='浏览器资料无法读取。请先尝试从备份恢复。'}
let page='home',category='all',search='',type='all',editCallback=null,toastTimer=0;
let favorite=false, planner='events';
const limits={resources:40,events:30,tasks:30,earlier:30,doneevents:30,donetasks:30,categories:25};
const expanded=new Set();
const workspace=workspaceViews({esc,glyph,action,resourceCard,taskRow,formatDate,slicePage,agendaGroups});
const content=$('#content');
function save(next=state){try{const normalized=normalize(next);localStorage.setItem(KEY,JSON.stringify(normalized));state=normalized;savedData=true;storageError='';return true}catch(e){storageError='资料未保存：'+(e?.message||'浏览器储存不可用');toast(storageError);renderMeta();return false}}
function change(fn,message){const next=structuredClone(state);fn(next);if(save(next)){render();if(message)toast(message);return true}return false}
function toast(message,undo=null){
 const node=$('#toast');node.replaceChildren(document.createTextNode(message));
 if(undo){const b=document.createElement('button');b.type='button';b.id='undo-task';b.textContent='撤销';b.addEventListener('click',()=>{undo();});node.append(b)}
 node.hidden=false;clearTimeout(toastTimer);
 const hide=()=>{if(!node.matches(':focus-within'))node.hidden=true};
 node.onfocusin=()=>clearTimeout(toastTimer);
 node.onfocusout=()=>{clearTimeout(toastTimer);toastTimer=setTimeout(hide,1800)};
 toastTimer=setTimeout(hide,undo?8500:4000);
}
function toggleTask(id,checked,checkbox){
 const original=state.tasks.find(t=>t.id===id);if(!original)return;const previous=original.done;
 const activeBefore=document.activeElement===checkbox;
 const pendingIndex=state.tasks.filter(t=>!t.done).findIndex(t=>t.id===id);
 if(!change(s=>{s.tasks.find(t=>t.id===id).done=checked})){if(checkbox)checkbox.checked=previous;return}
 toast(checked?'待办已完成':'待办已恢复',()=>{const current=state.tasks.find(t=>t.id===id);if(!current||current.done!==checked){toast('待办状态已改变');return}change(s=>{s.tasks.find(t=>t.id===id).done=previous},'已撤销')});
 if(activeBefore){
  const visible=q=>$$(q).filter(el=>!el.closest('details:not([open])')&&el.getClientRects().length);
  const targets=visible('input[data-task]');
  const target=targets.find(el=>el.dataset.task===id)||targets[Math.max(0,Math.min(pendingIndex,targets.length-1))]||(page==='home'?$('.j-tasks button'):$('[data-action="view-planner"][aria-pressed="true"]'));
  target?.focus({preventScroll:true})
 }
}
function nav(p,reset=true){if(!PAGES[p])p='home';if(p==='library'&&reset){category='all';favorite=false;search='';type='all';limits.resources=40}if(location.hash!=='#'+p){location.hash=p}else{page=p;render();window.scrollTo(0,0)}}
function navigateCategory(c){favorite=c==='favorites';category=favorite?'all':c;search='';type='all';limits.resources=40;nav('library',false)}
function renderMeta(){const isHome=page==='home';document.body.classList.toggle('home-view',isHome);closeQuickMenu();document.body.dataset.page=page;
 const addLabel=page==='tasks'?(planner==='events'?'新增日程':'新增待办'):'新增资料';
 $('#global-add').hidden=page==='settings';$('#global-add').setAttribute('aria-label',isHome?'新增项目':addLabel);$('#global-add span').textContent=isHome?'新增':addLabel;document.title='班导师之旅'+(state.profile.name?' · '+state.profile.name:'');$('#sidebar-class').textContent=[state.profile.year,state.profile.name].filter(Boolean).join(' ')||'我的班级';$('#sidebar-room').textContent=[state.profile.code,state.profile.room].filter(Boolean).join(' · ');const hview=isHome?journalView(state.events):null;$('#page-name').textContent=isHome?formatDate(hview.today)+' '+hview.weekday:PAGES[page];$('#global-search').hidden=page==='library';$('#today').textContent=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Kuala_Lumpur',month:'long',day:'numeric',weekday:'short'}).format(new Date());if(isHome)$('#today').textContent=hview.year;$('#storage-status').textContent=storageError?'资料储存异常':savedData?'资料已保存在此浏览器':'尚未导入资料';$('#footer-source').textContent=state.profile.sourceDate?'资料快照 '+state.profile.sourceDate+' · 以学校最新更新为准':'资料仅保存在此浏览器';$$('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})}
function sortedEvents(){return [...state.events].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time))}
function icon(r){return '<span class="type-icon">'+glyph(({PDF:'FileText',表格:'FileSpreadsheet',表单:'ClipboardList',网页:'Globe'})[r.type]||'Link')+'</span>'}
function link(r,cls,text){return '<a class="'+cls+'" href="'+esc(safeUrl(r.url)||'#')+'" target="_blank" rel="noopener noreferrer">'+text+'</a>'}
function empty(title,desc,button=''){return '<div class="empty"><b>'+esc(title)+'</b><p>'+esc(desc)+'</p>'+button+'</div>'}
const ACTION_ICONS={'go-library':'ArrowRight','go-favorites':'ArrowRight','go-tasks':'ArrowRight','add-resource':'Plus','edit-resource':'Pencil','delete-resource':'Trash2','edit-profile':'Pencil','add-task':'Plus','edit-task':'Pencil','delete-task':'Trash2','add-event':'Plus','edit-event':'Pencil','delete-event':'Trash2','add-category':'Plus','edit-category':'Pencil','delete-category':'Trash2','export':'Download','import':'Upload','clear-search':'RotateCcw'};
function action(name,label,cls='secondary',id=''){
 const clean=label.replace(/^[＋+]\s*/,'').replace(/\s*[→↗]$/,'');
 const n=name==='toggle-event'?(clean==='恢复'?'RotateCcw':'Check'):ACTION_ICONS[name];
 return '<button class="'+cls+'" data-action="'+name+'"'+(id?' data-id="'+esc(id)+'"':'')+'>'+ (n&&cls!=='link-button'?glyph(n):'')+'<span>'+esc(clean)+'</span>'+(n&&cls==='link-button'?glyph(n):'')+'</button>'
}
function quick(r){return link(r,'quick-link',icon(r)+'<div><b>'+esc(r.title)+'</b><small>'+esc(r.category)+' · '+esc(r.type)+'</small></div><span class="arrow">'+glyph('ExternalLink')+'</span>')}
function taskRow(t,manage=false){return '<div class="task-row '+(t.done?'done':'')+'"><label class="task-check"><input type="checkbox" data-task="'+esc(t.id)+'" '+(t.done?'checked':'')+'><span class="checkmark">'+glyph('Check')+'</span><span class="task-title">'+esc(t.title)+'</span></label>'+(manage?'<div class="row-actions">'+action('edit-task','编辑','mini',t.id)+action('delete-task','删除','mini',t.id)+'</div>':'')+'</div>'}
function eventRow(e,manage=false){const [,m,d]=e.date.split('-');return '<div class="event-row '+(e.done?'completed':'')+'"><div class="event-date"><small>'+Number(m)+'月</small><strong>'+Number(d)+'</strong></div><div class="event-body"><b>'+esc(e.title)+'</b><p>'+esc([e.time,e.note].filter(Boolean).join(' · '))+'</p></div>'+(manage?'<div class="row-actions">'+action('toggle-event',e.done?'恢复':'完成','mini',e.id)+action('edit-event','编辑','mini',e.id)+action('delete-event','删除','mini',e.id)+'</div>':'')+'</div>'}
function remainingDays(date,today=localDate()){return Math.max(0,Math.round((Date.parse(date+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000))}
function home(){return journalHTML({state,view:journalView(state.events),compact:compactJournal.matches,savedData,esc,glyph,formatDate,action,taskRow,link})}
function resourceCard(r){
 const favorite=r.favorite?'取消收藏':'收藏';
 return '<article class="resource">'+link(r,'resource-open',icon(r)+'<div class="resource-copy"><b>'+esc(r.title)+'</b><small>'+esc([r.category,r.type,r.note].filter(Boolean).join(' · '))+'</small></div><span class="external">'+glyph('ExternalLink')+'</span>')+
 '<div class="resource-actions"><button class="star '+(r.favorite?'selected':'')+'" data-action="favorite" data-id="'+esc(r.id)+'" aria-label="'+favorite+' '+esc(r.title)+'" title="'+favorite+'" aria-pressed="'+r.favorite+'">'+glyph('Star')+'</button>'+
 '<details class="resource-menu"><summary class="more-button" aria-label="更多操作：'+esc(r.title)+'" title="更多操作">'+glyph('Ellipsis')+'</summary><div class="menu-panel">'+action('edit-resource','编辑','menu-item',r.id)+action('delete-resource','删除','menu-item menu-delete',r.id)+'</div></details></div></article>'
}
function visibleResources(){return pickResources(state.resources,{category,type,favorite,search})}
function renderResults(){const result=visibleResources(), filtered=!!(search||favorite||category!=='all'||type!=='all');$('#result-count').textContent=result.length+' 项资料';$('#w-reset').hidden=!filtered;$('#results').innerHTML=workspace.results(result,filtered,limits.resources,state.resources.length)}
function library(){return workspace.library({search,category,type,favorite,categories:state.categories,types:TYPES})}
function tasks(){return workspace.schedule({tab:planner,state,today:localDate(),limits,expanded})}
function settings(){return workspace.settings({state,limits,expanded})}
document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset?.fold&&d.isConnected){if(d.open)expanded.add(d.dataset.fold);else expanded.delete(d.dataset.fold)}},true);
function render(){if(page==='library'&&category!=='all'&&!state.categories.includes(category))category='all';renderMeta();content.innerHTML=(storageError?'<div class="error-banner" role="alert">'+esc(storageError)+'</div>':'')+({home,library,tasks,settings}[page]());if(page==='library')renderResults()}
function field(n,label,value='',opts={}){const id='f-'+n;let control='';const v=esc(value);if(opts.options)control='<select id="'+id+'" name="'+n+'" '+(opts.required?'required':'')+'>'+opts.options.map(o=>'<option '+(o===value?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>';else if(opts.multiline)control='<textarea id="'+id+'" name="'+n+'" maxlength="1500">'+v+'</textarea>';else control='<input id="'+id+'" name="'+n+'" value="'+v+'" type="'+(opts.type||'text')+'" maxlength="'+(opts.max||150)+'" '+(opts.required?'required':'')+' placeholder="'+esc(opts.placeholder||'')+'">';return '<div class="field"><label for="'+id+'">'+esc(label)+'</label>'+control+'</div>'}
function dialog(title,fields,cb){$('#dialog-title').textContent=title;$('#dialog-fields').innerHTML=fields;$('#editor-error').textContent='';editCallback=cb;$('#editor').showModal();const first=$('#dialog-fields input,#dialog-fields select,#dialog-fields textarea');first?.focus()}
function resourceEditor(id){const r=state.resources.find(r=>r.id===id)||{title:'',url:'',category:category!=='all'&&category!=='favorites'&&state.categories.includes(category)?category:state.categories[0]||'',type:'网页',note:'',favorite:false};dialog(id?'编辑资料':'新增资料',field('title','名称',r.title,{required:true})+field('url','HTTPS 链接',r.url,{type:'url',required:true,max:2048,placeholder:'https://…'})+field('category','分类',r.category,{required:true,placeholder:'可以输入新分类'})+field('type','资料类型',r.type,{options:TYPES})+field('note','备注',r.note,{multiline:true}),v=>{const url=safeUrl(v.url);if(!url)throw Error('请输入有效的 HTTPS 链接。');const cat=txt(v.category,60);if(!cat||!txt(v.title))throw Error('名称和分类不能为空。');if(['all','favorites'].includes(cat))throw Error('请使用其他分类名称。');return change(s=>{if(!s.categories.includes(cat))s.categories.push(cat);const item={id:id||uid(),title:v.title,url,category:cat,type:v.type,note:v.note,favorite:r.favorite};if(id)s.resources=s.resources.map(x=>x.id===id?item:x);else s.resources.unshift(item)},id?'资料已更新':'已新增资料')})}
function profileEditor(){const p=state.profile;dialog('编辑班级资料',field('year','学年',p.year)+field('name','班级名称',p.name,{required:true})+field('code','班级编号',p.code)+field('teacher','班导师',p.teacher)+field('room','课室',p.room)+field('sourceDate','资料快照日期',p.sourceDate,{type:'date'}),v=>change(s=>{s.profile=v},'班级资料已更新'))}
function taskEditor(id){const t=state.tasks.find(x=>x.id===id);dialog(id?'编辑待办':'新增待办',field('title','事项',t?.title||'',{required:true}),v=>{if(!txt(v.title))throw Error('请输入事项。');return change(s=>{if(id)s.tasks.find(x=>x.id===id).title=v.title;else s.tasks.push({id:uid(),title:v.title,done:false})},'待办已保存')})}
function eventEditor(id){const e=state.events.find(x=>x.id===id);dialog(id?'编辑日程':'新增日程',field('title','日程名称',e?.title||'',{required:true})+field('date','日期',e?.date||localDate(),{type:'date',required:true})+field('time','时间 / 节次',e?.time||'',{placeholder:'例如 07:15 或第二节'})+field('note','备注',e?.note||'',{multiline:true}),v=>{if(!dateOK(v.date)||!txt(v.title))throw Error('请填写有效日期及名称。');return change(s=>{const item={id:id||uid(),...v,done:e?.done||false};if(id)s.events=s.events.map(x=>x.id===id?item:x);else s.events.push(item)},'日程已保存')})}
function categoryEditor(old){dialog(old?'分类改名':'新增分类',field('category','分类名称',old||'',{required:true,max:60}),v=>{const name=txt(v.category,60);if(!name)throw Error('分类不能为空。');if(['all','favorites'].includes(name))throw Error('请使用其他分类名称。');if(state.categories.includes(name)&&name!==old)throw Error('该分类已经存在。');return change(s=>{if(old){s.categories=s.categories.map(c=>c===old?name:c);s.resources.forEach(r=>{if(r.category===old)r.category=name});if(category===old)category=name}else s.categories.push(name)},'分类已保存')})}
function remove(kind,id){const names={resource:'资料',task:'待办',event:'日程'};const key=kind+'s';const entry=state[key].find(x=>x.id===id);if(entry&&confirm('删除「'+entry.title+'」？'))change(s=>s[key]=s[key].filter(x=>x.id!==id),names[kind]+'已删除')}
function exportData(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='班导师之旅_备份_'+localDate()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('备份已导出')}
function importHTML(html){const template=document.createElement('template');template.innerHTML=html;const root=template.content;const data=structuredClone(DEFAULT);data.categories=[];for(const sec of root.querySelectorAll('section')){const cat=txt(sec.querySelector('h2')?.textContent,60).replace(/^\d{2}\s+/,'');if(!cat)continue;for(const li of sec.querySelectorAll('li')){const file=li.querySelector('a.file'),source=li.querySelector('a.source');const url=safeUrl((source||file)?.getAttribute('href'));if(!file||!url)continue;if(!data.categories.includes(cat))data.categories.push(cat);data.resources.push({id:uid(),title:txt(file.textContent,150).replace(/\.pdf$/i,''),category:cat,url,type:source?'PDF':url.includes('spreadsheets')?'表格':url.includes('forms.gle')?'表单':'网页',note:txt(li.querySelector('.detail')?.textContent)|| (source?'学校原始 PDF（需具备访问权限）':''),favorite:false})}}if(!data.resources.length)throw Error('没有找到原始导航中的有效链接。');const title=txt(root.querySelector('h1')?.textContent,100);const match=title.match(/^(\d{4})\s*(.+?)班导师资料导航$/);if(match){data.profile.year=match[1];data.profile.name=match[2]}const detail=root.querySelector('header .muted')?.textContent||'';const parts=detail.split('·').map(x=>x.trim());if(parts[0])data.profile.code=parts[0];if(parts[1])data.profile.teacher=parts[1].replace(/师$/,'');const date=detail.match(/\d{4}-\d{2}-\d{2}/);if(date)data.profile.sourceDate=date[0];data.profile.room=txt(root.querySelector('.quick div strong')?.textContent,100);return normalize(data)}
async function importData(file){try{if(!file)return;if(file.size>5*1024*1024)throw Error('文件超过 5 MB。');const raw=await file.text();const data=file.name.toLowerCase().endsWith('.html')?importHTML(raw):normalize(JSON.parse(raw));if(!confirm('导入 '+data.resources.length+' 个资料入口、'+data.events.length+' 项日程、'+data.tasks.length+' 个待办？'+(savedData?' 这将替换当前资料，请先确认已备份。':'')))return;if(save(data)){category='all';search='';type='all';nav('home');toast('导入成功：'+data.resources.length+' 个资料入口')}}catch(e){toast('无法导入：'+(e.message||'文件格式不正确'))}finally{$('#import-file').value=''}}
let detailId=null;
function showEvent(id){const item=state.events.find(e=>e.id===id);if(!item)return;detailId=id;
 $('#event-detail-title').textContent=item.title;$('#event-detail-time').textContent=[item.date,item.time].filter(Boolean).join(' · ');$('#event-detail-note').textContent=item.note;$('#event-detail-note').hidden=!item.note;$('#read-event').showModal();$('#close-event').focus();
}
$('#close-event').innerHTML=glyph('X');$('#close-event').onclick=()=>$('#read-event').close();
$('#edit-open-event').onclick=()=>{const id=detailId;$('#read-event').close();eventEditor(id)};
let editorReturn=null;
function returnTarget(token){
 if(!token||token.page!==page)return;
 const q=token.action?'[data-action="'+CSS.escape(token.action)+'"]'+(token.record?'[data-id="'+CSS.escape(token.record)+'"]':''):null;
 let target=token.el?.isConnected?token.el:null;
 if(!target&&q)target=$(q);
 if(target?.closest('details:not([open])'))target=target.closest('details:not([open])').querySelector('summary');
 if(!target||!target.getClientRects().length)target=token.elId?document.getElementById(token.elId):null;
 if(!target||!target.getClientRects().length)target=page==='tasks'?$('[data-action="view-planner"][aria-pressed=true]'):page==='library'?$('#search'):page==='settings'?$('[data-action="edit-profile"]'):$('#global-add');
 target?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action],#global-add,#edit-open-event');if(!b)return;
 const act=b.dataset.action||'';
 if(/^(edit-|add-|delete-|toggle-event)/.test(act)||b.id==='global-add'||b.id==='edit-open-event'){
 const token={page,action:act,record:b.dataset.id||'',elId:b.id,el:b};
 if(act.startsWith('delete-')||act==='toggle-event'){queueMicrotask(()=>returnTarget(token));return}
 editorReturn=b.id==='edit-open-event'?{page,action:'show-event',record:detailId}:token;
 }
},true);
$('#editor').addEventListener('close',()=>{const token=editorReturn;editorReturn=null;if(token)returnTarget(token)});
function dispatch(name,id){switch(name){case'show-event':showEvent(id);break;case'go-events':planner='events';nav('tasks');break;case'go-library':navigateCategory('all');break;case'go-favorites':navigateCategory('favorites');break;case'go-tasks':planner='tasks';nav('tasks');break;
 case'view-planner':planner=id==='tasks'?'tasks':'events';render();document.querySelector('[data-action="view-planner"][aria-pressed="true"]')?.focus({preventScroll:true});break;
 case'filter-star':favorite=!favorite;limits.resources=40;render();$('#fav-filter').focus({preventScroll:true});break;
 case'more-rows':if(Object.hasOwn(limits,id)){
  const selectors={resources:'#results .resource-open',categories:'.w-cat summary',events:'.w-agenda > .w-event .w-event-read',tasks:'.w-agenda > .w-task input',earlier:'[data-fold="earlier"] .w-event-read',doneevents:'[data-fold="doneevents"] .w-event-read',donetasks:'[data-fold="donetasks"] input'};
  const selector=selectors[id],oldCount=$$(selector).length;if(expanded.has(id)||$('[data-fold="'+id+'"]')?.open)expanded.add(id);
  limits[id]+=id==='resources'?40:30;render();const next=$$(selector)[oldCount];if(next){next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'})}
 }break;case'add-resource':resourceEditor();break;case'edit-resource':resourceEditor(id);break;case'delete-resource':remove('resource',id);break;case'favorite':change(s=>{const r=s.resources.find(x=>x.id===id);if(r)r.favorite=!r.favorite},'收藏状态已更新');if(page==='library')($('[data-action="favorite"][data-id="'+CSS.escape(id)+'"]')||$('#fav-filter'))?.focus({preventScroll:true});break;case'edit-profile':profileEditor();break;case'add-task':taskEditor();break;case'edit-task':taskEditor(id);break;case'delete-task':remove('task',id);break;case'add-event':eventEditor();break;case'edit-event':eventEditor(id);break;case'delete-event':remove('event',id);break;case'toggle-event':change(s=>{const e=s.events.find(x=>x.id===id);e.done=!e.done},'日程状态已更新');break;case'add-category':categoryEditor();break;case'edit-category':categoryEditor(id);break;case'delete-category':if(state.resources.some(r=>r.category===id)){toast('请先移动或删除此分类中的资料');break}if(confirm('删除空分类「'+id+'」？'))change(s=>s.categories=s.categories.filter(c=>c!==id),'分类已删除');break;case'clear-search':category='all';type='all';favorite=false;search='';limits.resources=40;render();$('#search')?.focus({preventScroll:true});break;case'export':exportData();break;case'import':$('#import-file').click();break}}
document.addEventListener('click',e=>{
 const current=e.target.closest('.resource-menu');
 if(current&&e.target.closest('summary'))fitMenu(current);
 $$('.resource-menu[open]').forEach(menu=>{if(menu!==current||e.target.closest('.menu-item'))menu.open=false});
 const b=e.target.closest('button');if(!b)return;if(b.dataset.page==='tasks')dispatch('go-events');else if(b.dataset.page)nav(b.dataset.page);else if(b.dataset.category!==undefined){if(page==='library'){category=b.dataset.category;render()}else navigateCategory(b.dataset.category)}else if(b.dataset.action)dispatch(b.dataset.action,b.dataset.id);else if(b.hasAttribute('data-close'))$('#editor').close()});
document.addEventListener('input',e=>{if(e.target.id==='search'){search=e.target.value;limits.resources=40;renderResults()}});
document.addEventListener('change',e=>{if(e.target.id==='type-filter'||e.target.id==='category-filter'){if(e.target.id==='type-filter')type=e.target.value;else category=e.target.value;limits.resources=40;renderResults()}else if(e.target.hasAttribute('data-task'))toggleTask(e.target.dataset.task,e.target.checked,e.target)});
$('#editor-form').addEventListener('submit',e=>{e.preventDefault();try{const v=Object.fromEntries(new FormData(e.target));if(editCallback?.(v))$('#editor').close();else if(storageError)$('#editor-error').textContent=storageError}catch(err){$('#editor-error').textContent=err.message}});
$('#import-file').addEventListener('change',e=>importData(e.target.files[0]));
function fitMenu(menu){
 const bottom=$('.sidebar')&&matchMedia('(max-width:800px)').matches?$('.sidebar').getBoundingClientRect().top:innerHeight;
 const a=menu.getBoundingClientRect();
 menu.classList.toggle('w-menu-up',bottom-a.bottom<160&&a.top>180);
}
function closeQuickMenu(restore=false){const menu=$('#quick-menu');if(!menu)return;const wasOpen=!menu.hidden;menu.hidden=true;$('#global-add').setAttribute('aria-expanded','false');if(restore&&wasOpen)$('#global-add').focus()}
let quickOpener=false;
$('#quick-menu').addEventListener('click',e=>{if(e.target.closest('[data-action]'))quickOpener=true});
$('#editor').addEventListener('close',()=>{if(quickOpener){quickOpener=false;if(page==='home'&&compactJournal.matches)$('#global-add').focus()}});
$('#global-add').addEventListener('click',()=>{if(page==='tasks'){if(planner==='events')eventEditor();else taskEditor();return}if(page!=='home'){resourceEditor();return}const menu=$('#quick-menu');if(!menu.hidden){closeQuickMenu(true);return}menu.hidden=false;$('#global-add').setAttribute('aria-expanded','true');menu.querySelector('button').focus()});
document.addEventListener('click',e=>{if(e.target.closest('#global-add'))return;closeQuickMenu()});
document.addEventListener('focusin',e=>{if(!e.target.closest('#quick-menu,#global-add'))closeQuickMenu()});

function focusSearch(){if(page==='library'){$('#search')?.focus();return}navigateCategory('all');setTimeout(()=>$('#search')?.focus(),100)}
$('#global-search').addEventListener('click',focusSearch);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#quick-menu').hidden){closeQuickMenu(true);e.preventDefault();return}if(e.key==='Escape'&&!$('#editor').open){const menus=$$('.resource-menu[open]');if(menus.length){menus.forEach(menu=>menu.open=false);menus[0].querySelector('summary')?.focus();e.preventDefault();return}}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!$('#editor').open&&!$('#read-event').open)focusSearch()}});
window.addEventListener('hashchange',()=>{page=PAGES[location.hash.slice(1)]?location.hash.slice(1):'home';render();window.scrollTo(0,0)});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{state=normalize(JSON.parse(e.newValue));savedData=true;render();toast('资料已从另一分页更新')}catch{toast('另一分页的资料无法读取')}}});
page=PAGES[location.hash.slice(1)]?location.hash.slice(1):'home';render();

let renderedDay=localDate(), lastNext=null;
function refreshJournal(){if($('#editor').open||$('#read-event').open||!$('#quick-menu').hidden)return;
 const v=journalView(state.events),id=v.next?.id||'';if(v.today!==renderedDay||(page==='home'&&id!==lastNext)){renderedDay=v.today;lastNext=id;render()}}
compactJournal.addEventListener('change',()=>{if(page==='home')render()});
setInterval(refreshJournal,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshJournal()});
