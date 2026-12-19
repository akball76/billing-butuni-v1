// The allowance is per customer and independent of calendar-month reporting.
const GB = 1_000_000_000;

function cycle(date, day) {
  if (!day) return 'payment';
  const year = date.getFullYear(), month = date.getMonth();
  const due = Math.min(day, new Date(year,month+1,0).getDate());
  const start = new Date(year,month-(date.getDate()<due ? 1 : 0),1);
  return [start.getFullYear(),start.getMonth()+1,day].join('-');
}

function validatePackage(data) {
  if (!data.use_fup) return;
  const day = Number(data.fup_reset_day ?? 1);
  const limit = Number(data.fup_limit_gb), reduced = Number(data.fup_speed_down);
  const target = String(data.fup_profile_name || '').trim();
  if (!Number.isInteger(day) || day<0 || day>31) throw Error('Pilih tanggal 1–31 atau saat pelunasan.');
  if (!(limit>0 && limit<=1e6 && reduced>0 && reduced<Number(data.speed_down)))
    throw Error('Kuota harus positif dan kecepatan FUP harus di bawah kecepatan normal.');
  if (!target || target===String(data.name).trim() || target===String(data.night_profile_name||'').trim() || target.toLowerCase()==='isolir')
    throw Error('Gunakan profil FUP khusus yang berbeda dari profil normal, malam dan isolir.');
  data.fup_profile_name=target;
}

