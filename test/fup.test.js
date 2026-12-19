const test = require('node:test');
const assert = require('node:assert/strict');
const Database = require('better-sqlite3');
const {createFup,cycle,validatePackage} = require('../services/fupService');
const init = require('../services/fupSchema');

function fixture(day=1) {
  const db=new Database(':memory:');
  db.exec(`
    CREATE TABLE customers(id INTEGER PRIMARY KEY,name,status,router_id,pppoe_username,isolir_profile,is_radius,package_id,connection_type);
    CREATE TABLE packages(id INTEGER PRIMARY KEY,name,use_fup,fup_limit_gb,fup_profile_name,speed_down,fup_speed_down,use_night_speed,night_profile_name);
    CREATE TABLE invoices(customer_id,status);
    INSERT INTO packages VALUES(1,'Normal50',1,2500,'FUP10',50000,10000,0,NULL);
    INSERT INTO customers VALUES(1,'Demo','active',1,'uji','isolir',0,1,'pppoe');
    INSERT INTO invoices VALUES(1,'unpaid');
  `);
  init(db);
  init(db);
  db.prepare('UPDATE packages SET fup_reset_day=?').run(day);
  const date=new Date(2026,0,20,12);
  const errors=[];
  const routers=[1,2].map(id=>({
    secret:{name:'uji',service:'pppoe','.id':'*1',profile:'Normal50'},
    session:{name:'uji',service:'pppoe','.id':'*2'},
    iface:{name:'<pppoe-uji>','rx-byte':100,'tx-byte':200},
    drops:0
  }));
  const mikrotik={async getConnection(id){
    const r=routers[id-1];
    return {
      api:{close(){},async send([path]){
        if(path==='/interface/print') return [r.iface];
        if(path==='/ppp/active/print') return [r.session];
        if(path==='/ppp/secret/print') return [r.secret];
        throw Error(path);
      }},
      client:{menu:path=>({
        where(){return this},
        async get(){return [path==='/ppp/secret'?r.secret:r.session]},
        async set(data){r.secret.profile=data.profile},
        async remove(){if(r.fail) throw Error('offline'); r.drops++}
      })}
    };
  }};
  const make=()=>createFup({db,mikrotik,now:()=>date,setting:()=> '1',resolveRouter:id=>id,logger:{error:e=>errors.push(e)}});
  return {db,date,errors,routers,r:routers[0],make,f:make()};
}
const quota=2500e9;
test('50 → 10 at exactly 2500 GB combined, persisted across restart, monthly recovery', async()=>{
  const {r,f,date,make,errors}=fixture();
  await f.tick();
  r.iface['tx-byte']+=quota-1;
  await f.tick();
  assert.equal(r.drops,0);
  r.iface['rx-byte']++;
  const next=make();
  await next.tick();
  await next.tick();
  assert.deepEqual(errors,[]);
  assert.equal(r.secret.profile,'FUP10');
  assert.equal(r.drops,1);
  date.setMonth(1,1);
  await next.tick();
  assert.equal(r.secret.profile,'Normal50');
  assert.equal(next.list()[0].used,0);
  assert.equal(r.drops,2);
});
test('payment cycle ignores month boundary and repeated paid callbacks',async()=>{
  const {r,f,db,date}=fixture(0);
  await f.tick();
  r.iface['tx-byte']+=quota;
  date.setMonth(1,1);
  await f.tick();
  assert.equal(r.secret.profile,'FUP10');
  db.exec("UPDATE invoices SET status='paid'");
  await f.tick();
  assert.equal(r.secret.profile,'Normal50');
  r.iface['tx-byte']+=10;
  await f.tick();
  db.exec("UPDATE invoices SET status='paid'");
  assert.equal(f.list()[0].used,10);
  db.exec("INSERT INTO invoices VALUES(1,'paid')");
  assert.equal(f.list()[0].used,0);
});
test('day 31 clamps to month end',()=>{
  assert.equal(cycle(new Date(2026,1,27),31),cycle(new Date(2026,0,31),31));
  assert.notEqual(cycle(new Date(2026,1,28),31),cycle(new Date(2026,1,27),31));
});
test('session restart, missing counter and identical names on separate routers',async()=>{
  const {db,r,f}=fixture();
  db.exec("INSERT INTO customers VALUES(2,'Second','active',2,'uji','isolir',0,1,'pppoe')");
  await f.tick();
  delete r.iface['tx-byte'];
  await f.tick();
  r.iface['tx-byte']=300;
  await f.tick();
  r.session['.id']='*3';
  await f.tick();
  assert.deepEqual(f.list().map(c=>c.used),[500,0]);
});
test('preserve manual, isolated, suspended and RADIUS accounts',async()=>{
  const {db,r,f}=fixture();
  await f.tick();
  r.iface['tx-byte']+=quota;
  for(const profile of ['isolir','Manual']){
    r.secret.profile=profile;
    await f.tick();
    assert.equal(r.secret.profile,profile);
  }
  r.secret.profile='Normal50';
  db.exec("UPDATE customers SET status='suspended'");
  await f.tick();
  db.exec("UPDATE customers SET status='active', is_radius=1");
  await f.tick();
  assert.equal(r.drops,0);
});
test('manual reset, retry failed reconnect, disable FUP',async()=>{
  const {db,r,f}=fixture();
  await f.tick();
  r.fail=true;
  r.iface['tx-byte']+=quota;
  await f.tick();
  r.fail=false;
  await f.tick();
  assert.equal(r.drops,1);
  f.reset(1);
  await f.tick();
  assert.equal(r.secret.profile,'Normal50');
  r.iface['tx-byte']+=quota;
  await f.tick();
  assert.equal(r.secret.profile,'FUP10');
  db.exec('UPDATE packages SET use_fup=0');
  await f.tick();
  assert.equal(r.secret.profile,'Normal50');
  assert.equal(f.list().length,0);
});
test('reject invalid FUP settings',()=>{
  const data={name:'Normal50',use_fup:1,fup_profile_name:'FUP10',fup_limit_gb:2500,speed_down:50,fup_speed_down:10};
  validatePackage(data);
  for(const invalid of [{fup_reset_day:32},{fup_speed_down:50},{fup_limit_gb:0},{fup_profile_name:'Normal50'}]){
    assert.throws(()=>validatePackage({...data,...invalid}));
  }
});
test('custom reset day, payment does not reset calendar plan, night profile restored',async()=>{
  const {r,f,date,db}=fixture(22);
  db.exec("UPDATE packages SET use_night_speed=1,night_profile_name='Night'");
  await f.tick();
  r.iface['tx-byte']+=quota;
  await f.tick();
  db.exec("UPDATE invoices SET status='paid'");
  date.setDate(21);
  await f.tick();
  assert.equal(r.secret.profile,'FUP10');
  date.setDate(22);
  date.setHours(0);
  await f.tick();
  assert.equal(r.secret.profile,'Night');
  assert.equal(f.list()[0].used,0);
});
