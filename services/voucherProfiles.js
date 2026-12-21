'use strict';
const {parseMikhmonOnLogin} = require('../utils/mikhmonParser');

function summarizeProfiles(rows, packages) {
  const byName = new Map(packages.map(p=>[p.profile_name,p]));
  return rows.filter(row=>row?.name?.trim()).map(row=>{
    const meta = parseMikhmonOnLogin(row.onLogin || row['on-login']);
    const plan = byName.get(row.name);
    const defaults = meta || plan;
    return {name:row.name, price:defaults?.price ?? '', validity:defaults?.validity || '',
      source:meta ? 'Mikhmon' : plan ? 'Paket Voucher' : 'Manual'};
  });
}

function voucherTerms(profile, body) {
  const raw = String(body.price ?? '').trim() || String(profile.price);
  const price = Number(raw);
  const validity = String(body.validity ?? profile.validity).trim().toLowerCase();
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(price)) return {error:'Isi harga dalam rupiah. Isi 0 jika gratis.'};
  if (!validity || !/[1-9]/.test(validity) ||
      !/^(?:\d{1,5}w)?(?:\d{1,5}d)?(?:\d{1,5}h)?(?:\d{1,5}m)?(?:\d{1,5}s)?$/.test(validity)) {
    return {error:'Isi batas waktu pemakaian, misalnya 30m, 3h, 1d atau 1h30m.'};
  }
  return {price,validity};
}
module.exports = {summarizeProfiles,voucherTerms};
