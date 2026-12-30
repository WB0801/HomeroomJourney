import assert from 'node:assert/strict';
import test from 'node:test';
import { clockStart, journalView } from '../home-model.mjs';
const ev=(id,date,time,done=false)=>({id,title:id,date,time,done});
test('only unambiguous clocks become minutes; original time labels are never rewritten',()=>{
 for(const [s,n] of [['07:15',435],['7:15–7:45',435],['7:15 - 07:45',435],['7:00—8:00',420],['第二节',null],['',null],['25:00',null],['23:59–25:80',null],['7:15 下午',null]]) assert.equal(clockStart(s),n,s);
});
test('earlier incomplete and untimed events remain in today; next is not duplicated',()=>{
 const events=[ev('late','2027-01-05','第二节'),ev('earlier','2027-01-04','07:00'),ev('period','2027-01-04','第二节'),ev('next','2027-01-04','10:00'),ev('end','2027-01-04','17:15'),ev('done','2027-01-04','09:05',true)];
 const it=journalView(events,new Date('2027-01-04T01:00:00Z'));assert.equal(it.today,'2027-01-04');assert.equal(it.next.id,'next');assert.equal(it.nextDays,0);assert.deepEqual(it.dayRows.map(x=>x.id),['earlier','end','period']);assert.deepEqual(it.later.map(x=>x.id),['late']);assert(!events[1].done);
 assert.equal(new Set([...it.dayRows,it.next,...it.later].map(e=>e.id)).size,5);
});
test('Malaysia rollover, missing clocks, all past and no data',()=>{
 let after=journalView([ev('x','2027-01-06','')],new Date('2027-01-04T16:00:00Z'));assert.equal(after.today,'2027-01-05');assert.equal(after.nextDays,1);assert.equal(after.next.time,'');
 assert.equal(journalView([ev('x','2027-01-04','第二节')],new Date('2027-01-04T01:00:00Z')).next,null);
 assert.equal(journalView([ev('x','2027-01-04','07:00')],new Date('2027-01-04T01:00:00Z')).next,null);
 assert.equal(journalView([],new Date()).next,null);
});
