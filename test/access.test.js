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
  const {devices, ...counts} = result;
  assert.equal(devices.length,result.sources);
  assert.deepEqual(counts,{sources:3,reporting:1,total:4,online:3,offline:1});
});
test('Counts PPPoE sessions across active routers only, excluding other PPP services',async () => {
  const result = await pppSummary({getAllRouters:()=>[{is_active:'1'},{is_active:1},{is_active:'0'}],
    readPppSessions:()=>[{service:'pppoe'},{service:'pptp'}]});
  const {devices, ...counts} = result;
  assert.equal(devices.length,result.sources);
  assert.deepEqual(counts,{sources:2,reporting:2,active:2});
});

const optics = {...p, rx:'1.3.6.1.4.1.0.3', rxScale:0.01, reason:'1.3.6.1.4.1.0.4',
  reasonCodes:{7:'los',8:'power'}};
test('Local profiles map RX and vendor reasons only for the relevant status', async () => {
  validate(optics);
  const tables = {
    [p.status]:{1:4,2:1,3:2,4:2,5:4},[p.name]:{1:'A'},
    [optics.rx]:{1:-2810,2:-2999,5:65535},[optics.reason]:{1:8,2:7,3:8,4:123}
  };
  const result = await readProfile(optics,true,oid=>tables[oid]);
  assert.equal(result.onus_weak,1);
  assert.equal(result.onus[0].rx,'-28.10 dBm');
  assert.equal(result.onus[0].offline_reason,null);
  assert.equal(result.onus[1].rx,'N/A');
  assert.match(result.onus[1].offline_reason,/LOS/);
  assert.match(result.onus[2].offline_reason,/Dying Gasp/);
  assert.match(result.onus[3].offline_reason,/belum diketahui/);
  assert.equal(result.onus[4].rx,'N/A');
});
test('Unreachable optional OIDs do not erase ONU status or disclose internal errors', async () => {
  const result = await readProfile(optics,true,oid=>{
    if (oid===p.status) return {1:4};
    throw Error('private');
  });
  assert.equal(result.onus_online,1);
  assert.equal(result.warnings.length,3);
  assert.doesNotMatch(JSON.stringify(result), /private/);
  assert.throws(()=>validate({...optics,rxScale:0}));
  assert.throws(()=>validate({...optics,reasonCodes:{7:'poweroff'}}));
});
test('Router names and counts only, duplicate sessions remain distinct', async () => {
  const result = await pppSummary({getAllRouters:()=>[{id:1,name:'A',is_active:1,password:'private'},{id:2,name:'B',is_active:1}],
    readPppSessions:id=>{
      if (id===2) throw Error('private');
      return Array(2).fill({service:'pppoe',name:'private'});
    }});
  assert.deepEqual(result.devices[0],{name:'A',active:2,accounts:1});
  assert.equal(result.reporting,1);
  assert.ok(result.devices[1].issue);
  assert.doesNotMatch(JSON.stringify(result), /private/);
});
test('Bad counters and profile errors are excluded from totals', async () => {
  const s = await oltSummary({getActiveOlts:()=>[{id:1},{id:2}],getOltStats:id=>id===1 ?
    {status:'Online',onus_total:5,onus_online:6,onus_offline:-1}:{error:'Kode status ONU belum dipetakan'}});
  assert.equal(s.reporting,0);
  assert.match(s.devices[0].issue,/konsisten/);
  assert.match(s.devices[1].issue,/OID/);
});
