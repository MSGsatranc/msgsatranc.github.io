// Ödevini al: tahta ve ödev listesini WhatsApp'a gönder ya da yazdır (deneme).
(function(){
const $=id=>document.getElementById(id);
const kaydet=$('tahtaKaydet'); if(!kaydet) return;
const stil='font-size:15px;min-height:36px;padding:6px 14px;border:0;border-radius:999px;letter-spacing:0;cursor:pointer';
const wa=document.createElement('button'); wa.type='button'; wa.textContent='💬 WhatsApp\'a gönder'; wa.style.cssText=stil+';background:#25D366;color:#0B2E17';
const yz=document.createElement('button'); yz.type='button'; yz.textContent='🖨 Yazdır'; yz.style.cssText=stil+';background:#F1ECE1;color:#1B1F1D';
const bar=document.createElement('div'); bar.id='tahtaUstBar'; bar.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:0 0 10px';
const teb=$('tebesirBtn');
[teb,kaydet].forEach(b=>{ if(!b) return; b.style.cssText=stil+';background:#F1ECE1;color:#1B1F1D'; });
if(kaydet) kaydet.style.background='#F2C46B';
[teb,kaydet,wa,yz].forEach(b=>b&&bar.append(b));
$('tahta').before(bar);
function metin(){
  const ders=(document.title||'MSG Hocam').trim();
  const satir=[...($('satirlar')?$('satirlar').children:[])].map(x=>x.innerText.trim()).filter(Boolean);
  let l=[]; try{ l=JSON.parse(localStorage.getItem('odev.liste')||'[]'); }catch(e){}
  let t=ders+' · '+new Date().toLocaleDateString('tr-TR')+'\n\n';
  if(satir.length) t+='TAHTA\n'+satir.join('\n')+'\n';
  const kalan=l.filter(o=>!o.bitti);
  if(kalan.length) t+='\nÖDEVLERİM\n'+kalan.map((o,i)=>(i+1)+'. '+(o.ders?o.ders+': ':'')+o.metin+(o.tarih?' (teslim '+o.tarih+')':'')).join('\n')+'\n';
  return (satir.length||kalan.length)?t:'';
}
wa.onclick=()=>{
  let t=metin(); if(!t){ alert('Tahtada henüz yazı yok.'); return; }
  if(t.length>3500) t=t.slice(0,3500)+'\n… (devamı için tahtayı kaydedin)';
  window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener');
};
yz.onclick=()=>{
  const t=metin(); if(!t){ alert('Tahtada henüz yazı yok.'); return; }
  const w=window.open('','_blank'); if(!w) return;
  const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  w.document.write('<!doctype html><meta charset="utf-8"><title>Ödevim</title><body style="font:18px/1.6 Arial,sans-serif;margin:32px;white-space:pre-wrap">'+esc(t)+'<p style="margin-top:28px;font-size:13px;color:#666">MSG Hocam · msghocam.com</p></body>');
  w.document.close(); w.focus(); w.print();
};
})();
// Tahtayı küçült / büyüt ve tahtayı adım adım geri-ileri sar (deneme).
(function(){
const $=id=>document.getElementById(id);
const bar=$('tahtaUstBar'), tahta=$('tahta'), sat=$('satirlar'); if(!bar||!tahta||!sat) return;
const st=document.createElement('style');
st.textContent='#tahta:fullscreen{overflow:auto;padding:28px;font-size:1.5em}#tahta.kucuk #satirlar,#tahta.kucuk #el{display:none}#tahta.kucuk{min-height:0!important;height:auto!important}#sarBar input[type=range]{flex:1;min-width:160px;accent-color:#2F6B4F}#satirlar>.gizli{display:none}';
document.head.append(st);
const tus=(t,a)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.title=a;b.setAttribute('aria-label',a);b.style.cssText='font-size:18px;min-height:36px;min-width:40px;padding:4px 10px;border:0;border-radius:10px;background:#F1ECE1;color:#1B1F1D;cursor:pointer';return b;};
const kc=tus('—','Tahtayı küçült'), by=tus('⛶','Tahtayı büyüt');
const sag=document.createElement('span'); sag.style.cssText='margin-left:auto;display:flex;gap:6px'; sag.append(kc,by); bar.append(sag);
kc.onclick=()=>{const k=tahta.classList.toggle('kucuk'); kc.textContent=k?'▢':'—'; kc.title=k?'Tahtayı aç':'Tahtayı küçült'; kc.setAttribute('aria-label',kc.title);};
by.onclick=()=>{ if(document.fullscreenElement) document.exitFullscreen(); else if(tahta.requestFullscreen) tahta.requestFullscreen().catch(()=>{}); };
document.addEventListener('fullscreenchange',()=>{const f=document.fullscreenElement===tahta; by.title=f?'Küçült (Esc)':'Tahtayı büyüt'; by.setAttribute('aria-label',by.title);});
// Sarma çubuğu
const sb=document.createElement('div'); sb.id='sarBar'; sb.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 0 0';
const geri=tus('◀','Bir adım geri'), ileri=tus('▶','Bir adım ileri'), canli=tus('Canlı','Son duruma dön'); canli.style.fontSize='15px';
const r=document.createElement('input'); r.type='range'; r.min=0; r.max=0; r.value=0; r.setAttribute('aria-label','Tahtayı geri ve ileri sar');
const et=document.createElement('span'); et.style.cssText='font-size:15px;color:#4B5651;min-width:90px';
sb.append(geri,r,ileri,et,canli); tahta.after(sb);
let sonda=true;
const ciz=()=>{const c=[...sat.children]; r.max=c.length; if(sonda) r.value=c.length; const v=+r.value; c.forEach((x,i)=>x.classList.toggle('gizli',i>=v)); et.textContent=c.length?('Adım '+v+' / '+c.length):'Tahta boş'; canli.disabled=sonda; canli.style.opacity=sonda?'.5':'1';};
r.oninput=()=>{sonda=(+r.value===+r.max); ciz();};
geri.onclick=()=>{r.value=Math.max(0,+r.value-1); r.oninput();};
ileri.onclick=()=>{r.value=Math.min(+r.max,+r.value+1); r.oninput();};
canli.onclick=()=>{sonda=true; ciz();};
new MutationObserver(ciz).observe(sat,{childList:true}); ciz();
})();
