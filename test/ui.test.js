const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ejs = require('ejs');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('All EJS views compile and admin pages share one sidebar handler', () => {
  const files = fs.readdirSync(path.join(__dirname, '../views'), {recursive:true});
  for (const file of files.filter(file => file.endsWith('.ejs'))) {
    const template = read(path.join('views',file));
    ejs.compile(template, {filename:file});
    if (template.includes("partials/sidebar'")) {
      assert.doesNotMatch(template, /function toggleSidebar\s*\(/, file);
    }
  }
});

test('Changing the admin theme synchronizes both selectors and persists', () => {
  const memory = new Map();
  const localStorage = {getItem:key=>memory.get(key), setItem:(key,value)=>memory.set(key,value)};
  function load() {
    const element = () => ({dataset:{},classList:{toggle(key,on){this[key]=on;}}});
    const document = {documentElement:element(),body:element(),querySelectorAll:()=>[],addEventListener(){}};
    const context = {document, localStorage};
    vm.runInNewContext(read('public/js/theme.js'),context);
    return context;
  }
  const first=load();
  assert.equal(first.document.documentElement.dataset.theme,'light');
  first.toggleAppTheme();
  const next=load();
  assert.equal(next.document.documentElement.dataset.theme,'dark');
  assert.equal(next.document.documentElement.classList['light-theme'],false);
  assert.equal(next.document.body.classList['light-theme'],false);
  next.toggleAppTheme();
  assert.equal(load().document.documentElement.dataset.theme,'light');
});

test('PWA caches only anonymous public pages and local assets, never a customer session', async () => {
  const handlers={}, stored=new Map(), requests=[];
  const self={location:{origin:'https://example.org'},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting(){}};
  const cache={put:(key,res)=>stored.set(key,res),match:key=>stored.get(key)};
  const context={
    self, caches:{open:async()=>cache}, URL, Response,
    fetch:async (url,opts)=>{
      requests.push([url,opts]);
      return new Response(url);
    }
  };
  vm.runInNewContext(read('public/sw.js'),context);
  let task;
  handlers.install({waitUntil:promise=>task=promise});
  await task;
  assert.ok(stored.has('/customer/login'));
  for (const [url,options] of requests) {
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    if (!url.startsWith('/customer/')) assert.ok(read('public'+url).length);
  }
  const request={url:self.location.origin+'/customer/dashboard',method:'GET',mode:'navigate'};
  context.fetch=async()=>new Response('private');
  handlers.fetch({request,respondWith:promise=>task=promise});
  assert.equal(await (await task).text(),'private');
  assert.ok(!stored.has('/customer/dashboard'));
  context.fetch=async()=>{throw Error('offline');};
  handlers.fetch({request,respondWith:promise=>task=promise});
  assert.equal(await (await task).text(),'/customer/login');
});

test('Admin navigation has local styles and scripts even without CDN access', () => {
  const files = fs.readdirSync(path.join(__dirname, '../views/admin'), {recursive:true});
  for (const file of files.filter(file => file.endsWith('.ejs'))) {
    const template = read(path.join('views/admin',file));
    assert.doesNotMatch(template, /<(?:script|link)\b[^>]*?(?:src|href)=["']https?:/i, file);
    for (const [,asset] of template.matchAll(/(?:src|href)="(\/vendor\/[^"]+)"/g)) {
      assert.ok(fs.existsSync(path.join(__dirname, '../public',asset)), asset);
    }
  }
  assert.doesNotMatch(read('public/css/admin.css'), /@import.*https?:/);
});
