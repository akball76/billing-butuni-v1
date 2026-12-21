const test = require('node:test');
const assert = require('node:assert/strict');
const {summarizeProfiles,voucherTerms} = require('../services/voucherProfiles');

test('Manual profiles are selectable, local plans complement only live MikroTik profiles',()=>{
  const rows = summarizeProfiles([{name:'Manual'},{name:'Local'},{name:'Auto','on-login':'$5000^3h'}],
    [{profile_name:'Local',price:3000,validity:'1h'},{profile_name:'Offline',price:6000,validity:'2d'}]);
  assert.deepEqual(rows.map(p=>p.name),['Manual','Local','Auto']);
  assert.deepEqual(voucherTerms(rows[0],{price:1500,validity:'30m'}),{price:1500,validity:'30m'});
  assert.deepEqual(voucherTerms(rows[1],{}),{price:3000,validity:'1h'});
  assert.deepEqual(voucherTerms(rows[2],{}),{price:5000,validity:'3h'});
  assert.equal(rows[2]['on-login'],undefined);
});

test('No accidental unlimited or free vouchers when price or duration is absent',()=>{
  const [manual] = summarizeProfiles([{name:'A'}],[]);
  for (const validity of ['', '0h', '3', '3 jam', '-1h','1h2h']) {
    assert.ok(voucherTerms(manual,{validity,price:5000}).error);
  }
  for (const price of ['', '-10', '2.5', 'abc']) assert.ok(voucherTerms(manual,{validity:'1d',price}).error);
  assert.deepEqual(voucherTerms(manual,{price:'0',validity:'1H30M'}),{price:0,validity:'1h30m'});
});
