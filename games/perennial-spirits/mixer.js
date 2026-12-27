'use strict';
// HTML audio works directly from a local folder, including file:// URLs.
// Keep music players alive across UI redraws and pool short, overlapping cues.
const mixer=(()=>{
 const titles={title:"Lanterns at Dusk",garden:"Clover for Two",arid:"Saffron Steps",aquatic:"After the Rain",weeds:"Velvet Thorns"};
 const gains={turn:.76,card:.88,water:1,bee:.83,harvest:.79,growth:.73,awake:.78,begin:.88,loss:.74};
 const music=new Map(),pool=new Map();
 const levels={music:38,effects:66};
 let current='title',unlocked=false,quiet=false,frame=0,last=0;
 const clamp=n=>Math.max(0,Math.min(100,n));
 for(const k of Object.keys(levels)){
   try{
     const v=localStorage.getItem('spirits.volume.'+k);
     if(v!==null&&Number.isFinite(+v))levels[k]=clamp(+v);
     else if(localStorage.getItem('spirits.sound')==='false')levels[k]=0;
   }catch{}
 }
 function start(a){
   // The browser may defer playback until a real pointer or keyboard gesture.
   a.play()?.catch(()=>{});
 }
 function track(){
   if(!unlocked||!levels.music||document.hidden)return;
   if(!music.has(current)){
     const a=new Audio('audio/'+current+'.wav');
     a.loop=true;a.volume=0;music.set(current,a);
   }
   const a=music.get(current);
   if(a.paused)start(a);
 }
 function fade(now){
   frame=0;
   const dt=Math.min(.12,Math.max(.001,(now-last)/1000));last=now;
   let pending=false;
   for(const [id,a] of music){
     const target=(id===current&&!document.hidden?levels.music*.01:0)*(quiet?.48:1);
     const delta=target-a.volume;
     const step=dt*(id!==current?.55:quiet||levels.music===0?1.7:.51);
     if(Math.abs(delta)<=step)a.volume=target;
     else {a.volume+=Math.sign(delta)*step;pending=true}
     if(!a.volume&&!target&&!a.paused)a.pause();
   }
   if(pending)frame=requestAnimationFrame(fade);
 }
 function update(){
   track();
   if(!frame&&music.size){last=performance.now();frame=requestAnimationFrame(fade)}
 }
 function unlock(){
   if(typeof Audio==='undefined')return;
   if(unlocked&&!music.get(current)?.paused)return;
   unlocked=true;update();
 }
 function cue(id='tap'){
   if(!unlocked||document.hidden||!levels.effects)return;
   if(!pool.has(id))pool.set(id,[]);
   const voices=pool.get(id);
   let a=voices.find(v=>v.paused||v.ended);
   if(!a&&voices.length<3){a=new Audio('audio/'+id+'.wav');voices.push(a)}
   if(!a){a=voices.shift();voices.push(a)}
   a.volume=levels.effects*.01*(gains[id]||1);
   // Pitch variation only on unpitched sounds. Keep the melodic cues in tune.
   if(['plant','water','turn','tap','card','dig','weed'].includes(id)){
     a.preservesPitch=false;a.playbackRate=.955+Math.random()*.09;
   }
   a.currentTime=0;start(a);
 }
 function volume(k,n){
   if(!Object.hasOwn(levels,k)||!Number.isFinite(n))return;
   levels[k]=clamp(n);
   try{localStorage.setItem('spirits.volume.'+k,String(levels[k]))}catch{}
   if(k==='music')update();
   else for(const [id,voices] of pool)for(const a of voices)a.volume=levels.effects*.01*(gains[id]||1);
 }
 document.addEventListener('pointerdown',unlock,true);
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){
     for(const a of music.values()){a.pause();a.volume=0}
     for(const voices of pool.values())for(const a of voices)a.pause();
   }else update();
 });
 return {cue,volume,levels,get title(){return titles[current]},
   scene(id){current=titles[id]?id:'garden';quiet=false;update()},
   soften(value){quiet=value;update()}};
})();
