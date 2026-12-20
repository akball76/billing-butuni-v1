'use strict';
const fs = require('node:fs');
const path = require('node:path');

function profileFor(id) {
  const file = path.join(__dirname, '../config/olt-profiles.json');
  if (!fs.existsSync(file)) return null;
  const profiles = JSON.parse(fs.readFileSync(file, 'utf8'));
  const p = profiles[id];
  if (p === undefined) return null;
  validate(p);
  return p;
}

function validate(p) {
  if (!['EPON','GPON'].includes(p?.pon)) throw Error('Pilih EPON atau GPON');
  for (const oid of [p.status, ...['name','serial','rx','reason'].filter(k => k in p).map(k => p[k])]) {
    if (typeof oid !== 'string' || !/^1\.3\.6\.1\.(?:\d+\.){2,120}\d+$/.test(oid)) throw Error('OID tabel ONU tidak valid');
  }
  if (p.rx && (!Number.isFinite(p.rxScale) || p.rxScale === 0 || !Number.isFinite(p.rxOffset ?? 0))) {
    throw Error('Skala RX wajib mengikuti MIB');
  }
  if (p.reason && (!p.reasonCodes || typeof p.reasonCodes !== 'object' || Array.isArray(p.reasonCodes)
    || !Object.keys(p.reasonCodes).length || Object.entries(p.reasonCodes).some(([key, value]) =>
      !/^-?\d+$/.test(key) || !['los','power','disabled','unknown'].includes(value)))) {
    throw Error('Periksa pemetaan penyebab offline');
  }
  const valid = list => Array.isArray(list) && list.length && list.every(Number.isSafeInteger);
  if (!valid(p.online) || !valid(p.offline) || p.online.some(n => p.offline.includes(n))) throw Error('Kode status ONU tidak valid');
}

const reasons = {
  los:'Sinyal optik hilang (LOS)', power:'Daya terputus (Dying Gasp)',
  disabled:'Dinonaktifkan oleh OLT', unknown:'Penyebab belum diketahui'
};

function power(p, raw) {
  if (raw == null || !/^-?\d+(?:\.\d+)?$/.test(String(raw).trim())) return null;
  const dbm = Number(raw)*p.rxScale + (p.rxOffset ?? 0);
  return Number.isFinite(dbm) && dbm >= -60 && dbm <= 10 ? dbm : null;
}

async function readProfile(p, full, walk) {
  const statuses = await walk(p.status);
  const keys = Object.keys(statuses);
  if (!keys.length) throw Error('Tabel status ONU kosong. Periksa MIB dan indeks.');
  const warnings = [];
  async function optional(oid, label) {
    if (!full || !oid) return {};
    try {
      const map = await walk(oid);
      if (keys.some(k => map[k] != null)) return map;
    } catch {}
    warnings.push(label + ' tidak terbaca');
    return {};
  }
  const names = await optional(p.name, 'Nama ONU');
  const serials = await optional(p.serial, 'Nomor seri');
  const rx = await optional(p.rx, 'RX');
  const reason = await optional(p.reason, 'Penyebab offline');
  let online = 0, weak = 0;
  const onus = [];
  for (const index of keys) {
    const value = String(statuses[index]).trim();
    const up = p.online.includes(Number(value));
    if (!/^-?\d+$/.test(value) || (!up && !p.offline.includes(Number(value)))) throw Error('Kode status ONU belum dipetakan');
    if (up) online++;
    if (!full) continue;
    const dbm = up ? power(p, rx[index]) : null;
    if (dbm !== null && dbm < -27) weak++;
    const code = String(reason[index] ?? '').trim();
    const mapped = p.reasonCodes && Object.hasOwn(p.reasonCodes, code) ? p.reasonCodes[code] : 'unknown';
    onus.push({
      readOnly:true, index, id:index, name:String(names[index] || 'ONU-' + index), sn:String(serials[index] || '-'),
      status:up ? 'Online' : 'Offline', rx:dbm === null ? 'N/A' : dbm.toFixed(2) + ' dBm', tx:'N/A', distance:'-', firmware:'-', uptime:'-', offline_reason:up ? null : reasons[mapped]
    });
  }
  return { activeProfile:{ name:p.pon + ' · OID lokal', status_table:p.status, name_table:p.name, sn_table:p.serial, rx_power_table:p.rx, offline_reason_table:p.reason },
    warnings, onus_weak:weak,
    onus, onus_total:keys.length, onus_online:online, onus_offline:keys.length-online };
}
module.exports = { profileFor, readProfile, validate };
