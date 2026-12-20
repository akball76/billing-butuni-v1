'use strict';

// Keep physical ONU counts separate from subscriber sessions.
async function summarize(items, read, initial) {
  const result = { sources: items.length, reporting: 0, ...initial };
  const rows = await Promise.allSettled(items.map(async item => read(item)));
  for (const row of rows) {
    if (row.status !== 'fulfilled' || !row.value) continue;
    result.reporting++;
    for (const key of Object.keys(initial)) result[key] += row.value[key];
  }
  return result;
}

function oltSummary(olt) {
  return summarize(olt.getActiveOlts(), async device => {
    const s = await olt.getOltStats(device.id, false);
    if (!s || s.error || s.status !== 'Online' || s.onus_total !== s.onus_online + s.onus_offline) return;
    return { total: s.onus_total, online: s.onus_online, offline: s.onus_offline };
  }, { total: 0, online: 0, offline: 0 });
}

function pppSummary(mt) {
  return summarize(mt.getAllRouters().filter(r => Number(r.is_active) === 1), async router => {
    const rows = await mt.readPppSessions(router.id);
    return { active: rows.filter(r => String(r.service).toLowerCase() === 'pppoe').length };
  }, { active: 0 });
}
module.exports = { oltSummary, pppSummary };
