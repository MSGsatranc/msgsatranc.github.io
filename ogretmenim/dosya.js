// Dosya yükle paneli (deneme). Dosya bilgisayardan çıkmaz; yazısı okunup öğretmene metin olarak gider.
(function(){
const $=id=>document.getElementById(id);
const ENFAZLA=10*1024*1024;
const form=$('yazForm'); if(!form) return;
const kutu=document.createElement('div');
kutu.id='dosyaKutu';
kutu.style.cssText='margin-top:12px;padding:12px;border:2px dashed #C9D7CF;border-radius:12px;background:#FAFBF8';
kutu.innerHTML=`<div class="satir" style="gap:8px;align-items:center;flex-wrap:wrap">
 <button type="button" id="dosyaSec" style="background:#F2C46B;color:#1B1F1D">📎 Dosya yükle</button>
 <span style="font-size:15px;color:#4B5651">Fotoğraf (JPG, PNG) ya da PDF · en fazla 10 MB · Kopyaladığınız resmi Ctrl+V ile de yapıştırabilirsiniz</span>
 <input type="file" id="dosyaGir" accept="image/jpeg,image/png,image/webp,application/pdf" hidden>
</div>
<div id="dosyaDurum" aria-live="polite" style="margin-top:8px;font-size:16px"></div>
<div id="dosyaOn" hidden style="margin-top:10px">
 <div id="dosyaResim" style="max-height:360px;overflow:auto;border-radius:8px;background:#fff;border:1px solid #DDE5E0"></div>
 <label for="dosyaMetin" style="display:block;margin-top:10px">Dosyadan okunan yazı (yanlış okunan yeri düzeltebilirsiniz)</label>
 <textarea id="dosyaMetin" rows="5" style="width:100%;font-size:18px;padding:10px;border-radius:10px;border:2px solid #C9D7CF"></textarea>
 <div class="satir" style="gap:8px;margin-top:8px;flex-wrap:wrap">
  <button type="button" class="ana" id="dosyaGonder">Öğretmene gönder</button>
  <button type="button" id="dosyaKaldir" style="background:#F1ECE1">Dosyayı kaldır</button>
 </div>
 <p style="font-size:14px;color:#4B5651;margin:8px 0 0">Dosya internete yüklenmez, yalnızca bu bilgisayarda açılır. Ders bitince ekrandan silinir.</p>
</div>`;
form.after(kutu);
const durum=m=>{$('dosyaDurum').textContent=m;};
function temizle(){ $('dosyaGir').value=''; $('dosyaResim').innerHTML=''; $('dosyaMetin').value=''; $('dosyaOn').hidden=true; durum(''); }
window.dosyaTemizle=temizle;
$('dosyaSec').onclick=()=>$('dosyaGir').click();
$('dosyaKaldir').onclick=temizle;
function yukle(src){return new Promise((ok,hata)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>hata(new Error('yüklenemedi'));document.head.append(s);});}
let tesOk=null, pdfOk=null;
const tes=()=>tesOk||(tesOk=yukle('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'));
const pdf=()=>pdfOk||(pdfOk=yukle('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js').then(()=>{pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';}));
async function oku(kaynak){
  await tes();
  const s=await Tesseract.recognize(kaynak,'tur',{logger:m=>{if(m.status==='recognizing text')durum('Yazı okunuyor… %'+Math.round(m.progress*100));}});
  return s.data.text.trim();
}
async function isle(d){
  if(!d) return;
  if(d.size>ENFAZLA){ temizle(); durum('Dosya çok büyük. En fazla 10 MB olabilir.'); return; }
  const resim=/^image\/(jpeg|png|webp)$/.test(d.type), belge=d.type==='application/pdf';
  if(!resim&&!belge){ temizle(); durum('Yalnızca fotoğraf (JPG, PNG) ya da PDF yükleyebilirsiniz.'); return; }
  $('dosyaOn').hidden=false; $('dosyaResim').innerHTML=''; $('dosyaMetin').value='';
  try{
    if(resim){
      const u=URL.createObjectURL(d); const im=new Image(); im.src=u; im.alt='Yüklenen fotoğraf'; im.style.cssText='max-width:100%;display:block';
      $('dosyaResim').append(im);
      durum('Fotoğraf açıldı, yazı okunuyor…');
      $('dosyaMetin').value=await oku(d);
    } else {
      durum('PDF açılıyor…'); await pdf();
      const doc=await pdfjsLib.getDocument({data:await d.arrayBuffer()}).promise;
      const n=Math.min(doc.numPages,3); let metin='';
      for(let i=1;i<=n;i++){
        const s=await doc.getPage(i);
        const c=document.createElement('canvas'); const v=s.getViewport({scale:1.6});
        c.width=v.width; c.height=v.height; c.style.cssText='max-width:100%;display:block;border-bottom:1px solid #DDE5E0';
        await s.render({canvasContext:c.getContext('2d'),viewport:v}).promise; $('dosyaResim').append(c);
        let t=(await s.getTextContent()).items.map(x=>x.str).join(' ').trim();
        if(t.length<20){ durum('Sayfa '+i+' taranmış görünüyor, yazı okunuyor…'); t=await oku(c); }
        metin+=(n>1?'[Sayfa '+i+'] ':'')+t+'\n';
      }
      if(doc.numPages>3) metin+='(İlk 3 sayfa okundu.)';
      $('dosyaMetin').value=metin.trim();
    }
    durum($('dosyaMetin').value?'Okundu. Yazıyı kontrol edin, sonra "Öğretmene gönder"e basın.':'Yazı okunamadı. Sorunuzu kutuya kendiniz yazabilirsiniz.');
  }catch(e){ console.error(e); durum('Dosya açılamadı. Sorunuzu kutuya kendiniz yazabilirsiniz.'); }
}
$('dosyaGir').onchange=()=>isle($('dosyaGir').files[0]);
document.addEventListener('paste',e=>{
  const f=[...(e.clipboardData&&e.clipboardData.files||[])].find(x=>/^image\/|^application\/pdf$/.test(x.type));
  if(!f) return; // düz yazı yapıştırma her kutuda olduğu gibi çalışır
  e.preventDefault(); $('dosyaKutu').scrollIntoView({block:'nearest'}); isle(f);
});
$('dosyaGonder').onclick=()=>{
  const m=$('dosyaMetin').value.trim(); if(!m){ durum('Gönderilecek yazı yok.'); return; }
  const g=window.dosyaGonder; if(g&&g(m)) durum('Öğretmene gönderildi.');
  else durum('Öğretmenin görmesi için önce dersi başlatın, sonra yeniden gönderin.');
};
})();
