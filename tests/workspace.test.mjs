import test from 'node:test';
import assert from 'node:assert/strict';
import {pickResources,agendaGroups,slicePage} from '../workspace-model.mjs';
test('independent category, kind, star and text filters include notes',()=>{
 const rows=[{title:'A',category:'X',type:'PDF',note:'Needle',favorite:true},{title:'B',category:'Y',type:'PDF',favorite:true},{title:'C',category:'X',type:'PDF',favorite:false}];
 assert.deepEqual(pickResources(rows,{category:'X',type:'PDF',favorite:true,search:' neeDle '}),rows.slice(0,1));
});
test('agenda separates earlier, active, completed; groups real dates without inventing times',()=>{
 const rows=[{id:'4',date:'2027-01-01',time:'第二节',done:false},{id:'3',date:'2026-12-30',time:'',done:false},{id:'2',date:'2027-01-02',time:'',done:true},{id:'1',date:'2027-01-01',time:'07:00',done:false}];
 const g=agendaGroups(rows,'2027-01-01'); assert.deepEqual(g.current.map(x=>x.id),['1','4']);assert.deepEqual(g.previous.map(x=>x.id),['3']);assert.deepEqual(g.done.map(x=>x.id),['2']);assert.equal(rows[0].id,'4');
});
test('slicing heavy lists preserves every row via progressive reveal',()=>{const rows=Array.from({length:75},(_,i)=>i);assert.equal(slicePage(rows,30).remaining,45);assert.equal(slicePage(rows,90).rows.length,75)});
test('agenda orders unpadded clocks and ranges; preserves raw non-clock labels without invented times',()=>{
 const rows=['10:00','第二节','','8:30','7:15–7:45'].map((time,i)=>({id:String(i),date:'2027-01-02',time,done:false}));
 for(const list of [agendaGroups(rows,'2027-01-02').current,agendaGroups(rows,'2027-01-03').previous,agendaGroups(rows.map(r=>({...r,done:true})),'2027-01-02').done])assert.deepEqual(list.map(e=>e.time),['7:15–7:45','8:30','10:00','第二节','']);
});
