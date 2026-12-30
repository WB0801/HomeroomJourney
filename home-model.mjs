// Read-only projections over schema 1. No task priorities, due dates or guessed lesson times.
const dateClock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const dateLabel = new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Kuala_Lumpur',weekday:'long'});
const clock = '([01]?\\d|2[0-3]):([0-5]\\d)';
const clockRange = new RegExp('^'+clock+'(?:\\s*[-–—~至]\\s*'+clock+')?$');
export function clockStart(label='') {
  const match = String(label).trim().match(clockRange);
  return match ? Number(match[1])*60+Number(match[2]) : null;
}
export function journalView(events, now=new Date()) {
  const {year,month,day,hour,minute} = Object.fromEntries(dateClock.formatToParts(now).map(p=>[p.type,p.value]));
  const today = year+'-'+month+'-'+day, minutes=Number(hour)*60+Number(minute);
  const rank = e=>clockStart(e.time)??1441;
  const active=events.filter(e=>!e.done&&e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)||rank(a)-rank(b));
  const next=active.find(e=>e.date>today||clockStart(e.time)!==null&&clockStart(e.time)>=minutes)||null;
  return {today,year,weekday:dateLabel.format(now),next,
    nextDays:next?Math.round((Date.parse(next.date+'T00:00Z')-Date.parse(today+'T00:00Z'))/86400000):null,
    dayRows:active.filter(e=>e.date===today&&e.id!==next?.id),
    later:active.filter(e=>e.date>today&&e.id!==next?.id)};
}
