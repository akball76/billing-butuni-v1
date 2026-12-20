const test = require('node:test');
const assert = require('node:assert/strict');
const {validate, readProfile} = require('../services/oltProfile');
const {oltSummary, pppSummary} = require('../services/accessSummary');
const p = {pon:'GPON', status:'1.3.6.1.4.1.0.1', name:'1.3.6.1.4.1.0.2', online:[4], offline:[1,2,3]};
test('EPON and GPON require explicit non-overlapping codes and table OIDs', () => {
  validate(p);
  validate({...p,pon:'EPON'});
  assert.throws(() => validate({...p,offline:[4]}));
  assert.throws(() => validate({...p,status:'not-an-oid'}));
});
test('Custom OLT matches compound indexes and reads only status for summary', async () => {
  const walk = oid => oid===p.status ? {'1.2':4,'1.4':Buffer.from('2')} : {'1.4':'Rumah'};
  const data = await readProfile(p,true,walk);
  assert.equal(data.onus_online,1);
  assert.equal(data.onus_offline,1);
  assert.equal(data.onus[1].name,'Rumah');
  assert.equal(data.onus[1].readOnly,true);
  assert.equal((await readProfile(p,false,oid=>{assert.equal(oid,p.status);return walk(oid)})).onus_total,2);
  await assert.rejects(readProfile(p,false,()=>({1:9})));
  await assert.rejects(readProfile(p,false,()=>({})));
});
test('Reporting excludes unavailable OLTs',async () => {
  const row = {status:'Online',onus_total:4,onus_online:3,onus_offline:1};
  const result = await oltSummary({getActiveOlts:()=>[{id:1},{id:2},{id:3}],getOltStats:id=>{
    if(id===3) throw Error('offline');
    return id===1 ? row : {...row,error:'timeout'};
  }});
  assert.deepEqual(result,{sources:3,reporting:1,total:4,online:3,offline:1});
});
test('Counts PPPoE sessions across active routers only, excluding other PPP services',async () => {
  const result = await pppSummary({getAllRouters:()=>[{is_active:'1'},{is_active:1},{is_active:'0'}],
    readPppSessions:()=>[{service:'pppoe'},{service:'pptp'}]});
  assert.deepEqual(result,{sources:2,reporting:2,active:2});
});
