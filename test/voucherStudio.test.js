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

test('F4 follows the uploaded price palette and largest time unit',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../public/js/voucher-studio.js'),'utf8');
  const {priceColors,activeTime}=vm.runInNewContext(source.slice(source.indexOf('const priceColors'),source.indexOf('function configureRule'))+';({priceColors,activeTime})');
  assert.equal(Object.keys(priceColors).length,10);
  assert.equal(priceColors[3000][0],'#0D9488');
  assert.equal(priceColors[60000][1],'#FEF3C7');
  for(const [input,expected] of [['1w2d3h','9 HARI'],['24h5m','24 JAM'],['1d1h','1 HARI'],['15m','15 MENIT'],['','']]){
    assert.equal(activeTime(input),expected);
  }
});

const loginPage=require('../public/js/hotspot-login-studio');
const model={brand:'WiFi',title:'Halo',intro:'Petunjuk',mode:'dark',cta:'Masuk',plans:'1 Hari',contact:'CS',method:'both'};
test('Hotspot preview has no router action or submitted secrets',()=>{
  const html=loginPage(model,true);
  assert.doesNotMatch(html,/\$\(|name="password"|action=|md5\.js/);
  assert.match(html,/Simulasi selesai/);
});
test('Hotspot export posts through RouterOS and uses its own CHAP helper',()=>{
  const html=loginPage(model,false);
  assert.match(html,/method="post" action="\$\(link-login-only\)"/);
  assert.match(html,/\$\(if chap-id\)<script src="md5.js">/);
  assert.match(html,/id="voucher"/);
  assert.match(html,/id="member"/);
  assert.doesNotMatch(loginPage({...model,method:'member'},false),/<nav>/);
  assert.match(loginPage({...model,method:'voucher'},false),/id="password-row" hidden/);
});
test('Custom text stays inert in HTML and RouterOS templates',()=>{
  const text='<script>alert(1)</script>$(if error)';
  const html=loginPage({...model,title:text,brand:text,plans:text,back:'url(http://invalid)',accent:text},false);
  assert.doesNotMatch(html,/<script>alert|http:\/\/invalid/);
  assert.match(html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;&#36;\(if error\)/);
  assert.equal(html.match(/\$\(if error\)/g).length,1);
});

test('Profile colour takes priority over a matching price and ignores case',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../public/js/voucher-studio.js'),'utf8');
  const match=vm.runInNewContext(source.slice(source.indexOf('const normalize ='),source.indexOf('function configureRule'))+';matchingRule');
  const price={by:'price',match:'5000',color:'#fc6a20'};
  const profile={by:'profile',match:'Sore',color:'#3210ff'};
  assert.equal(match([price,profile],' sore ','5000'),profile);
  assert.equal(match([price,profile],'Pagi','5000'),price);
  assert.equal(match([price,profile],'Pagi','1000'),undefined);
});

test('Hotspot banners are embedded, escaped and available in preview and RouterOS export',()=>{
  const src='data:image/webp;base64,YWJj';
  const data={...model,align:'center',position:'bottom',banners:[{src,alt:'<script>$(error)'},{src,alt:'Promo'},{src:'https://example.org/not-allowed'}]};
  for(const preview of [false,true]){
    const html=loginPage(data,preview);
    assert.match(html,/text-align:center/);
    assert.match(html,/scroll-snap-type:x mandatory/);
    assert.match(html,/1 \/ 2/);
    assert.match(html,/&lt;script&gt;&#36;\(error\)/);
    assert.doesNotMatch(html,/not-allowed/);
    assert.ok(html.indexOf('class="promo"')>html.indexOf('</form>'));
    assert.doesNotMatch(loginPage({...model,banners:[{src}]},preview),/id="next"/);
    assert.doesNotMatch(loginPage(model,preview),/class="promo"/);
  }
});

test('Batch print follows a saved design, explicit choices and saves in another tab',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../views/admin/vouchers.ejs'),'utf8');
  const store=new Map([['butuni.voucher.studio.v1',JSON.stringify({paper:'f4'})]]);
  const options=['studio','cards','simple'].map(value=>({value,textContent:value}));
  const selector={options,value:'cards',querySelector:()=>options[0],
    get selectedOptions(){return options.filter(o=>o.value===this.value);}};
  const label={};
  const link={dataset:{batchPrint:'42'},querySelector:()=>label};
  const listeners={};
  const context={
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    document:{getElementById:()=>selector,querySelectorAll:()=>[link]},
    window:{addEventListener:(event,handler)=>{listeners[event]=handler;}}
  };
  const selection=source.slice(source.indexOf('const studioKey ='),source.indexOf('function onProfileChanged()'));
  const change=source.slice(source.indexOf('function onPrintStyleChanged()'),source.indexOf('function updateStats('));
  vm.runInNewContext(selection+change,context);
  assert.match(link.href,/42\/print\?style=studio/);
  assert.match(options[0].textContent,/F4 tersimpan/);
  selector.value='simple';
  context.onPrintStyleChanged();
  assert.match(link.href,/style=simple/);
  selector.value='cards';
  listeners.pageshow();
  assert.equal(selector.value,'simple');
  store.set('butuni.voucher.batch.style','studio');
  listeners.storage({key:'butuni.voucher.batch.style'});
  assert.match(link.href,/style=studio/);
  assert.equal(label.textContent,'Desain & cetak');
});