function createFup({db, mikrotik, now, resolveRouter, setting, logger}) {
  const read=db.prepare('SELECT * FROM fup_usage WHERE customer_id=?');
  const save=db.prepare(`INSERT INTO fup_usage(customer_id,cycle,used,last_rx,last_tx,session,measured)
    VALUES (@customer_id,@cycle,@used,@last_rx,@last_tx,@session,@measured)
    ON CONFLICT(customer_id) DO UPDATE SET cycle=excluded.cycle, used=excluded.used,
    last_rx=excluded.last_rx,last_tx=excluded.last_tx,session=excluded.session,measured=excluded.measured`);
  const update=db.prepare('UPDATE fup_usage SET applied=?,note=? WHERE customer_id=?');
  const sql=`SELECT c.id,c.name,c.status,c.router_id,c.pppoe_username AS username,c.isolir_profile,c.is_radius,
    p.id AS package_id,p.name AS normal,p.use_fup,p.fup_limit_gb,p.fup_profile_name,p.fup_reset_day,
    p.speed_down,p.fup_speed_down,p.use_night_speed,p.night_profile_name,
    f.used,f.applied,f.note,f.measured
    FROM customers c JOIN packages p ON p.id=c.package_id LEFT JOIN fup_usage f ON f.customer_id=c.id
    WHERE c.connection_type='pppoe' AND trim(c.pppoe_username)<>''`;
  const list=()=>db.prepare(sql+" AND (p.use_fup=1 OR f.applied IS NOT NULL) ORDER BY c.name").all();
  const reset=db.prepare('UPDATE fup_usage SET used=0,session=NULL,last_rx=NULL,last_tx=NULL,measured=NULL WHERE customer_id=?');
  function sample(c,s,date) {
    const prev=read.get(c.id);
    const period=cycle(date,c.fup_reset_day);
    const row={customer_id:c.id,cycle:period,used:0,last_rx:null,last_tx:null,session:null,measured:null};
    if (prev?.cycle===period) Object.assign(row,prev);
    if (s) {
      const rx=Number(s['bytes-in'] ?? s.bytesIn), tx=Number(s['bytes-out'] ?? s.bytesOut);
      if (Number.isSafeInteger(rx) && Number.isSafeInteger(tx) && rx>=0 && tx>=0) {
        const session=String(s['session-id'] || s.sessionId || s['.id'] || '');
        // Baseline on initial enrollment or reset. A new PPP session starts at zero.
        if (row.last_rx!==null) {
          const restarted=session!==row.session || rx<row.last_rx || tx<row.last_tx;
          row.used+=restarted ? rx+tx : rx-row.last_rx+tx-row.last_tx;
        }
        Object.assign(row,{last_rx:rx,last_tx:tx,session,measured:Date.now()});
      }
    }
    save.run(row);
    return read.get(c.id);
  }
  const isRadius=c=>String(setting('radius_enabled','0'))==='1' && c.is_radius;
  function router(c) {
    return resolveRouter(c.router_id) || (db.prepare('SELECT 1 FROM routers WHERE is_active=1').get()?null:'settings_json');
  }
  function target(c,row,date) {
    if (c.use_fup && c.fup_limit_gb>0 && row.used>=c.fup_limit_gb*GB) return c.fup_profile_name;
    return date.getHours()<6 && c.use_night_speed && c.night_profile_name ? c.night_profile_name : c.normal;
  }
  // Request byte counters explicitly. Missing counters must not be treated as
  // zero, which could count a whole session again on the following poll.
  async function counters(api) {
    const active=await api.send(['/ppp/active/print','=.proplist=.id,name,session-id,service,interface','?service=pppoe']);
    const interfaces=await api.send(['/interface/print','=stats=','=.proplist=name,rx-byte,tx-byte','?type=pppoe-in']);
    const byInterface=new Map(interfaces.map(i=>[i.name,i]));
    const result=new Map();
    for (const s of active) {
      const i=byInterface.get(s.interface) || byInterface.get('<pppoe-'+s.name+'>') || byInterface.get('pppoe-'+s.name);
      if (i) result.set(s.name,{...s,'bytes-in':i['rx-byte'],'bytes-out':i['tx-byte']});
    }
    return result;
  }
  async function sync(c,routerId,secret,conn,date) {
    const row=read.get(c.id);
    const limited=c.use_fup && c.fup_limit_gb>0 && row.used>=c.fup_limit_gb*GB;
    const desired=target(c,row,date);
    const warn=note=>update.run(row.applied,note,c.id);
    if (!secret || !['pppoe','any'].includes(secret.service)) return warn('Secret PPPoE tidak ditemukan');
    if (!desired || desired===c.isolir_profile || desired.toLowerCase()==='isolir' || (limited && desired===c.normal))
      return warn('Periksa konfigurasi profil');
    if (['true','yes','1'].includes(String(secret.disabled)) || secret.profile===c.isolir_profile || secret.profile==='isolir')
      return warn('Akun nonaktif atau diisolir');
    const reconnect=row.note==='Menunggu sambung ulang';
    if (secret.profile===desired && !reconnect) return update.run(limited ? desired : null,'',c.id);
    if (![c.normal,c.night_profile_name,c.fup_profile_name,row.applied].filter(Boolean).includes(secret.profile))
      return warn('Profil manual dipertahankan');
    if (!limited && !row.applied && !reconnect && secret.profile!==c.fup_profile_name) return update.run(null,'',c.id);
    // Read the single secret again to avoid overwriting a concurrent change.
    const fresh=(await conn.client.menu('/ppp/secret').where('name',c.username).get()).find(x=>x.name===c.username);
    const customer=db.prepare(sql+' AND c.id=?').get(c.id);
    if (!fresh || fresh.profile!==secret.profile || fresh.service!==secret.service || ['true','yes','1'].includes(String(fresh.disabled))
      || !customer || isRadius(customer) || customer.status!=='active' || customer.username!==c.username || router(customer)!==routerId
      || customer.isolir_profile!==c.isolir_profile || customer.package_id!==c.package_id || target(customer,read.get(c.id),now())!==desired)
      return warn('Data berubah, menunggu pemeriksaan berikutnya');
    const id=fresh['.id'] || fresh.id;
    if (!id) return warn('ID secret tidak tersedia');
    if (fresh.profile!==desired) await conn.client.menu('/ppp/secret').set({profile:desired},id);
    update.run(limited ? desired : row.applied,'Menunggu sambung ulang',c.id);
    const sessions=await conn.client.menu('/ppp/active').where('name',c.username).get();
    for (const item of sessions) {
      if (item.name===c.username && item.service==='pppoe') await conn.client.menu('/ppp/active').remove(item['.id'] || item.id);
    }
    update.run(limited ? desired : null,'',c.id);
  }
  let busy=false;
  async function tick() {
    if (busy) return;
    busy=true;
    try {
      const groups=new Map();
      for (const c of list()) {
        if (c.status!=='active' || isRadius(c)) continue;
        const id=router(c);
        if (!id) continue;
        if (!groups.has(id)) groups.set(id,[]);
        groups.get(id).push(c);
      }
      for (const [id,customers] of groups) {
        let conn;
        try {
          conn=await mikrotik.getConnection(id);
          const byName=await counters(conn.api);
          const date=now();
          const current=new Map(list().map(c=>[c.id,c]));
          const candidates=db.transaction(()=>customers.map(c=>current.get(c.id)).filter(c=>{
            if (!c || c.status!=='active' || isRadius(c) || router(c)!==id) return false;
            const row=sample(c,byName.get(c.username),date);
            return row.applied || row.note || (c.use_fup && c.fup_limit_gb>0 && row.used>=c.fup_limit_gb*GB);
          }))();
          if (!candidates.length) continue;
          const secrets=await conn.api.send(['/ppp/secret/print','=.proplist=.id,name,service,disabled,profile']);
          const index=new Map(secrets.map(s=>[s.name,s]));
          for (const c of candidates) {
            try { await sync(c,id,index.get(c.username),conn,date); }
            catch(e) {
              db.prepare("UPDATE fup_usage SET note='Periksa profil MikroTik, akan dicoba lagi' WHERE customer_id=? AND note!='Menunggu sambung ulang'").run(c.id);
              logger.error('[FUP] '+c.id+' '+e.message);
            }
          }
        } catch(e) { logger.error('[FUP] Router '+id+' '+e.message); }
        finally { await conn?.api.close(); }
      }
    } finally { busy=false; }
  }
  return {tick,list,reset:id=>reset.run(id)};
}
module.exports={cycle,validatePackage,createFup};
