'use strict';
const $=s=>document.querySelector(s), stage=$('#stage'),main=$('main'),modal=$('#modal');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(id,label,cls='',disabled=false,title='')=>'<button data-id="'+id+'" class="'+cls+'" '+(disabled?'disabled':'')+' title="'+esc(title)+'">'+label+'</button>';
const regions={garden:'Backyard Gardens',arid:'Arid Gardens',aquatic:'Pond Gardens',weeds:'Weed Challenge'};
const soils=['Rock','Depleted','Normal','Fertile','Flooded'];
const scale=()=>Math.min(innerWidth/1600,innerHeight/900);
function resize(){stage.style.transform='translate(-50%,-50%) scale('+scale()+')'}
window.onresize=resize;resize();
function read(k,fallback){try{return JSON.parse(localStorage.getItem('spirits.'+k))??fallback}catch{return fallback}}
function store(k,v){try{localStorage.setItem('spirits.'+k,JSON.stringify(v));return true}catch{return false}}
let slots=read('paperTeams',samples),fast=read('fast',false);
// Ignore stale or incomplete saved teams without blocking the title screen.
slots=samples.map((fallback,i)=>{
 const saved=slots?.[i],keys=saved?.keys;
 return typeof saved?.name==='string'&&Array.isArray(keys)&&keys.length===5&&
  new Set(keys).size===5&&keys.every(key=>order.some(k=>cards[k].key===key))?saved:fallback;
});
let g,run,region,sort,mode,selected,best={},busy=false,paused=false,view=false,drag,hover=-1;
const play=mixer.cue;
let noticeTimer;
function notice(msg){clearTimeout(noticeTimer);$('#notice').textContent=msg;noticeTimer=setTimeout(()=>$('#notice').textContent='',2300)}
function clearMode(){mode='';selected=-1;drag=null;$('#cursor').innerHTML=''}
function enter(id,lesson){
 if(!lesson)practice=null;
 stage.classList.remove('paused');
 g=id==null?null:new Garden(id);
 if(lesson)prepareLesson(lesson);
 mixer.scene(!g?'title':g.goal.clear!=null?'weeds':g.goal.region);sort=0;view=paused=busy=false;
 clearMode();hover=-1;modal.innerHTML='';$('#effects').innerHTML='';$('#notice').textContent='';
 render();main.classList.add("opening");main.animate([{opacity:.25},{opacity:1}],{duration:330});
}
function volumeControl(k,label){
 const value=mixer.levels[k];
 return '<label class="volume">'+label+'<input type="range" min="0" max="100" value="'+value+'" data-volume="'+k+'"><output>'+(value?value+'%':'Off')+'</output></label>';
}
document.oninput=e=>{
 const k=e.target.dataset.volume;if(!k)return;
 const v=+e.target.value;mixer.volume(k,v);
 e.target.nextElementSibling.textContent=v?v+'%':'Off';
};
document.onchange=e=>{if(e.target.dataset.volume==='effects')play('select')};
// Reuse the board's cutouts and hinge coordinates at the logo's two lower corners.
function title(){
 const places=[[128,2,367,610],[42,616,529,634],[643,630,566,620],[602,24,640,546]];
 return '<div class="home"><img class="bloomTitle" src="assets/paper/almanac.webp" alt="Perennial Spirits">'+
 '<span class="titleSky" aria-hidden="true"></span><a class="arcadeSticker" href="../../#games" aria-label="Back to The Odd Arcade"><img src="assets/paper/odd-arcade.webp" alt="The Odd Arcade"></a>'+
 btn('listen','♫ &nbsp; '+mixer.title,'listen',false,'Play or adjust the title theme')+
 '<span class="betaTape">Beta · Work in progress</span><nav aria-label="Main menu">'+btn('new','New Game','primary')+btn('learn','How to play','learn')+
 '<div class="gardenLabel">Choose a garden</div><div class="routes">'+Object.entries(regions).map(([id,name],i)=>btn('run:'+id,swatch(['ornaments',...places[i]],'routeArt','width:'+Math.round(54*places[i][2]/places[i][3])+'px;')+name)).join('')+
 '</div></nav><div class="signature">FENCZIK STUDIOS</div></div>';
}
function book(){
 const list=order.slice(),rar=['Common','Uncommon','Rare'];
 list.sort((a,b)=>(sort&2&&cards[a].family.localeCompare(cards[b].family))||
 (sort&4&&rar.indexOf(cards[a].rarity)-rar.indexOf(cards[b].rarity))||
 (sort&1&&cards[a].title.localeCompare(cards[b].title))||order.indexOf(a)-order.indexOf(b));
 const presets=quickDecks(g.goal).map(([label,ids],i)=>{
   const current=ids.length===g.deck.length&&ids.every(k=>g.deck.includes(k));
   return btn('preset:'+i,label,current?'active':'',false,ids.map(k=>names[k]).join(' • '));
 }).join('');
 const leaf=i=>'<div class="leaf">'+list.slice(i,i+8).map(k=>card(k,'deck',g.deck.includes(k)?'chosen':'')).join('')+'</div>';
 const team=g.deck.map(k=>card(k,'mini')).join('')+Array.from({length:5-g.deck.length},()=>'<i></i>').join('');
 return '<div class="book"><header><h1>Spirit Pouch</h1><div>'+
 ['Name','Family','Rarity'].map((n,i)=>btn('sort:'+(1<<i),n,sort&(1<<i)?'active':'')).join('')+
 '</div></header><div class="leaves">'+leaf(0)+leaf(8)+'</div>'+
 '<div class="pages">Choose five · '+g.deck.length+' / 5 &nbsp; '+btn('clear','Clear Deck','',!g.deck.length)+'</div>'+
 '<div class="team">'+team+'</div><div class="bookActions">'+btn('start','Start Garden','primary',g.deck.length!==5)+'</div>'+
 btn('back','‹ Board','back')+btn('teams','Saved teams','teams')+'<div class="presets"><small>Quick decks</small>'+presets+'</div></div>';
}
function teams(){
 modal.innerHTML='<section class="library"><h1>Saved teams</h1><div class="slots">'+slots.map((slot,i)=>'<div><b>'+esc(slot.name)+'</b>'+btn('load:'+i,'Load')+btn('save:'+i,'Save','',g.deck.length!==5)+'</div>').join('')+'</div>'+btn('close','Back to book')+'</section>';
}
function warning(p){
 const need=g.need(p),t=p.t;
 if(mode==='trowel')return p.mature?'Mature: remove only':'Lift • 2 turns';
 if(p.neglect&&!need&&!t.poison)return 'Recovering';
 if(p.neglect>=2)return 'Dying • '+(need||'Choked');
 if(need||t.poison)return need||'Choked';
 if(!wet(t)&&p.d.family!=='cactus'&&p.dry>=grace(p)-1&&!(p.d.family==='fungus'&&g.decay(p)))return 'Thirsty';
 if(p.k===9&&!t.sun)return 'Needs sunlight';
 return '';
}
function surface(t){
 const p=t.p;
 return '<button data-id="tile:'+t.i+'" style="--die:'+gardenCuts[t.i]+'" class="tile soil'+t.soil+(t.shade?' shady':'')+(t.water?' wet':'')+(t.sun?' sunny':'')+
 (p?.neglect?' danger':'')+'" aria-label="'+soils[t.soil]+' '+(p?.d.title||'')+'"></button>';
}
function figure(t,forecast){
 const {x,y,s}=project(t.i),p=t.p;
 let label='',marks='',stats='';
 if(t.weed)label=(t.weed.type?'Bindweed':'Bellflower')+' −20';
 if(p){
   const gain=forecast.get(p.k);
   label=gain==='lost'?'Lost at End Turn':warning(p);
   const leaf=gain==='lost'?'×':gain==='?'?'?':gain==null?'–':(gain>=0?'+':'')+gain;
   stats='<div class="stats"><b>'+img('stat_vitality')+'<em>'+p.v+'</em></b><b>'+img('stat_growth')+'<em>'+leaf+'</em></b></div>';
 }
 if(t.shade)marks+=img('shade');
 if(wet(t))marks+=img('water_status')+(t.soil===4?'':t.water);
 if(t.sun)marks+=img('sun_status');
 if(t.aura)marks+='<b>↑'+t.aura+'</b>';
 if(!p&&!label&&(g.phase==='preview'||mode==='plant'))label=soils[t.soil];
 if(p?.neglect)marks+='<span class="pips">'+'●'.repeat(p.neglect)+'○'.repeat(3-p.neglect)+'</span>';
 const status=label?'<span class="label '+(p||t.weed?'warn':'')+'">'+label+'</span>':'';
 return '<div class="readout" data-cell="'+t.i+'" style="'+pos(x,y)+'transform:scale('+Math.max(.78,s*1.5)+')">'+stats+status+(marks?'<div class="marks">'+marks+'</div>':'')+'</div>';
}
function stars(n){return [1,2,3].map(i=>img('star_'+(n>=i?'full':'empty'),'star')).join('')}
function goals(){
 if(practice)return coach();
 const l=g.goal;
 const row=(name,v,max,clear=false)=>{
   const met=clear?v<=max:v>=max;
   const fraction=met?1:clear?0:Math.max(0,v/Math.max(1,max));
   return '<div class="goal '+(met?'met':'')+'" style="--fill:'+Math.round(100*fraction)+'%"><span>'+name+'</span><b>'+v+' / '+max+'</b></div>';
 };
 return '<aside class="goals" title="Living vitality '+(g.score-g.soilPoints+20*g.weeds)+' · Soil +'+g.soilPoints+' · Weeds −'+20*g.weeds+'"><h2>Objectives</h2>'+row('Score',g.score,l.vitality)+row('Living',g.plants.length,l.living)+
 (l.awake?row('Awake',g.awake,l.awake):'')+(l.restore?row('Restored',g.restored,l.restore):'')+(l.aquatic?row('Aquatic',g.aquatic,l.aquatic):'')+
 (l.clear!=null?row('Weeds',g.weeds,l.clear,true):'')+'<hr><div class="threshold">★★ &nbsp; '+g.targets[1]+' points<br>★★★ &nbsp; '+g.targets[2]+' · 4 living</div>'+
 (best[g.id]?'<small>Best &nbsp; '+'★'.repeat(best[g.id])+'</small>':'')+'</aside>';
}
function tools(){
 const tool=(m,title,off=false)=>btn(m,img(m==='bee'?'bee':'tool_'+m)+'<span>'+title+'</span>'+(m==='trowel'?'':'<b>'+g[m==='bee'?'bees':m]+'</b>'),'tool '+(mode===m?'active':''),off||!g.play);
 return '<aside class="tools"><h2>Tools</h2><small>Plant or dig '+(g.main?'✓':'○')+'</small>'+tool('trowel','Trowel',g.main)+'<hr><small>Care '+(g.care?'✓':'○')+'</small>'+
 '<div>'+tool('water','Water',g.care||!g.water)+img('water_pattern','pattern')+'</div><div>'+tool('sun','Sun',g.care||!g.sun)+
 btn('rotate',img(g.vertical?'sun_column':'sun_row'),'rotate',!g.play,'Rotate sunlight (R)')+'</div>'+
 (g.bees?tool('bee','Bee'):'')+'</aside>';
}
function summary(){
 const l=g.goal,miss=[];
 if(g.score<l.vitality)miss.push((l.vitality-g.score)+' more points');
 if(g.plants.length<l.living)miss.push(l.living+' living');
 if(g.awake<l.awake)miss.push(l.awake+' awake');
 if(g.restored<l.restore)miss.push(l.restore+' restored');
 if(g.aquatic<l.aquatic)miss.push(l.aquatic+' aquatic');
 if(g.weeds>l.clear)miss.push('clear weeds');
 return miss.length?'Still needed · '+miss.join(' · '):
   'Vitality '+(g.score-g.soilPoints+20*g.weeds)+' · Soil +'+g.soilPoints+(g.weeds?' · Weeds −'+20*g.weeds:'');
}
// The transparent controls occupy the same projection as the WebGL bed.
// Updating them in place keeps a held card and the running turn intact.
let zoomFrame=0;
function syncLens(){
 const zoom=board.d/lens.distance;
 for(const el of main.querySelectorAll?.('.camera')||[]){
   el.style.perspective=lens.distance+'px';
   el.style.transformOrigin=board.cx+'px '+board.cy+'px';
   el.style.transform='translateY('+(lens.center-board.cy)+'px) scale('+zoom+')';
 }
 for(const el of main.querySelectorAll?.('.readout')||[]){
   const {x,y,s}=project(Number(el.dataset.cell));
   el.style.cssText=pos(x,y)+'transform:scale('+Math.max(.78,s*1.5)+')';
 }
 const button=main.querySelector?.('.zoom');
 if(button){
   const label=(lens.target?'Zoom in to the board':'Zoom out to the whole garden')+' (Z)';
   button.title=label;button.setAttribute('aria-label',label);
   button.classList.toggle('wide',!!lens.target);
 }
 diorama.invalidate();
}
function toggleLens(){
 if(!g||g.phase==='deck')return;
 if(zoomFrame)cancelAnimationFrame(zoomFrame);
 const from=lens.amount,to=lens.target=1-lens.target,start=performance.now();
 const duration=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:780*Math.sqrt(Math.abs(to-from));
 play('tap');
 function move(now){
   const t=duration?Math.max(0,Math.min(1,(now-start)/duration)):1;
   lens.amount=from+(to-from)*t*t*t*(10+t*(-15+6*t));
   syncLens();
   zoomFrame=t<1?requestAnimationFrame(move):0;
 }
 move(start);
}
function zoomButton(){
 const icon='<svg viewBox="0 0 40 40" aria-hidden="true" stroke="currentColor" fill="none" stroke-linecap="round" stroke-width="3.4"><circle cx="16" cy="16" r="12"/><path d="M25 25L36 36M10 16H22"/><path class="plus" d="M16 10V22"/></svg>';
 return btn('zoom',icon,'zoom');
}

