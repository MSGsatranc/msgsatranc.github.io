/* MSG Satranç: diyagram çizici. Şahın tepesinde haç yok, top var. */
(function(){
const G={Q:'♛',R:'♜',B:'♝',N:'♞',P:'♟',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const KING=c=>'<svg viewBox="0 0 40 40" class="kral" aria-hidden="true"><g fill="'+(c?'#fffaf0':'#1d140c')+'" stroke="'+(c?'#3a2614':'#1d140c')+'" stroke-width="1.6" stroke-linejoin="round"><circle cx="20" cy="7" r="3.4"/><path d="M8 30 L6 14 L14 21 L20 11 L26 21 L34 14 L32 30 Z"/><rect x="7" y="30" width="26" height="5" rx="2"/></g>'+(c?'':'<path d="M10 32.5h20" stroke="#fffaf0" stroke-width="1"/>')+'</svg>';
const BISHOP=w=>'<svg viewBox="0 0 40 40" style="width:74%;height:74%;position:relative;z-index:1" aria-hidden="true"><g fill="'+(w?'#fffaf0':'#1d140c')+'" stroke="'+(w?'#3a2614':'#1d140c')+'" stroke-width="1.6" stroke-linejoin="round"><circle cx="20" cy="6" r="3"/><path d="M20 9 C12 15 12 24 15 28 L25 28 C28 24 28 15 20 9 Z"/><rect x="9" y="29" width="22" height="6" rx="2"/></g><path d="M17 22 L24 15" stroke="'+(w?'#3a2614':'#fffaf0')+'" stroke-width="1.8" stroke-linecap="round"/></svg>';
const F='abcdefgh';
window.ciz=function(el){
  const pos={};(el.dataset.poz||'').split(/\s+/).filter(Boolean).forEach(t=>{const [p,s]=[t[0],t.slice(1)];pos[s]=p});
  const hi=(el.dataset.isaret||'').split(/\s+/).filter(Boolean);
  let h='<div class="tahta" role="img" aria-label="'+(el.dataset.aciklama||'Satranç diyagramı')+'">';
  for(let r=8;r>=1;r--){h+='<span class="lab">'+r+'</span>';
    for(let f=0;f<8;f++){const s=F[f]+r,light=(f+r)%2===0,p=pos[s];
      h+='<span class="kare '+(light?'a':'k')+(hi.includes(s)?' isaret':'')+'">'+(p?(p==='K'||p==='k'?KING(p==='K'):p==='B'||p==='b'?BISHOP(p==='B'):'<span class="tas '+(p===p.toUpperCase()?'b':'s')+'">'+G[p]+'</span>'):'')+'</span>'}}
  h+='<span></span>'+F.split('').map(c=>'<span class="lab">'+c+'</span>').join('')+'</div>';
  if(el.dataset.alt)h+='<p class="alt">'+el.dataset.alt+'</p>';
  el.innerHTML=h};
document.querySelectorAll('[data-poz]').forEach(window.ciz);
})();
