/* MSG Satranç · Terim sözlüğü
   Sayfadaki satranç terimlerinin altını noktalı çizgiyle çizer. Fare kelimenin üstüne gelince
   (telefonda kelimeye dokununca) kısa bir açıklama gösterir. Her terim sayfada bir kez işaretlenir.
   Kullanım: sayfanın sonuna <script src="../sozluk.js"></script> (yolu sayfaya göre ayarlayın). */
(function(){
const S={
 'şah':'Oyunun en önemli taşı. Şah alınamaz; şaha saldırıya "şah çekmek" denir ve şah hemen kurtarılmalıdır.',
 'şah çekmek':'Rakibin şahına saldırmak. Şah çekilen taraf bir sonraki hamlede şahını kurtarmak zorundadır.',
 'mat':'Şah saldırı altında ve kurtulmanın hiçbir yolu yok. Mat eden oyunu kazanır.',
 'pat':'Sıra gelen tarafın şahı saldırı altında değil ama yapabileceği hiçbir kurallı hamle yok. Oyun berabere biter.',
 'rok':'Şah ile kalenin aynı hamlede birlikte oynadığı özel hamle. Şah kaleye doğru iki kare gider, kale şahın üstünden atlayıp yanına geçer.',
 'kısa rok':'Şahın h kalesi tarafına yaptığı rok. Notasyonda O-O yazılır.',
 'uzun rok':'Şahın a kalesi tarafına yaptığı rok. Notasyonda O-O-O yazılır.',
 'geçerken alma':'Başlangıç karesinden iki kare ilerleyen piyonu, yanındaki rakip piyon hemen bir sonraki hamlede sanki bir kare ilerlemiş gibi alabilir.',
 'terfi':'Son yatağa ulaşan piyonun vezir, kale, fil ya da ata dönüşmesi.',
 'açmaz':'Bir taş hareket ederse arkasındaki daha değerli taş ya da şah saldırıya açılır. Bu yüzden öndeki taş kıpırdayamaz ya da kıpırdamamalıdır.',
 'çatal':'Bir taşın aynı anda iki ya da daha fazla rakip taşa saldırması. Rakip hepsini birden kurtaramaz.',
 'şiş':'Bir taşın aynı hat üzerindeki iki rakip taşa saldırması. Öndeki değerli taş kaçınca arkadaki alınır.',
 'çifte şah':'İki taşın aynı anda şah çekmesi. Çifte şahtan kurtulmanın tek yolu şahı kaçırmaktır.',
 'açarak şah':'Bir taş çekilince arkasındaki kale, fil ya da vezirin rakip şaha şah çekmesi.',
 'feda':'Daha büyük bir kazanç ya da mat için bilerek taş vermek.',
 'gambit':'Açılışta hızlı gelişim ya da saldırı için bilerek piyon (bazen taş) vermek.',
 'merkez':'Tahtanın ortasındaki d4, e4, d5 ve e5 kareleri. Merkezi tutan taraf taşlarını daha rahat oynatır.',
 'kanat':'Tahtanın sağ ya da sol yarısı. Şah kanadı e–h, vezir kanadı a–d dikeyleridir.',
 'dikey':'Tahtada aşağıdan yukarıya uzanan sıra. a’dan h’ye kadar sekiz dikey vardır.',
 'yatay':'Tahtada soldan sağa uzanan sıra. 1’den 8’e kadar sekiz yatay vardır.',
 'çapraz':'Aynı renkteki karelerin çapraz olarak dizildiği hat. Filler çapraz gider.',
 'notasyon':'Hamleleri harf ve sayılarla yazma yöntemi. Örnek: Af3, atın f3 karesine gittiğini gösterir.',
 'fen':'Bir konumu tek satırla yazmanın yolu. Hangi taşın nerede olduğunu ve sıranın kimde olduğunu gösterir.',
 'pgn':'Bütün bir oyunun hamlelerini saklayan dosya biçimi.',
 'açılış':'Oyunun ilk bölümü. Taşlar geliştirilir, merkez tutulur ve şah güvenliğe alınır.',
 'oyun ortası':'Açılıştan sonra gelen bölüm. Plan yapılır, saldırı ve savunma başlar.',
 'oyun sonu':'Tahtada az taş kaldığı bölüm. Şah da savaşa katılır, piyonların terfisi önem kazanır.',
 'geçer piyon':'Önünde ve yanındaki dikeylerde onu durduracak rakip piyon olmayan piyon.',
 'karenin kuralı':'Rakip şah, piyonun önündeki kareye (karenin içine) girebiliyorsa piyonu terfi etmeden yakalar.',
 'opozisyon':'İki şahın arasında bir kare kalacak şekilde karşı karşıya durması. Sırası olmayan taraf avantajlıdır.',
 'zugzwang':'Hamle yapmak zorunda olmanın zarar verdiği durum. Pas geçmek mümkün olsa konum bozulmazdı.',
 'arka sıra matı':'Kendi piyonlarının arkasında sıkışan şaha son yatayda kale ya da vezirle verilen mat.',
 'boğulmuş mat':'Kendi taşlarıyla çevrili şaha atla verilen mat.',
 'çoban matı':'Vezir ve filin f7 (ya da f2) karesine birlikte saldırmasıyla dört hamlede verilen mat.',
 'beraberlik':'Kimsenin kazanmadığı sonuç. Pat, üç kez tekrar, 50 hamle kuralı, yetersiz materyal ya da anlaşmayla olur.',
 'üç kez tekrar':'Aynı konum aynı oyuncunun sırasında üç kez oluşursa oyuncu beraberlik isteyebilir.',
 '50 hamle kuralı':'Son 50 hamlede hiç taş alınmadıysa ve piyon oynanmadıysa beraberlik istenebilir.',
 'yetersiz materyal':'Tahtada mat edecek kadar taş kalmaması. Örneğin şah ile şah, ya da şah ve fil ile şah. Oyun berabere biter.',
 'materyal':'Tahtadaki taşların toplam değeri. Piyon 1, at 3, fil 3, kale 5, vezir 9 puan sayılır.',
 'gelişim':'Taşları başlangıç karelerinden çıkarıp oyuna sokmak.',
 'batarya':'Aynı hatta arka arkaya dizilen iki uzun menzilli taş. Örneğin aynı dikeyde iki kale ya da çaprazda fil ile vezir.',
 'saptırma':'Rakip taşı önemli bir görevden uzaklaştırmak için zorlamak.',
 'profilaksi':'Rakibin planını o plan başlamadan önlemek.',
 'değişim':'Bir taşı rakibin eşit değerdeki taşıyla karşılıklı almak.',
 'tempo':'Bir hamlelik zaman. Saatli oyunda ise oyunun süresi: 3+2, her oyuncuya 3 dakika ve her hamlede 2 saniye ekleme demektir.',
 'elo':'Oyuncunun gücünü gösteren puan. Kazandıkça artar, kaybettikçe azalır.',
 'ukd':'Ulusal Kuvvet Derecesi. Türkiye Satranç Federasyonu’nun oyunculara verdiği puan.',
 'fide':'Dünya Satranç Federasyonu.',
 'isviçre sistemi':'Her turda benzer puandaki oyuncuların eşleştiği turnuva sistemi. Kimse turnuvadan elenmez.',
 'stockfish':'Dünyanın en güçlü satranç programlarından biri. Konumları ve hamleleri denetlemek için kullanılır.',
 'freestyle':'Arka sıradaki taşların her oyunda karışık dizildiği satranç türü. Chess960 da denir.',
 'lucena':'Kale oyun sonunda piyonlu tarafın kazandığı ünlü konum. Kazanmanın yolu "köprü kurmak"tır.',
 'philidor':'Kale oyun sonunda savunan tarafın beraberliği tuttuğu ünlü konum.'
};
const TERIM=Object.keys(S).sort((a,b)=>b.length-a.length);
const harf='A-Za-zÇĞİIÖŞÜçğıiöşüâîû';
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const kucuk=s=>s.toLocaleLowerCase('tr');
const RE=new RegExp('(^|[^'+harf+'])('+TERIM.map(t=>esc(t).replace(/i/g,'[iİ]').replace(/ı/g,'[ıI]').replace(/ş/g,'[şŞ]').replace(/ç/g,'[çÇ]').replace(/ö/g,'[öÖ]').replace(/ü/g,'[üÜ]').replace(/ğ/g,'[ğĞ]')).join('|')+')(?=['+harf+']*)','gi');
const st=document.createElement('style');
st.textContent='.terim{border-bottom:2px dotted currentColor;cursor:help;outline:none}.terim:focus{background:rgba(255,200,61,.35);border-radius:3px}'+
 '#terimKutu{position:absolute;z-index:9999;max-width:300px;background:#2b1d10;color:#fff;font:600 14px/1.45 Nunito,system-ui,sans-serif;padding:10px 12px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);display:none}'+
 '#terimKutu b{display:block;color:#ffc83d;margin-bottom:2px}';
document.head.appendChild(st);
const kutu=document.createElement('div');kutu.id='terimKutu';kutu.setAttribute('role','tooltip');document.body.appendChild(kutu);
const kullanildi=new Set();
const ATLA=['SCRIPT','STYLE','BUTTON','A','INPUT','TEXTAREA','SELECT','svg','SVG','CODE','H1','TITLE','LABEL'];
function isle(node){
  const w=document.createTreeWalker(node,NodeFilter.SHOW_TEXT,{acceptNode:n=>{
    for(let p=n.parentElement;p&&p!==node.parentElement;p=p.parentElement){
      if(ATLA.includes(p.tagName)||p.classList.contains('terim')||p.classList.contains('tahta')||p.id==='terimKutu'||p.closest('[data-sozluk="yok"],#durum,#hamleler,.saat,#tahta,.sekme,.ctl,.tempo,.sev,.renk,#terfi'))return NodeFilter.FILTER_REJECT}
    return n.nodeValue.trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});
  const list=[];while(w.nextNode())list.push(w.currentNode);
  list.forEach(t=>{const s=t.nodeValue;RE.lastIndex=0;let m,son=0,frag=null;
    while((m=RE.exec(s))){const k=kucuk(m[2]);if(kullanildi.has(k)||!S[k])continue;kullanildi.add(k);
      frag=frag||document.createDocumentFragment();const bas=m.index+m[1].length;
      frag.appendChild(document.createTextNode(s.slice(son,bas)));
      const sp=document.createElement('span');sp.className='terim';sp.tabIndex=0;sp.dataset.terim=k;sp.textContent=m[2];frag.appendChild(sp);son=bas+m[2].length}
    if(frag){frag.appendChild(document.createTextNode(s.slice(son)));t.parentNode.replaceChild(frag,t)}})}
function goster(el){const k=el.dataset.terim;kutu.innerHTML='<b></b><span></span>';kutu.firstChild.textContent=k.charAt(0).toLocaleUpperCase('tr')+k.slice(1);kutu.lastChild.textContent=S[k];
  kutu.style.display='block';const r=el.getBoundingClientRect(),kw=kutu.offsetWidth,kh=kutu.offsetHeight;
  let x=r.left+window.scrollX+r.width/2-kw/2;x=Math.max(8+window.scrollX,Math.min(x,window.scrollX+document.documentElement.clientWidth-kw-8));
  let y=r.top+window.scrollY-kh-8;if(y<window.scrollY+4)y=r.bottom+window.scrollY+8;
  kutu.style.left=x+'px';kutu.style.top=y+'px'}
function gizle(){kutu.style.display='none'}
document.addEventListener('mouseover',e=>{const t=e.target.closest&&e.target.closest('.terim');if(t)goster(t)});
document.addEventListener('mouseout',e=>{if(e.target.closest&&e.target.closest('.terim'))gizle()});
document.addEventListener('focusin',e=>{if(e.target.classList&&e.target.classList.contains('terim'))goster(e.target)});
document.addEventListener('focusout',gizle);
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.terim');if(t){e.preventDefault();kutu.style.display==='block'&&kutu.dataset.k===t.dataset.terim?gizle():(goster(t),kutu.dataset.k=t.dataset.terim)}else gizle()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')gizle()});
const kok=document.querySelector('main')||document.body;
isle(kok);
// sonradan eklenen metinler (ör. bilgi kutuları) için
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{const e=n.nodeType===1?n:n.parentElement;if(e&&!e.classList.contains('terim')&&e.id!=='terimKutu'&&!e.closest('#tahta,#durum,#hamleler,.saat'))isle(e)}))).observe(kok,{childList:true,subtree:true});
window.MSGSozluk=S;
})();
