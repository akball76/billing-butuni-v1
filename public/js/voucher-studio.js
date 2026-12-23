'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const sheet = $('sheet');
  const templates = [...$('ticket-templates').content.querySelectorAll('.ticket')];
  let tickets = [];
  const key = 'butuni.voucher.studio.v1';
  const fields = ['thanks','dns','quota','wa','brand','note','color','theme','paper','cols','price','duration'];
  const labels = { heading:'Nama & harga',package:'Profil & durasi',access:'Kode akses',foot:'Catatan' };
  const assets = {logo:'',back:''};
  let rules = [];
  const pending = new Set();
  let order = Object.keys(labels);
  let drag;
  const message = text => $('message').textContent = text;
  const prop = el => el.type === 'checkbox' ? 'checked' : 'value';
  const validImage = str => typeof str === 'string' && /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(str);
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) {
      if (Array.isArray(saved.rules)) rules = saved.rules.filter(r =>
        ['profile','price'].includes(r?.by) && typeof r.match === 'string' && /^#[a-f0-9]{6}$/i.test(r.color));
      for (const id of fields) {
        const el = $(id);
        const value = saved[id];
        if (typeof value !== typeof el[prop(el)]) continue;
        if (el.options && ![...el.options].some(o=>o.value === value)) continue;
        el[prop(el)] = value;
      }
      for (const id of Object.keys(assets)) if (validImage(saved[id])) assets[id] = saved[id];
      if (Array.isArray(saved.order) && [...saved.order].sort().join() === [...order].sort().join()) order = saved.order;
    }
  } catch { message('Preferensi tidak bisa dimuat. Desain awal digunakan.'); }

  function move(from,to) {
    if (from < 0 || to < 0 || to >= order.length) return;
    order.splice(to,0,order.splice(from,1)[0]);
    renderOrder();
  }
  function renderOrder() {
    $('blocks').replaceChildren();
    order.forEach((id,index) => {
      sheet.style.setProperty('--'+id,index);
      const row = document.createElement('div');
      row.textContent = '⠿ ' + labels[id];
      row.draggable = true;
      row.ondragstart = event => { drag = index; event.dataTransfer.setData('text/plain',id); };
      row.ondragend = () => { drag = undefined; };
      row.ondragover = event => event.preventDefault();
      row.ondrop = event => {
        event.preventDefault();
        if (Number.isInteger(drag)) move(drag,index);
        drag = undefined;
      };
      for (const delta of [-1,1]) {
        const button = document.createElement('button');
        button.textContent = delta === -1 ? '↑' : '↓';
        button.setAttribute('aria-label',(delta === -1 ? 'Naikkan ' : 'Turunkan ') + labels[id]);
        button.disabled = !order[index+delta];
        button.onclick = () => move(index,index+delta);
        row.append(button);
      }
      $('blocks').append(row);
    });
  }

  const priceColors = {
    1000:['#0284C7','#E0F2FE'],2000:['#7C3AED','#EDE9FE'],3000:['#0D9488','#CCFBF1'],
    5000:['#EA580C','#FFEDD5'],10000:['#DB2777','#FCE7F3'],15000:['#16A34A','#DCFCE7'],
    20000:['#2563EB','#DBEAFE'],30000:['#E11D48','#FFE4E6'],60000:['#D97706','#FEF3C7'],
    50000:['#9333EA','#F3E8FF']
  };
  function activeTime(text) {
    const w = text.match(/(\d+)w/i), d = text.match(/(\d+)d/i);
    if (w || d) return (Number(w?.[1] || 0)*7 + Number(d?.[1] || 0)) + ' HARI';
    const h = text.match(/(\d+)h/i), m = text.match(/(\d+)m/i);
    return h ? h[1]+' JAM' : m ? m[1]+' MENIT' : '';
  }
  const normalize = text => text.trim().toLowerCase();
  function matchingRule(list, profile, price) {
    return list.find(r => r.by === 'profile' && normalize(r.match) === normalize(profile))
      || list.find(r => r.by === 'price' && r.match === price);
  }
  function configureRule() {
    const by = $('by').value;
    const current = sheet.dataset[by];
    $('match-label').textContent = by === 'price' ? 'Harga tanpa pemisah' : 'Nama profil';
    $('match').inputMode = by === 'price' ? 'numeric' : 'text';
    $('match').value = current;
    const options = new Set([current,...rules.filter(r=>r.by===by).map(r=>r.match)]);
    if (by === 'price') Object.keys(priceColors).forEach(value=>options.add(value));
    $('matches').replaceChildren(...Array.from(options, value => new Option(value,value)));
    $('tint').value = rules.find(r=>r.by===by && normalize(r.match)===normalize(current))?.color
      || priceColors[sheet.dataset.price]?.[0] || '#0284c7';
  }
  function listRules() {
    $('rules').replaceChildren();
    rules.forEach((rule,index) => {
      const row = document.createElement('div');
      const edit = document.createElement('button');
      edit.textContent = rule.by==='price' ? 'Rp '+Number(rule.match).toLocaleString('id-ID') : rule.match;
      edit.style.borderLeft = '12px solid '+rule.color;
      edit.title = 'Edit warna';
      edit.onclick = () => {
        $('by').value = rule.by;
        configureRule();
        $('match').value = rule.match;
        $('tint').value = rule.color;
      };
      const remove = document.createElement('button');
      remove.textContent = 'Hapus';
      remove.onclick = () => { rules.splice(index,1); listRules(); configureRule(); design(); message('Klik Simpan desain untuk menyimpan perubahan.'); };
      row.append(edit,remove);
      $('rules').append(row);
    });
  }
  $('by').onchange = configureRule;
  $('apply-rule').onclick = () => {
    const by = $('by').value;
    let match = $('match').value.trim();
    if (!match || (by==='price' && !/^\d{1,12}$/.test(match))) {
      message('Isi nama profil atau harga dalam angka tanpa titik.'); $('match').focus(); return;
    }
    if (by==='price') match = String(Number(match));
    rules = rules.filter(r=>r.by!==by || normalize(r.match)!==normalize(match));
    rules.push({by,match,color:$('tint').value});
    listRules(); design();
    message('Warna diterapkan pada batch yang cocok. Klik Simpan desain untuk menyimpan.');
  };
  configureRule();
  listRules();

  function compactCard(t,compact) {
    const canvas = t.querySelector('canvas');
    const parent = t.querySelector(compact ? '.mini-side' : '.access');
    if (parent !== canvas.parentNode) parent.append(canvas);
    if (!compact) return;
    const logo = t.querySelector('.mini-logo');
    logo.hidden = !assets.logo;
    if (assets.logo && logo.src !== assets.logo) logo.src = assets.logo;
    const name = t.querySelector('.mini-name');
    name.hidden = !!assets.logo;
    name.textContent = $('brand').value;
    t.querySelector('.mini-price').hidden = !$('price').checked;
    t.querySelector('.mini-meta b').textContent = $('brand').value;
    t.querySelector('.mini-meta strong').textContent = $('dns').value ? ' | '+$('dns').value : '';
    const time = $('duration').checked && activeTime(sheet.dataset.validity);
    t.querySelector('.mini-time').hidden = !time;
    t.querySelector('.mini-time b').textContent = time || '';
    t.querySelector('.mini-quota').textContent = $('quota').value;
    t.querySelector('.mini-limits').hidden = !time && !$('quota').value;
    t.querySelector('.mini-footer span').textContent = [$('thanks').value.trim(),$('wa').value.trim()].filter(Boolean).join(' · ');
    const code = t.querySelector('.mini-credentials');
    code.style.fontSize = (code.textContent.length > 26 ? 8 : code.textContent.length > 12 ? 10 : 12)+'px';
  }

  function design() {
    const paper = $('paper').value;
    const compact = paper === 'f4';
    $('compact-options').hidden = !compact;
    for (const id of ['style-row','note-row','ordering']) $(id).hidden = compact;
    $('back').parentElement.hidden = compact;
    $('clear-back').hidden = compact;
    const rule = matchingRule(rules,sheet.dataset.profile,sheet.dataset.price);
    const colors = rule ? [rule.color,rule.color+'25'] : priceColors[sheet.dataset.price] || priceColors[1000];
    $('palette').hidden = !compact && (paper !== 'a4' || $('theme').value === 'mono');
    $('context-color').textContent = sheet.dataset.profile+' · Rp '+Number(sheet.dataset.price).toLocaleString('id-ID')
      +' · '+(rule ? 'Warna '+(rule.by==='profile'?'profil':'harga') : 'Warna bawaan');
    sheet.style.setProperty('--accent',colors[0]);
    sheet.style.setProperty('--soft',colors[1]);
    sheet.dataset.mode = paper;
    sheet.dataset.theme = $('theme').value;
    $('cols').disabled = paper !== 'a4';
    sheet.style.setProperty('--roll',paper === 'a4' ? '210mm' : paper+'mm');
    sheet.style.setProperty('--cols',$('cols').value);
    const hex = rule?.color || $('color').value;
    const [r,g,b] = hex.slice(1).match(/../g).map(c => {
      const n = parseInt(c,16)/255;
      return n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4;
    });
    const light = r*.2126+g*.7152+b*.0722 > .179;
    sheet.style.setProperty('--ink',hex);
    sheet.style.setProperty('--contrast',light ? '#07111d':'#fff');
    sheet.style.setProperty('--code',light ? '#102641':hex);
    sheet.style.setProperty('--dns-ink',rule && light ? '#102641' : colors[0]);
    sheet.style.setProperty('--image',assets.back ? 'url("'+assets.back+'")':'none');
    let count = 0;
    for (const t of tickets) {
      t.hidden = Boolean($('unused')?.checked && t.dataset.used === '1');
      if (!t.hidden) count++;
      compactCard(t,compact);
      t.querySelector('.brand').textContent = $('brand').value;
      t.querySelector('.note').textContent = $('note').value;
      for (const id of ['price','duration']) t.querySelector('.'+id).hidden = !$(id).checked;
      const logo = t.querySelector('.logo');
      logo.hidden = !assets.logo;
      if (!assets.logo) logo.removeAttribute('src');
      else if (logo.src !== assets.logo) logo.src = assets.logo;
    }
    $('count').textContent = count+' / '+tickets.length+' voucher';
    $('print').disabled = !count || pending.size > 0;
    const format = compact ? 'F4 · 215 × 330 mm · 5 kolom' : paper === 'a4' ? 'A4 · '+$('cols').value+' kolom' : 'Termal '+paper+' mm';
    $('print-guide').textContent = 'Cetak '+format+' · Skala 100% · Matikan header dan footer browser. Aktifkan grafik latar untuk cetak berwarna.';
    $('paper-rule').textContent = compact ? '@page{size:215mm 330mm;margin:4mm}' : paper === 'a4' ? '@page{size:A4 portrait;margin:8mm}' :
      '@page{size:'+paper+'mm '+(paper==='58' ? 110:100)+'mm;margin:3mm}';
  }

  function qr() {
    const enabled = $('qr').checked;
    try {
      const url = enabled ? new URL($('target').value) : null;
      if (url && (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/login')) throw Error();
      for (const ticket of tickets) {
        const canvas = ticket.querySelector('canvas');
        canvas.hidden = !enabled;
        if (!enabled) { canvas.width = 0; continue; }
        const username = ticket.querySelector('.user').textContent;
        const password = ticket.querySelector('.pass')?.textContent ?? username;
        url.search = new URLSearchParams({username,password});
        if (url.href.length > 220) throw Error();
        QRCode.toCanvas(canvas,url.href,{margin:4,scale:5,errorCorrectionLevel:'M'},err=>{if (err) throw err;});
        if (!canvas.width) throw Error();
      }
      return true;
    } catch {
      for (const c of sheet.querySelectorAll('canvas')) { c.hidden = true; c.width = 0; }
      message('QR belum siap. Masukkan alamat HTTPS yang berakhir dengan /login tanpa parameter. Periksa panjang alamat dan kode.');
      return false;
    }
  }

  async function image(id) {
    const file = $(id).files[0];
    if (!file) return;
    pending.add(id);
    $(id).disabled = true;
    design();
    try {
      if (file.size > 2097152 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error();
      const bitmap = await createImageBitmap(file);
      const ratio = Math.min(1,(id === 'logo' ? 256 : 960)/Math.max(bitmap.width,bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width*ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height*ratio));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      bitmap.close();
      assets[id] = canvas.toDataURL('image/webp',.85);
      message('');
    } catch { message('Gambar gagal dibaca. Gunakan PNG, JPEG atau WebP hingga 2 MB.'); }
    finally { pending.delete(id); $(id).disabled = false; $(id).value = ''; design(); }
  }

  for (const id of ['back','logo']) {
    $(id).onchange = () => image(id);
    $('clear-'+id).onclick = () => { if (!pending.has(id)) { assets[id] = ''; design(); } };
  }
  for (const id of [...fields,'unused']) if ($(id)) $(id).oninput = () => { message(''); design(); };
  $('target').oninput = $('qr').onchange = () => { message(''); qr(); };
  $('save').onclick = () => {
    if (pending.size) return message('Tunggu proses gambar selesai.');
    const prefs = Object.fromEntries(fields.map(id => [id,$(id)[prop($(id))]]));
    try {
      localStorage.setItem(key,JSON.stringify({...prefs,...assets,order,rules}));
      localStorage.setItem('butuni.voucher.batch.style','studio');
      message('Desain tersimpan dan dipilih untuk cetak batch di browser ini.');
    } catch { message('Gagal menyimpan. Periksa ruang penyimpanan atau gunakan gambar lebih kecil.'); }
  };
  $('reset').onclick = () => {
    if (!confirm('Hapus desain tersimpan di browser ini?')) return;
    try { localStorage.removeItem(key); location.reload(); } catch { message('Tidak dapat menghapus desain.'); }
  };
  $('print').onclick = async () => {
    if (!qr()) { $('qr-section').open = true; $('target').focus(); return; }
    if (pending.size) return;
    await document.fonts.ready;
    if ($('paper').value === 'f4' && tickets.some(t => !t.hidden && [...t.querySelectorAll('.mini,.mini-left,.mini-side,.mini-head,.mini-footer')].some(el => el.scrollWidth > el.clientWidth+1 || el.scrollHeight > el.clientHeight+1))) {
      message('Teks melebihi kartu F4. Pendekkan isian atau pilih A4 untuk kode panjang.');
      return;
    }
    const logos = sheet.querySelectorAll($('paper').value==='f4' ? '.mini-logo:not([hidden])' : '.logo:not([hidden])');
    if (logos.length) {
      try { await Promise.all([...logos].map(img=>img.decode())); }
      catch { message('Logo belum siap dicetak. Pilih ulang gambar.'); return; }
    }
    window.print();
  };
  function loadChunk() {
    const start = Number($('chunk')?.value || 0);
    tickets = templates.slice(start,start+120).map(t => t.cloneNode(true));
    sheet.replaceChildren(...tickets);
    message('');
    design();
    qr();
  }
  if ($('chunk')) $('chunk').onchange = loadChunk;
  renderOrder();
  loadChunk();
})();
