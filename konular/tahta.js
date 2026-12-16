/* MSG Satranç: diyagram çizici. Taşlar Merida (Fritz tarzı); şahın ve filin üstünde haç yok. */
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
