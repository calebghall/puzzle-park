/* Run from the repo root: node tests/common-url.test.js */
const assert=require('assert');

function load(search){
  global.window=global;
  global.location={search,href:'https://puzzle.test/path.html'+search};
  global.document={};
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>null,setItem(){}},configurable:true,writable:true});
  delete require.cache[require.resolve('../js/common.js')];
  require('../js/common.js');
  return PZ;
}

const today=new Date(),dateNum=d=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
const past=new Date(today);past.setDate(today.getDate()-1);
const future=new Date(today);future.setDate(today.getDate()+1);
const fmt=d=>String(dateNum(d));

assert.strictEqual(dateNum(load('?date='+fmt(past)).playDate()),dateNum(past),'date alias opens a valid earlier day');
assert.strictEqual(dateNum(load('?date='+past.getFullYear()+'-'+String(past.getMonth()+1).padStart(2,'0')+'-'+String(past.getDate()).padStart(2,'0')).playDate()),dateNum(past),'ISO date alias opens a valid earlier day');
assert.strictEqual(dateNum(load('?d='+fmt(past)).playDate()),dateNum(past),'short date parameter remains supported');
assert.strictEqual(dateNum(load('?date='+fmt(future)).playDate()),dateNum(today),'future date falls back to today');
assert.strictEqual(load('?code=WATER-2W-K3QF7X').codeParam(),'WATER-2W-K3QF7X','code alias is read');
assert.strictEqual(load('?p=WATER-2W-K3QF7X').codeParam(),'WATER-2W-K3QF7X','short code parameter remains supported');
assert.strictEqual(load('?old=1').puzzleUrl(null,dateNum(past)),'https://puzzle.test/path.html?date='+past.getFullYear()+'-'+String(past.getMonth()+1).padStart(2,'0')+'-'+String(past.getDate()).padStart(2,'0'),'daily link contains its date');
assert.strictEqual(load('?old=1').puzzleUrl('WATER-2W-K3QF7X',null),'https://puzzle.test/path.html?code=WATER-2W-K3QF7X','seeded link contains its code');
const lily=load('?old=1'),lilyCode=lily.makeCode('lilypad-landing',0,1,12345);
assert.match(lilyCode,/^LILYPAD-1W-/,'Lilypad Landing codes use the configured tag');
assert.deepStrictEqual(lily.readCode(lilyCode),{key:'lilypad-landing',lv:0,d:1,seed:12345},'Lilypad Landing codes rebuild');
assert.strictEqual(lily.codeHref({key:'lilypad-landing',lv:0,d:1,seed:12345}),'lilypad-landing.html?code='+lilyCode,'Lilypad Landing links use the game page');
console.log('common-url: ok');
