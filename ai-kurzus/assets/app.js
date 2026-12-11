(function(){
'use strict';
var KS=window.AK.kurzusok;
var SKEY='ai-kurzus-v1';
var $=function(s){return document.querySelector(s)};
var main=$('#main'),side=$('#side');

/* ---------- segédek ---------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function norm(v){if(!v||typeof v!=='object'||!v.done||typeof v.done!=='object')v={done:{}};
  v.quiz=(v.quiz&&typeof v.quiz==='object')?v.quiz:{};v.bm=(v.bm&&typeof v.bm==='object')?v.bm:{};
  v.days=Array.isArray(v.days)?v.days.filter(function(d){return /^\d{4}-\d{2}-\d{2}$/.test(d)}).slice(-400):[];
  v.last=(typeof v.last==='string'&&/^[a-z0-9-]+\/[a-z0-9-]+$/.test(v.last))?v.last:'';return v}
function load(){try{return norm(JSON.parse(localStorage.getItem(SKEY)))}catch(e){return norm(null)}}
function save(p){try{localStorage.setItem(SKEY,JSON.stringify(p))}catch(e){}}
var prog=load();
function toast(t){var el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toast._t);toast._t=setTimeout(function(){el.classList.remove('on')},2200)}
function key(k,l){return k.id+'/'+l.id}
var BOX=[0,1,3,7,21]; /* ismétlési időközök napokban (Leitner-dobozok) */
function ymd(d){var m=d.getMonth()+1,x=d.getDate();return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(x<10?'0':'')+x}
function addDay(){var t=ymd(new Date());if(prog.days.indexOf(t)<0){prog.days.push(t);prog.days=prog.days.slice(-400)}}
function streak(){var set={};prog.days.forEach(function(d){set[d]=1});var d=new Date(),n=0;if(!set[ymd(d)])d.setDate(d.getDate()-1);
  while(set[ymd(d)]){n++;d.setDate(d.getDate()-1)}return n}
function recQuiz(k,l,ok){var q=prog.quiz[key(k,l)]||{b:0,d:0,n:0,ok:0};q.n=(q.n||0)+1;if(ok){q.ok=(q.ok||0)+1;q.b=Math.min(4,(q.b||0)+1)}else q.b=0;
  q.d=Date.now()+BOX[q.b]*86400000;prog.quiz[key(k,l)]=q;addDay();save(prog);updProg()}
function dueList(){var now=Date.now(),out=[];KS.forEach(function(k){k.leckek.forEach(function(l){var q=prog.quiz[key(k,l)];if(q&&l.q&&q.d<=now)out.push({k:k,l:l,d:q.d})})});
  out.sort(function(a,b){return a.d-b.d});return out}
function total(){var n=0;KS.forEach(function(k){n+=k.leckek.length});return n}
function doneCount(){var n=0;KS.forEach(function(k){k.leckek.forEach(function(l){if(prog.done[key(k,l)])n++})});return n}
function updProg(){var t=total(),d=doneCount();$('#prog-bar').style.width=(t?d/t*100:0)+'%';$('#prog-txt').textContent=d+' / '+t+' lecke';
  var c=$('#streak'),sn=streak(),du=dueList().length;if(c){var tx=[];if(sn)tx.push(sn+' napos sorozat');if(du)tx.push(du+' ismétlés');c.hidden=!tx.length;c.textContent=tx.join(' · ')}}

/* ---------- elrendezés ---------- */
var NW=168,NH=70;
function lin(i,k,m,w){return k<=1?m+w/2:m+i*(w/(k-1))}
function layout(l,portrait){
  var n=l.n.length,mode=l.mod||'flow',pos={},W,H,nw,nh=NH,fs;
  if(!portrait){
    W=1000;H=540;fs=15;nw=NW;
    if(mode==='flow'){
      if(n<=4){for(var i=0;i<n;i++)pos[l.n[i][0]]=[lin(i,n,110,780),270]}
      else{var top=Math.ceil(n/2);if(top>=6)nw=136;
        for(var i=0;i<n;i++){
          if(i<top)pos[l.n[i][0]]=[lin(i,top,110,780),160];
          else pos[l.n[i][0]]=[lin(top-1-(i-top),top,110,780),380];
        }}
    }else if(mode==='hub'||mode==='cycle'){
      nw=150;
      for(var i=0;i<n;i++){
        if(mode==='hub'){
          if(i===0){pos[l.n[0][0]]=[500,270];continue}
          var a=-Math.PI/2+(i-1)*2*Math.PI/(n-1);
        }else var a=-Math.PI/2+i*2*Math.PI/n;
        pos[l.n[i][0]]=[500+Math.cos(a)*335,270+Math.sin(a)*195];
      }
    }else if(mode==='layers'){
      nw=440;nh=56;
      for(var i=0;i<n;i++)pos[l.n[i][0]]=[500,lin(i,n,50,440)];
    }else if(mode==='split'){
      nw=170;var m=n-2;
      pos[l.n[0][0]]=[115,270];pos[l.n[n-1][0]]=[885,270];
      for(var i=1;i<n-1;i++)pos[l.n[i][0]]=[500,m===1?270:lin(i-1,m,70,400)];
    }
  }else{
    W=500;fs=17;nw=230;nh=66;
    if(mode==='flow'||mode==='layers'){
      if(mode==='layers')nw=420;
      for(var i=0;i<n;i++)pos[l.n[i][0]]=[250,50+i*108];
      H=50+(n-1)*108+60;
    }else if(mode==='hub'){
      nw=210;var m=n-1,up=Math.ceil(m/2),dn=m-up,r1=Math.ceil(up/2),r2=Math.ceil(dn/2),cy=50+110*r1;
      pos[l.n[0][0]]=[250,cy];
      for(var i=1;i<=m;i++){
        if(i<=up){var j=i-1,r=Math.floor(j/2),single=(r===r1-1&&up%2===1);pos[l.n[i][0]]=[single?250:(j%2?375:125),50+110*r]}
        else{var j=i-up-1,r=Math.floor(j/2),single=(r===r2-1&&dn%2===1);pos[l.n[i][0]]=[single?250:(j%2?375:125),cy+110*(r+1)]}
      }
      H=cy+110*r2+60;
    }else if(mode==='cycle'){
      nw=210;var half=Math.ceil(n/2);
      for(var i=0;i<n;i++){
        if(i<half)pos[l.n[i][0]]=[125,50+110*i];
        else pos[l.n[i][0]]=[375,50+110*(half-1-(i-half))];
      }
      H=50+110*(half-1)+60;
    }else if(mode==='split'){
      nw=210;var m=n-2,rows=Math.ceil(m/2);
      pos[l.n[0][0]]=[250,50];
      for(var i=1;i<n-1;i++){var j=i-1,r=Math.floor(j/2),c=j%2;
        var inRow=(r===rows-1&&m%2===1)?1:2;
        pos[l.n[i][0]]=[inRow===1?250:(c?375:125),50+110*(r+1)];}
      pos[l.n[n-1][0]]=[250,50+110*(rows+1)];H=50+110*(rows+1)+60;
    }
    H=Math.max(H,420);
  }
  return {pos:pos,W:W||500,H:H,nw:nw,nh:nh,fs:fs};
}
function wrap(t,max){var w=String(t).split(' '),lines=[],cur='';
  w.forEach(function(x){if((cur+' '+x).trim().length<=max)cur=(cur+' '+x).trim();else{if(cur)lines.push(cur);cur=x}});
  if(cur)lines.push(cur);
  if(lines.length>2){lines=[lines[0],lines.slice(1).join(' ')]}
  return lines}
function clip(p,q,nw,nh,pad){ // p középpontból q felé a téglalap széle
  var dx=q[0]-p[0],dy=q[1]-p[1];if(!dx&&!dy)return p.slice();
  var hw=nw/2+pad,hh=nh/2+pad,t=Math.min(dx?hw/Math.abs(dx):1e9,dy?hh/Math.abs(dy):1e9);
  return [p[0]+dx*t,p[1]+dy*t]}

/* ---------- diagram ---------- */
function edgesOf(l){
  if(l.e)return l.e;
  var n=l.n,ids=n.map(function(x){return x[0]}),e=[],mode=l.mod||'flow';
  if(mode==='hub'){for(var i=1;i<ids.length;i++)e.push([ids[0],ids[i]])}
  else if(mode==='split'){for(var i=1;i<ids.length-1;i++){e.push([ids[0],ids[i]]);e.push([ids[i],ids[ids.length-1]])}}
  else{for(var i=0;i<ids.length-1;i++)e.push([ids[i],ids[i+1]]);if(mode==='cycle')e.push([ids[ids.length-1],ids[0]])}
  return e}
var NS='http://www.w3.org/2000/svg';
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function edgePath(a,b,L,hasRev){
  var pa=L.pos[a],pb=L.pos[b];if(!pa||!pb)return null;
  var p1=clip(pa,pb,L.nw,L.nh,4),p2=clip(pb,pa,L.nw,L.nh,8),cx=(p1[0]+p2[0])/2,cy=(p1[1]+p2[1])/2;
  if(hasRev){var dx=p2[0]-p1[0],dy=p2[1]-p1[1],d=Math.hypot(dx,dy)||1;cx+=-dy/d*34;cy+=dx/d*34}
  return 'M'+p1[0].toFixed(1)+' '+p1[1].toFixed(1)+' Q'+cx.toFixed(1)+' '+cy.toFixed(1)+' '+p2[0].toFixed(1)+' '+p2[1].toFixed(1)}
function drawScene(svg,l,L,sc){
  var E=edgesOf(l),set={},on={},go=sc.go||[];
  E=E.slice();E.forEach(function(e){set[e[0]+'>'+e[1]]=1});
  go.forEach(function(g){if(!set[g[0]+'>'+g[1]]){set[g[0]+'>'+g[1]]=1;E.push([g[0],g[1]])}});
  (sc.on||[]).forEach(function(i){on[i]=1});
  go.forEach(function(g){on[g[0]]=1;on[g[1]]=1});
  var any=Object.keys(on).length>0;
  var h='<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#94a3b8"/></marker><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>';
  h+='<g class="'+(any?'dim':'')+'">';
  var hotE={};go.forEach(function(g){hotE[g[0]+'>'+g[1]]=1});
  E.forEach(function(e){
    var d=edgePath(e[0],e[1],L,set[e[1]+'>'+e[0]]);if(!d)return;
    var hot=hotE[e[0]+'>'+e[1]];
    h+='<path class="e'+(hot?' hot':'')+'" d="'+d+'" marker-end="url(#'+(hot?'ah':'ar')+')" style="color:var(--acc)"/>'});
  l.n.forEach(function(n){
    var p=L.pos[n[0]];if(!p)return;
    var lines=wrap(n[1],Math.floor(L.nw/(L.fs*.56))),hot=on[n[0]];
    var lh=L.fs*1.2,sub=n[2]?1:0,th=lines.length*lh+(sub?L.fs*.95:0),y0=p[1]-th/2+lh*.78;
    h+='<g class="n k-'+(n[3]||'x')+(hot?' hot':'')+'"><rect x="'+(p[0]-L.nw/2)+'" y="'+(p[1]-L.nh/2)+'" width="'+L.nw+'" height="'+L.nh+'" rx="14"/>';
    lines.forEach(function(t,i){h+='<text class="l" x="'+p[0]+'" y="'+(y0+i*lh).toFixed(1)+'" font-size="'+L.fs+'">'+esc(t)+'</text>'});
    if(sub){var sf=Math.max(L.fs*.62,Math.min(L.fs*.78,(L.nw-14)/(n[2].length*.55)));
      h+='<text class="s" x="'+p[0]+'" y="'+(y0+lines.length*lh+L.fs*.1).toFixed(1)+'" font-size="'+sf.toFixed(1)+'">'+esc(n[2])+'</text>'}
    h+='</g>'});
  h+='</g>';
  go.forEach(function(g,gi){
    var rev=set[g[1]+'>'+g[0]],d=edgePath(g[0],g[1],L,rev);if(!d)return;
    var lab=g[2]||'',w=Math.max(0,lab.length*(L.fs*.52)+16);
    h+='<g class="pk" style="color:var(--acc)"><g>';
    h+='<circle r="'+(L.fs*.5)+'" cx="0" cy="0"/>';
    if(lab)h+='<rect x="'+(-w/2)+'" y="'+(-L.fs*1.9)+'" width="'+w+'" height="'+(L.fs*1.35)+'" rx="'+(L.fs*.67)+'"/><text x="0" y="'+(-L.fs*.93)+'" font-size="'+(L.fs*.8)+'">'+esc(lab)+'</text>';
    if(reduce){var pt=d.match(/Q\S+ \S+ (\S+) (\S+)/);h+='<animateTransform attributeName="transform" type="translate" values="'+(pt?pt[1]+' '+pt[2]:'0 0')+'" dur="1s" fill="freeze"/>'}
    else h+='<animateMotion dur="'+(1.5+gi*.2)+'s" begin="-'+(gi*.55).toFixed(2)+'s" repeatCount="indefinite" path="'+d+'" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1"/>';
    h+='</g></g>'});
  svg.setAttribute('viewBox','0 0 '+L.W+' '+L.H);
  svg.innerHTML=h;
}

/* ---------- lejátszó ---------- */
var P=null; // aktuális lejátszó állapot
function stopSpeech(){try{window.speechSynthesis&&speechSynthesis.cancel()}catch(e){}}
function huVoice(){try{var v=speechSynthesis.getVoices();for(var i=0;i<v.length;i++)if(/^hu/i.test(v[i].lang))return v[i]}catch(e){}return null}
function stopPlayer(){if(P){clearTimeout(P.st.t);stopSpeech();window.removeEventListener('keydown',P.key);window.removeEventListener('resize',P.rs);P=null}}
function mountPlayer(host,k,l){
  stopPlayer();
  var S=l.s,st={i:0,play:false,voice:true,speed:1,seen:{0:1},portrait:window.innerWidth<640,t:null};
  var hasSpeech=!!(window.speechSynthesis&&window.SpeechSynthesisUtterance);
  host.innerHTML='<div class="stage"><svg role="img" aria-label="'+esc(l.cim)+' — interaktív diagram"></svg></div>'
   +'<div class="cap" aria-live="polite"><div class="no"></div><div class="tx"></div></div>'
   +'<div class="steps" role="group" aria-label="Jelenetek"></div>'
   +'<div class="ctl"><button type="button" data-a="prev">◀ Vissza</button><button type="button" class="go" data-a="play">▶ Lejátszás</button><button type="button" data-a="next">Tovább ▶</button><span class="sp"></span>'
   +(hasSpeech?'<button type="button" class="tog" data-a="voice" aria-pressed="true" title="Magyar narráció a böngésző hangjával">🔊 Hang</button>':'')
   +'<button type="button" class="tog" data-a="speed" title="Sebesség">1×</button></div>'
   +'<div class="warn" hidden></div>';
  var svg=host.querySelector('svg'),no=host.querySelector('.no'),tx=host.querySelector('.tx'),stepsEl=host.querySelector('.steps'),warn=host.querySelector('.warn');
  var btn=function(a){return host.querySelector('[data-a="'+a+'"]')};
  S.forEach(function(_,i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label',(i+1)+'. jelenet');b.onclick=function(){st.play=false;go(i)};stepsEl.appendChild(b)});
  function paint(){
    drawScene(svg,l,layout(l,st.portrait),S[st.i]);
    no.textContent=(st.i+1)+' / '+S.length+(S[st.i].c?' · '+S[st.i].c:'');
    tx.textContent=S[st.i].t;
    [].forEach.call(stepsEl.children,function(b,i){b.className=(i===st.i?'on ':'')+(st.seen[i]?'seen':'')});
    btn('prev').disabled=st.i===0;
    btn('next').disabled=st.i===S.length-1;
    btn('play').textContent=st.play?'⏸ Szünet':(st.i===S.length-1?'↻ Újra':'▶ Lejátszás');
  }
  function finish(){if(!prog.done[key(k,l)]){prog.done[key(k,l)]=1;addDay();save(prog);updProg();renderSide();toast('Lecke kész ✓')}}
  function speakOrWait(){
    clearTimeout(st.t);stopSpeech();if(!st.play)return;
    var text=S[st.i].t,next=function(){if(!st.play)return;if(st.i<S.length-1){go(st.i+1)}else{st.play=false;finish();paint()}};
    var v=hasSpeech&&st.voice?huVoice():null;
    if(hasSpeech&&st.voice&&v){
      var u=new SpeechSynthesisUtterance(text);u.voice=v;u.lang=v.lang;u.rate=st.speed;
      var done=false,fin=function(){if(done)return;done=true;clearTimeout(st.t);st.t=setTimeout(next,450)};
      u.onend=fin;u.onerror=fin;speechSynthesis.speak(u);
      st.t=setTimeout(fin,Math.max(6000,text.length*140/st.speed)); // biztonsági tartalék
    }else{
      if(hasSpeech&&st.voice&&!v){warn.hidden=false;warn.textContent='Ezen az eszközön nincs magyar hang, ezért felolvasás nélkül, olvasási tempóban lépkedek. A szöveg végig látszik.'}
      st.t=setTimeout(next,Math.max(3800,text.length*62)/st.speed);
    }
  }
  function go(i){
    st.i=Math.max(0,Math.min(S.length-1,i));st.seen[st.i]=1;
    if(st.i===S.length-1&&!st.play)finish();
    paint();speakOrWait();
  }
  function toggle(){
    if(st.play){st.play=false;clearTimeout(st.t);stopSpeech();paint();return}
    if(st.i===S.length-1)st.i=0;
    st.play=true;st.seen[st.i]=1;paint();speakOrWait();
  }
  host.addEventListener('click',function(e){
    var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a;
    if(a==='prev'){st.play=false;go(st.i-1)}
    else if(a==='next'){st.play=false;go(st.i+1)}
    else if(a==='play')toggle();
    else if(a==='voice'){st.voice=!st.voice;b.setAttribute('aria-pressed',st.voice);b.textContent=st.voice?'🔊 Hang':'🔇 Néma';if(st.play)speakOrWait()}
    else if(a==='speed'){st.speed=st.speed===1?1.25:st.speed===1.25?1.5:1;b.textContent=st.speed+'×';if(st.play)speakOrWait()}
  });
  var keyH=function(e){
    if(/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||'')))return;
    if(e.key==='ArrowRight'){st.play=false;go(st.i+1)}
    else if(e.key==='ArrowLeft'){st.play=false;go(st.i-1)}
    else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
  };
  var rs=function(){var p=window.innerWidth<640;if(p!==st.portrait){st.portrait=p;paint()}};
  window.addEventListener('keydown',keyH);window.addEventListener('resize',rs);
  P={st:st,key:keyH,rs:rs};
  if(hasSpeech&&speechSynthesis.onvoiceschanged!==undefined)speechSynthesis.onvoiceschanged=function(){};
  paint();
}

/* ---------- oldalak ---------- */
function find(kid,lid){for(var i=0;i<KS.length;i++){if(KS[i].id===kid){for(var j=0;j<KS[i].leckek.length;j++)if(KS[i].leckek[j].id===lid)return {k:KS[i],l:KS[i].leckek[j],i:j}}}return null}
function kdone(k){var n=0;k.leckek.forEach(function(l){if(prog.done[key(k,l)])n++});return n}
function renderSide(){
  var q=(side.dataset.q||'').toLowerCase(),cur=location.hash.split('/');
  var h='<a class="home-link'+(cur.length<3&&cur[0]!=='ismetles'?' on':'')+'" href="#/">⌂ Kezdőlap</a><a class="home-link'+(cur[0]==='ismetles'?' on':'')+'" href="#/ismetles">↻ Ismétlés</a><input class="search" id="q" type="search" placeholder="Lecke keresése…" aria-label="Lecke keresése" value="'+esc(side.dataset.q||'')+'">';
  KS.forEach(function(k,ki){
    var open=q||cur[2]===k.id||(cur.length<3&&ki===0&&false);
    var ls=k.leckek.filter(function(l){return !q||l.cim.toLowerCase().indexOf(q)>=0});
    if(q&&!ls.length)return;
    h+='<div class="kur acc-'+k.szin+(open?' open':'')+'" data-k="'+esc(k.id)+'"><button type="button"><span class="num">'+(ki+1)+'</span><span class="mt">'+esc(k.cim)+'<br><span class="mp">'+kdone(k)+' / '+k.leckek.length+' lecke</span></span><span class="chev">▶</span></button><div class="lv">';
    ls.forEach(function(l){var d=prog.done[key(k,l)];
      h+='<a href="#/l/'+esc(k.id)+'/'+esc(l.id)+'" class="'+(d?'done ':'')+(cur[2]===k.id&&cur[3]===l.id?'on':'')+'"><span class="ck">'+(d?'✓':'')+'</span><span>'+esc(l.cim)+'</span></a>'});
    h+='</div></div>'});
  side.innerHTML=h;
  var qi=$('#q');qi.addEventListener('input',function(){side.dataset.q=qi.value;var pos=qi.selectionStart;renderSide();var n=$('#q');n.focus();n.setSelectionRange(pos,pos)});
}
side.addEventListener('click',function(e){
  var b=e.target.closest('.kur>button');if(b){b.parentNode.classList.toggle('open');return}
  if(e.target.closest('a'))closeMenu()});
function closeMenu(){side.classList.remove('open');$('#scrim').classList.remove('on');$('#menu-btn').setAttribute('aria-expanded','false')}
$('#menu-btn').onclick=function(){var o=side.classList.toggle('open');$('#scrim').classList.toggle('on',o);this.setAttribute('aria-expanded',o)};
$('#scrim').onclick=closeMenu;

function ring(d,t,c){var r=15,L=2*Math.PI*r,f=t?d/t:0;
  return '<svg class="ring" viewBox="0 0 40 40" width="44" height="44" aria-hidden="true"><circle cx="20" cy="20" r="'+r+'" fill="none" stroke="#e2e8f0" stroke-width="4"/><circle cx="20" cy="20" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="4" stroke-linecap="round" stroke-dasharray="'+(f*L).toFixed(1)+' '+L.toFixed(1)+'" transform="rotate(-90 20 20)"/></svg>'}
function card(k,i){var d=kdone(k),n=k.leckek.length,first=k.leckek.filter(function(l){return !prog.done[key(k,l)]})[0]||k.leckek[0];
  return '<a class="card acc-'+k.szin+'" href="#/l/'+esc(k.id)+'/'+esc(first.id)+'"><div class="ch"><h3>'+esc(k.cim)+'</h3>'+ring(d,n,'var(--acc)')+'</div><p>'+esc(k.leiras)+'</p><div class="meta">'+n+' lecke · '+d+' kész'+(d===n?' ✓':'')+'</div></a>'}
function byId(id){for(var i=0;i<KS.length;i++)if(KS[i].id===id)return KS[i];return null}
function nextUndone(k){return k.leckek.filter(function(l){return !prog.done[key(k,l)]})[0]}
function home(){
  stopPlayer();
  var T=total(),D=doneCount(),sn=streak(),du=dueList(),h='<div class="hero"><div class="eyebrow">Magyar, narrált, interaktív</div><h1>Tanulj <em>mozgó</em> diagramokkal</h1><p>Minden lecke egy rövid, felolvasott animáció: nézed, ahogy a kérések, adatok és üzenetek vándorolnak a rendszer elemei között. Nincs regisztráció, a haladásod csak a böngésződben marad.</p>';
  h+='<div class="stats"><div><b>'+KS.length+'</b><span>kurzus</span></div><div><b>'+T+'</b><span>lecke</span></div><div><b>'+D+'</b><span>kész</span></div><div><b>'+sn+'</b><span>napos sorozat</span></div></div></div>';
  /* folytatás és ismétlés */
  var lp=prog.last&&find.apply(null,prog.last.split('/')),act='';
  if(lp&&!prog.done[prog.last])act+='<a class="act acc-'+lp.k.szin+'" href="#/l/'+esc(lp.k.id)+'/'+esc(lp.l.id)+'"><span class="al">Folytasd</span><b>'+esc(lp.l.cim)+'</b><span>'+esc(lp.k.cim)+'</span></a>';
  else if(lp){var nl=lp.k.leckek[lp.i+1]||nextUndone(lp.k);if(nl)act+='<a class="act acc-'+lp.k.szin+'" href="#/l/'+esc(lp.k.id)+'/'+esc(nl.id)+'"><span class="al">Következő</span><b>'+esc(nl.cim)+'</b><span>'+esc(lp.k.cim)+'</span></a>'}
  act+='<a class="act acc-gold" href="#/ismetles"><span class="al">Ismétlés</span><b>'+(du.length?du.length+' kérdés esedékes':'Nincs esedékes kérdés')+'</b><span>Amit megválaszoltál, a megfelelő időközönként újra elétted lesz.</span></a>';
  h+='<div class="acts">'+act+'</div>';
  /* útvonalak */
  h+='<h2 class="sec">Tanulási útvonalak</h2><div class="paths">';
  (window.AK.utak||[]).forEach(function(u){var ks=u.k.map(byId).filter(Boolean),t=0,d=0;ks.forEach(function(k){t+=k.leckek.length;d+=kdone(k)});
    var nx=null;for(var i=0;i<ks.length&&!nx;i++){var l=nextUndone(ks[i]);if(l)nx={k:ks[i],l:l}}
    h+='<div class="path"><div class="pt"><b>'+esc(u.cim)+'</b><span>'+d+' / '+t+'</span></div><p>'+esc(u.leiras)+'</p><div class="pb"><i style="width:'+(t?d/t*100:0)+'%"></i></div><div class="pk2">'+ks.map(function(k){return '<a class="pill acc-'+k.szin+(kdone(k)===k.leckek.length?' dn':'')+'" href="#/l/'+esc(k.id)+'/'+esc(k.leckek[0].id)+'">'+esc(k.cim)+'</a>'}).join('')+'</div>'+(nx?'<a class="go2" href="#/l/'+esc(nx.k.id)+'/'+esc(nx.l.id)+'">Tovább: '+esc(nx.l.cim)+' →</a>':'<span class="go2 fin">Útvonal teljesítve ✓</span>')+'</div>'});
  h+='</div>';
  /* könyvjelzők */
  var bm=[];KS.forEach(function(k){k.leckek.forEach(function(l){if(prog.bm[key(k,l)])bm.push({k:k,l:l})})});
  if(bm.length){h+='<h2 class="sec">Könyvjelzők</h2><div class="bms">'+bm.map(function(x){return '<a class="bm acc-'+x.k.szin+'" href="#/l/'+esc(x.k.id)+'/'+esc(x.l.id)+'">★ '+esc(x.l.cim)+'<span>'+esc(x.k.cim)+'</span></a>'}).join('')+'</div>'}
  h+='<h2 class="sec">Minden kurzus</h2><div class="cards">';
  KS.forEach(function(k,i){h+=card(k,i)});
  h+='</div><div class="tools"><b>Haladás mentése</b><span>A haladás csak ebben a böngészőben él. Mentsd el fájlba, hogy másik eszközön vagy törlés után is megvan.</span><div><button type="button" id="exp">Mentés fájlba</button><button type="button" id="imp">Betöltés fájlból</button><input type="file" id="impf" accept="application/json,.json" hidden></div></div>';
  h+='<div class="note">Saját magyar tananyag: a szövegeket, a jeleneteket és a diagramokat külön írtuk. Oktatási célú összefoglalók, a szolgáltatások működése idővel változhat.</div>';
  main.innerHTML=h;document.title='AI-kurzus — narrált, interaktív leckék magyarul';renderSide();window.scrollTo(0,0);
  $('#exp').onclick=function(){try{var b=new Blob([JSON.stringify(prog)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='ai-kurzus-haladas-'+ymd(new Date())+'.json';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},500);toast('Mentve')}catch(e){toast('A mentés nem sikerült')}};
  $('#imp').onclick=function(){$('#impf').click()};
  $('#impf').onchange=function(){var f=this.files[0];if(!f)return;if(f.size>2e6){toast('A fájl túl nagy');return}
    var r=new FileReader();r.onload=function(){try{var v=norm(JSON.parse(r.result));
      /* csak ismert leckékre vonatkozó kulcsokat veszünk át, az adat nem utasítás */
      var ok={};KS.forEach(function(k){k.leckek.forEach(function(l){ok[key(k,l)]=1})});
      Object.keys(v.done).forEach(function(x){if(ok[x]&&v.done[x])prog.done[x]=1});
      Object.keys(v.bm).forEach(function(x){if(ok[x]&&v.bm[x])prog.bm[x]=1});
      Object.keys(v.quiz).forEach(function(x){var q=v.quiz[x];if(ok[x]&&q&&isFinite(q.b)&&isFinite(q.d)&&(!prog.quiz[x]||prog.quiz[x].d<q.d))prog.quiz[x]={b:Math.max(0,Math.min(4,q.b|0)),d:+q.d,n:q.n|0,ok:q.ok|0}});
      v.days.forEach(function(d){if(prog.days.indexOf(d)<0)prog.days.push(d)});prog.days.sort();
      save(prog);updProg();toast('Betöltve');home()}catch(e){toast('Ez nem haladás-fájl')}};r.readAsText(f)};
}

function review(){
  stopPlayer();var due=dueList(),h='<article class="lesson acc-gold"><div class="crumb"><a href="#/">AI-kurzus</a> › Ismétlés</div><h1>Ismétlés</h1>';
  if(!due.length){var next=null,now=Date.now();KS.forEach(function(k){k.leckek.forEach(function(l){var q=prog.quiz[key(k,l)];if(q&&(!next||q.d<next))next=q.d})});
    h+='<p class="sum">Most nincs esedékes kérdés. '+(next?'A következő '+Math.max(1,Math.ceil((next-now)/86400000))+' nap múlva jön.':'Az ellenőrző kérdések megválaszolása után itt jelennek meg újra, egyre ritkábban.')+'</p><div class="nav2"><a href="#/">Vissza a kezdőlapra</a></div></article>';main.innerHTML=h;renderSide();return}
  var it=due[0],l=it.l,k=it.k;
  h+='<p class="sum">'+due.length+' kérdés esedékes. Ami jól megy, egyre ritkábban jön elő.</p><div class="blk"><div class="quiz acc-'+k.szin+'" id="quiz"><div class="from">'+esc(k.cim)+' › '+esc(l.cim)+'</div><div class="q">'+esc(l.q.k)+'</div>'+l.q.v.map(function(v,j){return '<button type="button" class="opt" data-j="'+j+'">'+esc(v)+'</button>'}).join('')+'<div class="why" hidden></div><div class="nav2" id="rn" hidden><a href="#/ismetles" data-r="1">Következő kérdés →</a><a href="#/l/'+esc(k.id)+'/'+esc(l.id)+'">Lecke újranézése</a></div></div></div></article>';
  main.innerHTML=h;document.title='Ismétlés — AI-kurzus';renderSide();window.scrollTo(0,0);
  var qz=$('#quiz');qz.addEventListener('click',function(e){var b=e.target.closest('.opt');if(!b||qz.dataset.d)return;qz.dataset.d=1;var j=+b.dataset.j;
    [].forEach.call(qz.querySelectorAll('.opt'),function(o,x){o.disabled=true;if(x===l.q.h)o.classList.add('ok');else if(x===j)o.classList.add('bad')});
    var w=qz.querySelector('.why');w.hidden=false;w.textContent=(j===l.q.h?'Jó válasz. ':'Nem egészen. ')+l.q.m;recQuiz(k,l,j===l.q.h);$('#rn').hidden=false;
    $('#rn a[data-r]').addEventListener('click',function(ev){ev.preventDefault();review()})})}

function lesson(kid,lid){
  var f=find(kid,lid);if(!f){location.hash='#/';return}
  var k=f.k,l=f.l,i=f.i,prev=k.leckek[i-1],next=k.leckek[i+1];
  prog.last=key(k,l);save(prog);
  var bm=!!prog.bm[key(k,l)];
  var h='<article class="lesson acc-'+k.szin+'"><div class="crumb"><a href="#/">AI-kurzus</a> › '+esc(k.cim)+' › '+(i+1)+'. lecke</div><div class="lh"><h1>'+esc(l.cim)+'</h1><button type="button" class="star" id="bm" aria-pressed="'+bm+'" aria-label="Könyvjelző">'+(bm?'★':'☆')+'</button></div><p class="sum">'+esc(l.o)+'</p><div class="player" id="player"></div>';
  h+='<div class="blk script"><h2>A lecke szövege</h2><ol>'+l.s.map(function(s){return '<li>'+(s.c?'<b>'+esc(s.c)+'.</b> ':'')+esc(s.t)+'</li>'}).join('')+'</ol></div>';
  if(l.r&&l.r.length)h+='<div class="blk"><h2>Amit érdemes megjegyezni</h2><ul>'+l.r.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div>';
  if(l.q)h+='<div class="blk"><h2>Ellenőrző kérdés</h2><div class="quiz" id="quiz"><div class="q">'+esc(l.q.k)+'</div>'+l.q.v.map(function(v,j){return '<button type="button" class="opt" data-j="'+j+'">'+esc(v)+'</button>'}).join('')+'<div class="why" hidden></div></div></div>';
  var sug=next||nextUndone(k),nk=null;
  if(!sug){for(var q=1;q<KS.length&&!nk;q++){var kk=KS[(KS.indexOf(k)+q)%KS.length],u=nextUndone(kk);if(u)nk={k:kk,l:u}}}
  h+='<div class="nav2">'+(prev?'<a href="#/l/'+esc(k.id)+'/'+esc(prev.id)+'">← '+esc(prev.cim)+'</a>':'<span></span>')+(next?'<a href="#/l/'+esc(k.id)+'/'+esc(next.id)+'">'+esc(next.cim)+' →</a>':'<a href="#/">Vissza a kezdőlapra</a>')+'</div>';
  if(!next){h+='<div class="done-box">'+(sug?'<b>Van még kihagyott lecke ebben a kurzusban.</b> <a href="#/l/'+esc(k.id)+'/'+esc(sug.id)+'">'+esc(sug.cim)+' →</a>':'<b>Ezt a kurzust végigjártad ✓</b>'+(nk?' <a href="#/l/'+esc(nk.k.id)+'/'+esc(nk.l.id)+'">Javasolt következő: '+esc(nk.k.cim)+' → '+esc(nk.l.cim)+'</a>':''))+'</div>'}
  h+='</article>';
  main.innerHTML=h;document.title=l.cim+' — AI-kurzus';
  mountPlayer($('#player'),k,l);
  $('#bm').onclick=function(){var on=!prog.bm[key(k,l)];if(on)prog.bm[key(k,l)]=1;else delete prog.bm[key(k,l)];save(prog);this.setAttribute('aria-pressed',on);this.textContent=on?'★':'☆';toast(on?'Könyvjelző felvéve':'Könyvjelző törölve')};
  var qz=$('#quiz');if(qz)qz.addEventListener('click',function(e){var b=e.target.closest('.opt');if(!b||qz.dataset.d)return;qz.dataset.d=1;
    var j=+b.dataset.j;[].forEach.call(qz.querySelectorAll('.opt'),function(o,x){o.disabled=true;if(x===l.q.h)o.classList.add('ok');else if(x===j)o.classList.add('bad')});
    var w=qz.querySelector('.why');w.hidden=false;w.textContent=(j===l.q.h?'Jó válasz. ':'Nem egészen. ')+l.q.m;recQuiz(k,l,j===l.q.h)});
  renderSide();window.scrollTo(0,0);
}

function route(){
  var p=location.hash.replace(/^#\/?/,'').split('/');
  if(p[0]==='l'&&p[1]&&p[2])lesson(p[1],p[2]);else if(p[0]==='ismetles')review();else home();
}
window.addEventListener('hashchange',route);
updProg();route();
})();
