/* MSG Satranç: diyagram çizici. Taşlar Merida (Fritz tarzı); Staunton: şahın tepesinde haç, filde eğik çentik. */
(function(){
const BASE=(document.currentScript&&document.currentScript.src)?new URL('../gorseller/taslar/',document.currentScript.src).href:'/gorseller/taslar/';
const TAS=p=>'<img class="tasimg" alt="" draggable="false" src="'+BASE+(p===p.toUpperCase()?'w':'b')+p.toUpperCase()+'.svg">';
const F='abcdefgh';
window.ciz=function(el){
  const pos={};(el.dataset.poz||'').split(/\s+/).filter(Boolean).forEach(t=>{const [p,s]=[t[0],t.slice(1)];pos[s]=p});
  const hi=(el.dataset.isaret||'').split(/\s+/).filter(Boolean);
  let h='<div class="tahta" role="img" aria-label="'+(el.dataset.aciklama||'Satranç diyagramı')+'">';
  for(let r=8;r>=1;r--){h+='<span class="lab">'+r+'</span>';
    for(let f=0;f<8;f++){const s=F[f]+r,light=(f+r)%2===0,p=pos[s];
      h+='<span class="kare '+(light?'a':'k')+(hi.includes(s)?' isaret':'')+'">'+(p?TAS(p):'')+'</span>'}}
  h+='<span></span>'+F.split('').map(c=>'<span class="lab">'+c+'</span>').join('')+'</div>';
  if(el.dataset.alt)h+='<p class="alt">'+el.dataset.alt+'</p>';
  el.innerHTML=h};
document.querySelectorAll('[data-poz]').forEach(window.ciz);
})();

/* Büyütme: her diyagramın köşesinde "Büyüt" düğmesi; ekranın tamamında büyük gösterir */
(function(){
  if(!document.getElementById('buyutStil')){const st=document.createElement('style');st.id='buyutStil';st.textContent=
  '.diyagram{position:relative}.kart .diyagram{flex:0 1 420px;width:min(420px,100%)}'+
  '.buyutBtn{display:block;margin:8px auto 0;border:0;border-radius:999px;background:#1f6b3a;color:#fff;font:800 14px Nunito,sans-serif;padding:6px 12px;cursor:pointer;min-height:34px}'+
  '.buyutBtn:hover,.buyutBtn:focus-visible{background:#1f6b3a}'+
  '.buyukPerde{position:fixed;inset:0;z-index:9999;background:rgba(20,16,12,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px}'+
  '.buyukPerde .ic{width:min(94vw,calc(94vh - 90px));max-width:none}'+
  '.buyukPerde .tahta{background:#3a2614}.buyukPerde .lab{font-size:clamp(12px,2.2vmin,22px);color:#f4ead8}.buyukPerde .tahta{grid-template-columns:clamp(16px,3vmin,30px) repeat(8,1fr)}'+
  '.buyukPerde .alt{color:#f4ead8;font-size:clamp(15px,2.4vmin,24px)}'+
  '.buyukPerde .kapat{border:0;border-radius:999px;background:#ffc83d;color:#2b1d10;font:800 18px Nunito,sans-serif;padding:10px 24px;cursor:pointer;min-height:46px}';
  document.head.appendChild(st)}
  let acik=null,odak=null;
  function kapat(){if(acik){acik.remove();acik=null;document.body.style.overflow='';odak&&odak.focus()}}
  function ac(el){
    odak=document.activeElement;
    const p=document.createElement('div');p.className='buyukPerde';p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.setAttribute('aria-label',(el.dataset.aciklama||'Diyagram')+' büyük görünüm');
    const ic=document.createElement('div');ic.className='ic';
    ['poz','isaret','alt','aciklama'].forEach(k=>{if(el.dataset[k])ic.dataset[k]=el.dataset[k]});
    window.ciz(ic);
    const b=document.createElement('button');b.type='button';b.className='kapat';b.textContent='✕ Kapat';b.onclick=kapat;
    p.append(ic,b);p.addEventListener('click',e=>{if(e.target===p)kapat()});
    document.body.appendChild(p);document.body.style.overflow='hidden';acik=p;b.focus();
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')kapat()});
  document.querySelectorAll('[data-poz]').forEach(el=>{
    if(el.querySelector('.buyutBtn'))return;
    const b=document.createElement('button');b.type='button';b.className='buyutBtn';b.textContent='⛶ Büyüt';
    b.setAttribute('aria-label',(el.dataset.aciklama||'Diyagram')+': büyük göster');
    b.onclick=e=>{e.stopPropagation();ac(el)};
    el.appendChild(b);
    el.querySelector('.tahta')&&el.querySelector('.tahta').addEventListener('click',()=>ac(el));
    el.querySelector('.tahta')&&(el.querySelector('.tahta').style.cursor='zoom-in');
  });
})();