function garden(){
 const preview=g.phase==='preview',done=g.phase==='ended',result=done&&!view&&!busy,l=g.goal;
 const forecast=g.forecast();
 const seq=practice?'Practice garden':regions[region]+'  ·  '+(run.indexOf(g.id)+1)+' / 8';
 const hand=g.hand.map(k=>card(k,'hand',selected===k?'raised':'',g.lift.has(k)?'<strong>Replant · '+Math.min(2,g.lift.get(k).expires-g.turn+1)+'</strong>':'')).join('');
 const action=preview?btn('build','Build Deck','primary'):done?btn('result','Results','primary'):btn('end','End Turn','primary',busy);
 const hint=practice?'':busy?'Growth phase':mode==='bee'?'Place a bee · Choose a living spirit':mode==='plant'?cards[selected].title:mode==='trowel'?'Lift a spirit or clear a weed':mode==='water'?'Water a cross':mode==='sun'?'Light a '+(g.vertical?'column':'row'):preview?l.tip:'';
 return popup(l)+zoomButton()+
 Array.from({length:17},(_,i)=>'<i class="mote" style="left:'+((i*293+71)%1600)+'px;top:'+((i*167+33)%900)+'px;animation-delay:-'+(i*.89+performance.now()/1000)+'s"></i>').join('')+
 '<div class="stars '+(result?'final':'')+'">'+stars(g.stars)+'</div>'+
 g.tiles.map(t=>figure(t,forecast)).join('')+
 (result&&practice?lessonResult():result?'<div class="result"><h1>'+(g.won?'Garden complete':'Season over')+' · '+g.score+' points</h1><p>'+summary()+'</p>'+
 btn('view','View Garden')+btn('retry','Retry Garden')+(g.won?btn('finish',g.id===run.at(-1)?'Finish Run':'Continue','primary'):'')+'</div>':
 '<div class="heading"><small>'+seq+'</small><h1>'+l.name+'</h1></div><div class="turn" style="--fill:'+(preview?0:Math.round(100*g.turn/l.rounds))+'%">'+(preview?l.rounds+' turns':'Turn '+g.turn+' / '+l.rounds)+'</div>'+
 tools()+goals()+'<div class="action">'+action+'</div>'+
 (preview||done?'':'<div class="hand '+(mode?'tucked':'')+'">'+hand+'</div>')+
 '<div class="hint">'+esc(hint)+'</div>');
}
let displayedGarden;
function render(){
 const screen=!g?'title':g.phase==='deck'?'collection':'garden';
 main.className=screen+(busy?' busy':'')+(practice?' practicing':'');
 const html=(!g?title():screen==='collection'?book():garden())+btn('settings',img('settings'),'gear',false,'Settings (Esc)');
 if(screen==='garden'){
   // Keep the landscape mounted while updating active pieces and controls.
   const live=main.querySelector?.('.live');
   if(live&&displayedGarden===g)live.innerHTML=html;
   else main.innerHTML=(diorama.ready?'':landscape(g.goal))+'<div class="live">'+html+'</div>';
   displayedGarden=g;if(!diorama.ready)paintGround();
 }else{
   displayedGarden=null;main.innerHTML=html;
 }
 diorama.show(screen==='garden'?g:null);
 if(screen==='garden')syncLens();
 highlight(hover);
 if(practice&&!busy&&task()){
   const id=taskTarget();
   main.querySelector?.('[data-id="'+id+'"]')?.classList.add('lessonTarget');
   if(screen==='collection')main.insertAdjacentHTML?.('beforeend','<div class="bookLesson">'+task()[2]+'</div>');
 }
}
function highlight(i){
 diorama.invalidate();
 if(!g||g.phase!=='play'||busy)return;
 const t=g.tiles[i];
 const ghost=$('#ghost');
 if(ghost&&!diorama.ready){
   ghost.innerHTML='';
   if(t&&mode==='plant'&&g.can(t,selected)){
     ghost.innerHTML='<div class="figure" style="'+pos(...anchor(i))+'">'+sprite(g.lift.get(selected)||{k:selected,d:cards[selected],bees:0,neglect:0})+'</div>';
   }
 }
 const area=t&&['sun','water'].includes(mode)?g.area(t,mode):[];
 for(const n of g.tiles){
   const el=$('[data-id="tile:'+n.i+'"]');
   const valid=mode==='plant'?g.can(n,selected):mode==='bee'?!!n.p:mode==='trowel'?!!(root(n)||n.weed):false;
   el.classList.toggle('valid',valid);
   el.classList.toggle('aim',area.includes(n)||t===n&&valid);
   el.classList.toggle('blue',mode==='water');
 }
}
function effects(){
 const used={};
 for(const {i,text,kind} of g.events.splice(0)){
   diorama.event(i,kind);
   const point=project(i),x=point.x,y=point.y,spot=$('[data-spot="'+i+'"]');
   if(kind==='drift'){
     const from=project(+text),seed=document.createElement('i');
     seed.className='windseed';seed.style.cssText=pos(x,y);
     $('#effects').append(seed);
     const duration=fast?180:690;
     seed.animate([{translate:(from.x-x)+'px '+(from.y-y-130)+'px'},{translate:(from.x-x)/2+'px '+((from.y-y)/2-185)+'px',rotate:'36deg'},{translate:'0 -15px',opacity:0}],{duration,easing:'ease-in-out'}).onfinish=()=>seed.remove();
     spot?.animate([{scale:0},{scale:1}],{delay:duration*.8,duration:260,fill:'backwards'});
     continue;
   }
   if(kind==='gain')spot?.animate([{scale:1},{scale:1.08,offset:.45},{scale:1}],{duration:520,delay:i*42});
   if(kind==='mature'||kind==='bloom')spot?.animate([{scale:'0.48 0.76'},{scale:'1.06 1.04',offset:.76},{scale:'1 1'}],{duration:fast?320:630});
   if(kind==='plant')spot?.animate([{transform:'translateZ(2px) rotateX(-4deg)'},{transform:'translateZ(2px) rotateX(-75deg)',offset:.66},{}],{duration:530,easing:'ease-out'});
   if(kind==='water'||(kind==='glow'&&!diorama.ready)||kind==='sun'||kind==='plant'){
     for(let j=0;j<14;j++)particle(x,y-10,kind,Math.sin(j*17)*112,-45-(j*23%100),620+j*23);
   }
   if(text){
     const n=used[i]||0;used[i]=n+1;
     const e=document.createElement('div');e.className='float '+kind;e.textContent=text;
     e.style.cssText=pos(x,y-72-38*n);$('#effects').append(e);
     e.animate([{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0',offset:.2},{opacity:1,offset:.75},{opacity:0,translate:'0 -45px'}],{duration:fast?560:1600}).onfinish=()=>e.remove();
   }
 }
}
function particle(x,y,c,dx,dy,ms){
 const e=document.createElement('i');e.className='particle '+c;e.style.cssText=pos(x,y);
 $('#effects').append(e);
 e.animate([{opacity:0},{translate:dx*.6+'px '+dy+'px',opacity:1,offset:.55},{translate:dx+'px '+(c==='water'||c==='plant'?0:dy-40)+'px',opacity:0,rotate:'95deg'}],{duration:ms}).onfinish=()=>e.remove();
}
let remaining=0,then=0;
function tick(now){
 if(!busy)return;
 if(!paused)remaining-=Math.max(0,now-then);
 then=now;
 if(remaining>0){requestAnimationFrame(tick);return}
 busy=false;render();
 if(g.phase==='ended'){
   if(!g.won)play('loss');
   for(let j=0;j<g.stars;j++){
     const source=g;
     setTimeout(()=>{if(g===source&&!view&&!paused)play('star'+j)},j*310);
   }
 }
}
function inspect(k,t){
 if(k==null||!cards[k]||busy)return;
 clearDrag();
 const p=t?root(t):g.lift.get(k);
 modal.innerHTML='<div class="inspect">'+'<span class="inspectCard">'+face(k)+'</span>'+btn('close','×','close')+
 (p?'<div>Age '+p.age+' · '+p.water+' wet · '+p.bees+' bees · '+p.neglect+' neglect'+(p.awake?' · Awake':'')+'</div>':'')+'</div>';
 play('card');
}
function closeModal(){mixer.soften(false);play('tap');stage.classList.remove('paused');paused=false;modal.innerHTML='';render()}
function settings(){
 mixer.soften(!!g);
 paused=true;clearDrag();stage.classList.add('paused');
 modal.innerHTML='<section><h1>Settings</h1>'+btn('close','Resume','primary')+btn('notes','Field notes')+
 '<p class="tune">♫ &nbsp; '+mixer.title+'</p>'+volumeControl('music','Music')+volumeControl('effects','Effects')+btn('speed','Growth · '+(fast?'Quick':'Normal'))+
 (g?btn('retry','Retry Garden')+btn('home','Main Menu'):'')+
 '<p>Click or drag to play · Right-click to inspect<br>R rotates sunlight · Esc cancels or pauses</p></section>';
}
function save(i){
 play('card');
 if(g.deck.length!==5)return;
 modal.innerHTML='<section><h1>Save team '+(i+1)+'</h1><p>Replace '+esc(slots[i].name)+' with the selected spirits?</p><input maxlength="24" aria-label="Team name" value="'+esc(slots[i].name)+'">'+btn('confirm:'+i,'Save Team','primary')+btn('close','Cancel')+'</section>';
 $('input').select();
}
function terrainInfo(t){
 const info=['No planting on rock','Water lasts one phase','Water lasts two phases','+1 starting vitality and +1 growth','Aquatic spirits only'];
 return soils[t.soil]+' · '+info[t.soil]+(t.shade?' · Shade blocks sun':'');
}
function tileAction(t,confirmed=false){
 if(practice&&task()&&taskTarget()!=='tile:'+t.i)return notice('Follow the gold marker, or right-click to inspect.');
 const p=root(t);
 if(g.phase!=='play'){if(p)inspect(p.k,t);else if(g.phase==='preview')notice(t.weed?'Invasive weed · Clear with the trowel':terrainInfo(t));return}
 let a=mode==='plant'?'plant':mode==='bee'?'bee':mode?'use':'inspect';
 if(a==='inspect'){if(p)inspect(p.k,t);else notice(t.weed?'Trowel clears this weed and restores 20 points':terrainInfo(t));return}
 if(mode==='trowel'&&p?.mature&&!confirmed){
   modal.innerHTML='<section><h1>Remove '+names[p.k]+'?</h1><p>This mature spirit cannot return to your hand. You will lose its '+p.v+' vitality and spend your digging action.</p>'+btn('uproot:'+t.i,'Remove permanently')+btn('close','Keep planted','primary')+'</section>';
   return;
 }
 const cue=a==='use'?(mode==='trowel'?(t.weed?'weed':'dig'):mode):a;
 const ok=a==='plant'?g.plant(t,selected):g.use(t,a==='use'?mode:a);
 if(!ok){
   const msg=a==='plant'?(!free(t)?'This space is occupied.':rules[selected][0]+' required.'):mode==='water'?'No dry soil in this cross. Your water is saved.':mode==='sun'?'Shade blocks this line.':'Choose a highlighted space.';
   play('deny');notice(msg);return;
 }
 if(practice)practice.step++;
 play(cue);
 clearMode();
 if(g.bees&&(a==='bee'||a==='plant'&&t.p?.k===0))mode='bee';
 render();effects();
}
function act(id){
 if(!id)return;
 const [a,v]=id.split(':'),k=Number(v);
 if(a==='learn'){lessonMenu();return}
 if(a==='notes'){fieldNotes();return}
 if(a==='lesson'){beginLesson(k);return}
 if(a==='zoom'){toggleLens();return}
 if(a==='close'){closeModal();return}
 if(a==='settings'||a==='listen'){play('tap');settings();return}
 if(a==='speed'){
   fast=!fast;store('fast',fast);
   settings();play();return;
 }
 if(a==='home'){play('turn');enter();return}
 if(a==='retry'){play('turn');if(practice)beginLesson(practice.id);else enter(g.id);return}
 if(a==='new'||a==='run'){
   region=v||'garden';run=runs[region];if(a!=='run')best={};
   play('begin');enter(run[0]);return;
 }
 if(busy)return;
 if(practice&&task()&&id!==taskTarget()&&a!=='mini'){
   notice('Use the highlighted control for this step.');return;
 }
 if(a==='confirm'){
   const name=$('input').value.trim();if(!name)return notice('Give this team a name.');
   slots[k]={name,keys:g.deck.map(n=>cards[n].key)};
   notice(store('paperTeams',slots)?'Team saved':'Storage unavailable · saved for this session only');closeModal();return;
 }
 if(a==='view'){play();view=true;render();return}
 if(a==='result'){play();view=false;render();return}
 if(a==='finish'&&g.won){
   play('begin');enter(run[run.indexOf(g.id)+1]);return;
 }
 if(a==='uproot'){modal.innerHTML='';tileAction(g.tiles[k],true);return}
 if(a==='tile'){tileAction(g.tiles[k]);return}
 if(a==='mini'){inspect(k);return}
 if(a==='teams'){teams();return}
 switch(a){
   case 'build':g.phase='deck';break;
   case 'back':g.phase='preview';break;
   case 'deck':
     if(g.deck.includes(k))g.deck=g.deck.filter(n=>n!==k);
     else if(g.deck.length<5)g.deck.push(k);else return notice('Remove a chosen spirit before adding another.');
     break;
   case 'preset':g.deck=quickDecks(g.goal)[k][1].slice();break;
   case 'clear':g.deck=[];break;
   case 'sort':sort^=k;break;
   case 'save':save(k);return;
   case 'load':modal.innerHTML='';g.deck=slots[k].keys.map(key=>order.find(k=>cards[k].key===key));break;
   case 'start':
     if(g.goal.aquatic>g.deck.filter(n=>cards[n].family==='aquatic').length)return notice('This pond needs Water Lily or Cattail. Swap a card first.');
     if(g.goal.restore&&!g.deck.some(n=>[3,4,11].includes(n)))return notice('Restoration needs Clover, Purslane or Dandelion.');
     if(!g.start())return;break;
   case 'hand':
     if(!g.play||g.main)return notice('Plant or dig again next turn.');
     selected=k;mode='plant';break;
   case 'water':case 'sun':case 'bee':case 'trowel':mode=a;selected=-1;break;
   case 'rotate':if(!g.play)return;g.vertical=!g.vertical;break;
   case 'end':
     if(!g.end())return;
     if(!practice&&g.phase==='ended')best[g.id]=Math.max(best[g.id]||0,g.stars);
     clearMode();if(g.bees&&g.play)mode='bee';busy=true;remaining=fast?650:2000;then=performance.now();requestAnimationFrame(tick);break;
   default:return;
 }

 if(practice&&task()?.[1]===null)practice.step++;
 const cues={preset:'turn',build:'turn',start:'begin',back:'turn',rotate:'rotate',
   hand:'card',deck:g.deck.includes(k)?'select':'card',load:'turn',clear:'card',end:'growth',water:'select',sun:'select',bee:'select',trowel:'select'};
 play(cues[a]);
 if(a==='end'){
   const extra=g.events.some(e=>e.text==='Awakened')?'awake':g.events.some(e=>e.text==='Lost')?'loss':'';
   const source=g;
   if(extra)setTimeout(()=>{if(source===g&&!paused&&busy)play(extra)},fast?125:370);
 }
 render();effects();

}
const target=e=>e.target.closest('button:not(:disabled)')?.dataset.id;
function clearDrag(){drag=null;$('#cursor').innerHTML=''}
function locate(e){
 const rect=stage.getBoundingClientRect();
 const cursor=$('#cursor');cursor.style.left=(e.clientX-rect.left)/scale()+'px';cursor.style.top=(e.clientY-rect.top)/scale()+'px';
}
document.onpointerdown=e=>{
 if(e.button!==0||busy||modal.innerHTML)return;
 const id=target(e);if(!id||!/^hand:|^(water|sun|bee|trowel)$/.test(id))return;
 const k=+id.split(':')[1],a=id.startsWith('hand')?'select':id;
 if(a==='select'&&g.main){notice('Plant or dig again next turn.');return}
 e.preventDefault();act(id);drag={x:e.clientX,y:e.clientY,id};locate(e);
};
document.onpointermove=e=>{

 if(!g||g.phase!=='play'||busy||modal.innerHTML)return;
 const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.tile');
 const i=el?+el.dataset.id.split(':')[1]:-1;
 if(i!==hover){hover=i;highlight(i)}
 if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)drag.moved=true;
 const key=drag?.moved&&!(mode==='plant'&&i>=0&&g.can(g.tiles[i],selected))?(mode==='plant'?'spirit_'+cards[selected].key:mode==='bee'?'bee':'tool_'+mode):mode==='bee'?'bee':'';
 const cursor=$('#cursor');
 if(cursor.dataset.key!==key||key&&!cursor.innerHTML){cursor.dataset.key=key;cursor.innerHTML=key?img(key):''}
 locate(e);
};
document.onpointerup=e=>{
 if(!drag)return;
 const moved=drag.moved;clearDrag();
 const tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('.tile');
 if(moved&&tile)tileAction(g.tiles[+tile.dataset.id.split(':')[1]]);
};
document.onpointercancel=clearDrag;
window.onblur=clearDrag;
document.onclick=e=>{
 const id=target(e);
 if(modal.innerHTML&&!modal.contains(e.target))return;
 if(modal.innerHTML&&e.target===modal)return closeModal();
 if(!id||e.detail&&(/^hand:|^(water|sun|bee|trowel)$/.test(id)))return;
 act(id);
};
document.oncontextmenu=e=>{
 e.preventDefault();
 if(modal.innerHTML)return closeModal();
 const [a,k]=(target(e)||'').split(':');
 if(['hand','deck','mini'].includes(a))inspect(+k);
 else if(a==='tile'){const t=g.tiles[k];if(root(t))inspect(root(t).k,t);else {clearMode();render()}}
};
document.onkeydown=e=>{
 if(window.arcadeLoad?.blocking)return;
 if(e.key==='Escape'){
   if(modal.innerHTML)closeModal();
   else if(mode&&!busy){clearMode();render()}
   else settings();
 }else if($('[data-id^="confirm"]')&&e.key==='Enter')act($('[data-id^="confirm"]').dataset.id);
 else if(!modal.innerHTML&&g&&!e.repeat){
   if(e.key.toLowerCase()==='z')act('zoom');
   if(e.key.toLowerCase()==='r')act('rotate');

 }
};
enter();
if(window.arcadeLoad){
 const loader=window.arcadeLoad;
 loader.images(['almanac','ornaments','odd-arcade'],name=>'assets/paper/'+name+'.webp',
   (n,total)=>loader.show('Opening the storybook',100*n/total))
   .then(()=>loader.hide(),loader.error);
}

