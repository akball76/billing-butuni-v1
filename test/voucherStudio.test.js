const test = require('node:test');
const assert = require('node:assert/strict');
const ejs = require('ejs');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');

function render(count) {
  return ejs.renderFile(path.join(__dirname,'../views/admin/voucher_studio.ejs'), {
    company:'Butuni & Co',contact:'',batch:{id:7,profile_name:'WiFi',validity:'2h',price:5000},
    vouchers:Array.from({length:count},(_,i)=>({code:'user'+i,password:i===0?'user0':'<&>',used_at:i?'2026-01-01':null}))
  });
}

test('Designer handles shared codes and separate escaped passwords',async()=>{
  const page = await render(2);
  assert.match(page,/Kode akses/);
  assert.match(page,/2 jam/);
  assert.equal((page.match(/class="pass"/g)||[]).length,1);
  assert.match(page,/&lt;&amp;&gt;/);
  assert.match(page,/data-used="1"/);
  assert.doesNotMatch(page,/id="chunk"/);
});

test('Large batches have a final printable range and no missing cards',async()=>{
  const page = await render(121);
  assert.match(page,/Urutan 121 – 121 dari 121/);
  assert.equal((page.match(/class="ticket"/g)||[]).length,121);
  assert.doesNotMatch(await render(120), /id="chunk"/);
});

test('QR payload preserves special characters and refuses non-HTTPS destinations',()=>{
  const js = fs.readFileSync(path.join(__dirname,'../public/js/voucher-studio.js'),'utf8');
  const canvas = {width:0};
  const elements = {qr:{checked:true},target:{value:'https://wifi.example.org/login'}};
  const ticket = {querySelector:key=>key==='canvas'?canvas:{textContent:key==='.user'?'A+B':'p&1#'}};
  let link;
  const run = () => vm.runInNewContext(js.slice(js.indexOf('function qr()'),js.indexOf('async function image('))+';qr()',{
    $:id=>elements[id],URL,URLSearchParams,tickets:[ticket],sheet:{querySelectorAll:()=>[canvas]},
    QRCode:{toCanvas:(c,url)=>{link=url;c.width=100;}},message:()=>{}
  });
  assert.equal(run(),true);
  assert.equal(new URL(link).searchParams.get('username'),'A+B');
  assert.equal(new URL(link).searchParams.get('password'),'p&1#');
  for (const invalid of ['http://wifi.example.org/login','https://wifi.example.org/login?x=1','https://wifi.example.org/other']) {
    elements.target.value=invalid;
    assert.equal(run(),false);
    assert.equal(canvas.width,0);
  }
});
