'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {readFileSync,existsSync} = require('node:fs');
const {resolve} = require('node:path');
const root=resolve(__dirname,'..');
const read=file=>readFileSync(resolve(root,file),'utf8');
const itinerary=require('../js/itinerary.js');
const {journeys,notes}=require('../js/journeys.js');
const plan={key:'sample-1',id:'dolomites',people:2,start:'2028-02-28',memo:'Other days <script> & "huts"',checks:[0,3]};

test('Every journey has a cover and a nonempty day-by-day plan',()=>{
  assert.equal(journeys.length,6);
  const ids=new Set(journeys.map(j=>j.id));
  assert.equal(ids.size,journeys.length);
  for(const j of journeys){
    assert.ok(existsSync(resolve(root,'images',j.id+'.webp')));
    assert.ok(j.days.every(([name,km,story])=>name && km>0 && story.length>30));
    assert.equal(j.km,j.days.reduce((sum,day)=>sum+day[1],0));
  }
  for(const n of notes){
    assert.ok(ids.has(n.journey));
    assert.ok(existsSync(resolve(root,'images',n.image+'.webp')));
  }
});

test('Local assets and in-page destinations all resolve',()=>{
  const html=read('index.html');
  for(const [,path] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
    if(path.startsWith('#'))assert.ok(html.includes('id="'+path.slice(1)+'"'),path);
    else assert.ok(existsSync(resolve(root,path)),path);
  }
  for(const [,href] of html.matchAll(/href="(css\/[^"]+)"/g)){
    for(const [,path] of read(href).matchAll(/url\((\.\.\/[^)]+)\)/g))assert.ok(existsSync(resolve(root,'css',path)),path);
  }
});

test('Plans with missing fields load safely',()=>{
  assert.equal(itinerary.clean({id:'unknown'},journeys,'key'),null);
  const p=itinerary.clean({id:'skye',start:'2027-02-30',people:0,checks:[1,1,55]},journeys,'old');
  assert.deepEqual(p,{id:'skye',key:'old',start:'',memo:'',people:2,checks:[1]});
});
test('Flexible dates are not exported as invented calendar dates',()=>{
  assert.equal(itinerary.calendar({...plan,start:''},journeys[0]),'');
  assert.equal(itinerary.range({...plan,start:''},journeys[0]),'Flexible dates');
});
test('Calendar days include leap days, with exclusive event ends',()=>{
  const ics=itinerary.calendar(plan,journeys[0]);
  assert.equal((ics.match(/BEGIN:VEVENT/g)||[]).length,5);
  assert.match(ics,/DTSTART;VALUE=DATE:20280229/);
  assert.match(ics,/DTEND;VALUE=DATE:20280304/);
  assert.equal((ics.match(/END:VEVENT/g)||[]).length,5);
});
test('Calendar lines fit the UTF-8 octet limit and retain place names',()=>{
  const ics=itinerary.calendar({...plan,id:'madeira',start:'2027-12-30'},journeys[3]);
  assert.ok(ics.split('\r\n').every(s=>Buffer.byteLength(s)<=75));
  assert.ok(ics.includes('São Lourenço'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20280103'));
});
test('Downloaded plans contain all days and literal, escaped notes',()=>{
  const html=itinerary.documentHTML(plan,journeys[0]);
  assert.equal((html.match(/<section>/g)||[]).length,5);
  assert.match(html,/&lt;script&gt; &amp; &quot;huts&quot;/);
  assert.doesNotMatch(html,/<script|https?:\/\//i);
  assert.equal((html.match(/☑/g)||[]).length,2);
});
