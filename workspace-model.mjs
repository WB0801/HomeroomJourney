import {clockStart} from './home-model.mjs';
// View projections only. No additional fields are written to the user's backup.
export function pickResources(rows,{category='all',type='all',favorite=false,search=''}) {
 const q=search.trim().toLocaleLowerCase();
 return rows.filter(r=>(category==='all'||r.category===category)&&(!favorite||r.favorite)&&(type==='all'||r.type===type)&&(!q||[r.title,r.category,r.type,r.note].join(' ').toLocaleLowerCase().includes(q)));
}
export function agendaGroups(events,today){
 const byTime=(a,b)=>(clockStart(a.time)??1441)-(clockStart(b.time)??1441);
 const byDate=(a,b)=>a.date.localeCompare(b.date)||byTime(a,b);
 const sorted=[...events].sort(byDate);
 return {current:sorted.filter(e=>!e.done&&e.date>=today), previous:sorted.filter(e=>!e.done&&e.date<today).sort((a,b)=>b.date.localeCompare(a.date)||byTime(a,b)),done:sorted.filter(e=>e.done).sort((a,b)=>b.date.localeCompare(a.date)||byTime(a,b))};
}
export function slicePage(items,limit){return {rows:items.slice(0,limit),remaining:Math.max(0,items.length-limit)}}
