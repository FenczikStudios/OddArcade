const $ = selector => document.querySelector(selector);
const cabinet = $('.machine');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const layers = [[$('.city'),.63],[$('.saucer'),.46],[$('h1'),.13]];
let pending=false;
function render() {
  pending=false;
  const distance=Math.max(1,document.documentElement.scrollHeight-innerHeight);
  $("h1").style.opacity=Math.min(1,Math.max(0,3.4-scrollY*4/distance));
  const y=reduced.matches?0:Math.max(0,scrollY);
  for(const [layer,rate] of layers) layer.style.translate='0 '+(y*rate)+'px';
}
function update(){if(!pending){pending=true;requestAnimationFrame(render)}}
addEventListener('scroll',update,{passive:true});
addEventListener('resize',update);
reduced.addEventListener('change',update);
render();
const games=[...document.querySelectorAll('.games-grid a.tile')],game=games[0];
// Generate the two impacts on activation. No audio downloads on the shelf.
let mechanism,leaving=false;
function clunk(){
 try{
   mechanism??=new AudioContext();
   const ctx=mechanism,rate=ctx.sampleRate;
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   const buffer=ctx.createBuffer(1,Math.ceil(rate*.15),rate);
   const pcm=buffer.getChannelData(0);
   let wood=0;
   for(let i=0;i<pcm.length;i++){
     const t=i/rate,u=t-.045,noise=Math.random()*2-1;
     wood+=.19*(noise-wood);
     const latch=(.16*noise+.12*Math.sin(t*8900))*Math.exp(-t*235);
     const stop=u<0?0:(.38*Math.sin(6.283*u*(132-240*u))+.16*Math.sin(6.283*u*294)+.54*wood)*Math.exp(-u*43);
     pcm[i]=(latch+stop)*Math.min(1,i/18,(pcm.length-i)/90);
   }
   const voice=ctx.createBufferSource();
   voice.buffer=buffer;voice.connect(ctx.destination);voice.start();
 }catch{/* Links still work without Web Audio. */}
}
document.querySelectorAll('.games-grid a.tile').forEach(link=>{
 link.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||
      link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
   e.preventDefault();
   if(leaving)return;
   leaving=true;
   link.classList.add('pressed');
   clunk();
   setTimeout(()=>location.assign(link.href),155);
 });
});
addEventListener('pageshow',()=>{
 leaving=false;
 document.querySelectorAll('.tile.pressed').forEach(el=>el.classList.remove('pressed'));
});

$('.eye').onclick=()=>scrollTo(0,0);
const panel=$('dialog');
function show(title,body){
  panel.querySelector('h2').textContent=title;
  panel.querySelector('p').textContent=body;
  panel.showModal();
}
const fortunes=['A crooked street will take you somewhere useful.','Someone has left the attic light on for you.','The next thing you plant will surprise you.','A visitor from very far away is admiring your roof.','Today the machine has a question for you. What would you make if no one was looking?'];
let index=Math.floor(Math.random()*fortunes.length);
$('.ticket').onclick=()=>show('Your fortune',fortunes[index++%fortunes.length]);
panel.onclick=e=>{if(e.target===panel)panel.close()};
addEventListener('keydown',e=>{
 if(panel.open || e.altKey || e.ctrlKey || e.metaKey)return;
 const at=games.indexOf(document.activeElement);
 if(at!==-1&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();games[(at+(e.key==='ArrowRight'?1:-1)+games.length)%games.length].focus();return;
 }
 if(e.key==='ArrowDown' && scrollY<50){e.preventDefault();cabinet.scrollIntoView({block:'center'});game.focus({preventScroll:true})}
});

$('#year').textContent=new Date().getFullYear();
$('.about').onclick=()=>show('The Odd Arcade','A collection of browser games by Steven Fenczik. Pick a game on the cabinet to play for free. Use a mouse for Perennial Spirits and a keyboard and mouse for Spaceman Jim. Saved teams and upgrades stay in this browser. For a little luck, pull the ticket below the coin slot.');
// Keep the central ornaments and both sides at native proportions.
// Extend only the horizontal runs of molding, felt and lacquer.
const original = $('.wood');
const wide = document.createElement('canvas');
wide.className='wide';
wide.setAttribute('aria-hidden','true');
original.after(wide);
function fitCase(){
  if(!original.naturalWidth || !cabinet.clientHeight)return;
  const extra=Math.max(0,Math.round((985*cabinet.clientWidth/cabinet.clientHeight-723)/2));
  if(wide.width===723+2*extra)return;
  const c=wide.getContext('2d');
  if(!c)return;
  wide.width=723+2*extra;
  wide.height=985;
  c.translate(-82,0);
  const draw=(x,y,w,h,d=x,t=y,width=w,height=h)=>c.drawImage(original,x,y,w,h,d,t,width,height);
  function extend(x,y,w,h,src=x){
    const repeats=2*Math.round(extra/w/2)+1;
    const end=x+w+extra;
    let start=x;
    for(let i=0;i<repeats;i++){
      const stop=Math.round(x+(i+1)*(end-x)/repeats);
      c.save();
      if(i%2){c.translate(start+stop,0);c.scale(-1,1)}
      draw(src,y,w,h,start,y,stop-start);
      c.restore();
      start=stop;
    }
  }
  function band(y,h,a,b,d,e){
    draw(82,y,a-82,h);
    extend(a,y,b-a,h);
    draw(b,y,d-b,h,b+extra);
    extend(d+extra,y,e-d,h,d);
    draw(e,y,805-e,h,e+2*extra);
  }
  band(0,178,218,283,605,668);
  draw(82,178,153,439);
  draw(235,178,417,439,235,178,417+2*extra);
  draw(652,178,153,439,652+2*extra);
  band(617,56,239,352,530,648);
  band(673,149,185,192,693,699);
  band(822,59,238,368,515,650);
  draw(82,881,152,104);
  draw(650,881,155,104,650+2*extra);
  // Inlay the blank red panels using the same lacquer as the cabinet.
  if(extra>0){
    for(const start of [186,694+extra]){
      c.save();
      c.beginPath();c.rect(start,675,extra+3,142);c.clip();
      for(let i=0;i<extra+3;i+=64)for(let j=0;j<142;j+=52){
        c.save();c.translate(start+i,675+j);
        if(i%128){c.translate(64,0);c.scale(-1,1)}
        if(j%104){c.translate(0,52);c.scale(1,-1)}
        draw(536,780,56,36,0,0,64,52);
        c.restore();
      }
      c.restore();
    }
  }
  // Carry the straight gold fillet across both extensions.
  if(extra>0){
    draw(240,817,93,6,186,817,extra+8,6);
    draw(240,817,93,6,692+extra,817,extra+8,6);
  }
  cabinet.classList.add('ready');
}
original.addEventListener('load',fitCase);
if(window.ResizeObserver)new ResizeObserver(fitCase).observe(cabinet);
else addEventListener('resize',fitCase);
fitCase();
