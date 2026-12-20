'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const sheet = $('sheet');
  const templates = [...$('ticket-templates').content.querySelectorAll('.ticket')];
  let tickets = [];
  const key = 'butuni.voucher.studio.v1';
  const fields = ['brand','note','color','theme','paper','cols','price','duration'];
  const labels = { heading:'Nama & harga',package:'Profil & durasi',access:'Kode akses',foot:'Catatan' };
  const assets = {logo:'',back:''};
  const pending = new Set();
  let order = Object.keys(labels);
  let drag;
  const message = text => $('message').textContent = text;
  const prop = el => el.type === 'checkbox' ? 'checked' : 'value';
  const validImage = str => typeof str === 'string' && /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(str);
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) {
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

  function design() {
    const paper = $('paper').value;
    sheet.dataset.mode = paper;
    sheet.dataset.theme = $('theme').value;
    $('cols').disabled = paper !== 'a4';
    sheet.style.setProperty('--roll',paper === 'a4' ? '210mm' : paper+'mm');
    sheet.style.setProperty('--cols',$('cols').value);
    const hex = $('color').value;
    const [r,g,b] = hex.slice(1).match(/../g).map(c => {
      const n = parseInt(c,16)/255;
      return n <= .04045 ? n/12.92 : ((n+.055)/1.055)**2.4;
    });
    const light = r*.2126+g*.7152+b*.0722 > .179;
    sheet.style.setProperty('--ink',hex);
    sheet.style.setProperty('--contrast',light ? '#07111d':'#fff');
    sheet.style.setProperty('--code',light ? '#102641':hex);
    sheet.style.setProperty('--image',assets.back ? 'url("'+assets.back+'")':'none');
    let count = 0;
    for (const t of tickets) {
      t.hidden = Boolean($('unused')?.checked && t.dataset.used === '1');
      if (!t.hidden) count++;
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
    $('paper-rule').textContent = paper === 'a4' ? '@page{size:A4 portrait;margin:8mm}' :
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
      localStorage.setItem(key,JSON.stringify({...prefs,...assets,order}));
      message('Desain tersimpan di browser ini.');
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
    const logo = sheet.querySelector('img:not([hidden])');
    if (logo) {
      try { await logo.decode(); }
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
