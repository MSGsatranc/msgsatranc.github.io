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
