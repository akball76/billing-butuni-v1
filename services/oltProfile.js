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
  for (const oid of [p.status, ...['name','serial'].filter(k => k in p).map(k => p[k])]) {
    if (typeof oid !== 'string' || !/^1\.3\.6\.1\.(?:\d+\.){2,120}\d+$/.test(oid)) throw Error('OID tabel ONU tidak valid');
  }
  const valid = list => Array.isArray(list) && list.length && list.every(Number.isSafeInteger);
  if (!valid(p.online) || !valid(p.offline) || p.online.some(n => p.offline.includes(n))) throw Error('Kode status ONU tidak valid');
}

async function readProfile(p, full, walk) {
  const statuses = await walk(p.status);
  const keys = Object.keys(statuses);
  if (!keys.length) throw Error('Tabel status ONU kosong. Periksa MIB dan indeks.');
  const names = full && p.name ? await walk(p.name) : {};
  const serials = full && p.serial ? await walk(p.serial) : {};
  let online = 0;
  const onus = [];
  for (const index of keys) {
    const value = String(statuses[index]).trim();
    const up = p.online.includes(Number(value));
    if (!/^-?\d+$/.test(value) || (!up && !p.offline.includes(Number(value)))) throw Error('Kode status ONU belum dipetakan');
    if (up) online++;
    if (full) onus.push({
      readOnly:true, index, id:index, name:String(names[index] || 'ONU-' + index), sn:String(serials[index] || '-'),
      status:up ? 'Online' : 'Offline', rx:'N/A', tx:'N/A', distance:'-', firmware:'-', uptime:'-', offline_reason:null
    });
  }
  return { activeProfile:{ name:p.pon + ' · OID lokal', status_table:p.status, name_table:p.name, sn_table:p.serial },
    onus, onus_total:keys.length, onus_online:online, onus_offline:keys.length-online };
}
module.exports = { profileFor, readProfile, validate };
