 
window.q4tick=async()=>{ if(window.q4busy) return; window.q4busy=true; try{
 const Q=JSON.parse(localStorage.Q4); let i=+localStorage.q4i||0;
 if(i>=Q.length){clearInterval(window.q4iv); localStorage.q4log+='DONE\n'; return;}
 const r=await fetch('/api/creation/v4/projects-assets/feeds?caver=2&projectId=958949229308428381&pageSize=10&direction=older&sortType=DESC').then(r=>r.json());
 const W=(r.data.listGroup||[]).flatMap(g=>g.works||[]); const run=W.filter(w=>w.status<50).length;
 if(run<4){ eval(localStorage.kfn); const [n,f,d,p]=Q[i]; const res=await kshot(f,d,p);
   localStorage.q4log+=n+' '+res.slice(0,60)+' run='+run+' '+new Date().toISOString().slice(11,19)+'\n';
   if(!/^BAD/.test(res)) localStorage.q4i=String(i+1); }
 }catch(e){ localStorage.q4log+='ERR '+e+'\n'; } finally{ window.q4busy=false; } };
clearInterval(window.q4iv); window.q4iv=setInterval(window.q4tick,45000); window.q4tick(); 'started'