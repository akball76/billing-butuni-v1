'use strict';

// User text is inserted only as HTML text. Encode dollar signs to avoid RouterOS variable expansion.
function loginPage(data, preview) {
  const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    .replaceAll('$','&#36;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const image = s => /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(s) ? s : '';
  const logo = image(data.logo), back = image(data.back);
  const color = /^#[0-9a-f]{6}$/i.test(data.accent) ? data.accent : '#54e2cb';
  const [r,g,b] = color.slice(1).match(/../g).map(c=>parseInt(c,16)/255);
  const ink = .2126*r**2.2 + .7152*g**2.2 + .0722*b**2.2 > .18 ? '#071928' : '#fff';
  const dark = data.mode !== 'light';
  const tabs = data.method === 'both';
  const member = data.method === 'member';
  const plans = data.plans.split('\n').map(s=>s.trim()).filter(Boolean);
  const align = ['center','right'].includes(data.align) ? data.align : 'left';
  const justify = {center:'center',left:'flex-start',right:'flex-end'}[align];
  const slides = Array.isArray(data.banners) ? data.banners.filter(item=>image(item?.src)).slice(0,5) : [];
  const promo = slides.length ? `<section class="promo" aria-label="Iklan">
    <div class="strip" tabindex="0">${slides.map((item,i)=>`<img src="${item.src}" alt="${esc(item.alt || 'Banner '+(i+1))}">`).join('')}</div>
    ${slides.length>1 ? `<div class="controls"><button type="button" id="prev" aria-label="Iklan sebelumnya">‹</button><span id="number" aria-live="polite">1 / ${slides.length}</span><button type="button" id="next" aria-label="Iklan berikutnya">›</button></div>` : ''}
  </section>` : '';
  const banner = preview ? '' : '$(if error)<p class="error" role="alert">$(error)</p>$(endif)';
  const chap = preview ? '' : '$(if chap-id)<script src="md5.js"></script>$(endif)';
  const submit = preview ? "event.preventDefault(); document.getElementById('info').textContent='Simulasi selesai. Tidak ada data yang dikirim.';" : `
    const secret = member ? password.value : username.value;
    $(if chap-id)
    if (typeof hexMD5 !== 'function') {
      event.preventDefault();
      document.getElementById('info').textContent='Login belum tersedia. Hubungi pengelola WiFi.';
      return;
    }
    document.getElementById('secret').value = hexMD5('$(chap-id)' + secret + '$(chap-challenge)');
    $(else)
    document.getElementById('secret').value = secret;
    $(endif)`;
  return `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>${esc(data.brand)} · WiFi</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px 15px;font:15px/1.45 system-ui,Arial,sans-serif;color:${dark?'#f6fbff':'#102541'};
background:radial-gradient(ellipse at 5% 4%,${color}55,transparent 57%),linear-gradient(140deg,#09213c9c,#07162dd6)${back?',url("'+back+'") center/cover':''},#112c4c}
main{border:1px solid #ffffff36;border-radius:26px;background:${dark?'#0c1e35f5':'#fffffff5'};box-shadow:0 20px 70px #0004;width:min(100%,392px);padding:clamp(18px,5vw,30px);overflow-wrap:anywhere}
header{display:flex;align-items:center;gap:12px;font-weight:750;letter-spacing:.6px}
header img{max-width:104px;max-height:46px;object-fit:contain}
header svg{flex:none;background:${color};color:${ink};border-radius:13px;padding:8px}
h1{font-size:26px;line-height:1.16;letter-spacing:-.8px;margin:23px 0 7px}
p{font-size:14px;margin:7px 0 16px;white-space:pre-line;opacity:.86}
nav{display:flex;padding:4px;gap:4px;border-radius:14px;background:#8095b628;margin:18px 0}
input,button{font:inherit;border:0;color:inherit;width:100%;padding:13px;border-radius:11px}
button{background:transparent;font-size:14px;font-weight:bold;cursor:pointer}
nav button{padding:9px}
button[aria-pressed=true]{background:${dark?'#3a526e':'white'};box-shadow:0 2px 6px #0001}
label{display:block;font-weight:650;font-size:13px;margin-top:13px}
input{background:#849fba12;border:1px solid #8199ae70;margin-top:6px;font-size:16px;font-weight:400}
input:focus{outline:2px solid ${color}}
button[type=submit]{background:${color};color:${ink};margin-top:18px;font-size:16px}
[hidden]{display:none!important}.error{color:${dark?'#ffbcba':'#ae1722'}}
footer,li{border-top:1px solid #8d9cb440;padding-top:10px;font-size:13px}
footer{text-align:center;margin-top:16px}ul{list-style:none;padding:0;margin:18px 0 0}li{padding:8px 0}#info:empty{display:none}
main{min-width:0;text-align:${align}}
header{justify-content:${justify};flex-wrap:wrap}
input,footer{text-align:${align}}
.promo{margin:18px 0 10px}
.strip{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;border-radius:14px;scrollbar-width:none;background:#8095b61a}
.strip::-webkit-scrollbar{display:none}
.strip img{display:block;flex:none;width:100%;aspect-ratio:3/1;object-fit:contain;scroll-snap-align:start;scroll-snap-stop:always}
.controls{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:6px;font-size:12px;font-variant-numeric:tabular-nums}
.controls button{width:40px;padding:2px 0;line-height:28px;font-size:24px;background:#8095b625}
@media(prefers-reduced-motion:no-preference){.strip{scroll-behavior:smooth}}
</style></head><body>
<main>
<header>${logo?'<img src="'+logo+'" alt="">':'<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M2 8Q12 0 22 8M5 12Q12 6 19 12M9 16Q12 13 15 16M12 20h.01"/></svg>'}${esc(data.brand)}</header>
${data.position==='bottom'?'':promo}
<h1>${esc(data.title)}</h1><p>${esc(data.intro)}</p>
${tabs?'<nav><button id="voucher" type="button" aria-pressed="true">Voucher</button><button id="member" type="button" aria-pressed="false">Member</button></nav>':''}
${banner}
<form method="post" ${preview?'':'action="$(link-login-only)"'} autocomplete="off">
${preview?'':'<input type="hidden" name="dst" value="$(link-orig)"><input type="hidden" id="secret" name="password">'}
<label><span id="label">${member?'Username':'Kode voucher'}</span><input id="user" name="username" required autocapitalize="none" spellcheck="false"></label>
<label id="password-row" ${member?'':'hidden'}>Password<input id="pass" type="password" ${member?'required':'disabled'}></label>
<button type="submit">${esc(data.cta)}</button><p id="info" role="status"></p>
</form>
${data.position==='bottom'?promo:''}
${plans.length?'<ul>'+plans.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ul>':''}
${data.contact?'<footer>Bantuan · '+esc(data.contact)+'</footer>':''}
</main>${chap}
<script>
(function(){
  const username=document.getElementById('user'), password=document.getElementById('pass');
  const strip=document.querySelector('.strip');
  if(strip && strip.children.length>1){
    const total=strip.children.length;
    const index=()=>Math.round(strip.scrollLeft/strip.clientWidth);
    function move(step){
      strip.scrollLeft=((index()+step+total)%total)*strip.clientWidth;
    }
    document.getElementById('prev').onclick=()=>move(-1);
    document.getElementById('next').onclick=()=>move(1);
    strip.onscroll=()=>document.getElementById('number').textContent=(index()+1)+' / '+total;
    strip.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){ e.preventDefault(); move(e.key==='ArrowLeft'?-1:1); }
    };
  }
  let member=${member};
  function select(isMember){
    member=isMember;
    document.getElementById('member').setAttribute('aria-pressed',String(member));
    document.getElementById('voucher').setAttribute('aria-pressed',String(!member));
    document.getElementById('label').textContent=member?'Username':'Kode voucher';
    document.getElementById('password-row').hidden=!member;
    password.disabled=!member;
    password.required=member;
    password.value='';
    username.value='';
    username.focus();
  }
  if(document.getElementById('voucher')){
    document.getElementById('voucher').onclick=()=>select(false);
    document.getElementById('member').onclick=()=>select(true);
  }
  ${preview ? "document.querySelector('button[type=submit]').onclick" : "document.querySelector('form').onsubmit"}=function(event){${submit}
  };
})();
</script></body></html>`;
}

if (typeof module !== 'undefined') module.exports = loginPage;
else (() => {
  const $ = id=>document.getElementById(id);
  const fields = ['align','position','brand','title','intro','accent','mode','method','cta','plans','contact'];
  const key = 'butuni.hotspot.v1';
  const assets = {logo:'',back:''};
  const banners = [];
  const notice = text => $('message').textContent = text;
  const values = () => ({...assets,banners,...Object.fromEntries(fields.map(id=>[id,$(id).value]))});
  const refresh = () => document.querySelector('iframe').srcdoc = loginPage(values(),true);
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) {
      if (Array.isArray(saved.banners)) banners.push(...saved.banners.filter(item=>
        typeof item?.src==='string' && /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(item.src)).slice(0,5));
      for (const id of fields) if (typeof saved[id]==='string') $(id).value=saved[id];
      for (const id of Object.keys(assets)) if (typeof saved[id]==='string') assets[id]=saved[id];
    }
  } catch { notice('Desain tersimpan tidak terbaca.'); }
  let timer;
  $('options').onsubmit = e=>e.preventDefault();
  for (const id of fields) $(id).oninput=()=>{
    notice('');clearTimeout(timer);timer=setTimeout(refresh,140);
  };
  function update() {
    notice('');
    refresh();
  }
  function drawSlides() {
    $('slides').replaceChildren();
    banners.forEach((item,index)=>{
      const row=document.createElement('li');
      const img=document.createElement('img');
      img.src=item.src;
      img.alt='Banner '+(index+1);
      const actions=document.createElement('div');
      for (const [label,delta] of [['↑',-1],['↓',1],['Hapus',0]]) {
        const button=document.createElement('button');
        button.type='button';
        button.textContent=label;
        button.setAttribute('aria-label',(delta===0?'Hapus':delta<0?'Naikkan':'Turunkan')+' banner '+(index+1));
        button.disabled=!banners[index+delta];
        button.onclick=()=>{
          banners.splice(index,1);
          if(delta) banners.splice(index+delta,0,item);
          drawSlides();
          update();
        };
        actions.append(button);
      }
      const alt=document.createElement('input');
      alt.maxLength=100;
      alt.placeholder='Deskripsi banner '+(index+1);
      alt.setAttribute('aria-label',alt.placeholder);
      alt.value=item.alt || '';
      alt.oninput=()=>{item.alt=alt.value; clearTimeout(timer);timer=setTimeout(update,150);};
      row.append(img,actions,alt);
      $('slides').append(row);
    });
  }
  async function resize(file,id){
    if(file.size>2097152 || !['image/png','image/webp','image/jpeg'].includes(file.type)) throw Error();
    const img=await createImageBitmap(file);
    const ratio=Math.min(1,({logo:300,back:1200,banners:900})[id]/Math.max(img.width,img.height));
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(img.width*ratio));c.height=Math.max(1,Math.round(img.height*ratio));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    img.close();
    return c.toDataURL('image/webp',.82);
  }
  for (const id of ['logo','back','banners']) {
    if(id!=='banners') $('clear-'+id).onclick=()=>{assets[id]='';update();};
    $(id).onchange=async()=>{
      const files=Array.from($(id).files);
      if(!files.length) return;
      $(id).value='';
      if(id==='banners' && files.length+banners.length>5) return notice('Maksimal 5 banner. Hapus banner lama atau pilih lebih sedikit gambar.');
      const buttons=['download','save','reset','logo','back','banners','clear-back','clear-logo'];
      for(const button of buttons) $(button).disabled=true;
      try {
        if(id==='banners'){
          const added=[];
          for(const file of files) added.push({src:await resize(file,id),alt:''});
          banners.push(...added);
          drawSlides();
        }else assets[id]=await resize(files[0],id);
        update();
      } catch {notice('Pilih PNG, JPEG atau WebP hingga 2 MB per gambar.');}
      finally {for(const button of buttons) $(button).disabled=false;}
    };
  }
  drawSlides();
  for(const id of ['mobile','desktop']) $(id).onclick=()=>{
    $('preview').classList.toggle('wide',id==='desktop');
    for(const mode of ['mobile','desktop']) $(mode).setAttribute('aria-pressed',String(mode===id));
  };
  $('save').onclick=()=>{
    if (!$('options').reportValidity()) return;
    try {localStorage.setItem(key,JSON.stringify(values()));notice('Desain tersimpan di browser ini.');}
    catch {notice('Gagal menyimpan. Coba gambar lebih kecil.');}
  };
  $('reset').onclick=()=>{
    if(confirm('Hapus desain login tersimpan?')) {localStorage.removeItem(key);location.reload();}
  };
  $('download').onclick=()=>{
    if (!$('options').reportValidity()) return;
    const file=new Blob([loginPage(values(),false)],{type:'text/html;charset=utf-8'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(file);a.download='login.html';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    notice('login.html · '+Math.ceil(file.size/1024)+' KB. Simpan salinan folder Hotspot lama sebelum memasang.');
  };
  refresh();
})();
