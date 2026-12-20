'use strict';

// Only publish display names, counters and curated messages. Device records contain secrets.
async function summarize(items, read, initial, failure) {
  const result = { sources: items.length, reporting: 0, ...initial, devices: [] };
  const rows = await Promise.allSettled(items.map(async item => read(item)));
  rows.forEach((row, index) => {
    const item = items[index];
    const data = row.status === 'fulfilled' && row.value;
    const name = item.name || '#' + item.id;
    if (!data || data.issue) {
      result.devices.push({name, issue:data?.issue || failure});
      return;
    }
    result.devices.push({ name, ...data });
    result.reporting++;
    for (const key of Object.keys(initial)) result[key] += data[key];
  });
  return result;
}

function oltSummary(olt) {
  return summarize(olt.getActiveOlts(), async device => {
    const s = await olt.getOltStats(device.id, false);
    if (/olt-profiles|kode status|profil oid|tabel status|profile oid/i.test(s?.error)) {
      return { issue:'Periksa profil OID dan kode status ONU' };
    }
    if (!s || s.error || s.status !== 'Online') return;
    const counts = [s.onus_total, s.onus_online, s.onus_offline];
    if (!counts.every(n => Number.isSafeInteger(n) && n >= 0) || counts[0] !== counts[1]+counts[2]) {
      return { issue:'Jumlah ONU tidak konsisten' };
    }
    return { total: s.onus_total, online: s.onus_online, offline: s.onus_offline,
      profile: s.activeProfile?.name || device.brand || 'OLT' };
  }, { total: 0, online: 0, offline: 0 }, 'Gagal membaca OLT · periksa koneksi dan SNMP');
}

function pppSummary(mt) {
  return summarize(mt.getAllRouters().filter(r => Number(r.is_active) === 1), async router => {
    const rows = await mt.readPppSessions(router.id);
    if (rows.some(r => !r.service)) return {issue:'Jenis sesi PPP tidak tersedia'};
    const sessions = rows.filter(r => String(r.service).toLowerCase() === 'pppoe');
    return { active:sessions.length, accounts:new Set(sessions.map(s=>s.name).filter(Boolean)).size };
  }, { active: 0 }, 'Periksa koneksi dan izin API MikroTik');
}
module.exports = { oltSummary, pppSummary };
