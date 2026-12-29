'use strict';
const cv=document.querySelector('canvas'), art={};
let c=cv.getContext('2d');
const W=1280,H=720,F=609,CAST=.84,pi=Math.PI;let end=5230,door=5020;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), sin=Math.sin, cos=Math.cos;
const keys=new Set(),mouse={x:715,y:481};
let finish=0,p,foes,shots,sparks,drops,cam,mode,time,checkpoint=0,toast,notice,muted=false,ac,clock=0,jump=0,ready=false;
// All dimensions are in logical stage pixels. Both arm sockets stay fixed.
const model={limb:41.5,height:190,mark:door-45};
const hipHeight=h=>11.5+(h-11.5)*model.limb/38;
let decks=[[400,380,330],[1370,396,365],[1855,363,310],[2470,402,385],[3050,367,410],[3910,393,335],[4320,327,290]];
let encounters=[[925,F,1],[1240,F,0],[1580,396,0],[1940,F,1],[2070,363,0],[2640,402,1],[2920,F,0],[3300,367,0],[3580,F,1],[4120,393,0],[4620,F,2]];
// Keep physics in logical units, but sample the original PNGs at display resolution.
function resizeCanvas(){
 const r=cv.getBoundingClientRect();
 const small=document.body.classList.contains("touch");
 const scale=clamp(Math.min(r.width/W,r.height/H)*(window.devicePixelRatio||1),small?.625:1,small?1.25:3);
 const w=16*Math.ceil(W*scale/16);
 if(cv.width!==w){cv.width=w;cv.height=w*9/16}
 c.setTransform(w/W,0,0,w/W,0,0);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
}
new ResizeObserver(resizeCanvas).observe(cv);
addEventListener('resize',resizeCanvas);
document.addEventListener('fullscreenchange',resizeCanvas);
resizeCanvas();
// Club Orbit exterior, loadout and supplies
const saveKey='fenczik.spacemanjim.club.v1',staffX=1940;
let outside=false,entry=0,fade=0,held=false,boxes=[],chips=[],unlocked=false,canSave=true;
try{unlocked=!!JSON.parse(localStorage.getItem(saveKey)||'{}').cleared}catch{canSave=false}
function saveClear(){
 try{
  const save=JSON.parse(localStorage.getItem(saveKey)||'{}');
  localStorage.setItem(saveKey,JSON.stringify({...save,cleared:true}))
 }catch{canSave=false}
}
function provision(cp){
 outside=!mission&&!vip&&cp===0;entry=0;fade=0;held=false;chips=[];
 boxes=outside?[]:[[404,1],[1140,2],[1880,1],[2495,2],[3390,1],[4090,2],[4420,1]].filter(([x])=>x>cp).map(([x,type])=>({x,type,broken:null,taken:false}));
 Object.assign(p,{ammo:0,mod:0,slam:0,reload:0,lower:0,photo:-10,snapped:false,look:-1})
}
function item(i,x,y,w,h=w){
 c.drawImage(art['loot11-sheet'],i%3*512,Math.floor(i/3)*512,512,512,x-w/2,y-h/2,w,h)
}
// Foot pins are in source pixels. Each actor has its own stepped exposure timing.
const queueFrames=[
 ['fans',0,424,[207,575,950,1320],420,.395,905,595,48],
 ['quiet',507,492,[213,597,981,1365],995,.54,344,593,37],
 ['quiet',0,480,[216,600,984,1368],476,.46,491,590,41],
 ['clubbers',510,494,[196,580,964,1348],1000,.465,672,586,56]
];
function patron(i,f,dir,breath){
 const [id,top,h,feet,floor,k,x,y,radius]=queueFrames[i];
 const left=f*384;
 shadow(x,y-3,radius);
 lit(x,y-123,222,288,()=>{
 c.save();c.translate(x,y);c.scale(k*dir,k*(1+breath));
 c.drawImage(art[id+(id==='quiet'?'13-sheet':'12-sheet')],left,top,384,h,left-feet[f],top-floor,384,h);
 c.restore()})
}
function shutter(dt){
 if(Math.abs(p.x-905)>310)p.snapped=false;
 if(!p.snapped&&Math.abs(p.x-905)<218){
  p.snapped=true;p.photo=time;p.look=p.x<905?-1:1
 }
 const age=time-p.photo;
 if(age>=.29&&age-dt<.29){
  crack(.055,.22,3600);tone(1390,655,.053,.034,'triangle');tone(770,310,.052,.025,'triangle',.082)
 }
}
function pavement(){
 img('street11',0,0,2160,720);lightStage();
 const beat=Math.floor(time*12)/12;
 const key=(hz,list)=>list[Math.floor(time*hz)%list.length];
 const chew=beat%5.25,shift=beat%4.5;
 const ease=.5-.5*cos(shift*2*pi/4.5);
 patron(1,chew>4.8&&chew<4.96?3:(chew<2.4&&chew%.81<.36?(chew%.81<.12?1:chew%.81<.24?2:1):0),-1,.006*sin(beat*2.1));
 patron(2,shift>4.15&&shift<4.32?3:ease>.81?2:ease>.58?1:0,1,-.012*ease+.004*sin(beat*3));
 patron(3,key(2,[0,0,0,0,0,0,1,1,0,0,0,0,0,0,2,3,2,0]),1,.006*sin(beat*2.7));
 const age=time-p.photo;
 const f=age<.13?1:age<.29?2:age<.39?3:age<.61?2:age<.77?1:time%3.6>3.25?1:0;
 const look=age<.77?p.look:p.x<905?-1:1;
 patron(0,f,look,f?0:.017*sin(beat*4));
 if(age>=.29&&age<.39){
  const t=1-(age-.29)*10,x=905+look*46;
  glow(x,481,139*t,'194,228,255',.9);glow(x,481,57*t,'255,255,255',1)
 }

 glow(1940,270,55+6*sin(time*3),'0,232,255',.5);
 item(5,1150,436+4*sin(time*4),84,72);
 if(p.x>1100){plaque(1828,177,222,53);label('STAFF ENTRY',1939,203,18,'#94ffff')}
}
function streetStep(dt){
 if(entry){
  entry-=dt;
  if(entry<=0){const carry=[...keys].filter(k=>['KeyD','ArrowRight','ShiftLeft','ShiftRight'].includes(k));start(172);carry.forEach(k=>keys.add(k));fade=.38;say(pad.on?'SHOOT OR SMASH CRATES':'SHOOT CRATES OR E TO SMASH')}
  return
 }
 time+=dt;
 const go=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 const kneel=duckStep(dt);
 const slow=keys.has('ShiftLeft')||keys.has('ShiftRight');
 p.vx+=clamp((kneel?0:go)*(slow?147:332)*(1+.05*profile.levels[1])-p.vx,-dt*2500,dt*2500);
 const old=p.x;p.x=clamp(old+p.vx*dt,55,staffX);
 if(p.x===old)p.vx=0;
 if(p.ground)p.stride+=(p.x-old)/(slow?10.5:12);
 if(jump>0&&p.ground){p.vy=-885*(1+.04*profile.levels[2]);p.ground=false;jump=0;tone(165,570,.16)}
 jump-=dt;p.vy+=1520*dt;p.y+=p.vy*dt;
 if(p.y>=F){if(!p.ground)p.land=time+.095;p.y=F;p.ground=true;p.vy=0}
 shutter(dt);
 cam+=(clamp(p.x-410,0,880)-cam)*(1-Math.exp(-8*dt));
 aim(dt);
 if(p.x>=staffX-8&&p.ground){entry=.36;p.vx=0;tone(117,490,.19);crack(.22,.16,480)}
}
function breakBox(q){
 q.broken=time;
 crack(.16,.32,850);tone(210,69,.17);tone(440,910,.16,.07,'triangle',.09);
 for(let i=0;i<8;i++)chips.push({x:q.x,y:F-62,vx:(Math.random()-.5)*430,vy:-145-Math.random()*290,t:0,i:i%3})
}
function supplies(dt){
 for(const z of chips){z.t+=dt;z.x+=z.vx*dt;z.y+=z.vy*dt;z.vy+=1200*dt}
 chips=chips.filter(z=>z.y<F+5);
 for(const q of boxes){
  if(q.broken===null||q.taken||time-q.broken<.18)continue;
  if(Math.abs(q.x-p.x)<63&&p.y>F-128){
   q.taken=true;earn(1,1);say('ONE COIN   ONE XP');
   for(let j=0;j<3;j++)tone(400+j*210,570+j*220,.1,.07,'triangle',j*.055)
  }
 }
}
function cargo(){
 for(const q of boxes){
  if(q.x<cam-120||q.x>cam+W+120||q.taken)continue;
  const dt=time-q.broken;
  if(q.broken===null){shadow(q.x,F,58);item(0,q.x,F-56,148,140)}
  else if(dt<.085)item(1,q.x,F-58,158,144);
  else{const y=F-62-56*sin(pi*clamp(dt/.45,0,1))+4*sin(time*6);glow(q.x,y,45,'255,186,31',.67);badge(3,q.x,y,52,54)}
 }
 for(const z of chips){
  const a=[[1090,51,266,256],[1253,198,223,207],[1088,306,186,165]][z.i];
  c.save();c.translate(z.x,z.y);c.rotate(z.t*z.vx*.053);c.drawImage(art['loot11-sheet'],...a,-15,-14,30,29);c.restore()
 }
}
function strike(){
 if(flying()||outside||mode!=='play'||p.slam>0||p.stagger>0||p.arrival)return;
 p.slam=.36;p.face=mouse.x+cam>=p.x?1:-1;p.direction=0;clicks=[];tone(345,84,.15,.065);crack(.095,.1,1450)
}
// Events are tied to simulation time. Drafts and pauses preserve the current cel.
let effects=[];
function pop(x,y,size,cold=false){
 effects.push({x,y,size,cold,at:time});
 if(effects.length>32)effects.shift()
}
function blastCel(i,x,y,w,cold=false){
 const l=[120,474,887,1325][i],width=[205,355,427,438][i];
 c.drawImage(art.bursts,l,cold?444:0,width,442,x-w*width/884,y-w/2,w*width/442,w)
}
function drawPops(){
 for(const e of effects){
  const u=(time-e.at)/.37;
  if(u<0||u>=1)continue;
  const i=u<.12?0:u<.31?1:u<.56?2:3;
  c.save();c.globalAlpha=clamp((1-u)*3,0,1);
  glow(e.x,e.y,e.size*.78,e.cold?'66,228,255':'255,113,27',.85*(1-u));
  blastCel(i,e.x,e.y,e.size*(.62+.55*u),e.cold);c.restore()
 }
}
function perkIcon(k,x,y){
 if(k==='burn'||k==='frost'){
  blastCel(1,x,y,83,k==='frost');
  bead(k==='burn'?8:9,x,y,26)
 }else if(k==='beam')waveShot(x-8,y,32,0,false,false);
 else if(k==='robot')c.drawImage(art.sleeves,914,586,384,192,x-45,y-23,90,45);
 else if(k==='tux'||k==='plate')badge(k==='tux'?0:1,x,y,55,73);
 else if(k==='scatter'||k==='auto')item(k==='scatter'?3:4,x,y,89);
 else if(k==='patch'||k==='hull')clay(5,x-34,y-29,68,57);
 else if(k==='shield')sprite('fleetparts',6,x,y,67,67);
 else if(k==='arc'||k==='focus'||k==='power'||k==='cell')blastCel(k==='focus'?1:2,x,y,76,k==='cell'||k==='power');
 else if(k==='magnet'){badge(3,x,y,41);for(let i=0;i<8;i++)bead(9,x+34*cos(i*pi/4),y+34*sin(i*pi/4),10)}
 else if(k==='spread'||k==='drive')sprite('fleetparts',k==='spread'?7:8,x,y,63,63);
 else if(k==='seeker'){badge(2,x-9,y,58,43);bead(10,x+30,y,18)}
 else if(k==='pod')badge(2,x,y,85,66);
 else if(k==='orb'||k==='size'||k==='coil'){
  glow(x,y,52,'82,224,255',.8);bead(9,x,y,k==='orb'?57:35);
  if(k!=='orb')for(let i of [-1,1])bead(9,x+i*33,y,14)
 }else{
  const n=k==='twin'?2:k==='speed'?3:1;
  for(let i=0;i<n;i++){
   const yy=y+(i-(n-1)/2)*20;
   for(let j=0;j<4;j++)bead(k==='ray'?10:k==='beam'||k==='choke'?8:9,x+(j-1.5)*(k==='range'||k==='choke'?21:13),yy,10+j*5)
  }
 }
}
function statusArt(f){
 const burning=f.fireUntil>time;
 if(!burning&&!(f.iceUntil>time))return;
 const u=Math.floor(time*14),w=37*f.scale;
 for(let i=0;i<4+2*(burning?f.heat:f.cold);i++){
  const life=(u+i*7)%11/11,x=f.x+w*sin(i*4.1),y=f.y-(17+life*75)*f.scale;
  glow(x,y,20,burning?'255,57,8':'0,195,255',.6);
  bead(burning?(i%2?8:10):9,x,y,14-life*8)
 }
}
function hitFoe(f,x,y,dir,damage,dot=false){
 if(f.hp<=0 || (f.type===2 && !f.active && f.x>cam+W-25))return;
 f.hp=Math.max(0,f.hp-damage);
 if(!dot||!f.hp){
  f.hit=.205;f.active=true;f.push=dir;
  // Pellet damage always stacks. Give each target one readable reaction per cluster.
  if(!f.hp||time>=(f.reactAt??-1)+.135){
   f.reactAt=time;f.reactDir=dir;
   impact(x,y,dir,false,!f.hp)
  }
  hitMark=time+.15
 }
 if(!f.hp){
  defeated(f.type===2);

  if(rank('arc')){
   const height=f.type===2?113:76,scale=1.2**(rank('arc')-1);
   pop(f.x,f.y-height,(f.type===2?300:238)*scale);
   burst(f.x,f.y-height,'#ffca73',20,395);
   if(!f.blast){
    crack(.24,.38,690);tone(152,36,.32,.13);
    for(const other of foes){
     if(other.hp<=0||Math.hypot(other.x-f.x,other.y-f.y)>=177*scale)continue;
     other.blast=true;
     hitFoe(other,other.x,other.y-79,Math.sign(other.x-f.x)||dir,2+.5*(rank('arc')-1));
     other.blast=false
    }
   }
  }
  queueFall(f,dir);
  if(f.kind!==undefined)foeDown(f);
  else if(f.type===2){say('VIP OPEN   REACH THE DOOR');for(let z of shots)if(z.enemy)z.life=0}
 }
}
function combatStep(dt){
 p.reload-=dt;
 const prev=p.slam;p.slam=Math.max(0,p.slam-dt);
 if(prev>.23&&p.slam<=.23){
  const near=x=>(x-p.x)*p.face>=-27&&(x-p.x)*p.face<142;
  for(const q of boxes)if(q.broken===null&&near(q.x)&&p.y>F-116)breakBox(q);
  for(const f of foes)if(near(f.x)&&Math.abs(f.y-p.y)<144&&f.hp>0){
   hitFoe(f,f.x-p.face*30,f.y-96,p.face,(run.robot?6:3)*(1+.12*rank('ray')));
   if(f.type!==2)f.x+=p.face*44;
   tone(145,32,.19,.14)
  }
 }
 if(held&&p.reload<=0&&!clicks.length&&!p.slam)firePress();
 supplies(dt)
}
// Test along the visible arc, including diagonal and downward waves.
function meetsShot(b,f){
 const half=65*f.scale,top=f.y-163*f.scale;
 if(!b.beam)return Math.abs(b.x-f.x)<half+b.size&&b.y>top-b.size&&b.y<f.y+b.size;
 const speed=Math.hypot(b.vx,b.vy),ux=b.vx/speed,uy=b.vy/speed;
 for(let j=-6;j<=6;j++){
  const t=j/6,u=9-b.size*.54*t*t,v=t*b.size;
  const x=b.x+ux*u-uy*v,y=b.y+uy*u+ux*v;
  if(Math.abs(x-f.x)<half+7&&y>top-7&&y<f.y+7)return true
 }
 return false
}
function volley(x,y,a){
 const w=p.mod,beam=rank('beam'),orb=rank('orb');
 const triple=run.outfit===1&&(run.volley=(run.volley||0)+1)%3===0;
 const cooldown=(beam?.41:orb?.245:[.19,.39,.094][w])/(1+.08*rank('speed'));
 p.reload=cooldown;p.cd=Math.min(.135,cooldown);p.kickSpan=Math.min(cooldown,[.145,.205,.092][w]);p.firedAt=time;
 const crit=Math.random()<.1*rank('focus');
 const damage=(1+.15*Math.max(0,(beam||rank('twin'))-1))*(beam?4.75:orb?1.95:[1,.73,.67][w])*(1+.08*rank('power'))*(1+.12*rank('ray'))*(run.robot?1.15:1)*(triple||crit?2:1);
 const speed=(orb?780:beam?890:1210)*(1+.10*rank('range'));
 const spread=w===1&&!beam?[-.23,-.115,0,.115,.23]:rank('twin')?[-.012,.012]:[0];
 for(const offset of spread){
  const v=rank('twin')?Math.sign(offset)*8:0;
  shot(x-v*sin(a),y+v*cos(a),a+offset,speed,false);
  const b=shots.at(-1);
  Object.assign(b,{mod:w,burn:rank('burn'),frost:rank('frost'),charge:rank('power')+rank('ray')+rank('choke'),damage,orb,beam,triple:triple||crit,size:(orb?27*1.2**(orb-1):beam?48*1.2**(beam-1):6)*(1+.15*rank('size')),
   hits:[],pierce:beam?5:orb?orb+1:0,life:w===1?(beam?.69:.463)*(1+.3*rank('choke')):1.15})
 }
 if(w===1){crack(.18,.35,720);tone(138,32,.28,.16)}
 if(triple||orb)tone(300,62,.23,.06,'triangle')
}
function equipped(name){
 return name==='fall8'?name.slice(0,-1)+'Alt11':name
}

function start(cp=0){
 if(cp===0)vip=false;
 configure();
 if(mission&&!flying()&&!cp)cp=172;
 clicks=[];lights=[];downs=[];lastThud=lastGrunt=-1;bump=0;hitMark=0;keys.clear();checkpoint=cp;cam=Math.max(0,cp-240);time=0;notice=0;playhead=0;jump=0;
 p={x:cp||172,y:F,vx:0,vy:0,hp:5,immune:0,cd:0,direction:0,stride:0,ground:true,coyote:.1,face:1};
 foes=encounters.filter(([x])=>x>cp).map(([x,y,type])=>({x,y,type,home:x,hp:[2,3,15][type],cd:1.1,phase:0,flash:0,hit:0,dir:-1,scale:CAST*(type===2?1.91:1.5),active:false,step:0}));
 shots=[];sparks=[];drops=[[1490,396],[2010,363],[3130,367],[3980,393]].filter(([x])=>x>cp).map(([x,y])=>({x,y:y-47}));
 provision(cp);if(outside){foes=[];drops=[]}mode=cp?'play':'ready';setupRun(cp);readyStage();
}
function tone(a,b,d,v=.04,w='sine',delay=0){
 if(!ac||muted)return;
 let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;
 o.type=w;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.01);
}
function soundOn(){if(!ac&&window.AudioContext)ac=new AudioContext();if(ac?.state==='suspended')ac.resume()}
// Neon Undertow  128 BPM. Render the loop once on the audio clock.
// One stereo buffer keeps the groove running through hit stops and frame drops.
let musicStage=-1,club=null,track=null,trackStart=0,playhead=0;
const beatLength=60/128;
function compose(ctx){
 const rate=24000,step=beatLength/4,N=rate*30,buf=ctx.createBuffer(2,N,rate);
 const L=buf.getChannelData(0),R=buf.getChannelData(1),hz=n=>440*2**((n-69)/12);
 let seed=5091;
 function noise(){seed=seed*16807%2147483647;return seed/1073741824-1}
 function voice(index,len,vol,pan,wave,echo=0){
  const start=Math.round(index*step*rate),a=vol*(1-pan),b=vol*(1+pan);
  for(let n=0;n<len*rate;n++){
   let t=n/rate,k=(start+n)%N,v=wave(t)*Math.min(1,(len-t)*100);
   L[k]+=v*a;R[k]+=v*b;
   if(echo){let d=(k+Math.round(3*step*rate))%N;L[d]+=v*b*echo;R[d]+=v*a*echo;
    d=(k+Math.round(6*step*rate))%N;L[d]+=v*a*echo*.45;R[d]+=v*b*echo*.45}
  }
 }
 const harmony=mission===4?[[26,50,53,60,64],[26,50,57,60,65],[29,53,56,60,67],[25,52,56,61,64]]:mission===6?[[34,53,57,62,65],[31,53,58,62,69],[24,52,58,62,67],[29,51,57,60,67]]:mission===5?[[28,52,55,62,66],[24,52,55,59,64],[33,55,60,64,71],[35,54,57,63,66]]:mission===1?[[33,52,57,60,67],[29,53,57,60,64],[36,55,60,64,71],[31,55,59,62,69]]:mission===2?[[28,52,55,59,62],[24,52,55,60,64],[26,50,54,57,62],[23,51,54,59,63]]:inSuit()?[[26,53,57,60,64],[31,55,58,62,69],[34,53,58,62,65],[29,53,57,60,67]]:[[29,53,56,60,67],[25,53,56,60,65],[32,51,56,60,63],[27,51,55,58,65]];
 for(let i=0;i<256;i++){
  let j=i%16,bar=i>>4,ch=harmony[bar%4],thin=bar===8||bar===9;
  if(!thin&&j%4===0&&!(bar%8===7&&j===12))
   voice(i,.38,.26,0,t=>(sin(2*pi*(48*t+2.35*(1-Math.exp(-t*55))))+.33*noise()*Math.exp(-t*320))*Math.exp(-10*t));
  if(j%8===4&&!thin)voice(i,.22,.101,.06,t=>noise()*(Math.exp(-t*21)+.55*Math.exp(-Math.abs(t-.022)*150))+.3*sin(t*1150)*Math.exp(-t*34));
  if(j%4===2||bar>=4&&j%2===1){
   let prev=0,open=j%4===2;
   voice(i,open?.18:.048,open?.045:.023,open?-.32:.38,t=>{let z=noise(),v=z-prev;prev=z;return v*Math.exp(-t*(open?32:92))})
  }
  if(!thin&&[2,3,6,9,10,14,15].includes(j)){
   let f=hz(ch[0]+(j===3||j===15?12:j===9?7:0))*2*pi;
   voice(i,.146,.133,0,t=>Math.min(1,t*220)*Math.exp(-11*t)*(sin(f*t)+.44*sin(2*f*t)+.29*sin(3*f*t)*Math.exp(-26*t)))
  }
  if(j===0)ch.slice(1).forEach((m,h)=>{
   const f=hz(m)*2*pi;
   voice(i,step*16,.018,h%2?.42:-.42,t=>Math.min(1,t*6)*(.24+.76*Math.min(1,(t%beatLength)*7))*(sin(f*t)+.66*sin(f*1.006*t))*Math.min(1,(step*16-t)*3))
  });
  if([0,3,6,7,10,12,14].includes(j)&&bar!==8){
   const f=2*pi*hz(ch[1+[0,2,1,3,2,0,1][[0,3,6,7,10,12,14].indexOf(j)]]+(bar>=10?12:0));
   voice(i,.32,.042,.38*sin(i),t=>Math.min(1,t*400)*sin(f*t+2.1*sin(2*f*t)*Math.exp(-32*t))*Math.exp(-14*t),.32)
  }
  if(bar>=4&&[1,5,8,11,14].includes(j)){
   const f=hz((bar%2?[80,79,75,77,72]:[72,75,77,80,79])[[1,5,8,11,14].indexOf(j)])*2*pi;
   voice(i,.36,.044,-.16,t=>Math.min(1,t*85)*Math.exp(-8*t)*(sin(f*t+.15*sin(33*t))+.38*sin(f*2.006*t)),.36)
  }
  if(bar%8===7&&j>=12)voice(i,.081,.045+(j-12)*.01,.1,t=>(noise()+sin(1210*t))*Math.exp(-34*t))
 }
 return buf
}
function music(){
 if(!ac)return;
 const on=(mode==='play'||mode==='draft')&&!muted&&!document.hidden;
 if(on&&musicStage!==mission){if(track)track.stop();track=null;club=null;playhead=0;musicStage=mission}
 if(!on&&track){playhead=(playhead+(ac.currentTime-trackStart)*track.playbackRate.value)%club.duration;track.stop();track=null}
 if(on&&!track){
  club??=compose(ac);track=ac.createBufferSource();track.buffer=club;track.loop=true;track.playbackRate.value=[1,.87,1.12,.81,1.05,.93,.91][mission];
  track.connect(ac.destination);trackStart=ac.currentTime;track.start(trackStart,playhead)
 }
}
function pulse(){return track?Math.exp(-9*(((ac.currentTime-trackStart)*track.playbackRate.value+playhead)%beatLength)):0}

function say(msg){toast=msg;notice=1.7}
function pause(){held=false;if(mode==='play'){mode='paused';clicks=[];keys.clear()}else if(mode==='paused')mode='play'}
// The title and chart live outside the level simulation. Travel is cosmetic.
let departed=0,arrived=0,cleared=unlocked;
const beacon={x:927,y:286};
function over(x,y,w,h){return Math.abs(mouse.x-x)<w/2&&Math.abs(mouse.y-y)<h/2}
const fleet=[
 {name:'REDLINE',crop:[426,24,688,314],jets:[-12,67],light:'255,44,65'},
 {name:'BULLDOG',crop:[429,340,668,296],jets:[-36,80],light:'37,218,255'},
 {name:'STINGRAY',crop:[419,670,708,329],jets:[-17,66],light:'195,84,255'}
];
const ship=0;
// A run owns its route, two upgrade tracks and loadout. Only the workshop persists.
const profileKey=saveKey+'.workshop.v1',flying=()=>mission===2||mission===5;
const shop=[
 ['VITALITY','ONE EXTRA HEART',20,3],['REFLEXES','5 PERCENT SPEED',12,4],
 ['SPRINGS','4 PERCENT JUMP',12,3],['RESISTANCE','10 PERCENT GUARD',24,3]
];
const profile={coins:0,levels:[0,0,0,0],best:0};
try{const old=JSON.parse(localStorage.getItem(profileKey));if(old&&Array.isArray(old.levels)){
 profile.coins=Math.max(0,Math.floor(+old.coins||0));profile.best=clamp(+old.best||0,0,7);
 profile.levels=shop.map((s,i)=>clamp(Math.floor(+old.levels[i]||0),0,s[3]))
}}catch{canSave=false}
function bank(){try{localStorage.setItem(profileKey,JSON.stringify(profile))}catch{canSave=false}}
const trackState=()=>({level:1,xp:0,levels:{},cool:0});
function fresh(){return {jim:trackState(),jet:trackState(),weapon:0,outfit:0,earned:0,kills:0,clears:0,hp:3+profile.levels[0],robot:false,guard:0,eva:false}}
let run=fresh(),offer=[],focus=0,openAt=0,summary='',leave=false;
const activeTrack=()=>flying()?run.jet:run.jim;
const rank=k=>activeTrack().levels[k]||0;
// One primary and one outfit. Attachments keep their own state.
const primary={orb:0,scatter:1,auto:2},costume={tux:1,plate:2};
const gearNames=['ORANGE','TUX','ARMOR'];
const specific=[['orb'],['scatter','beam','choke'],['auto','twin']];
const armedSwap=k=>k in primary&&primary[k]!==run.weapon;
const swap=k=>armedSwap(k)||(k in costume&&run.outfit!==0);
function equip(k){
 const levels=run.jim.levels;
 if(armedSwap(k)){
  for(const old of specific[run.weapon])delete levels[old];
  p.mod=run.weapon=primary[k];
  p.reload=p.cd=0;clicks=[];aim()
 }
 if(k in costume){
  const next=costume[k];
  if(next===run.outfit)return;
  delete levels[next===1?'plate':'tux'];
  run.outfit=next;run.volley=0;
  p.hp=Math.min(maxHP(),p.hp+Number(next===2));
  run.hp=p.hp
 }
 if(k==='robot')run.robot=true
}
const maxHP=()=>(flying()?4:3)+profile.levels[0]+(!flying()&&run.outfit===2?1:0);
const need=()=>flying()?4+activeTrack().level*2:activeTrack().level===1?3:4+activeTrack().level;
const kitName=()=>inSuit()?(run.outfit?'EVA '+gearNames[run.outfit]:'EVA'):gearNames[run.outfit];
const weaponName=()=>['RAY GUN','SHOTGUN','MACHINE GUN'][run.weapon];
const upgrade={
 burn:['CINDER ROUNDS','RED HOT SHOTS','BURN FOR 2 SEC',3],
 frost:['DEEP FREEZE','CHILL TARGETS','15 PERCENT SLOW',3],
 robot:['CHROME ARM','DOUBLE SMASH','15 PERCENT POWER',1],
 focus:['LUCKY SPARK','10 PERCENT CRIT','DOUBLE DAMAGE',3],
 range:['HOT WIRE','10 PERCENT MORE','SHOT SPEED',5],
 coil:['PULSE COIL','10 PERCENT MORE','BOLT WIDTH',4],
 ray:['HOT CORE','12 PERCENT MORE','ALL DAMAGE',4],
 scatter:['SHOTGUN','FIVE SHOT FAN','SHORT RANGE',1],
 auto:['MACHINE GUN','RAPID FIRE','LONG RANGE',1],
 orb:['PLASMA ORB','GIANT RAY SHOT','PIERCES TWO FOES',3],
 beam:['TIDAL WAVE','FUSE THE FAN','PIERCING WAVE',3],
 twin:['DOUBLE FEED','TWO BULLETS','PER SHOT',3],
 choke:['LONG BARREL','30 PERCENT MORE','SHOTGUN RANGE',3],
 power:['OVERCHARGE','8 PERCENT MORE','SHOT DAMAGE',8],
 speed:['ACCELERATOR','8 PERCENT MORE','FIRE RATE',8],
 size:['WIDE LENS','15 PERCENT MORE','BLAST WIDTH',4],
 arc:['AFTERSHOCK','KILLS EXPLODE','HIT NEARBY FOES',3],
 shield:['BUBBLE FIELD','BLOCK ONE HIT','EVERY 5 SECONDS',3],
 tux:['CASINO TUX','EVERY THIRD SHOT','DOES DOUBLE',1],
 plate:['BATTLE ARMOR','ONE EXTRA HEART','LONGER HIT GRACE',1],
 patch:['FIELD PATCH','RESTORE','ONE HEART',99],
 pod:['WING CANNON','ADD A MOUNTED','SIDE CANNON',2],
 seeker:['STAR ROCKET','HOMING SALVO','EVERY 2 SECONDS',3],
 spread:['PRISM','ADD TWO ANGLED','WING SHOTS',3],
 cell:['ION CORE','10 PERCENT MORE','CANNON DAMAGE',5],
 drive:['TURBO','10 PERCENT MORE','CANNON RATE',4],
 hull:['HULL PATCH','RESTORE','ONE HEART',99],
 magnet:['TRACTOR','TRIPLE PICKUP','RADIUS',1]
};
function earn(amount,xp=0){
 run.earned+=amount;profile.coins+=amount;activeTrack().xp+=xp;if(amount)bank()
}
function defeated(major){
 run.kills++;
 earn(major?4:run.kills%2,major?3:1)
}
const tiers=['COMMON','UNCOMMON','RARE','LEGENDARY'];
const ink=['#c7e2eb','#72ffc3','#82cdff','#ffd05f'];
const grades=[
 ['power','speed','size','cell','drive','range'],
 ['burn','frost','ray','choke','patch','hull','magnet','focus','coil'],
 ['auto','scatter','arc','robot','tux','pod','seeker'],
 ['orb','beam','twin','plate','shield','spread']
];
const grade=k=>grades.findIndex(g=>g.includes(k));
function choices(){
 const ship=flying(),r=activeTrack(),lv=r.level;
 const pool=ship?['cell','drive','coil','pod','seeker','magnet','spread','shield']:
 ['burn','frost','power','speed','size','range','focus','arc','shield','plate','robot'];
 if(!ship){
  if(lv<2)pool.splice(0,2);
  else if(rank('burn'))pool.splice(pool.indexOf('frost'),1);
  else if(rank('frost'))pool.splice(pool.indexOf('burn'),1);
  if(!run.weapon)pool.push('ray');
  if(run.weapon!==1)pool.push('scatter');
  if(run.weapon!==2)pool.push('auto');
  if(run.weapon===1)pool.push('choke');
  if(lv>=3){
   pool.push('orb');
   if(run.weapon)pool.push(run.weapon===1?'beam':'twin');
   if(!inSuit())pool.push('tux')
  }
 }
 if(ship?flight.life<maxHP():p.hp<maxHP())pool.push(ship?'hull':'patch');
 // Roll a tier before an item so adding new cards won't dilute the common pool.
 const weights=lv===1?[78,18,4,0]:lv===2?[68,23,9,0]:lv<=4?[51,29,16,4]:lv<=7?[34,30,26,10]:[20,25,35,20];
 const result=[];
 while(result.length<3){
  const groups=grades.map(group=>group.filter(k=>pool.includes(k)&&(!swap(k)||!result.some(swap))&&rank(k)<upgrade[k][3]&&!result.includes(k)));
  const odds=groups.map((a,i)=>a.length?weights[i]:0);
  const sum=odds.reduce((a,b)=>a+b,0);
  if(!sum)break;
  let draw=Math.random()*sum;
  const group=groups[odds.findIndex(v=>(draw-=v)<0)];
  // A second ticket helps established traits reach their evolution.
  const tickets=group.concat(group.filter(k=>rank(k)&&upgrade[k][3]<99));
  const k=tickets[Math.floor(Math.random()*tickets.length)];
  result.push(k);
  if(['orb','auto','scatter'].includes(k))for(const w of ['orb','auto','scatter'])if(pool.includes(w))pool.splice(pool.indexOf(w),1)
 }
 // Never force the last available card to dismantle a capped build.
 return result.length===1&&swap(result[0])?[]:result
}
function levelCheck(){
 if(mode!=='play'||activeTrack().xp<need()||outside||flight?.done)return;
 offer=choices();if(!offer.length)return;
 openAt=clock;focus=0;mode='draft';held=false;clicks=[];jump=0;
 [440,554,659].forEach((n,i)=>tone(n,n,.32,.06,'triangle',i*.09))
}
function choose(i){
 const k=offer[i];if(!k||mode!=='draft')return;
 pop(flying()?flight.x:p.x,flying()?flight.y:p.y-91,145,grade(k)<3);
 if(grade(k)>=2)[660,830,990].forEach((n,i)=>tone(n,n,.28,.04,'triangle',.06*i));
 const r=activeTrack();r.xp-=need();r.level++;r.levels[k]=rank(k)+1;
 if(!flying())equip(k);
 if(k==='patch')p.hp=Math.min(maxHP(),p.hp+1);
 if(k==='hull')flight.life=Math.min(maxHP(),flight.life+1);
 if(k==='shield')r.cool=0;
 if(flying())flight.immune=Math.max(.7,flight.immune);else p.immune=Math.max(.72,p.immune);
 mode='play';offer=[];held=false;clicks=[];tone(450,1100,.22);say(upgrade[k][0]+(upgrade[k][3]<99&&upgrade[k][3]>1?'   RANK '+rank(k):''));levelCheck()
}
function protectedHit(){
 if(rank('shield')&&activeTrack().cool<=0){
  pop(flying()?flight.x:p.x,flying()?flight.y:p.y-91,154,true);activeTrack().cool=6-rank('shield');tone(810,133,.26);say('BUBBLE DISCHARGED');return true
 }
 run.guard+=profile.levels[3];
 if(run.guard>=10){run.guard-=10;pop(flying()?flight.x:p.x,flying()?flight.y:p.y-97,138,true);say('GUARDED');tone(690,348,.16);return true}
 return false
}
// Finite waves flank the player. The warning faces the side of entry.
let wave=null;
function reinforcements(dt){
 if(!wave||!boss()||!p.hp)return;
 if(!wave.pending){
  if(!wave.triggers.length||p.x<wave.triggers[0])return;
  wave.triggers.shift();
  wave.pending={left:Math.random()<.62,t:1.45}
 }
 const a=wave.pending;a.t-=dt;
 if(a.t<=0){
  const n=1+(number(mission)>=2?1:0);
  for(let j=0;j<n;j++){
   const x=cam+(a.left?-56-j*119:W+56+j*119);
   const y=j?321:454;
   foes.push({...wave.template,x,home:x,y,base:y,active:true,phase:0,flank:true,dir:a.left?1:-1,cd:1.37+j*.4})
  }
  wave.pending=null
 }
}
function readyStage(){
 effects=[];
 wave=null;
 if(flying())return;
 p.mod=run.weapon;p.hp=run.hp;
 const depth=number(mission)-1;
 // Mix the side waves without moving enemies off their supports.
 if(!outside&&!vip){
  const spots=[[1080,2770,4200],[1190,2570,4120],[1230,2300,4000],[1270,2440,4670],[1100,3100,4920],[0],[1250,3120,5020]][mission];
  const source=foes.find(f=>f.kind===({0:5,1:1,3:3,4:10,6:10})[mission]);
  if(source)for(let i=0;i<spots.length;i++){
   if(Math.random()<.36&&i!==1)continue;
   const x=spots[i]+Math.floor(Math.random()*150),y=220+Math.floor(Math.random()*100);
   if(foes.some(f=>Math.abs(f.x-x)<109&&Math.abs(f.y-y)<130))continue;
   foes.push({...source,x,home:x,y,base:y,cd:.8+Math.random()})
  }
 }
 for(const f of foes){
  const mult=f.type===2?(vip?1.16:1.41+depth*.29):mission?1.12+depth*.19:1.14;
  f.hp=f.max=Math.round(f.hp*mult*10)/10;f.cd*=.59+Math.random()*.19
 }
 const template=foes.find(f=>f.kind===({0:5,1:1,3:3,4:10,6:10})[mission]);
 if(template)wave={template:{...template},triggers:[1250,3230,end-2050].map(x=>x+180*Math.random())}
 if(!mission&&!vip)drops=drops.filter((_,i)=>i%2===1);
 if(!vip)checkpointList=checkpointList.slice(-1)
}
let confirmNew=false;
function hangar(){
 loader.dock(true);
 confirmNew=false;
 mode='hangar';leave=false;held=false;clicks=[];keys.clear();focus=4
}
function endRun(){
 summary=run.kills+' KILLS    '+run.clears+' CLEARS    '+run.earned+' COINS';
 hangar()
}
function newRun(){
 if(!stocked){queuedRun=true;showMissionProgress();return}
 run=fresh();wins=0;selection=mission=0;vip=false;summary='';leave=false;chart()
}
function price(i){return shop[i][2]*(profile.levels[i]+1)}
function purchase(i){
 if(i===4){newRun();return}
 if(profile.levels[i]>=shop[i][3]||profile.coins<price(i)){tone(170,73,.13);return}
 profile.coins-=price(i);profile.levels[i]++;bank();tone(444,880,.23)
}
function handleRun(key){
 const click=key==='click',go=key==='Enter'||key==='Space',n=Number(key.slice(-1))-1;
 const left=key==='ArrowLeft'||key==='KeyA',right=key==='ArrowRight'||key==='KeyD';
 if(mode==='draft'){
  if(left||right)focus=(focus+(left?-1:1)+offer.length)%offer.length;
  if(clock-openAt>.2){
   const i=click?offer.findIndex((_,i)=>over(250+i*390,362,365,328)):go?focus:key.startsWith('Digit')?n:-1;
   if(i>=0)choose(i)
  }
  return true
 }
 if(mode==='hangar'){
  if(confirmNew){
   if(key==='KeyY'||click&&over(829,439,312,76)){
    confirmNew=false;profile.coins=0;profile.best=0;profile.levels.fill(0);bank();newRun()
   }else if(key==='Escape'||key==='KeyN'||click&&over(454,439,312,76))confirmNew=false;
   return true
  }
  if(key==='KeyN'||click&&over(861,604,350,85)){confirmNew=true;return true}
  if(key==='Escape'){loader.dock(false);mode='title';return true}
  if(left||right)focus=(focus+(left?4:1))%5;
  if(go)purchase(focus);
  else if(key.startsWith('Digit')&&n>=0&&n<4){purchase(n);focus=4}
  else if(click){
   const i=shop.findIndex((_,i)=>over(196+i*296,362,282,268));
   if(i>=0){purchase(i);focus=4}
   else if(over(419,604,350,85))newRun()
  }
  return true
 }
 if(mode==='dead'){
  if(clock-knockout.at>knockout.impact+1&&(go||click||key==='KeyR'||key==='KeyG'))endRun();
  return true
 }
 if(mode==='paused'){
  if(key==='KeyG'){if(leave)endRun();else leave=true;return true}
  if(key==='KeyP'||key==='Escape'||go||click){leave=false;pause()}return true
 }
 if(mode==='chart'){
  if(go||click&&(over(1080,644,294,70)||over(pins[selection][0],pins[selection][1]+40,241,151))){leave=false;launch()}
  else if(key==='Escape'||click&&over(111,649,180,66)){if(leave)endRun();else leave=true}
  return true
 }
 if(mode==='ending'){if((go||click||key==='Escape')&&clock-arrived>.8)endRun();return true}
 if(mode==='won'){if(clock-finish>=2.5&&(go||click))proceed();return true}
 return key==='KeyR'
}
const badge=(id,x,y,w,h=w)=>sprite('runKit',id,x,y,w,h);
function panel(){
 c.fillStyle='#070622bb';c.fillRect(0,0,W,H);
 cv.style.cursor='pointer'
}
function drawDock(){
 panel();plaque(336,23,608,97);label('STAR WORKSHOP',640,70,37,'#ffda84');
 badge(3,505,152,47);label(profile.coins+' COINS',550,153,24,'#ffdc81','left');
 label(canSave?(summary||'PERMANENT UPGRADES     BEST   '+profile.best+' OF 7'):'SESSION ONLY',640,202,17,'#a8f8ff');
 shop.forEach(([name,desc,_,cap],i)=>{
  const x=196+i*296,hot=over(x,362,282,268)||focus===i,l=profile.levels[i],can=profile.coins>=price(i);
  const y=hot?355:362;
  plaque(x-144,y-135,288,270);
  label((i+1)+'   '+name,x,y-70,20,hot?'#ffcb55':'#fffbf0');
  for(let k=0;k<cap;k++)bead(k<l?10:7,x+(k-(cap-1)/2)*26,y-23,18);
  label(desc,x,y+17,14,'#bcefff');
  if(l<cap)badge(3,x-42,y+67,31);
  label(l===cap?'MAX':String(price(i)),x+(l===cap?0:14),y+66,23,can||l===cap?'#ffe283':'#e899b4')
 });
 label('1 TO 4   BUY      ENTER   SELECT      DEFEAT ENDS THE RUN',640,530,16);
 button6(419,604,350,85,'NEW RUN',focus===4?30:26);
 button6(861,604,350,85,'NEW GAME',26);
 label('ENTER   KEEP UPGRADES',419,674,16,'#aafaff');
 label('N   RESET WORKSHOP',861,674,16,'#ffb68a');
 if(confirmNew){
  panel();plaque(174,153,932,411);
  label('START FRESH',640,245,36,'#ffce78');
  label('ERASE COINS   UPGRADES   BEST STAGE',640,310,21);
  label('THIS CANNOT BE UNDONE',640,353,16,'#ffb696');
  button6(454,439,312,76,'ESC   CANCEL',20);
  button6(829,439,312,76,'Y   RESET',20)
 }
}
function perkCopy(k){
 const n=rank(k)+1,base=upgrade[k];
 if(n===1)return base;
 const next={
  arc:['20 PERCENT MORE','BLAST RADIUS'],
  beam:['20 PERCENT WIDER','15 PERCENT POWER'],
  burn:['HOTTER EMBERS',n===2?'DOUBLE BURN':'TRIPLE BASE BURN'],
  frost:['CHILL TARGETS',(10*n+5)+' PERCENT SLOW'],
  orb:['20 PERCENT LARGER','PIERCE '+(1+n)+' FOES'],
  twin:['DOUBLE SHOT','15 PERCENT POWER'],
  shield:['BLOCK ONE HIT','EVERY '+(6-n)+' SECONDS'],
  seeker:[n+' ROCKET SALVO','EVERY 2 SECONDS'],
  spread:['ADD TWO MORE','WING SHOTS']
 }[k];
 return next?[base[0],...next]:base
}
function tradeNote(k){
 if(armedSwap(k)){
  const lost=specific[run.weapon].filter(id=>id!=='auto'&&id!=='scatter'&&rank(id)).map(id=>upgrade[id][0]);
  return ['REPLACES '+weaponName(),lost.length?'LOSE '+lost.join(' AND '):'KEEP SHARED PERKS']
 }
 if(k in costume)return ['REPLACES '+gearNames[run.outfit],run.outfit===1?'LOSE THIRD SHOT BONUS':run.outfit===2?'LOSE HEART AND HIT GRACE':'KEEPS ATTACHMENTS'];
 if(k==='robot')return ['ARM ATTACHMENT','KEEPS YOUR OUTFIT'];
 return null
}
function draft(){
 panel();
 plaque(308,41,664,105);
 label(flying()?'REFIT REDLINE':'LEVEL UP',640,91,39,'#ffe2a2');
 label((flying()?'SHIP':weaponName())+'    LEVEL '+(activeTrack().level+1)+'    CHOOSE ONE',640,174,19,'#9affff');
 offer.forEach((k,i)=>{
  const [name,a,b]=k==='orb'&&run.weapon?['PLASMA ORB','RAY GUN WITH','PIERCING ORBS']:perkCopy(k),x=250+i*390,hot=over(x,362,365,328)||focus===i,y=hot?353:362;
  plaque(x-186,y-165,372,330);
  const tier=grade(k);
  const cap=upgrade[k][3],stack=cap>1&&cap<99;
  label((i+1)+'   '+tiers[tier]+(stack?'    '+(rank(k)+1)+' / '+cap:''),x,y-105,stack?15:17,ink[tier]);
  if(tier>1)glow(x,y-46,90,tier===3?'255,146,20':'55,155,255',.5);
  perkIcon(k,x,y-46);
  label(name,x,y+15,22,hot?'#ffcf6b':'#fff');label(a,x,y+65,17,'#9dfaff');label(b,x,y+93,17,'#ffe9da');
  const note=tradeNote(k);
  if(note){
   plaque(x-177,533,354,69);
   label(note[0],x,556,15,swap(k)?'#ffbd75':'#79ffdf');
   label(note[1],x,579,note[1].length>27?11:13,'#fff2de')
  }
 });
 label('1   2   3      OR CLICK A CARD',640,632,19);
 label('NEXT RANK / MAX     LASTS THIS RUN',640,673,15,'#83edff')
}
function bubble(x,y,r){
 if(!rank('shield')||activeTrack().cool>0)return;
 c.save();c.strokeStyle='#73efffc8';c.lineWidth=2;c.fillStyle='#60eaff14';c.beginPath();c.arc(x,y,r,0,pi*2);c.stroke();c.fill();
 c.strokeStyle='#ffffffaa';c.lineWidth=5;c.beginPath();c.arc(x,y,r-6,3.83,4.25);c.stroke();c.restore()
}
function displayRun(){
 if(!flying()&&run.outfit===1&&mode==='play'&&!outside){
  for(let j=0;j<3;j++)bead(j<(run.volley||0)%3?10:7,346+j*18,120,14)
 }
 if(!flying()&&wave?.pending&&boss()){
  const x=wave.pending.left?102:1178;
  glow(x,365,70,'255,60,33',.7);plaque(x-95,337,190,55);label('AMBUSH',x,363,17,'#ffb698')
 }
 const r=activeTrack(),hp=flying()?flight.life:p.hp;
 plaque(10,9,335,88);
 const cap=maxHP(),step=Math.min(35,231/cap);
 for(let i=0;i<cap;i++){c.globalAlpha=i<hp?1:.24;clay(5,49+i*step,27,step-3,26)}c.globalAlpha=1;
 badge(3,264,39,26);label(String(profile.coins),301,40,15,'#ffdc69');
 label('LV '+r.level,72,68,14,'#c5f6ff');meter(102,63,145,r.xp/need());
 label('XP '+r.xp+' / '+need(),283,68,13);
 if(!flying()){
  plaque(14,95,322,50);
  label([weaponName(),kitName(),run.robot?'ARM':''].filter(Boolean).join('   '),175,120,run.robot||inSuit()?12:15,'#ffdc8d')
 }
 if(rank('shield')){sprite('fleetparts',6,365,41,42,42);meter(347,68,38,1-r.cool/(6-rank('shield')))}
}
function report(){
 if(pad.on&&(mode==='draft'||mode==='paused'))return;
 if(mode==='draft')draft();
 if(mode==='paused'||mode==='dead'&&clock-knockout.at>knockout.impact+1){
  const dead=mode==='dead';panel();plaque(238,100,804,514);
  label(dead?'RUN OVER':'PAUSED',640,209,46,'#ffdf97');
  label(missions[mission]+'    '+run.kills+' KILLS    '+run.earned+' COINS',640,279,20);
  label(weaponName()+'   LV '+run.jim.level+'    '+kitName()+'    REDLINE LV '+run.jet.level,640,335,17,'#a6faff');
  const list=Object.keys(activeTrack().levels).map(k=>upgrade[k][0]+(rank(k)>1?' '+rank(k):''));
  for(let i=0;i<list.length;i+=3)label(list.slice(i,i+3).join('    '),640,374+i*8,13,'#ffcce0');
  label(dead?(pad.on?'TAP WORKSHOP':'ENTER   WORKSHOP'):leave?'G AGAIN TO END RUN':'ENTER   RESUME       G   END RUN',640,509,23,'#ffdf97')
 }
}
function fireShip(a){
 const power=1+rank('cell')*.10;
 const laser=(offset,angle,weight)=>a.lasers.push({x:a.x+39,y:a.y+offset,vx:980*cos(angle),vy:980*sin(angle),damage:power*weight,size:6*(1+.1*rank('coil')),charge:rank('cell')});
 laser(0,0,1);
 if(rank('pod'))laser(-19,-.012,.49);
 if(rank('pod')>1)laser(19,.012,.49);
 if(a.spread>0||rank('spread'))for(const s of [-1,1])for(let i=1;i<=Math.max(1,rank('spread'));i++)laser(s*8,s*.18*i,.55);
 if(rank('seeker')&&time>=(a.launchAt||0)&&a.enemies.length){
  a.launchAt=time+2;
  for(let j=0;j<rank('seeker');j++)a.lasers.push({x:a.x+22,y:a.y+(j?-24:24),vx:375,vy:[221,-221,0][j],rocket:true,damage:6*power})
 }
 tone(970,201,.095,.056,'triangle');a.ammo=(a.rapid>0?.077:.136)/(1+.10*rank('drive'))
}
function starPattern(e,a){
 const rage=e.hp<e.max*.48,base=Math.atan2(a.y-e.y,a.x-e.x+118);
 const ring=e.turn%4<2,n=ring?21:rage?11:7;
 for(let j=0;j<n;j++){
  const angle=ring?j*2*pi/n+e.turn*.31:base+(j-(n-1)/2)*.161;
  const v=ring?221:324;
  a.orbs.push({x:e.x-115,y:e.y,vx:v*cos(angle),vy:v*sin(angle),pink:!ring})
 }
 if(e.turn%4===3)for(let j=0;j<9;j++){
  const y=103+j*70;
  if(Math.abs(y-a.y)>86)a.orbs.push({x:1287,y,vx:-234,vy:0,pink:1})
 }
 e.fired=e.t;e.turn++;e.cd=rage?.62:.88;tone(238,61,.2,.055)
}
function vessel(i,x,y,w,lit=true){
 const f=fleet[i],s=w/f.crop[2];
 c.save();c.translate(x,y);c.scale(s,s);
 if(lit)for(const j of f.jets){
  const left=17-f.crop[2]/2;
  glow(left-25,j,84+8*sin(26*clock),f.light,.74)
 }
 c.drawImage(art['fleet11-sheet'],...f.crop,-f.crop[2]/2,-f.crop[3]/2,f.crop[2],f.crop[3]);
 if(lit)for(const j of f.jets)glow(18-f.crop[2]/2,j,42+6*sin(31*clock),f.light,.86);
 c.restore()
}
function chart(){
 mode='chart';held=false;keys.clear();clicks=[];departed=clock;notice=0;
 tone(330,495,.24,.08);tone(659,988,.3,.05,'triangle',.13)
}
function launch(){
 if(locked(selection)){tone(127,57,.22);return}
 route=selection;
 mode='travel';arrived=clock;keys.clear();clicks=[];
 tone(80,700,.57,.075,'triangle');tone(209,930,.4,.044,'sine',.12)
}
function navigate(key){
 if(mode==='title'){
  if(key==='Enter'||key==='Space'||key==='click'&&over(249,433,310,85))hangar();
  return true
 }
 return mode==='travel'||handleRun(key)
}
function button6(x,y,w,h,text,size){
 const hot=over(x,y,w,h);
 c.save();c.translate(x,y+(hot?-2:0));if(hot)c.scale(1.045,1.045);
 plaque(-w/2,-h/2,w,h);
 label(text,0,-1,size,hot?'#fff':'#ffe5a0');c.restore()
}
// Keep the tape in stage coordinates, including canvas fullscreen.
function betaTape(){
 c.save();c.translate(249,354);c.rotate(-.048);
 c.fillStyle='#f6da9b';c.shadowColor='#0009';c.shadowOffsetY=3;c.shadowBlur=4;
 c.beginPath();c.moveTo(-157,-17);c.lineTo(158,-18);
 for(let i=1;i<=6;i++)c.lineTo(i%2?153:158,-18+i*6);
 c.lineTo(-158,17);
 for(let i=1;i<=6;i++)c.lineTo(i%2?-154:-158,17-i*5.7);
 c.closePath();c.fill();c.shadowColor='transparent';
 c.fillStyle='#fff8db55';for(let i=-15;i<17;i+=4)c.fillRect(-152,i,304,1);
 c.textAlign='center';c.textBaseline='middle';c.font='bold 19px Georgia, serif';c.fillStyle='#651e19';
 c.fillText('BETA  ·  WORK IN PROGRESS',0,1,282);c.restore()
}
function spaceMenu(){
 if(mode==='title'){
  img('cover',0,0,W,H);betaTape();
  if(pad.on)return;
  let hot=over(249,433,310,85);cv.style.cursor=hot?'pointer':'default';
  button6(249,433,297,70,'START',33);
  label('Fenczik Studios',249,512,16,'#adfaff');
  glow(1101,46,20+sin(clock*4)*6,'31,206,255',.42);
  return
 }
 img('spiral',0,0,W,H);if(mode==='hangar'){if(!pad.on)drawDock();return}
 routeMap()
}
function begin(){if(mode==='ready')mode='play'}
addEventListener('keydown',e=>{
 if(e.target.closest?.('#thumbs button')&&['Enter','Space'].includes(e.code))return;
 let k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();
 if(!ready||loader.blocking||e.repeat)return;soundOn();
 if(k==='KeyL'){neon=!neon;return}
 if(k==='KeyM'){muted=!muted;return}
 if(k==='KeyF'&&cv.requestFullscreen){(document.fullscreenElement?document.exitFullscreen():(pad.on?document.documentElement:cv).requestFullscreen()).catch(()=>{});return}
 if(navigate(k))return;
 if(k==='Escape'||k==='KeyP'){pause();return}
 begin();keys.add(k);if(k==='KeyE')strike();
 if(['Space','KeyW','ArrowUp'].includes(k))jump=.14;
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play')pause();held=false;keys.clear();clicks=[];music()}last=performance.now()});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{if(mode==='play')pause();keys.clear();clicks=[]});
function point(e){let r=cv.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H);mouse.x=(e.clientX-r.left-r.width/2)/s+640;mouse.y=(e.clientY-r.top-r.height/2)/s+360}
cv.onpointermove=point;cv.onpointerdown=e=>{if(!ready||loader.blocking)return;point(e);soundOn();if(e.button===2){strike();return}if(e.button!==0)return;if(navigate('click'))return;begin();held=!outside;firePress()};
addEventListener('pointerup',e=>{if(!pad.on&&e.button===0)held=false});addEventListener('pointercancel',()=>{if(!pad.on)held=false});
cv.oncontextmenu=e=>e.preventDefault();
function burst(x,y,col,n=9,speed=170){
 for(let i=0;i<n;i++){let a=Math.random()*pi*2,v=Math.random()*speed;sparks.push({x,y,vx:cos(a)*v,vy:sin(a)*v,col,size:4+Math.random()*9,life:.2+Math.random()*.29})}
}
function shot(x,y,a,s,enemy){
 shots.push({x,y,vx:cos(a)*s,vy:sin(a)*s,enemy,life:enemy?3.1:1.05});
 burst(x,y,enemy?'#ff55ae':'#54efff',4,85);
}
function hurt(dir=-p.face){
 if(p.immune>0||p.hp<=0)return;
 if(protectedHit()){p.immune=.68;return}
 p.hp--;p.stagger=.15;p.immune=run.outfit===2?1.7:1.4;bump=dir*280;p.cd=0;p.firedAt=undefined;
 impact(p.x,centerY()-8,dir,true);
 if(!p.hp){p.mod=0;p.slam=0;p.vx=0;p.direction=0;p.lower=1;p.immune=0;startFall()}
}
function boss(){return foes.find(f=>f.type===2)}
function advanceDebris(dt){
 for(let z of sparks){z.life-=dt;z.x+=z.vx*dt;z.y+=z.vy*dt;z.vy+=870*dt;if(z.y>F){z.y=F;z.vy=-Math.abs(z.vy)*.51}}
 sparks=sparks.filter(z=>z.life>0);
}
// Step through authored silhouettes on the way down and back up.
const downHeld=()=>keys.has('KeyS')||keys.has('ArrowDown');
function duckStep(dt){
 const held=downHeld()&&p.ground&&jump<=0;
 p.duck=held?Math.min(1,(p.duck||0)+dt*7.5):p.ground?Math.max(0,(p.duck||0)-dt*10):0;
 return held
}
const knee=()=>p.ground&&!p.arrival&&mode!=='dead'?Math.round(3*(p.duck||0)):0;
// Atlas coordinates of the hip, knee and ankle. Match standing joint lengths
// instead of normalizing the height of the bent silhouette.
const crouchPoses=[
 [153,495,375,131,129,28,212, 80,504],
 [842,435,1002,163,74,95,206, 68,1100],
 [1460,610,1741,177,5,29,219, 55,1916]
].map(([left,width,pivot,tx,ty,sx,sy,hip,ankle])=>{
 const thigh=37.5,shin=41;
 const det=tx**2*sy**2-sx**2*ty**2;
 const x=Math.sqrt((thigh**2*sy**2-shin**2*ty**2)/det);
 const y=Math.sqrt((shin**2*tx**2-thigh**2*sx**2)/det);
 return {left,width,pivot,x,y,hip,shift:23-(ankle-pivot)*x}
});
const lowered=()=>knee()?85-crouchPoses[knee()-1].hip:0;
const centerY=()=>p.y-79+lowered()*.52;
const topY=()=>p.y-155+lowered();
function update(dt){
 if(effects.length)effects=effects.filter(e=>time-e.at<.37);
 activeTrack().cool=Math.max(0,activeTrack().cool-dt);
 if(flying()){pilot(dt);return}
 if(outside){streetStep(dt);return}
 fade=Math.max(0,fade-dt);
 time+=dt;
 for(const f of downs)if(time-f.at>=.37&&!f.landed){
  f.landed=true;landSound(f.type===2);burst(f.kind===undefined?fallCenter(f,.37)+11*f.dir*f.scale:f.landX,(f.kind===undefined?f.y:f.floor)-7,'#9b98b1',10,115);
 }
 lights=lights.filter(l=>l.end>time);downs=downs.filter(f=>time-f.at<f.life);
 bump*=Math.exp(-11*dt);notice-=dt;
 let move=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
 if(duckStep(dt))move=0;
 const walking=keys.has('ShiftLeft')||keys.has('ShiftRight');let speed=walking?147:332;
 speed*=1+.05*profile.levels[1];p.vx+=clamp(move*speed-p.vx,-dt*2500,dt*2500);
 // Once the guest is waiting, brake on Jim's side of the door even during a jump.
 const limit=boss()?end-50:Math.max(model.mark,p.x);
 if(limit===model.mark&&!p.ground)p.vx=Math.min(p.vx,Math.sqrt(2400*(limit-p.x)));
 p.x=clamp(p.x+(p.vx+bump)*dt,48,limit);if(p.ground){
  // One full stride advances 288 world pixels. Keep body motion continuous between baked poses.
  const prev=Math.floor(p.stride/12);
  p.stride+=p.vx*dt/(walking?10.5:12);
  if(Math.floor(p.stride/12)!==prev&&Math.abs(p.vx)>120){tone(96,44,.065,.042);crack(.046,.085,820)}
 }
 if(p.ground)p.extra=true;
 // Move just below this one-way surface. Lower platforms still catch Jim.
 if(p.ground&&p.y<F&&downHeld()&&jump>0){
  p.y+=1;p.vy=100;p.ground=false;p.coyote=0;p.duck=0;jump=0
 }
 if(jump>0&&(p.coyote>0||inSuit()&&p.extra)){const air=p.coyote<=0;if(air)p.extra=false;p.vy=(inSuit()?air?-470:-643:-885)*(1+.04*profile.levels[2]);p.ground=false;p.coyote=0;jump=0;tone(210,570,.18,.045,'triangle')}
 jump-=dt;p.coyote-=dt;
 let old=p.y;p.vy+=(inSuit()?615:1520)*dt;p.y+=p.vy*dt;
 if(p.y<196){p.y=196;p.vy=Math.max(p.vy,0)}
 p.ground=false;
 let ground=F;
 for(let [x,y,w] of decks)if(p.x>x-6&&p.x<x+w+6&&old<=y+.1&&p.y>=y)ground=Math.min(y,ground);
 if(p.y>=ground){if(p.vy>490){p.land=time+.095;tone(114,37,.11,.075);crack(.075,.18,880)}if(p.vy>490)burst(p.x,ground,'#9b98b1',5,55);p.y=ground;p.vy=0;p.ground=true;p.coyote=.1}
 cam+=(clamp(p.x-395,0,end-W)-cam)*(1-Math.exp(-7*dt));
 if(field(dt)||!p.hp)return;
 reinforcements(dt);
 p.cd-=dt;p.immune-=dt;p.stagger=Math.max(0,(p.stagger||0)-dt);combatStep(dt);aim(dt);
 for(let x of gates){
  if(Math.abs(p.x-x)<600&&gateTime(x)>=3&&gateTime(x)<3+dt){crack(.26,.34,2900);tone(225,110,.46,.048,'triangle')}
  if(gateTime(x)>=3&&Math.abs(p.x-x)<51&&p.y>F-108)hurt(p.x>x?1:-1)
 }
 if(!p.hp)return;
 if(clicks.length&&p.reload<=0&&!p.slam&&!(p.stagger>0)){
 [p.direction,p.face]=clicks.shift();p.cd=.135;p.firedAt=undefined;aim();
 let {x,y,a}=p.muzzle;flash(x,y);blast();
 // Sweep from shoulder to muzzle so a point-blank target cannot be skipped.
 for(let d=.95;d>0;d-=.09){
  let tx=x+(p.x-x)*d,ty=y+(p.y-98+lowered()-y)*d;
  if(boxes.some(q=>q.broken===null&&Math.abs(q.x-tx)<55&&ty>F-166)||foes.some(f=>Math.abs(tx-f.x)<65*f.scale&&ty>f.y-163*f.scale&&ty<f.y)){x=tx;y=ty;break}
 }
 volley(x,y,a);
 }
 for(let f of foes){
 if(f.hp<=0)continue;
 if(f.fireUntil>=time&&time>=f.ignite){
  f.ignite+=.49;hitFoe(f,f.x,f.y-60,f.push||1,.33*f.heat,true);
  if(f.hp<=0)continue
 }
 const stepTime=dt*(f.iceUntil>time?1-(.05+.1*f.cold)*(f.type===2?.5:1):1);
 if(f.kind!==undefined){ai(f,stepTime);if(!p.hp)return;continue}
 let dx=p.x-f.x,dy=centerY()-(f.y-97*f.scale),big=f.type===2;
 f.flash=Math.max(0,(f.flash||0)-dt);f.hit-=dt;f.dir=dx>0?1:-1;
 if(Math.abs(dx)<(big?690:660)&&f.x<cam+W-50)f.active=true;
 if(!f.active)continue;
 f.cd-=stepTime; if(f.hit>.052&&!big){f.cd=Math.max(f.cd,.1);continue}
 let step=Math.abs(dx)>(big?385:290)?f.dir:Math.abs(dx)<145?-f.dir:0;
 let before=f.x;f.x=clamp(f.x+step*stepTime*(big?110:75),f.home-(big?305:72),f.home+(big?255:72));
 if(f.y<F){
  const deck=decks.find(([x,y,w])=>y===f.y&&f.home>=x&&f.home<=x+w);
  if(deck)f.x=clamp(f.x,deck[0]+65,deck[0]+deck[2]-65)
 }
 f.step=Math.abs(f.x-before)>.01;f.phase+=(f.x-before)/12;
 if(p.slam<=.11&&Math.abs(dx)<(big?99:74)&&Math.abs(dy)<95*f.scale-lowered()/2)hurt(f.dir);
 if(!p.hp)return;
 if(f.cd<=0&&Math.abs(dx)<800&&f.x>cam-20&&f.x<cam+W+20){
 let q=hipPose(f),sx=f.x-f.dir*q.mx*f.scale,sy=f.y+q.my*f.scale;let a=Math.atan2(centerY()-sy,p.x-sx),n=big?5:f.type?3:1;
 const sweep=big&&f.y===F&&!(f.volleys%2);
 f.volleys=(f.volleys||0)+1;
 if(!sweep)for(let i=0;i<n;i++)shot(sx,sy,a+(i-(n-1)/2)*.17,big?373:f.type?311:394,true);
 // The head bouncer sweeps the room at standing head height.
 if(sweep){
  for(let i=0;i<3;i++)shot(f.x-f.dir*i*86,F-139,f.dir===1?0:pi,425,true)
 }
 flash(sx,sy,true);f.flash=.18;f.cd=big?(f.hp<=7?.92:1.27):f.type?1.82:1.42;tone(350,59,.24,.066,'triangle');
 }
 }
 for(let b of shots){
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
 if(b.y>F+(b.beam?b.size:0)||b.y<-(b.beam?b.size:0))b.life=0;if(b.life<=0)continue;
 if(b.enemy){if(Math.abs(p.x-b.x)<20&&b.y>topY()&&b.y<p.y){hurt(Math.sign(b.vx));b.life=0}}
 else {
 const crate=boxes.find(q=>q.broken===null&&Math.abs(b.x-q.x)<56&&b.y>F-166);
 if(crate){breakBox(crate);b.life=0;continue}
 for(let f of foes)if(f.hp>0&&meetsShot(b,f)&&!b.hits.includes(f)){
 if(b.triple||b.beam||b.orb)pop(b.x,b.y,b.triple?92:71,!b.triple);
 if(b.burn){
  if(!(f.fireUntil>time))f.ignite=time+.49;
  f.fireUntil=time+2;f.heat=b.burn
 }
 if(b.frost){f.iceUntil=time+1.5;f.cold=b.frost}
 b.hits.push(f);hitFoe(f,b.x,b.y,Math.abs(b.vx)<1?-f.dir:Math.sign(b.vx),b.damage);
 if(b.pierce-->0)continue;
 b.life=0;
 break;
 }
 }
 }
 foes=foes.filter(f=>f.hp>0);shots=shots.filter(b=>b.life>0);
 drops=drops.filter(h=>{if(p.hp>0&&p.hp<maxHP()&&Math.abs(h.x-p.x)<39&&Math.abs(h.y-p.y+66)<88){p.hp++;pop(p.x,p.y-90,84,true);tone(510,1080,.24);return false}return true});
 advanceDebris(dt);
 if((vip||mission)&&!boss()&&p.x>door-115&&p.hp>0&&p.ground&&p.y===F){markClear();effects=[];p.slam=0;held=false;mode='won';downs=[];lights=[];clicks=[];notice=0;p.arrival={x:p.x,stride:p.stride,arm:p.arm??-76,open:p.open??2.55,cam,duration:Math.max(.32,Math.abs(p.x-model.mark)/195)};
 finish=clock+p.arrival.duration+.12;
 if(mission===4){tone(107,1130,.63,.066,'sine',p.arrival.duration);tone(1190,1190,.26,.058,'triangle',p.arrival.duration+.62)}
 if(mission===1||mission===6||vip)tone(563,1208,.16,.048,'sine',p.arrival.duration+1.22);
 p.face=1;p.direction=0;p.cd=0;p.firedAt=undefined;p.immune=0;p.land=0;keys.clear();foes=[];sparks=[];shots=[];[330,415,494,660].forEach((v,i)=>tone(v,v,.45,.085,'triangle',i*.13))}
}
// Bouncer and reunion contact points within each cell.
const sheets={

 rainbow:[512,512,3,.42,[[302,457,91,219],[258,457,64,217],[246,452,48,218],
 [263,462,53,203],[263,437,78,80],[260,438,62,285]]],
 pink:[512,512,3,.429,[[290,456,78,236],[290,456,74,235],[276,456,90,217],
 [278,453,63,224],[278,451,96,110],[293,451,87,328]]],
 boss:[512,512,3,.42,[[263,470],[249,469],[249,470],[280,437,73,231],[258,437,61,91],[268,449]]]
};
function frame(name,i){
 const [w,h,cols,s,cells]=sheets[name], [x,y,u=0,v=0]=cells[i];
 // Align boots and head size independently of the silhouette (including the gun).
 const sy=s*({
 rainbow:[1,1,1,1,1,1],pink:[1,1,1,.99,.96,1.01],boss:[1,1.08,1.04,1.12,1.03,1]}[name]?.[i]??1);

 const sx=s*1.18;
 return {name,i,w,h,s:sy,sx,x,y,l:i%cols*w,t:Math.floor(i/cols)*h,mx:(u-x)*sx,my:(v-y)*sy};
}
function paint(q,x,y,dir=1,scale=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir*scale,scale);
 c.drawImage(art[equipped(q.name)+'-sheet'],q.l,q.t,q.w,q.h,-q.x*q.sx,-q.y*q.s,q.w*q.sx,q.h*q.s);
 c.restore();
}
const cycle=(n,k)=>((Math.floor(n)%k)+k)%k;
let clicks=[],lastThud=-1,lastGrunt=-1,downs=[],lights=[],bump=0,hitMark=0;
function firePress(){
 if(flying()||outside||p.slam||clicks.length>=2||mode!=='play')return;
 const dx=mouse.x+cam-p.x,dy=mouse.y+130-p.y-lowered();
 // Store the snapped direction at press time. Releasing the button never cancels a tap.
 clicks.push([clamp(Math.round(Math.atan2(dy,Math.abs(dx))/(pi/4)),-1,p.ground?0:2),Math.abs(dx)>6?Math.sign(dx):p.face])
}
function crack(duration,volume,cutoff){
 if(!ac||muted)return;
 const n=Math.ceil(ac.sampleRate*duration),buf=ac.createBuffer(1,n,ac.sampleRate),samples=buf.getChannelData(0);
 for(let i=0;i<n;i++)samples[i]=(Math.random()*2-1)*volume*(1-i/n)**3;
 const src=ac.createBufferSource(),f=ac.createBiquadFilter();src.buffer=buf;f.frequency.value=cutoff;
 src.connect(f).connect(ac.destination);src.start()
}
function grunt(low){
 if(!ac||muted)return;
 // A short pitched vowel with two resonances, lower and longer for the bouncers.
 const at=ac.currentTime,d=low?.26:.32,base=(low?108:178)*(1+Math.random()*.1);
 const voice=ac.createOscillator();voice.type='sawtooth';voice.frequency.setValueAtTime(base,at);
 voice.frequency.exponentialRampToValueAtTime(base*1.38,at+.04);voice.frequency.exponentialRampToValueAtTime(base*.61,at+d);
 for(let hz of [410,870,2300]){
  const f=ac.createBiquadFilter(),v=ac.createGain();f.type='bandpass';f.Q.value=5;
  f.frequency.setValueAtTime(hz*(low?.86:1.16),at);f.frequency.exponentialRampToValueAtTime(hz*.79,at+d);
  v.gain.setValueAtTime(.001,at);v.gain.linearRampToValueAtTime(hz>1000?.08:.55,at+.027);v.gain.exponentialRampToValueAtTime(.001,at+d);
  voice.connect(f).connect(v).connect(ac.destination)
 }
 voice.start(at);voice.stop(at+d)
}
function flash(x,y,enemy=false){
 lights.push({x,y,end:time+.105,enemy});
}
// Quick attack and a long, smooth return. Only the struck actor uses this clock.
function impactPulse(t){
 if(!(t>0&&t<1))return 0;
 return t<.18?1-(1-t/.18)**2:((1-t)/.82)**2
}
function flinch(f){return impactPulse((time-f.reactAt)/.135)}
function blast(){
 const rapid=p.mod===2;
 tone(rapid?196:155,34,rapid?.112:.21,rapid?.115:.19);
 tone(1530,168,rapid?.092:.17,rapid?.054:.084,'triangle');
 tone(700,74,.135,.04,'sine',.032);crack(rapid?.06:.095,rapid?.24:.38,3200);
}
function impact(x,y,dir,hero=false,ko=false){
 const heavy=hero||ko;
 if(hero||time-lastThud>=(ko?.035:.065)){
  lastThud=time;
  tone(heavy?161:202,heavy?33:59,heavy?.22:.104,heavy?.18:.105);
  crack(heavy?.15:.075,heavy?.39:.25,heavy?1500:2180)
 }
 if(hero||time-lastGrunt>=(ko?.18:.42)){grunt(!hero);lastGrunt=time}
 const count=ko?22:hero?12:7;
 flash(x,y,hero);burst(x,y,hero?'#ff6e91':'#ffca73',count,ko?360:240);
 for(let i=sparks.length-count;i<sparks.length;i++){sparks[i].vx+=dir*120;sparks[i].vy-=100}
}
// Hips, lean and vest stretch per half stride. Shoe contacts stay on the distance clock.
const strideKeys=[[74.5,0,0.994],[71.9813,0.7875,0.991],[69.9,1.6,0.9834],[68.2063,2.2813,0.9735],[67,2.8,0.9636],[66.4,3.0562,0.956],[66.3,3.1,0.953],[66.6188,2.9531,0.9574],[67.4,2.6,0.9687],[68.6938,1.9719,0.9841],[70.4,1.25,1.0009],[72.4813,0.6031,1.0163],[74.8,0,1.0276],[77.3062,-0.5281,1.032],[79.7,-1,1.0296],[81.6688,-1.45,1.0239],[83.2,-1.8,1.0171],[84.1312,-1.9688,1.0114],[84.6,-2,1.009],[84.8062,-1.9063,1.0082],[84.4,-1.7,1.0068],[83.0375,-1.3937,1.006],[80.9,-1,1.0029],[77.7688,-0.5563,0.9971]];
const walkKeys=[[81,0],[82,0.601],[84,0.85],[85,0.601],[85,0],[84,-0.601],[83,-0.85],[82,-0.601],[81,0],[82,0.601],[84,0.85],[85,0.601],[85,0],[84,-0.601],[83,-0.85],[82,-0.601],[82,0]];
// One set of registered clay parts. Sample the animation on exposures,
// keeping the world position and the foot-contact rhythm independent.
// Synchronized with the baked, foot-locked idle poses. Offsets are in model pixels.
const restKeys=[[0,87,0,0,-31,0],[0.266,86.766,0.172,-0.063,-30.531,0.156],[0.85,86.25,0.55,-0.2,-29.5,0.5],[1.434,85.734,0.928,-0.338,-28.469,0.844],[1.7,85.5,1.1,-0.4,-28,1],[1.827,85.661,1,-0.322,-28.332,0.834],[2.156,86.075,0.743,-0.122,-29.19,0.405],[2.605,86.641,0.392,0.151,-30.362,-0.181],[3.095,87.259,0.008,0.449,-31.638,-0.819],[3.544,87.825,-0.343,0.722,-32.81,-1.405],[3.873,88.239,-0.6,0.922,-33.668,-1.834],[4,88.4,-0.7,1,-34,-2],[3.922,88.374,-0.778,1,-34.259,-2],[3.778,88.326,-0.922,1,-34.741,-2],[3.7,88.3,-1,1,-35,-2],[3.595,88.173,-0.889,0.911,-34.668,-1.834],[3.323,87.844,-0.603,0.683,-33.81,-1.405],[2.952,87.395,-0.213,0.37,-32.638,-0.819],[2.548,86.905,0.213,0.03,-31.362,-0.181],[2.177,86.456,0.603,-0.283,-30.19,0.405],[1.905,86.127,0.889,-0.511,-29.332,0.834],[1.8,86,1,-0.6,-29,1],[1.467,85.896,1.104,-0.642,-28.688,1.104],[0.674,85.648,1.352,-0.741,-27.944,1.352],[-0.274,85.352,1.648,-0.859,-27.056,1.648],[-1.067,85.104,1.896,-0.958,-26.312,1.896],[-1.4,85,2,-1,-26,2],[-1.469,85.138,1.936,-0.918,-26.301,1.871],[-1.65,85.5,1.766,-0.703,-27.094,1.531],[-1.906,86.013,1.525,-0.399,-28.215,1.051],[-2.2,86.6,1.25,-0.05,-29.5,0.5],[-2.494,87.188,0.975,0.299,-30.785,-0.051],[-2.75,87.7,0.734,0.603,-31.906,-0.531],[-2.931,88.063,0.564,0.818,-32.699,-0.871],[-3,88.2,0.5,0.9,-33,-1],[-3,88.169,0.469,0.908,-33.156,-1.078],[-3,88.1,0.4,0.925,-33.5,-1.25],[-3,88.031,0.331,0.942,-33.844,-1.422],[-3,88,0.3,0.95,-34,-1.5],[-2.881,87.881,0.352,0.857,-33.704,-1.315],[-2.585,87.585,0.481,0.626,-32.963,-0.852],[-2.2,87.2,0.65,0.325,-32,-0.25],[-1.815,86.815,0.819,0.024,-31.037,0.352],[-1.519,86.519,0.948,-0.207,-30.296,0.815],[-1.4,86.4,1,-0.3,-30,1],[-1.181,86.494,0.844,-0.253,-30.156,0.844],[-0.7,86.7,0.5,-0.15,-30.5,0.5],[-0.219,86.906,0.156,-0.047,-30.844,0.156]];
function jimPose(){
 const d=p.direction||0,idle=p.ground&&Math.abs(p.vx)<=12,walk=idle||keys.has('ShiftLeft')||keys.has('ShiftRight');
 const phase=p.stride*p.face,air=!p.ground;
 const rest=idle&&!p.arrival,frame=cycle((time-(p.restStart||0))*12,restKeys.length);
 const [drift,height,pitch,breath,relax,nod]=rest?restKeys[frame]:[0,0,0,0,-31,0];
 // The leading ankle stays at its idle contact point while the hips settle back.
 const shift=knee()?crouchPoses[knee()-1].shift:drift;
 const i=air?clamp(Math.floor((p.vy+910)/92),0,19)+(d>0?20:0):rest?frame:idle?16:walk?cycle(phase*2/3+.5,16):cycle(phase*2+.5,48);
 const [hip,tilt,stretch=1]=air?[78,0]:rest?[78,pitch,1+breath*.018]:walk?walkKeys[i]:strideKeys[i%24];
 
 const hit=Math.round(clamp((p.immune-(run.outfit===2?1.46:1.16))/.24,0,1)*6)/6,kick=p.firedAt==null?0:impactPulse((time-p.firedAt)/p.kickSpan)*(p.mod===2?.67:1);
 const land=p.ground&&p.land>time?sin(pi*(p.land-time)/.095):0;
 const swingKey=[0,-.52,-1.12,-.48,.31,.94,1.12,1,.75,.51,.21,.08,0][Math.round((.36-p.slam)/.03)]||0;
 const lean=knee()*4+(p.mod&&d===-1?-7:0)+10*swingKey+(air?9:idle?3:walk?7:16)+tilt-22*hit-4*kick+5*land;
 const r=lean*pi/180,baseY=knee()?-crouchPoses[knee()-1].hip:-(rest?height:hipHeight(hip))+2+land*5;
 // All weapons use the same shoulder landmarks and clay arm dimensions.
 const tall=stretch-land*.037,wide=1/Math.sqrt(tall);
 const grip=p.mod&&!p.arrival?p.mod:0;
 const local=(x,y)=>[shift+cos(r)*x*wide-sin(r)*y*tall,baseY+sin(r)*x*wide+cos(r)*y*tall];
 const turn=grip&&p.face<0?1:0;
 const near=local(-17+turn,-39),far=local(13-turn*6,-41);
 const b=(p.slam?0:d*pi/4)+swingKey+(grip?0:.052)-kick*(grip===1?.102:grip===2?.063:.133)-hit*.33+(p.lower||0)*1.48;
 const ux=cos(b),uy=sin(b);
 const recoil=(grip===1?10:grip===2?6:7)*kick*(d===-1?.65:1);
 let trigger,support,mx,my;
 const attach=(x,y)=>[trigger[0]+x*ux-y*uy,trigger[1]+x*uy+y*ux];
 if(grip){
  // Move the whole prop during recoil. Keep the two grip points rigid.
  const pivot=local(0,-39);
  const ahead=p.face<0?27:33;
  trigger=[pivot[0]+(ahead-recoil)*ux+(b<0?27:26)*Math.abs(uy),
    pivot[1]+(29-recoil)*uy+2+(d===-1?(p.face<0?12:4):0)];
  // Project a long reach back into range by moving the entire prop, never scaling the hand.
  const handX=grip===1?28:30;
  support=attach(handX,11);
  if(turn){
   const dx=support[0]-near[0],dy=support[1]-near[1];
   const distance=Math.hypot(dx,dy);
   const excess=Math.max(0,distance-74);
   if(excess){
    const pull=excess*excess/(excess+3);
    trigger[0]-=pull*dx/distance;
    trigger[1]-=pull*dy/distance;
    support=attach(handX,11)
   }
  }
  // Seat the wrist independently of the prop's reach limit.
  support=attach(handX-4,grip===1?10:8);
  [mx,my]=attach(grip===1?66:83,grip===1?-13:-12)
 }else{
  const out=Math.max(0,uy);
  trigger=[far[0]+(54-recoil)*ux-5*uy+(p.arrival?0:24)*out**4,far[1]+(54-recoil)*uy+5*ux];
  [mx,my]=attach(40,-18);
 }

 // Swing opposite the near leg. The forearm trails the upper arm.
 const beat=phase*pi/12;
 // Follow the 48 weight-shift exposures. Let the wrist lag the shoulder by two keys.
 const follow=restKeys[cycle(frame-2,restKeys.length)][4]+31;
 const hang=-76+.86*(relax+31)+2.6*sin(frame*pi/24-.8);
 const opening=knee()?.91:air?1.94+.19*sin(time*3.2-.7):idle?2.55-.016*follow-.045*sin(frame*pi/12):1.53+.29*sin(beat-.68);
 const swing=knee()?-32+5*sin(time*4-.3):air?-36+30*clamp(p.vy/810,-1,1):idle?hang:
  walk?-60+23*cos(beat+.32):-49+44*cos(beat+.42);
 return {opening,shift,nod,trigger,support,near,far,grip,i,legs:rest?'idle':air?'jump10':walk?'step10':'run10',r,baseY,b,mx,my,swing,hit,kick,d,tilt,tall,wide}
}
function aim(dt=0){
 pad.aimAt();
 const dx=mouse.x+cam-p.x,dy=mouse.y-p.y+130-lowered();
 if(p.cd<=.048&&!p.slam){
  if(Math.abs(dx)>6)p.face=dx>0?1:-1;
  p.direction=clamp(Math.round(Math.atan2(dy,Math.abs(dx))/(pi/4)),-1,p.ground?0:2)
 }
 if(p.ground&&p.direction>0)p.direction=0;
 if(!p.ground||Math.abs(p.vx)>12)p.restStart=time;
 const q=jimPose(),a=(p.face===1?0:pi)+p.direction*pi/4*p.face;
 // Ease between the arm arcs on takeoff, landing, turning and stopping.
 if(dt){
  const current=p.arm??q.swing,open=p.open??q.opening;
  const rate=q.legs==='idle'&&!knee()?14:31;
  p.arm=current+clamp((q.swing-current)*(1-Math.exp(-rate*dt)),-400*dt,400*dt);
  p.open=open+(q.opening-open)*(1-Math.exp(-rate*dt));
 }
 p.muzzle={x:p.x+q.mx*p.face,y:p.y+q.my,a}
}
// Hands and cuffs are drawn at model scale, independent of reach or vest squash.
const clayArm={upper:32,lower:32};
function chain(root,wrist,front,nearSupport=false){
 const dx=wrist[0]-root[0],dy=wrist[1]-root[1],length=Math.hypot(dx,dy)||.01;
 // Far elbows can rotate into depth. Keep a soft bend as the reach approaches full extension.
 const half=length*.5,span=(clayArm.upper+clayArm.lower)*.5;
 const flex=Math.sqrt(Math.max(0,span*span-half*half));
 const turn=!front&&!p.mod&&p.direction===2&&!p.slam?-1:1;
 // Preserve a relaxed crook in the visible support elbow, even at maximum reach.
 const bend=nearSupport?Math.hypot(16.5,.78*flex):turn*((front?.91:.84)*flex+3);
 const joint=[root[0]+dx*.5-bend*dy/length,root[1]+dy*.5+bend*dx/length];
 return [root,joint,wrist]
}
// Shoulder and cuff are the two registration points of one molded arm.
// The elbow guide selects a whole silhouette. It never creates a moving seam.
// Keep the same shoulder and cuff anchors when another layer replaces the arm.
function jacket(x,y,span,dy,dx,frame,cross,metal){
 const i=frame<7?0:frame<15?1:frame<23?2:3;
 const [l,t,w,h]=sleeveCuts[i+(metal?4:0)];
 const radius=metal?59:56;
 const sx=span/(w-radius-8);
 c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.scale(1,cross<0?-1:1);
 c.drawImage(art.sleeves,l-3,t-3,w+6,h+6,-(radius+3)*sx,-11,(w+6)*sx,(h+6)*.18);
 c.restore()
}
const sleeveCuts=[[37,153,377,113],[473,153,380,131],[917,148,379,170],[1382,146,330,196],
 [36,592,378,118],[471,594,382,132],[917,589,378,186],[1381,588,333,205]];
function sleeve([[x,y],[ex,ey],[u,v]],mechanical=false){
 const dx=u-x,dy=v-y,span=Math.hypot(dx,dy);
 const cross=dx*(ey-y)-dy*(ex-x);
 const frame=clamp(Math.round(Math.atan2(2*Math.abs(cross),span*span)*90/pi),0,35);
 if(mechanical||run.outfit===1&&!inSuit())return jacket(x,y,span,dy,dx,frame,cross,mechanical);
 const reach=span/(64*cos(frame*pi/90));
 c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
 c.scale(reach,cross<0?-1:1);
 c.drawImage(art[inSuit()?'eva-arms':'orange-arms'],frame%7*400,Math.floor(frame/7)*240,400,240,-14,-14,100,60);
 c.restore()
}
function freeArm(q){
 const a=(p.arm??q.swing)*pi/180+q.r*.22-q.hit*.45;
 const elbow=[q.near[0]-32*cos(a),q.near[1]-32*sin(a)];
 const open=p.open??q.opening;
 const angle=a+open+.14*q.kick+(knee()?.075*sin(time*4):0);
 const wrist=[elbow[0]+32*cos(angle),elbow[1]+32*sin(angle)];
 const arm=[q.near,elbow,wrist];
 // One consistent reduction at the shoulder, independent of the swing angle.
 c.save();c.translate(...q.near);c.scale(.92,.92);c.translate(-q.near[0],-q.near[1]);
 c.save();c.translate(...wrist);c.rotate(angle-pi/2);c.scale(1/.92,1/.92);
 c.drawImage(art['orange-parts'],1640,180,430,430,-10.5,-3,23,23);c.restore();sleeve(arm,run.robot);c.restore()
}
function pistol(q){
 c.save();c.translate(...q.trigger);c.rotate(q.b);
 c.drawImage(art['orange-ray'],-.6,-26,47.6,35.5);c.restore()
}
// Each pump, hand and wrist is one baked clay pose, registered to the cuff.
function pumpPose(q,right){
 c.save();c.translate(...q.support);c.rotate(q.b);
 c.drawImage(art['pumps15-sheet'],right?136:972,q.grip===1?106:576,584,320,-3,-18,33,24);
 c.restore()
}
function prop(q,right){
 const pink=q.grip===1;
 const src=art[right?'right12-sheet':'grip12-sheet'];
 c.save();c.translate(...q.trigger);c.rotate(q.b);
 // Source art includes the trigger hand. Clip away the original pump and fingertips.
 const x=pink?326:287,y=pink?269:711;
 c.save();c.scale(.16,.16);c.translate(-x,-y);
 const cut=pink?229:657;
 c.beginPath();c.moveTo(x+1,y-160);c.lineTo(x+1,y+89);
 const rear=pink?473:431, nose=pink?650:635;
 c.lineTo(rear,y+89);c.lineTo(rear,cut);c.lineTo(nose,cut);
 c.lineTo(nose,pink?263:690);c.lineTo(822,pink?263:690);c.lineTo(822,y-190);
 c.lineTo(x+1,y-190);c.closePath();c.clip();
 c.drawImage(src,0,0,836,940,0,0,836,940);c.restore();
 
 c.restore()
}
function puppet(q){
 const sheet=art['orange-parts'];
 const {i,legs,r,baseY,b,swing,hit,kick,d,tilt,tall,wide}=q;
 // A lowered rescue hand and its entire sleeve belong behind both thighs.
 if(p.arrival){
  c.save();c.translate(...q.trigger);c.drawImage(sheet,1640,180,430,430,-10,-5,22,22);c.restore();
  sleeve(chain(q.far,q.trigger,false))
 }
 const right=p.face>0;
 const cols=legs==='run10'?6:4;
 if(knee()){
  const {left:l,width:w,pivot,x,y}=crouchPoses[knee()-1];
  c.save();
  if(inSuit())c.filter='grayscale(1) brightness(3.3) contrast(.73) sepia(.26)';
  else if(run.outfit===1)c.filter='grayscale(1) contrast(1.13) brightness(.84)';
  c.drawImage(art.crouch,l,90,w,534,q.shift+(l-pivot)*x,1-508*y,w*x,534*y);
  c.restore()
 }else if(inSuit()||run.outfit===1)uniformStride(legs,i,cols);else c.drawImage(art['stride17-'+legs+'-sheet'],i%cols*600,Math.floor(i/cols)*420,600,420,-82,-119,200,140);
 if(!p.arrival){
  const farArm=chain(q.far,q.grip&&right?q.support:q.trigger,false);
  if(!q.grip)pistol(q);
  // The far palm overlaps the wrist. Register the cuff just under its edge.
  if(q.grip){
   const [,elbow,wrist]=farArm;
   const a=Math.atan2(wrist[1]-elbow[1],wrist[0]-elbow[0]);
   farArm[2]=[wrist[0]-2*cos(a),wrist[1]-2*sin(a)]
  }
  sleeve(farArm,run.robot&&q.grip&&right);
 }
 c.save();c.translate(q.shift,baseY);c.rotate(r);
 c.save();c.scale(wide,tall);
 // Draw just one neck and collar, then the head in front of it.
 const armored=run.outfit===2;
 if(inSuit())sprite('suitkit',3,-19,-28,36,52);
 if(armored)badge(1,0,-30,53,69);
 else if(inSuit())sprite('suitkit',0,0,-30,52,68);
 else if(run.outfit===1)badge(0,0,-30,51,70);
 else c.drawImage(sheet,100,15,500,690,-24,-65,47,70);
 c.restore();
 const high=q.grip&&d===-1;
 const headX=high?(armored?-5:p.face<0?-9:-7):2;
 c.translate(headX,(armored?-55:-57)*tall-(high?2:0));
 c.rotate(q.nod*pi/180-r+d*(high?.24:.126)+tilt*.009-kick*.036-hit*.32);
 // The five expression keys come directly from the orange guide.
 const face=hit>.08?3:p.cd>0||p.slam?1:p.arrival?4:Math.abs(p.vx)>12||time%4.4>3.25?2:0;
 c.drawImage(art['orange-faces'],face*440,0,440,490,-22,-51,51,57);
 if(inSuit())sprite('suitkit',1,2,-22,70,69);
 c.restore();
 if(q.grip){
  const nearArm=chain(q.near,right?q.trigger:q.support,true,!right);
  prop(q,right);
  if(right)sleeve(nearArm);
  pumpPose(q,right);
  if(!right)sleeve(nearArm,run.robot)
 }else freeArm(q)
}

function drawJim(){
 const q=jimPose();
 if(q.grip&&!p.slam&&p.muzzle&&mode==='play')glow(p.muzzle.x,p.muzzle.y,15+2*sin(clock*9),p.mod===1?'255,35,161':'52,240,255',.86);
 if(p.ground)shadow(p.x+(knee()===3?-11*p.face:0),p.y,knee()===3?61:q.legs==='run10'?51-6*clamp((-q.baseY-79)/10,0,1):51);
 else if(p.y>F-285)shadow(p.x,F,42-(F-p.y)*.08);
 lit(p.x,p.y-104,284,268,()=>{
 c.save();c.translate(p.x,p.y);c.scale(p.face,1);
 if(p.immune>0&&!q.hit&&Math.floor(time*12)%2)c.globalAlpha=.72;
 if(p.arrival&&(vip||mission===1||mission===6)){
  const t=clock-finish;
  const lean=clamp(Math.min((t-.15)/.48,(1.85-t)/.34),0,1);
  c.scale(1,1-.045*lean)
 }
 puppet(q);c.restore()},34*p.face,true)
}
function reaction(f,stage){
 const row=[1,0,2][f.type],y=[[0,355,357],[357,688,694],[stage===2?694:688,1022,1023]][row];
 const s=[.509,.524,.53][row],x=[304,292,270][stage];
 return {name:'ouch',w:512,h:y[stage===2?2:1]-y[0],l:512*stage,t:y[0],x,y:[[353,353,357],[686,684,690],[1012,1012,1015]][row][stage]-y[0],sx:s*1.16,s}
}
function hip(f){
 if(f.kind!==undefined){creature(f);return}
 const q=hipPose(f),hit=flinch(f),kick=clamp(f.flash/.18,0,1);
 const brace=f.active&&f.cd>.27&&f.cd<.55;
 const shooting=f.type===2&&(f.cd<.15||kick>.2);
 const pose=shooting?q:hit>.24?reaction(f,1):brace||hit>.03?reaction(f,0):q;
 const push=hit*13*(f.reactDir||0)-kick*7*f.dir;
 shadow(f.x,f.y,76*f.scale);
 lit(f.x+push,f.y-(f.type===2?145:109),f.type===2?572:390,f.type===2?378:292,()=>{c.save();
 c.translate(f.x+push,f.y);c.rotate(-f.dir*(.056*hit+kick*.04));
 if(hit>.78)c.filter='brightness(1.46)';
 paint(pose,0,0,-f.dir,f.scale);c.restore()});
 if((!hit||shooting)&&f.active&&f.cd<.27)glow(f.x-q.mx*f.dir*f.scale,f.y+q.my*f.scale,25+6*sin(time*39),'255,30,120')
}
function landSound(big){
 tone(big?112:154,31,.27,big?.23:.15);crack(.15,.32,970)
}
// Measure contact from the load-bearing part of each pose, allowing the near
// hand or boot to extend a few pixels below the centre of the shadow.
function fallCenter(f,t){
 const deck=decks.find(d=>d[1]===f.y);
 const goal=f.x+f.push*68;
 const center=deck?clamp(goal,deck[0]+118,deck[0]+deck[2]-118):goal;
 const u=clamp(t/.59,0,1);
 return f.x+(center-f.x)*u*(2-u)
}
// All fall cels share a bottom-centre pin. Use one scale per sculpt.
function queueFall(f,dir){
 const landX=f.x+([2,7].includes(f.kind)?0:dir*56);
 let floor=F;
 for(const [x,y,w] of decks)if(y>=f.y&&landX>x+40&&landX<x+w-40)floor=Math.min(floor,y);
 downs.push({...f,landX,floor,at:time,life:f.type===2?2.15:1.38})
}
function downCel(name,row,i,scale,center=0){
 c.drawImage(art['down-'+name],i*384,row*384,384,384,-192*scale,(center*.5-380)*scale,384*scale,384*scale)
}
function collapse(f){
 const k=f.kind,age=time-f.at,u=clamp(age/.37,0,1),row=k%3;
 const name=['maw','ice','mob',mission===6?'hotel':'forge'][Math.floor(k/3)];
 const scale=k>=9&&mission===6?[.55,.47,.756][row]:[.50,.42,.45,.432,.54,.446,.99,1.1,1.01,.505,.46,.82][k];
 const i=age<.127?0:age<.32?1:age<.57?2:3;
 const x=f.x+(f.landX-f.x)*u*(2-u),root=k===2||k===7;
 const start=f.y-(k===10?(mission===4?47:54):0);
 const lift=root?0:u<1?sin(pi*u)*44:age<.57?sin(pi*(age-.37)/.20)*9:0;
 const y=start+(f.floor-start)*u*u+6-lift,opacity=clamp((f.life-age)*3.3,0,1);
 const squash=age<.37?0:age<.43?.055:age<.5?-.018:age<.57?.009:0;
 shadow(x,f.floor,scale*(92+21*u)*opacity);
 lit(x,y-scale*166,Math.ceil(440*scale),Math.ceil(495*scale),()=>{
  c.save();c.translate(x,y);c.scale(-f.dir*(1+squash),1-squash);c.globalAlpha=opacity;
  downCel(name,row,i,scale);c.restore()
 })
}
// Pivot at the feet. Let the attack finish even when a bullet connects.
function recoilBeat(f){
 const v=flinch(f)*.046+impactPulse(1-f.flash/(f.kind>=9?.22:.16))*.035;
 if(v)c.transform(1+v*.48,0,-v,1-v,0,0)
}
const hullHeights={pilot:[[160,169,166,253],[185,186,185,151],[318,318,322,289]],
 pirate:[[260,229,180,149],[271,279,238,179],[209,237,220,185]],
 eclipse:[[262,280,187,181],[276,281,254,246],[257,254,221,190]]};
function hull(name,row,i,s){
 downCel(name,row,i,s,hullHeights[name][row][i])
}
function debrisShip(e){
 const age=time-e.at,i=Math.min(3,Math.floor(age*8)),mine=e.k===4;
 const squid=e.k===1&&mission===5;
 c.save();c.translate(e.x-age*(mine?124:82),e.y+age*age*117);
 c.rotate(-age*.55);c.globalAlpha=clamp((.64-age)*6,0,1);
 hull(mine?'pilot':squid?'eclipse':'pirate',mine?2:e.k,i,mine?.246:squid?.405:[.367,.378,.495][e.k]);
 c.restore()
}

function falling(f){
 if(f.kind!==undefined){collapse(f);return}
 const t=time-f.at,stage=t<.115?-2:t<.22?-1:t<.37?0:t<.59?1:2;
 const row=[1,0,2][f.type],top=[0,333,665][row];
 const sole=[[321,318,326],[650,648,655],[981,978,986]][row];
 const q=stage<0?reaction(f,stage+3):{name:'ko5',l:stage*512,t:top,w:512,h:row===2?359:333,
  x:[257,236,245][stage],y:sole[stage]-top-[1,6,10][stage],sx:.565,s:.53};
 const x=fallCenter(f,t),lift=t<.37?33*sin(pi*t/.37):t<.59?6*sin(pi*(t-.37)/.22):0;
 const spread=[74,64,66,94,118][stage+2],offset=[0,0,-24,-11,-13][stage+2];
 c.save();c.globalAlpha=clamp((f.life-t)*3,0,1);
 const deck=decks.find(d=>d[1]===f.y);
 if(deck){c.save();c.beginPath();c.rect(deck[0],f.y-9,deck[2],18);c.clip()}
 shadow(x-f.dir*offset*f.scale,f.y,spread*f.scale);
 if(deck)c.restore();
 lit(x,f.y-lift-98,f.type===2?606:402,f.type===2?442:320,()=>paint(q,x,f.y-lift,-f.dir,f.scale));c.restore()
}
let knockout;
function startFall(){
 let floor=F;
 for(let [x,y,w] of decks)if(p.x>x+32&&p.x<x+w-32&&p.y<=y)floor=Math.min(y,floor);
 knockout={at:clock,floor,impact:.46+Math.sqrt((floor-p.y)/1750),landed:false};
 shots=[];clicks=[];keys.clear();mode='dead';notice=0
}
function jimFall(){
 if(inSuit()||run.outfit||run.robot){
  const t=clamp((clock-knockout.at)/knockout.impact,0,1),a=t*pi/2;
  const x=clamp(p.x+p.face*89*t,cam+189,cam+W-184);
  const y=p.y+(knockout.floor-p.y)*t*t-68*sin(t*pi)-38*sin(a);
  if(t>=1&&!knockout.landed){knockout.landed=true;landSound(true);burst(x-p.face*91,knockout.floor-6,'#9b98b1',10)}
  shadow(x-p.face*t*91,knockout.floor,87);c.save();c.translate(x,y);c.scale(p.face,1);c.rotate(-a);const q=jimPose();q.hit=1-t;q.legs=t<.82?'jump10':'idle';q.i=t<.82?[3,6,10,14,17][Math.floor(t*6)]:0;puppet(q);c.restore();return
 }
 const t=clock-knockout.at,d=t-knockout.impact;
 const i=t<.12?0:t<.29?1:d<0?2:d<.135?3:d<.32?4:5;
 const [l,top,w,h,x,y]=[[70,20,310,490,255,504],[490,35,440,460,708,467],[960,87,540,418,1200,476],
 [10,558,405,440,233,974],[437,715,485,280,679,975],[937,768,588,222,1220,969]][i];
 const u=clamp(t/knockout.impact,0,1);
 const bounce=d<0?58*sin(pi*u):d<.31?20*sin(pi*d/.31):d<.47?6*sin(pi*(d-.31)/.16):0;
 const cx=clamp(p.x-p.face*87*(2*u-u*u),cam+116,cam+W-116);
 const y0=p.y+(knockout.floor-p.y)*u*u;
 if(d>=0&&!knockout.landed){knockout.landed=true;burst(cx,knockout.floor-9,"#9b98b1",14,171);landSound(true);tone(238,62,.46,.052,'triangle',.12)}
 shadow(cx,knockout.floor,49+u*36);
 lit(cx,y0-bounce-94,372,292,()=>paint({name:'fall8',l,t:top,w,h,x:x-l,y:y-top,sx:.437,s:.495},cx,y0-bounce+5,p.face,CAST))
}

function img(k,x,y,w,h){c.drawImage(art[k],x,y,w,h)}
// The type and controls come from photographed-style clay sprite atlases.
const pieces=[[10,11,1517,237],[10,251,1517,197],[110,450,390,348],[570,450,396,348],[1030,450,399,350],
 [25,810,242,207],[294,808,212,208],[536,808,219,208],[781,808,217,208],[1027,808,219,208],[1274,808,218,208]];
function clay(i,x,y,w,h=w){
 c.drawImage(art['console5-sheet'],...pieces[i],x,y,w,h)
}
function plaque(x,y,w,h){
 if(h>85){clay(4,x-4,y-8,w+8,h+14);return}
 const edge=Math.round(h*.72),src=art['console5-sheet'];
 c.drawImage(src,11,11,200,237,x-3,y-3,edge,h+8);
 c.drawImage(src,211,11,1114,237,x-3+edge,y-3,w+6-2*edge,h+8);
 c.drawImage(src,1325,11,202,237,x+w+3-edge,y-3,edge,h+8)
}
function bead(i,x,y,d){clay(i,x-d/2,y-d/2,d)}
const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', letters=[
 [48,229],[241,389],[399,562],[578,737],[748,883],[900,1033],[1034,1207],[1222,1379],[1406,1480],
 [32,169],[183,336],[343,472],[480,681],[690,851],[858,1029],[1036,1171],[1172,1347],[1357,1503],
 [32,181],[187,338],[342,498],[505,663],[670,885],[886,1042],[1047,1198],[1198,1343],[1346,1504],
 [51,184],[199,350],[364,511],[521,690],[703,845],[856,1009],[1018,1163],[1171,1328],[1339,1491]];
const labels=new Map();
function label(t,x,y,size=16,color='#fff',align='center'){
 if(!ready)return;
 const key=t+color;
 if(!labels.has(key)){
  const data=Array.from(t.toUpperCase(),ch=>{let i=abc.indexOf(ch),w=i<0?40:(letters[i][1]-letters[i][0])*.45;return {i,w,ch}});
  const buf=document.createElement('canvas');buf.width=Math.ceil(data.reduce((u,o)=>u+o.w+10,0)+6);buf.height=128;
  const g=buf.getContext('2d');g.imageSmoothingQuality='high';let u=7;
  for(let {i,w,ch} of data){
   if(i>=0){
    let row=Math.floor(i/9),[l,r]=letters[i];
    g.save();g.translate(u+w/2,56+2*sin(u));g.rotate(.038*sin(u*.7));
    g.drawImage(art['font-sheet'],l,[77,321,558,784][row],r-l,213,-w/2,-51,w,102);g.restore()
   }else if(ch!==' '){
    g.save();g.translate(u+20,56);g.rotate(ch==='/'?.32:0);
    g.drawImage(art['font-sheet'],1406,77,74,213,-8,-39,17,78);
    if(ch==='+'){g.rotate(pi/2);g.drawImage(art['font-sheet'],1406,77,74,213,-8,-32,17,64)}g.restore()
   }
   u+=w+10
  }
  // Tint the actual clay while retaining fingerprint ridges and contact shadows.
  const mask=document.createElement('canvas');mask.width=buf.width;mask.height=128;mask.getContext('2d').drawImage(buf,0,0);
  g.globalCompositeOperation='multiply';g.fillStyle=color;g.fillRect(0,0,buf.width,128);g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);
  g.globalCompositeOperation='destination-over';g.shadowColor='#140b26';g.shadowBlur=5;g.shadowOffsetY=7;g.drawImage(buf,0,0);
  // Numeric score and coin labels otherwise accumulate throughout a run.
  if(labels.size>=(pad.on?64:128))labels.delete(labels.keys().next().value);
  labels.set(key,buf)
 }
 const b=labels.get(key),s=size/115,w=b.width*s;
 c.drawImage(b,x-(align==='left'?0:align==='right'?w:w/2),y-56*s,w,128*s)
}
function meter(x,y,w,f,pink=false){
 clay(0,x-2,y-3,w+4,15);
 if(f>0)c.drawImage(art['console5-sheet'],...(pink?[78,258,1370,174]:[634,510,257,195]),x,y,Math.max(8,w*clamp(f,0,1)),10)
}
// Club Orbit lighting. Sources and silhouettes share world coordinates.
let neon=true;
const cyan='#16ebff',rose='#ff198e',amber='#ff9036',lamps=[];
function lamp(x,y,color,power,radius,depth=1){
 if(x<cam-radius||x>cam+W+radius)return;
 lamps.push({x,y,color,power,radius,depth});
}
function pool(x,y,w,h,color,alpha){
 if(x+w<cam||x-w>cam+W||alpha<=0)return;
 c.save();c.translate(x,y);c.scale(w,h);c.globalCompositeOperation='lighter';c.globalAlpha=alpha*.78;
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color);g.addColorStop(.38,color+'88');g.addColorStop(1,color+'00');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
// A feathered cone projected through the haze. Cache the falloff by color.
const beams=new Map();
function beam(x,color,drift,level){
 if(x<cam-320||x>cam+W+320)return;
 if(!beams.has(color)){
  const a=document.createElement('canvas');a.width=384;a.height=512;
  const g=a.getContext('2d');
  for(let y=0;y<512;y++){
   const w=30+y*.31;
   const grad=g.createLinearGradient(192-w,0,192+w,0);
   for(const [u,v] of [[0,'00'],[.16,'46'],[.36,'dd'],[.5,'ff'],[.64,'dd'],[.84,'46'],[1,'00']])
    grad.addColorStop(u,color+v);
   g.fillStyle=grad;g.globalAlpha=.28+.72*Math.exp(-y/175);g.fillRect(0,y,384,1)
  }
  beams.set(color,a)
 }
 c.save();c.imageSmoothingQuality="low";c.translate(x,83);c.transform(1,0,drift/508,1,0,0);
 c.globalCompositeOperation='lighter';c.globalAlpha=.34*level;c.drawImage(beams.get(color),-192,0,384,508);c.restore();
 pool(x,84,103,64,color,.54*level);
 pool(x+drift,596,195,37,color,.52*level);
 pool(x+drift,579,117,5,color,.48*level);
 lamp(x+drift*.8,225,color,level,352,.35)
}
// The haze changes slowly. Render it at stop-motion cadence, locked to
// world space with overscan. Projectiles and actor masks update every frame.
const haze=document.createElement('canvas').getContext('2d');
haze.canvas.width=768;haze.canvas.height=360;
let hazeFrame=-1,hazeLeft=0,hazeStreet,steady=[];
function lightStage(){
 lamps.length=0;
 if(!neon)return;
 c.fillStyle=mission===1?'#180e2922':outside?'#120b2a24':'#08042047';c.fillRect(cam-24,-24,W+48,H+48);
 const frame=Math.floor(time*18);
 if(hazeFrame!==frame||hazeStreet!==outside||cam<hazeLeft+20||cam>hazeLeft+236){
  hazeFrame=frame;hazeLeft=Math.round(cam)-128;hazeStreet=outside;
  haze.setTransform(.5,0,0,.5,-hazeLeft*.5,0);haze.clearRect(hazeLeft,0,1536,H);
  const stage=c;
  try{c=haze;steadyLights()}finally{c=stage}
  steady=lamps.slice()
 }else lamps.push(...steady);
 c.save();c.imageSmoothingQuality='low';c.globalCompositeOperation='lighter';
 c.drawImage(haze.canvas,hazeLeft,0,1536,H);c.restore();
 if(outside){
  const age=time-p.photo;
  if(age>=.29&&age<.46)lamp(905+p.look*46,481,'#daeeff',1.8*(1-(age-.29)/.17),365);
  return
 }
 for(const b of shots)lamp(b.x,b.y,b.enemy?rose:b.mod===1?'#ff56d6':cyan,.76,190);
 for(const l of lights)lamp(l.x,l.y,l.enemy?rose:cyan,1.25*clamp((l.end-time)/.105,0,1),238)
}
function steadyLights(){
 if(vip||mission){biomeLight();return}
 if(outside){
  for(const [x,y,col,r] of [[142,245,cyan,330],[468,398,rose,308],[655,300,amber,305],[848,398,rose,293],[1252,289,amber,340],[1624,124,rose,392],[1940,261,cyan,382]]){
   const power=.92+.07*sin(time*2+x);
   lamp(x,y,col,power,r,.55);pool(x,y,151,180,col,.32*power);
   pool(x,596,153,29,col,.28*power)
  }
  return
 }
 const beat=clamp(pulse(),0,1);
 for(let i=0;i<6;i++){
  const at=x=>i*W+(i%2?W-x:x);
  for(const [u,col] of [[232,cyan],[437,rose],[838,rose],[1062,cyan]]){
   const x=at(u);
   beam(x,col,94*sin(time*.83+x*.012),.87+.12*sin(time*2+x)+.19*beat)
  }
  for(const [x,y] of [[at(143),248],[at(1174),214]]){
   lamp(x,y,amber,.72,258,.68);pool(x,y,141,164,amber,.39)
  }
 }
 for(const [x,y,w] of decks){
  lamp(x+w*.5,y+28,cyan,.68+.21*beat,269,.63);
  pool(x+w*.5,y+36,w*.71,106,cyan,.19+.09*beat)
 }
 for(const x of gates){
  const t=gateTime(x);
  if(t>1.9){
   const k=t>=3?1:.29+.13*sin(time*33);
   lamp(x,F-62,'#ff1644',1.32*k,232);pool(x,F-30,183,100,'#ff1644',.59*k)
  }
 }
 lamp(door,359,rose,1.16,350,.65);pool(door,371,191,162,rose,.35);pool(door,597,192,32,rose,.44);
}
// Reuse transparent buffers. Offset alpha samples approximate the facing
// of a rounded edge without reading pixels back from the graphics device.
const buffers=new Map();
function lit(x,y,w,h,draw,offsetX=0,hero=false){
 if(!neon||!lamps.length){draw();return}
 if(x+offsetX+w/2<cam-20||x+offsetX-w/2>cam+W+20)return;
 // Accumulate left and right illumination separately. Feather across the
 // centreline so that walking under a light never flips a highlight.
 const sides=[-1,1].map(dir=>({dir,r:0,g:0,b:0,dx:0,dy:0,total:0}));
 for(const l of lamps){
  const dx=l.x-x,dy=l.y-y,dist=Math.hypot(dx,dy*l.depth)/l.radius;
  if(dist>=1)continue;
  const intensity=l.power*(1-dist*dist)**2;
  if(intensity<.012)continue;
  const len=Math.hypot(dx,dy,55),rgb=parseInt(l.color.slice(1),16);
  for(const s of sides){
   const factor=clamp(.5+s.dir*dx/130,0,1);
   const weight=intensity*intensity*factor;
   s.total+=weight;
   s.r+=(rgb>>16)*weight;s.g+=(rgb>>8&255)*weight;s.b+=(rgb&255)*weight;
   s.dx+=(dx+55*s.dir)/len*weight;s.dy+=(dy-25)/len*weight
  }
 }
 for(const s of sides){
  if(!s.total)continue;
  s.intensity=Math.sqrt(s.total);
  const len=Math.hypot(s.dx,s.dy)||1;
  s.ux=s.dx/len;s.uy=s.dy/len;
  s.color='rgb('+[s.r,s.g,s.b].map(n=>Math.round(n/s.total)).join(',')+')'
 }
 if(!sides.some(s=>s.intensity>.035)){draw();return}
 const scale=pad.on?Math.min(1,cv.width/W):cv.width/W,bw=Math.ceil(w*scale),bh=Math.ceil(h*scale),id=w+'x'+h;
 let pair=buffers.get(id);
 if(!pair){
  pair=[0,1,2].map(()=>document.createElement('canvas').getContext('2d'));
  buffers.set(id,pair)
 }
 const [body,mask,sil]=pair;
 const ms=Math.min(scale,hero?1.5:1),mw=Math.ceil(w*ms),mh=Math.ceil(h*ms);
 if(body.canvas.width!==bw||body.canvas.height!==bh){
  body.canvas.width=bw;body.canvas.height=bh;
  mask.canvas.width=sil.canvas.width=mw;mask.canvas.height=sil.canvas.height=mh;
  body.imageSmoothingQuality='high'
 }
 const left=Math.round((x+offsetX-w/2)*scale)/scale,top=Math.round((y-h/2)*scale)/scale;
 body.resetTransform();body.clearRect(0,0,bw,bh);body.setTransform(scale,0,0,scale,-left*scale,-top*scale);
 const stage=c;
 try{c=body;draw()}finally{c=stage}
 stage.drawImage(body.canvas,left,top,bw/scale,bh/scale);
 // Sample the animated silhouette once, at no less than logical resolution.
 const source=ms===scale?body.canvas:sil.canvas;
 if(source!==body.canvas){sil.globalCompositeOperation='copy';sil.drawImage(body.canvas,0,0,mw,mh)}
 stage.save();stage.imageSmoothingQuality='low';stage.globalCompositeOperation='screen';
 for(const s of sides){
  if(!(s.intensity>.035))continue;
  mask.globalCompositeOperation='copy';mask.globalAlpha=1;mask.fillStyle=s.color;mask.fillRect(0,0,mw,mh);
  mask.globalCompositeOperation='destination-out';
  for(const [offset,strength] of [[1.45,.41],[3.65,.56],[8,.88]]){
   // Keep the brightest edge subpixel-accurate as a lamp moves.
   const dx=-offset*s.ux*ms,dy=-offset*s.uy*ms;
   mask.globalAlpha=strength;
   if(offset<2)mask.drawImage(source,dx,dy);
   else mask.drawImage(source,Math.round(dx),Math.round(dy))
  }
  mask.globalCompositeOperation='destination-in';mask.globalAlpha=1;mask.drawImage(source,0,0);
  stage.globalAlpha=Math.min(.97,s.intensity*1.35);
  stage.drawImage(mask.canvas,left,top,bw/scale,bh/scale)
 }
 stage.restore()
}

function glow(x,y,r,rgb,opacity=1){
 if(r<=0)return;
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=opacity;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'white');g.addColorStop(.21,'rgba('+rgb+',.78)');g.addColorStop(1,'rgba('+rgb+',0)');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function waveShot(x,y,r,angle,hot,ice){
 c.save();c.translate(x,y);c.rotate(angle);
 const col=hot?'255,56,12':ice?'43,217,255':'255,32,180';
 for(let j=-6;j<=6;j++){
  const t=j/6,px=9-r*.54*t*t,py=t*r;
  glow(px,py,16,col,.46);
  bead(ice?9:8,px,py,8+(1-t*t)*10)
 }
 c.lineCap='round';c.beginPath();c.moveTo(9-r*.54,-r);c.quadraticCurveTo(9+r*.54,0,9-r*.54,r);
 c.strokeStyle='rgb('+col+')';c.lineWidth=9;c.stroke();c.strokeStyle='#fff5de';c.lineWidth=3;c.stroke();c.restore()
}
function bolt(b){
 if(b.burn||b.frost){
  const v=Math.hypot(b.vx,b.vy);
  const strength=b.frost||b.burn;
  for(let i=0;i<strength*2;i++){
   const d=(b.orb?b.size+4:b.beam?10:32)+i*8;
   bead(b.frost?9:i%2?10:8,b.x-b.vx/v*d,b.y-b.vy/v*d,11-i)
  }
 }
 if(b.beam){waveShot(b.x,b.y,b.size,Math.atan2(b.vy,b.vx),b.burn,b.frost);return}
 if(b.orb){
  if(b.triple)glow(b.x,b.y,b.size*3,'255,175,31',.96);
  for(let i=0;i<Math.min(5,b.charge);i++)bead(10,b.x-b.vx*(i+3)*.015,b.y-b.vy*(i+3)*.015,14-i);
  glow(b.x,b.y,b.size*2.1,b.burn?'255,57,8':'48,232,255',.9);bead(b.burn?8:9,b.x,b.y,b.size*2);
  glow(b.x-3,b.y-3,b.size*.77,'255,255,255',.86);return
 }
 if(b.rocket){glow(b.x,b.y,29,'255,177,13',.78);bead(10,b.x,b.y,22);return}
 if(b.spore){bead(10,b.x,b.y,26);glow(b.x,b.y,28,'170,255,22',.85);return}
 c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));
 let e=b.enemy,col=e?'255,26,111':b.mod===1?'255,78,210':'0,221,255';
 if(b.burn)col='255,49,5';else if(b.frost)col='56,176,255';else if(b.triple)col='255,211,59';
 if(b.charge||b.triple){
  const count=b.triple?5:Math.min(5,b.charge);
  for(let i=0;i<count;i++)bead(b.triple?10:9,-25-i*8,0,10-i);
 }glow(0,0,b.beam?96:38,col,.6);c.scale(e?1.2:b.beam?4.6:1.75,b.size?b.size*.10:.58);glow(-5,0,23,col);
 c.lineCap='round';c.strokeStyle=e?'#ff3a81':b.burn?'#ff3109':b.frost?'#2cacff':b.triple?'#ffc042':b.mod===1?'#ff56d6':'#22e7ff';c.lineWidth=19;c.beginPath();c.moveTo(-12,0);c.lineTo(7,0);c.stroke();
 c.strokeStyle='#fff';c.lineWidth=8;c.stroke();c.restore()
}
let gates=[1680,3480];
function gateTime(x){return (time+x/700)%3.8}
function gate(x){
 const t=gateTime(x),live=t>=3,warning=t>1.9;
 clay(4,x-49,F-29,98,39);
 for(let i=-1;i<=1;i++){
  let u=x+i*26;bead(warning?8:6,u,F-14,18);
  if(warning)glow(u,F-17,live?55:28+10*sin(time*33),'255,29,68');
  if(live){
   c.save();c.lineCap='round';c.shadowColor='#ff2060';c.shadowBlur=18;
   c.beginPath();c.moveTo(u,F-18);c.lineTo(u,F-110+6*sin(time*38+i));c.lineWidth=12;c.strokeStyle='#ff346f';c.stroke();c.lineWidth=4;c.strokeStyle='white';c.stroke();c.restore()
  }
 }
}

function shadow(x,y,w){c.fillStyle='#09081b90';c.beginPath();c.ellipse(x,y,w,7,0,0,pi*2);c.fill()}
function rail(x,y,w,h){
 for(let i=0;i<w;i+=66)c.drawImage(art['console5-sheet'],269,23,276,30,x+i,y,Math.min(67,w-i),h)
}
function deck(x,y,w){
 rail(x,y-65,w,10);
 for(let i=7;i<w;i+=68){c.drawImage(art['console5-sheet'],1043,551,37,26,x+i,y-62,8,65);bead(7,x+i+5,y-59,10)}
 rail(x,y-34,w,7);
 c.drawImage(art.floor,0,60,Math.round(w*1.3),28,x,y-4,w,24);
 for(let i=40;i<w-60;i+=155){if(pulse()>.05)glow(x+i+35,y+24,44,"32,184,255",pulse()*.44);clay(0,x+i,y+21,71,12);clay(3,x+i+5,y+24,61,5)}
}
function environment(){
 if(outside){pavement();return}
 if(mission===4||mission===6)district();
 else if(mission)biome();
 else if(vip){img('vip',0,0,W,H);ambience()}
 else{
 for(let i=0;i<6;i++){
 if(i*W>cam+W||i*W+W<cam)continue;
 c.save();c.translate(i*W+(i%2?W:0),0);if(i%2)c.scale(-1,1);img('wall',0,0,W,576);img('floor',0,575,W,145);c.restore()
 }
 ambience();
 for(let [x,n] of [[362,'01'],[2140,'02'],[3500,'03']]){
 clay(4,x-55,147,110,79);label('ORBIT',x,170,13,'#fff');label(n,x,199,33,'#ffd893')
 }
 for(let d of decks)deck(...d);
 img('door',door-79,F-301,158,294);
 for(let x of gates)if(x>cam-50&&x<cam+W+50)gate(x);
 }
 lightStage();
 if(mission)reward();
 if(vip&&!boss()&&mode!=='won')dateScene(-1);
 cargo();for(let h of drops){clay(5,h.x-18,h.y-15+sin(clock*4)*5,36,31)}
}

function hipPose(f){
 const big=f.type===2,dy=centerY()-f.y+97*f.scale;
 const angle=Math.atan2(dy,Math.abs(p.x-f.x));
 let id=0;
 if(f.active){
  if(f.cd<.46||f.flash>0)id=big?(angle<-.32?4:3):angle<-.32?4:angle>.32?5:0;
  else if(f.step){
   const step=cycle(-f.phase*f.dir*1.18,6);
   const k=(big?[0,1,2,0,1,2]:[0,1,-1,2,-2,-3])[step];
   if(k<0)id=-k;
   else {
    const row=[1,0,2][f.type],t=[0,350,682][row];
    const y=[[338,348,348],[671,679,679],[1006,1012,1012]][row][k]-t;
    return {name:'march',l:k*512,t,x:[293,282,283][k],y,w:512,h:[350,332,342][row],sx:.627,s:.535}
   }
  }
  else id=big?3:0;
 }
 return frame(['rainbow','pink','boss'][f.type],id)
}

// Ease onto the same floor mark as the two-person animation before switching sheets.
function approach(){
 const a=p.arrival,u=clamp(1+(clock-finish+.12)/a.duration,0,1),ease=1-(1-u)**2;
 cam=a.cam+(end-W-a.cam)*ease;
 p.x=a.x+(model.mark-a.x)*ease;
 p.stride=a.stride+(p.x-a.x)/12;
 p.vx=(model.mark-a.x)*2*(1-u)/a.duration;
 p.arm=a.arm+(-38-a.arm)*ease;
 p.open=a.open+(1.2-a.open)*ease;
 p.lower=1;
}
function reunion(){
 if(!mission||mission===1||mission===6)dateScene(clock-finish);
 drawJim()
}
// Each cell is registered at the soles. The guest moves while Jim keeps his live loadout.
const guests=[
 [[176,8,115,337],[449,7,176,338],[764,17,220,328],[1159,8,115,337]],
 [[178,365,111,334],[451,365,171,334],[772,382,202,317],[1155,365,116,334]],
 [[176,717,107,353],[443,719,185,350],[760,731,209,338],[1155,720,111,349]]
];
function dateScene(t){
 const j=mission===6?2:mission===1?1:0;
 const phase=t<.26?0:t<.64?1:t<1.51?2:t<1.77?1:3;
 const [l,top,w,h]=guests[j][phase],s=190/guests[j][0][3];
 const foot=model.mark+82-[0,10,[3,10,8][j],10][phase];
 const x=foot-[[.50,.70,.70,.50],[.50,.70,.71,.50],[.50,.70,.71,.50]][j][phase]*w*s;
 const u=t<0?time:t;
 const sy=s*(1+.007*sin(u*5)+(phase===2?.033:0));
 shadow(foot,F,31);
 lit(foot-23,F-96,220,255,()=>{
  c.drawImage(art.soloKiss,l-3,top-3,w+6,h+6,x-3*s,F+1-(h+3)*sy,(w+6)*s,(h+6)*sy)
 });
 if(t>.69){
  const k=clamp((t-.69)*5,0,1);
  clay(5,model.mark+11,F-216-24*k+4*sin(clock*6),32*k,29*k)
 }
}
function render(){
 c.fillStyle='#100f1d';c.fillRect(0,0,W,H);
 if(mode==='ending')return curtain();
 if(['title','hangar','chart','travel'].includes(mode)){spaceMenu();return}
 if(flying()){drawFlight();displayRun();report();return}
 if(mode==='won'&&p.arrival)approach();
 c.save();c.translate(-cam,0);environment();
 for(let f of foes)if(f.x>cam-260&&f.x<cam+W+260){hip(f);statusArt(f)}
 for(let f of downs)falling(f);

 if(mode==='won')reunion();else if(mode==='dead')jimFall();else {drawJim();if(!outside)bubble(p.x,centerY()-14,109-lowered()*.4)}
 drawPops();
 for(let b of shots)bolt(b);
 for(let l of lights)glow(l.x,l.y,Math.max(0,(l.end-time)*840),l.enemy?'255,55,131':'0,213,255');
 for(let z of sparks){c.globalAlpha=clamp(z.life*8,0,1);bead(z.col==='#54efff'?9:z.col==='#ffca73'?10:z.col==='#9b98b1'?7:8,z.x,z.y,z.size)}c.restore();
 const stop=Math.floor(clock*8)/8,bob=Math.round(1.5*sin(stop*5));
 displayRun();
 plaque(995,18,264,54);
 label(vip?'VIP LOUNGE':missions[mission],1039,39,missions[mission].length>12?12:15,'#ffeecc','left');label(outside?'STREET':mission?'0'+number(mission):vip?'BOSS':'VIP',1223,39,13,'#ff86c4','right');
 meter(1039,50,175,outside?p.x/staffX:p.x/door);
 if(outside){
  if(mode!=='paused'&&p.x<1120){plaque(429,92,422,52);label('FIND THE STAFF ENTRANCE',640,118,18,'#fff0b7');item(5,823,118,45,37)}
 }
 if(boss()?.active){plaque(456,19,368,54);label(boss().kind!==undefined?titles[mission]:'THE HEAD BOUNCER',640,37,16);meter(486,51,308,boss().hp/(boss().max||15),true)}
 if(!mission&&!vip&&boss()?.active&&!(boss().volleys%2)&&boss().cd<.65&&boss().y===F){
  plaque(445,93,390,46);label('HIGH SWEEP   HOLD DOWN',640,116,18,'#ffcf72')
 }else if(notice>0){plaque(420,93,440,44);label(toast,640,115,17,'#75f1ff')}
 if(mode==='ready'&&!pad.on){
 plaque(432,17,416,56);
 label('SPACEMAN',584,44+bob,30,'#70edfa');label('JIM',727,44-bob,31,'#ff85b9');label('GO',789,44,18,'#ffdc98');
 plaque(28,637,1224,61);
 let u=57;
 for(let [key,action,width,space] of [['A/D','RUN',65,145],['SHIFT','WALK',82,166],['SPACE','JUMP',82,164],['DOWN','DUCK',62,138],['S SPACE','DROP',91,161],['CLICK','FIRE',75,140],['E','SMASH',40,125],['P','PAUSE',39,130]]){
 clay(3,u-5,644,width+10,46);label(key,u+width/2,666,15,'#402053');
 label(action,u+width+12,666,16,'#fff','left');u+=space
 }
 }
 const menu=mode==='won'&&clock-finish>2.5;
 cv.style.cursor=menu?'pointer':'none';
 report();
 if(menu){
  c.save();c.fillStyle='#07071720';c.fillRect(0,0,W,H);c.translate(-281,0);
  plaque(336,176,608,340);
  label(missions[mission],640,253,20,'#70edfa');
  label(mission===4?'SUIT ONLINE':mission===6?'LAST CALL':mission?'ALL CLEAR':'VIP ACCESS',640,301+bob,51,'#ffdeab');
  label(mission===4?'EVA DOUBLE JUMP ONLINE':run.kills+' KILLS    '+run.earned+' COINS',640,353,16,'#f5d6ef');
  clay(1,498,375+bob,284,48);
  label(mission===6?'AFTER PARTY':'GALAXY MAP',640,398+bob,23);
  label(canSave?(pad.on?'TAP CONTINUE':'ENTER TO CONTINUE'):'SESSION ONLY',640,435,14,'#e5e0ff');c.restore()
 }
 if(entry>0||fade>0){c.fillStyle='#090818';c.globalAlpha=clamp(entry?1-entry/.36:fade/.38,0,1);c.fillRect(0,0,W,H);c.globalAlpha=1}
 if(mode==='play'||mode==='ready'){
 const a=p.muzzle?.a||0;
 c.save();c.translate(mouse.x,mouse.y);c.rotate(a);
 const gap=9+Math.max(0,p.cd)*43;
 for(let i=0;i<4;i++){bead(hitMark>time?10:9,gap,0,7);c.rotate(pi/2)}
 bead(8,gap+10,0,8);bead(9,0,0,4);c.restore()

 }

}
// Route, mission configuration and checkpoints
const missions=['CLUB ORBIT','VELVET MAW','PIRATE RUN','ZERO G EXPRESS','STAMPING GROUND','EMBER DRIFT','CLOUD NINE'];
const path=[0,1,4,2,3,5,6],number=i=>path.indexOf(i)+1;
const pins=[[145,391],[312,161],[640,161],[800,397],[474,397],[960,161],[1132,391]];
const titles=['DON CHOMPS','MOTHER MAW','THE CORSAIR','KING CARAPACE','THE FOREMAN','THE WHITE FANG','COUNT VANE'];
const inSuit=()=>mission===3||mission===4&&mode==='won'&&clock-finish>=.5;
function locked(i){return i===path[run.clears]&&(number(i)<4||run.eva)?'':'LOCKED'}
let mission=0,selection=0,vip=false,route=0,wins=0,flight=null,events=[],checkpointList=[];
function markClear(){
 if(wins&1<<mission)return;
 wins|=1<<mission;run.clears++;if(mission===4)run.eva=true;
 if(!flying())run.hp=Math.min(maxHP(),p.hp+1);
 profile.best=Math.max(profile.best,run.clears);earn(5);
 if(!mission)saveClear()
}
function routeMap(){
 const fly=mode==='travel',t=fly?clamp((clock-arrived)/1.6,0,1):0;
 c.fillStyle='#07082755';c.fillRect(0,0,W,H);
 plaque(25,24,303,64);label('GALAXY MAP',176,56,24,'#b6ffff');
 for(let i=1;i<7;i++){
  const [a,b]=pins[path[i-1]],[x,y]=pins[path[i]];
  for(let j=1;j<17;j++){
   let u=j/17;c.globalAlpha=.54+.4*cos(j*.6-clock*3);
   bead(9,a+(x-a)*u,b+(y-b)*u-42*sin(pi*u),8)
  }
 }
 c.globalAlpha=1;
 let hot=false;
 pins.forEach(([x,y],i)=>{
  const focus=selection===i;
  if(focus&&over(x,y+40,241,151))hot=true;
  glow(x,y,focus?52:27,focus?'255,61,156':'41,220,255',.85);
  bead(focus?10:9,x,y,focus?17:12);
  if(focus){c.strokeStyle='#fff3bb';c.lineWidth=2;c.beginPath();c.arc(x,y,26+3*sin(clock*4),0,pi*2);c.stroke()}
  plaque(x-122,y+45,244,69);label('0'+number(i)+(wins&(1<<i)?'   CLEAR':locked(i)?'   LOCKED':i===2||i===5?'   FLIGHT':'   ON FOOT'),x,y+65,13,'#87ffff');
  label(missions[i],x,y+90,i===4?15:17,locked(i)?'#c5a4bb':focus?'#ffcd64':'#fff')
 })
 const [x,y]=pins[fly?route:selection],[a,b]=selection?pins[path[number(fly?route:selection)-2]]:[58,542];
 const u=fly?Math.min(1,t*1.4):0;
 vessel(ship,fly?a+(x-a)*u:x-42,fly?b+(y-b)*u-42*sin(pi*u):y-53+5*sin(clock*3),122);
 cv.style.cursor=hot||over(1080,644,294,70)||over(111,649,180,66)?'pointer':'default';
 if(!fly){
  if(pad.on)return;
  button6(111,649,168,52,'QUIT',20);button6(1080,644,294,70,locked(selection)?'LOCKED':'LAUNCH',25);
  plaque(267,612,619,67);label(leave?'QUIT AGAIN TO END RUN':missions[selection],577,636,19,'#acfaff');label('STAGE '+number(selection)+' OF 7     ENTER TO LAUNCH',577,660,14)
 }else{
  if(route===5&&t>.28||route===6&&t>.28){plaque(353,578,574,72);label(route===5?'INTERCEPT THE WHITE FANG':'VANE   PENTHOUSE CASINO',640,614,23,'#ffdc89')}
  if(route===2&&t>.36){plaque(353,578,574,72);label('SIGNAL LOST   PIRATE AMBUSH',640,614,25,'#ff83ab')}
  c.fillStyle='rgba(4,4,19,'+clamp((t-.8)*5,0,1)+')';c.fillRect(0,0,W,H);
  if(t>=1){mission=route;vip=false;start();mouse.x=795;mouse.y=490;aim()}
 }
}
function proceed(){
 if(mission===6){mode='ending';arrived=clock;keys.clear();[330,415,494,659,830,988,1318].forEach((n,i)=>tone(n,n,.86,.073,'triangle',i*.15));return}
 selection=path[run.clears];chart()
}
const baseDecks=decks,baseFoes=encounters;
// Each high deck leaves a clear lane for the adjacent hazard.
const stages={
 4:{length:7520,art:'forgeAct',hazards:[1100,2460,3830,5320],
 decks:[[490,398,335],[1510,370,370],[2020,305,280],[2760,398,346],[3330,343,310],[4140,391,380],[4740,310,340],[5660,384,365]],
 ground:[771,1590,2160,2980,3650,4370,4890,5850],air:[[932,300],[1860,268],[3180,305],[4560,245],[5590,286]],
 crates:[351,1330,2590,4030,5510,6450],intro:'WATCH THE PRESSES',hp:34},
 6:{length:8380,art:'hotelAct',hazards:[1170,2540,3940,5440,6560],
 decks:[[510,395,368],[1490,378,323],[2020,310,306],[2890,408,350],[3410,343,331],[4260,362,388],[4870,306,322],[5760,391,317],[6140,314,277]],
 ground:[810,1580,2130,3090,3710,4470,5120,5830,6370],air:[[1010,287],[1950,273],[2760,355],[4130,285],[4800,329],[5590,306],[6630,284]],
 crates:[346,1380,2750,4130,5600,6830,7340],intro:'PENTHOUSE   FIND COUNT VANE',hp:42}
};

function populate(stage,cp){
 const add=(row,x,y,hp)=>{
  if(x<cp-65)return;
  const scale=row===2?1.55:row?.76:mission===6?1.07:.88;
  foes.push({kind:9+row,x,y,home:x,base:y,hp,max:hp,dir:-1,cd:row===2?1.85:1.45,phase:0,turn:0,hit:0,flash:0,push:1,active:false,type:row===2?2:3,scale})
 };
 stage.ground.forEach((x,i)=>add(0,x,F,4));
 stage.air.forEach(([x,y])=>add(1,x,y,2));
 add(2,end-368,F,stage.hp);
 boxes=stage.crates.filter(x=>x>cp).map((x,i)=>({x,type:x>end-1250?2:1+i%2,broken:null}));
 drops=decks.filter((d,i)=>i%2===0).map(([x,y,w])=>({x:x+w*(.5),y:y-53}));
 if(cp===172)say(stage.intro)
}
function stamp(x){
 const t=(time+x*.013)%3.85;
 return t<2.35?0:t<2.59?((t-2.35)/.24)**2:t<3.05?1:1-((t-3.05)/.8)**.58
}
function hazards(dt){
 for(const x of stages[mission].hazards){
  if(Math.abs(p.x-x)>930)continue;
  const t=(time+x*.013)%3.85;
  if(mission===4){
   if(t>=2.59&&t-dt<2.59){landSound(true);burst(x,F-4,'#ffca73',16,178)}
   if(Math.abs(p.x-x)<76&&topY()+8<155+stamp(x)*454)hurt(Math.sign(p.x-x))
  }else if(mission===6){
   if(t>2.58&&t<3.52&&Math.abs(p.x-x)<34&&p.y>F-130)hurt(Math.sign(p.x-x))
  }
 }
}

const kit=(i,x,y,w,h,r=0)=>sprite('stageKit',i,x,y,w,h,r);
function district(){
 const hotel=mission===6,t=Math.floor(time*12)/12;
 const visible=(x,d=260)=>x>cam-d&&x<cam+W+d;
 c.fillStyle=hotel?'#b66b73':'#301424';c.fillRect(cam-16,-16,W+32,H+32);
 c.drawImage(softSet(hotel?'highrise':'foundry',1.85),cam-7-(cam/(end-W))*575,-66,1870,987);
 if(hotel){
  c.save();c.globalAlpha=1;
  for(let j=0;j<4;j++){
   const x=cam+((t*(31+j*11)+j*470-cam*.27+3200)%1600)-165;
   kit(6,x,135+54*j+13*sin(t+j),56+j*13,27+j*6)
  }
  c.restore();
  const width=1280;
  for(let i=0;i<7;i++){
   const x=cam*.1+i*width;
   if(x>cam+W+20||x+width<cam-20)continue;
   img('gallery',x-1,-4,width+2,F+6);
   if(i%2===0)kit(5,x+62,F-102,169,200)
  }
 }else{
  for(const x of stages[4].hazards)if(visible(x))glow(x,131,79,'255,93,9',.42)
 }
 for(let j=0;j<36;j++){
  const x=cam+(j*123.4-cam*.46+5600)%1400-60;
  glow(x,590-(j*117+t*(hotel?11:64))%565,2.5+1.7*sin(t+j),'255,200,84',.67)
 }
 // Repeat only the straight inner portion. Leave sculpted ends on the ledges.
 const [l,y,w,h]=cells.stageKit[hotel?3:0];
 c.fillStyle=hotel?'#13434a':'#351e27';c.fillRect(cam-15,F+15,W+30,130);
 for(let x=-40;x<end;x+=329)if(visible(x,360))c.drawImage(art.stageKit,l+22,y+3,w-44,h-3,x,F-21,330,145);
 for(const [x,y,w] of decks)if(visible(x,399)){
  for(const offset of [.15,.85]){
   const u=x+offset*w;
   if(hotel){
    c.drawImage(art.stageKit,561,600,132,170,u-18,y+36,36,F-y-34)
   }else{
    c.drawImage(art.stageKit,560,151,84,34,u-10,-6,20,y+17)
   }
  }
  kit(hotel?3:0,x+w/2,y+21,w,76)
 }
 for(const x of stages[mission].hazards)if(visible(x)){
  const a=(time+x*.013)%3.85;
  if(hotel){
   kit(7,x,F-46,148,94);
   if(a>1.48&&a<3.52){
    const hot=a>2.58;
    glow(x,F-13,hot?99:39+13*sin(t*23),'255,29,110',.94);
    for(let k=-1;k<=1;k++){
     const height=hot?130-25*Math.abs(k):13;
     c.fillStyle=hot?'#ffdaec':'#ff2d82';c.fillRect(x+k*19-3,F-height,6,height);
     glow(x+k*19,F-height,hot?30:12,'255,14,101',.93)
    }
   }
  }else{
   const bottom=155+454*stamp(x);
   c.drawImage(art.stageKit,560,151,84,34,x-31,-8,62,bottom-130);
   kit(1,x,bottom-104,187,208);
   glow(x,bottom-10,68,'255,90,11',.73);
   if(a>1.39&&a<3.05){
    glow(x,F,113,'255,41,20',.7+.28*sin(t*17));
    for(let i=-2;i<=2;i++)bead(8,x+29*i,F-3,10)
   }
  }
 }
}
function districtLight(){
 const hotel=mission===6;
 for(const x of hotel?Array.from({length:14},(_,i)=>cam*.1+Math.floor(i/2)*1280+(i%2?1167:113)):stages[4].hazards){
  if(Math.abs(x-cam-640)>1230)continue;
  const col=hotel?'#ffc75b':'#ff560b';
  lamp(x,hotel?226:424,col,1.43,495,.72);pool(x,hotel?216:450,199,222,col,.41);
  lamp(x+312,368,hotel?'#5cfff2':'#51caff',1.27,404,.67);
  pool(x+324,580,213,56,hotel?'#ff9abc':'#5687ff',.33)
 }
 for(const x of stages[mission].hazards)if((time+x*.013)%3.85>1.45)lamp(x,556,'#ff1943',1.45,260)
}
function act(f,dt){
 const major=f.kind===11,air=f.kind===10;
 const dx=p.x-f.x,dist=Math.abs(dx),dir=f.dir=f.dash>0?f.rush:dx>0?1:-1;
 f.hit=Math.max(0,f.hit-dt);f.flash=Math.max(0,f.flash-dt);
 if(!f.active&&dist<(major?868:663)&&f.x<cam+W-38)f.active=true;
 if(!f.active||dist>1150)return;
 f.phase+=dt;f.cd-=dt*(f.type===2?1.21:1.15);
 const rage=f.hp<=f.max/2,wind=f.cd<.49;
 if(air){
  f.x=clamp(f.x+dir*dt*(dist>299?114:-64),f.home-444,f.home+178);
  f.y=Math.min(F-15,f.base+44*sin(f.phase*2.7)+132*Math.max(0,sin(f.phase*1.89))**4)
 }else if(major){
  if(f.dash>0){f.dash-=dt;f.x+=dt*f.rush*(mission===4?529:600)}
  else if(!wind&&mission!==6)f.x+=dir*dt*(dist>478?117:dist<324?-102:0);
  f.x=clamp(f.x,end-W+178,end-178);
 } else if(!wind&&mission===4)f.x+=dir*dt*(dist>289?88:dist<176?-54:0);
 const h=major?250:air?109:mission===6?171:138;
 if(Math.abs(p.x-f.x)<(major?93:53)&&p.y>f.y-h&&topY()+6<f.y&&p.slam<=.12)hurt(dir);
 if(f.cd>0||f.x<cam||f.x>cam+W)return;
 f.turn++;f.flash=.22;
 const sx=f.x+dir*(major?102:air?43:58),sy=f.y-h*(mission===6?.62:.49);
 const salvo=(n,v,step,a=Math.atan2(centerY()-sy,p.x-sx))=>{
  for(let i=0;i<n;i++)shot(sx,sy,a+step*(i-(n-1)/2),v,true)
 };
 if(major){
  if(f.turn%4===0&&dist>260){f.dash=.58;f.rush=dir;tone(130,400,.37,.09)}
  else if(mission===4&&f.turn%2===1){
   landSound(true);
   for(let side of [-1,1])for(let j=0;j<2;j++)shot(f.x+side*71,F-21,side>0?0:pi,269+129*j,true)
  }else if(mission===6&&f.turn%2===1)salvo(rage?11:9,239,.245,dir>0?0:pi);
  else salvo(rage?6:4,mission===6?331:282,.192);
  f.cd=rage?1.23:1.68
 }else{
  salvo(!air&&mission===6?3:1,air?249:315,.18);

  f.cd=air?2.38:2.07
 }
 flash(sx,sy,true);tone(major?201:429,74,.24,.063,'triangle')
}
function stageActor(f){
 const row=f.kind-9,big=row===2,flying=row===1;
 const t=Math.floor((time+f.home*.03)*12)/12;
 const wind=f.active&&f.cd<.5,attack=f.flash>0||f.dash>0;
 const pose=attack?2:wind?1:row===1?(mission===4?[0,1,0,3,0,3]:[0,1,2,3,2,1])[cycle(t*9,6)]:
  mission===6&&row===0?(f.active?1:0):big?[0,0,0,3,3,0][cycle(t*3,6)]:[0,0,1,0,3,0][cycle(t*5,6)];
 const id=4*row+pose,name=stages[mission].art;
 const [l,top,w,h]=frames[name][id];
 const s=({4:[.505,.46,.82],5:[.516,.458,.94],6:[.527,.474,.756]})[mission][row];
 const y=f.y+(flying?0:4),x=f.x+flinch(f)*(f.reactDir||0)*(big?6:10);
 const beat=.014*sin(t*8)+(wind?.035:0)+flinch(f)*.015;
 shadow(x,F,(big?103:51)*(flying?.53:1));
 lit(x,y-105,big?620:352,big?521:346,()=>{
  c.save();c.translate(x,y);c.scale(-f.dir,1);

  recoilBeat(f);
  const rot=flying?.05*sin(t*5):0;
  const sy=s*(1-beat),sx=s*(1+beat);
  // Keep the bottom of the rotated silhouette against its landing plane.
  if(flying){

   c.translate(0,mission===4?-47:-54)
   }
  else c.translate(0,-(Math.abs(sin(rot))*sx*w+cos(rot)*sy*h)/2);
  c.rotate(rot);c.transform(1,0,attack?.06:wind?-.045:0,1,0,0);
  const pivot=mission===6&&row!==1?[[.57,.54,.58,.54],null,[.53,.49,.61,.56]][row][pose]:.5;
  const centre=mission===4&&row===1?[.55,.64,.72,.59][pose]:
   mission===4&&row===0?[.57,.6,.65,.57][pose]:
   pivot;
  c.translate((.5-centre)*w*sx,0);
  if(name==='hotelAct'&&(id===9||id===10)){
   const edge=[[650,705],[650,797],[715,878],[715,1046]];
   c.beginPath();
   const x=id===9?360:1084;
   for(const [a,b] of [[x,690],...edge,[x,1046]])c.lineTo((a-l-w/2)*sx,(b-top-h/2)*sy);
   c.closePath();c.clip()
  }
  exposure(name,id,0,0,sx,.5,.5,sy);
  if(wind)glow(-w*s*(mission===6&&big?.38:.31),mission===6&&big?-h*s*.33:0,18+30*(1-f.cd/.5),'255,83,32',.87);
  if(flying)glow(w*s*.32,12,20+5*sin(t*12),'71,222,255',.58);
  c.restore()
 })
}

function curtain(){
 cv.style.cursor='pointer';
 const t=clock-arrived,zoom=1+.025*(1-Math.exp(-t*.4));
 img('salute',640-640*zoom,360-360*zoom,W*zoom,H*zoom);
 glow(672,319,40+18*sin(t*4),'255,221,123',.53);
 for(let i=0;i<14;i++){
  const u=(t*.55+i*.36)%1;
  glow(672+136*u*cos(i*2.4),322+89*u*sin(i*2.4)-76*u,4,'255,232,137',sin(u*pi))
 }
 plaque(392,14,496,69);label('TO THE GOOD LIFE',640,48,31,'#ffde86');
 button6(640,666,348,63,'WORKSHOP',23);
 c.fillStyle='rgba(7,5,23,'+clamp(1-t*1.55,0,1)+')';c.fillRect(0,0,W,H)
}
function reward(){
 if(boss())return;
 if(mission===1||mission===6){
  if(mode!=='won')dateScene(-1);
  return
 }
 if(mission===4){
  const u=mode==='won'?clamp((clock-finish)*2,0,1):0;
  const x=model.mark+120-120*u;
  glow(x,F-98,136,'64,241,255',.55);
  if(u<1){shadow(x,F,54);kit(2,x,F-97-55*u,115*(1-u),202*(1-u))}
  if(!u){plaque(door-56,323,262,49);label('EVA SUIT',door+74,348,20)}
  return
 }
 if(mode!=='won'){
  vessel(ship,door,443+8*sin(time*2),211);plaque(door-118,293,236,50);label('BOARD SHIP',door,319,21)
 }
}

function configure(){
 if(pad.on)softSets.clear();

 lanternPosts=[75,1460,2560,3880,4680,6590];
 events=[];hazeFrame=-1;flight=null;
 if(mission===0&&!vip){
  end=7050;decks=[...baseDecks,[4730,377,368],[5390,346,340],[6030,390,299]];
  encounters=[...baseFoes.slice(0,-1),[4920,377,0],[5240,F,1],[5660,346,1],[5900,F,0],[6410,F,2]];
  gates=[1680,3480,5060,6110];checkpointList=[2330,4530,6240]
 }else if(vip){
  end=W;decks=[];gates=[];encounters=[];checkpointList=[]
 }else{
  end=inSuit()?7240:6880;gates=[];encounters=[];
  checkpointList=[2070,4020,end-1230];
  decks=mission===1?[[470,400,296],[1100,370,338],[1680,325,305],[2290,406,310],[2810,316,364],[3470,392,326],[4210,370,340],[4820,311,385],[5400,400,270],[5870,380,237]]:
   [[420,320,288],[1030,370,325],[1600,277,328],[2210,385,300],[2860,289,390],[3420,380,340],[4110,280,330],[4880,354,421],[5480,286,282],[6200,368,281]]
 }
 if(stages[mission]){
  const stage=stages[mission];end=stage.length;decks=stage.decks;
  checkpointList=mission===4?[1930,4000,6150]:[2320,4130,6900]
 }
 door=end-210;model.mark=door-45
}
function setupRun(cp){
 if(flying()){initFlight(cp);return}
 if(outside)return;
 const add=(kind,x,y=F,hp=[3,2,4,3,4,2,26,32,36][kind])=>{
  if(x<cp-50)return;
  const major=kind>=6;
  foes.push({kind,x,y,home:x,base:y,hp,max:hp,dir:-1,cd:1.35,phase:0,turn:0,hit:0,flash:0,push:1,active:false,type:major?2:3,scale:major?1.6:kind===2?1.06:.83})
 };
 if(vip){
  add(6,1000);boxes=[{x:363,type:2,broken:null}];drops=[{x:469,y:555}];say('VIP LOUNGE   DON CHOMPS');return
 }
 if(!mission){
  for(let x of [1270,2360,3750,4650,5800])add(5,x,266);
  boxes.push(...[4810,5610,6340].filter(x=>x>cp).map(x=>({x,type:2,broken:null})));
  drops.push({x:4870,y:325},{x:6140,y:345});return
 }
 if(stages[mission])return populate(stages[mission],cp);
 const list=mission===1?
 [[0,755],[1,974,277],[2,1270,370],[0,1920],[2,2410,406],[0,2770],[1,3040,310],[2,3590,392],[0,3860],[1,4340,280],[0,4620],[2,4990,311],[1,5750,305],[7,end-401]]:
 [[3,779,340],[4,1210],[5,1540,352],[3,1900,352],[4,2450],[3,2730,370],[5,3180,380],[4,3550],[3,3960,344],[5,4270,285],[4,4710],[3,5030,271],[5,5410,480],[4,5790],[8,end-410]];
 for(let row of list)add(...row);
 boxes=[380,1720,2220,3210,4220,5015,end-1020].map((x,i)=>({x,type:x===end-1020?2:1+i%2,broken:null})).filter(q=>q.x>cp);
 drops=decks.filter((d,i)=>(mission===1?[0,4,6,9]:[0,3,6,9]).includes(i)).map(([x,y,w])=>({x:x+w*.42,y:y-52}));
 if(cp===172)say(mission===1?'JUMP THE ACID SPOUTS':'LOW GRAVITY   DODGE THE ICE')
}

// Registration rectangles in each source sheet's layout coordinates.
const frames={
 forgeAct:[[51,47,274,278],[383,48,296,277],[717,51,358,275],[1127,55,277,270],[85,398,221,225],[394,400,276,224],[724,407,344,217],[1170,422,237,202],[12,729,342,296],[366,720,348,306],[711,725,366,309],[1098,725,344,301]],
 eclipseAct:[[38,58,309,243],[393,57,320,244],[757,53,313,255],[1114,68,306,233],[101,388,198,272],[394,387,271,237],[724,389,323,237],[1160,389,232,260],[14,773,332,209],[368,773,334,215],[722,732,351,308],[1094,774,336,227]],
 hotelAct:[[76,14,217,350],[405,31,284,332],[736,42,331,322],[1129,49,266,315],[47,395,277,228],[408,394,275,229],[768,395,278,228],[1132,397,274,226],[27,689,313,355],[360,699,356,345],[650,705,434,339],[1108,696,319,349]],
 "mawAct":[[43,69,299,220],[395,69,303,218],[756,70,308,217],[1106,77,316,207],[46,338,255,290],[389,410,314,202],[735,429,302,191],[1109,414,303,208],[51,668,279,361],[417,669,276,360],[776,667,290,362],[1161,668,263,361]],"mobAct":[[58,52,282,269],[406,47,287,278],[753,46,293,276],[1074,40,350,286],[62,378,254,298],[400,375,271,301],[750,373,284,304],[1103,364,316,312],[18,762,331,275],[379,747,323,291],[719,745,340,291],[1091,768,339,270]],"iceAct":[[55,50,290,260],[405,43,299,265],[740,32,326,278],[1089,31,330,256],[34,409,323,217],[397,413,322,214],[752,409,326,219],[1143,402,247,236],[64,728,265,286],[396,727,316,287],[802,727,195,288],[1100,728,332,287]],"flagAct":[[31,68,313,234],[384,68,309,234],[733,68,311,234],[1086,68,308,234],[32,405,311,233],[384,405,309,234],[733,405,315,235],[1088,405,311,234],[32,741,313,235],[383,741,311,238],[732,737,308,251],[1072,736,337,254]],"marshAct":[[66,246,256,119],[415,159,258,206],[763,19,274,346],[1117,66,258,298],[63,567,253,122],[384,507,297,185],[718,468,326,224],[1070,424,350,268],[21,833,326,198],[376,831,325,201],[727,799,324,229],[1081,824,344,205]],"pirateAct":[[36,73,306,261],[397,97,298,198],[753,114,298,138],[1111,82,303,227],[39,410,278,245],[396,414,278,248],[751,413,285,240],[1106,413,295,243],[36,801,301,169],[393,774,300,217],[747,763,302,242],[1105,758,305,266]],"ouchAct":[[47,18,308,313],[371,93,336,238],[763,7,305,323],[1095,163,343,168],[44,337,288,343],[365,440,353,235],[720,346,349,320],[1084,435,360,231],[34,707,307,332],[367,776,324,262],[740,681,310,364],[1050,798,369,235]]};
const cells={
 runKit:[[122,39,403,550],[722,39,420,550],[101,749,468,378],[711,697,446,482]],
 stageKit:[[15,173,389,187],[467,21,320,359],[927,15,225,388],[13,578,394,190],[530,428,194,373],[887,435,302,357],[13,904,391,229],[435,939,384,203],[874,822,330,391]],
 bossmotion:[[46,80,338,316],[379,33,447,353],[865,32,355,367],[43,426,355,389],[435,410,380,397],[855,449,360,363],[20,853,394,369],[418,835,410,392],[835,851,409,376]],
 props:[[9,6,198,193],[211,32,207,159],[426,21,203,169],[10,225,177,175],[210,254,210,130],[444,215,177,196],[10,426,188,194],[236,425,134,189],[436,426,175,191]],
 fleetparts:[[16,88,394,264],[449,80,337,270],[832,74,400,276],[13,440,485,324],[508,452,320,324],[873,438,368,342],[50,849,342,350],[451,849,351,350],[852,846,358,350]],
 suitkit:[[108,42,427,539],[698,57,463,472],[222,644,210,590],[681,650,492,530]]
};
function sprite(key,i,x,y,w,h,angle=0){
 const [l,t,a,b]=cells[key][i],img=art[key],r=img.width/(key==='props'?630:1254);
 c.save();c.translate(x,y);c.rotate(angle);
 c.drawImage(img,l*r,t*r,a*r,b*r,-w/2,-h/2,w,h);c.restore()
}
function propArt(...args){sprite('props',...args)}
function ambience(){
 const t=Math.floor(time*12)/12;
 if(vip){
  for(let i=0;i<32;i++){const x=640+sin(i*13+t*.65)*590,y=140+((i*103+time*42)%443);
   pool(x,y,8,4,'#ffd98f',.37)}
  return
 }
 // The wall tiles mirror. Steam comes out of their painted risers.
 for(let i=0;i<6;i++){
  const x=i*W+640,pipe=x+(i%2?394:-394);
  if(Math.abs(x-cam-640)>W)continue;
  c.save();c.globalAlpha=.69;
  propArt(8,x,182,144,144);
  c.save();c.beginPath();c.arc(x,182,51,0,2*pi);c.clip();propArt(8,x,182,144,144,t*1.9);c.restore();
  c.fillStyle='#20174366';c.beginPath();c.arc(x,182,71,0,pi*2);c.fill();
  c.restore();
  if(i===0||i===2||i===4)continue;
  const age=(t+i*1.86)%5;
  for(let j=0;j<12;j++){
   const u=(age-j*.054)/1.55;
   if(u<=0||u>=1)continue;
   glow(pipe+u*(21*sin(j*2.3+u*3)+16),237-u*121,11+u*34,'192,212,246',.105*(1-u))
  }
 }
}
const softSets=new Map(),suitFrames=new Map();
function softSet(name,blur){
 if(name==='cosmos'&&mission===5){
  if(!softSets.has('ember')){
   const a=document.createElement('canvas'),im=art.cosmos;
   a.width=im.width;a.height=im.height;
   const g=a.getContext('2d');g.filter='hue-rotate(109deg) saturate(1.6) blur(1.5px)';g.drawImage(im,0,0);softSets.set('ember',a)
  }
  return softSets.get('ember')
 }
 if(!softSets.has(name)){
  const a=document.createElement('canvas'),im=art[name];
  a.width=im.width;a.height=im.height;
  const g=a.getContext('2d');g.filter='blur('+blur+'px)';g.drawImage(im,0,0);softSets.set(name,a)
 }
 return softSets.get(name)
}
function uniformStride(legs,i,cols){
 const key=(pad.on?'small':'')+(inSuit()?'eva':'tux')+legs+i;
 if(!suitFrames.has(key)){
  const a=document.createElement('canvas');a.width=pad.on?300:600;a.height=pad.on?210:420;
  const g=a.getContext('2d');
  g.filter=!inSuit()?'grayscale(1) contrast(1.13) brightness(.84)':'grayscale(1) brightness(3.3) contrast(.73) sepia(.26)';
  g.drawImage(art['stride17-'+legs+'-sheet'],i%cols*600,Math.floor(i/cols)*420,600,420,0,0,a.width,a.height);
  if(pad.on&&suitFrames.size>=72)suitFrames.delete(suitFrames.keys().next().value);
  suitFrames.set(key,a)
 }
 c.drawImage(suitFrames.get(key),-82,-119,200,140)
}
function distant(space){
 const span=space?1550:1630;
 c.drawImage(softSet(space?'cosmos':'jungle',space?1:3.2),-cam/(end-W)*(span-W),space?-30:-95,span,space?795:840)
}
let lanternPosts=[182,1460,2560,3880,4680,6590];
function biome(){
 const space=inSuit(),t=Math.floor(time*14)/14;
 c.save();c.translate(cam,0);distant(space);
 c.fillStyle=space?'#18134a22':'#2e144330';c.fillRect(0,0,W,H);
 for(let i=0;i<24;i++){
  let x=i*(space?265:303)-cam*.42;
  if(x<-330||x>W+312)continue;
  c.save();c.globalAlpha=space?1:.67;
  if(space){const d=68+34*sin(i*6.8);propArt(3,x,169+184*sin(i*7.6)+98,d,d,i+t*.085)}
  else c.drawImage(softSet("props",4),15,6,400,397,x-177,300+38*sin(i),357,402);
  c.restore()
 }
 for(let j=0;j<52;j++){
  const x=((j*147.32-cam*.62+t*14)%1400+1400)%1400-60,y=110+(j*59)%425+19*sin(j+t);
  glow(x,y,3+2*sin(j*7+t),space?'99,201,255':'255,214,44',.55)
 }
 c.restore();
 if(!space){
  for(let i=0;i<27;i++){const x=i*318-cam*.09;if(x>cam-280&&x<cam+W+280)propArt(2,x,9+48*sin(i*2.8),410,260,.036*sin(t+i))}
  // Staggered banks hide the waterline behind the walkable shelf.
  for(let j=0;j<36;j++){
   const x=j*237+cam*.23;
   if(x<cam-211||x>cam+W+211)continue;
   c.save();c.globalAlpha=.73;
   const [sx,sy,sw,sh]=frames.marshAct[8+j%4],zoom=.8+.16*sin(j*23);
   c.drawImage(softSet('marshAct',3),sx,sy,sw,sh,x-sw*zoom/2,624-sh*zoom,sw*zoom,sh*zoom);
   c.restore()
  }
  c.fillStyle='#291327';c.fillRect(cam-30,F-3,W+60,H-F+62);
  c.save();c.globalAlpha=.31;
  for(let j=Math.floor(cam/760);j<=(cam+W)/760;j++){
   c.drawImage(art.terrain,0,307,1536,155,j*760,F-3,761,165)
  }
  c.restore();
  for(let j=0;j<30;j++){
   let x=j*268;
   if(x>=cam-200&&x<cam+W+200)exposure('marshAct',4+j%4,x,824,1.3,.5,1,202/frames.marshAct[4+j%4][3])
  }
 }else{
  for(let x of [888,2720,5910])if(Math.abs(x-cam-640)<960)propArt(6,x,489,241,271);
  for(let x of lanternPosts)if(Math.abs(x-cam-640)<851)propArt(5,x,537,152,169)
 }
 if(!space)for(const [i,[x,y,w]] of decks.entries()){
  const mid=x+w/2;
  if(mid<cam-235||mid>cam+W+235)continue;
  const id=5+i%3;
  exposure('marshAct',id,mid,F+9,(w*.88)/frames.marshAct[id][2],.5,1,(F-y-24)/frames.marshAct[id][3]);
  // Only the cap and gills. Its cut edge overlaps the support.
  c.drawImage(art.props,211*2,32*2,414,156,x,y-22,w,92);
 }
 for(let i=0;i*913<end;i++){
  if(i*913<cam-930||i*913>cam+W+30)continue;
  if(space)c.drawImage(art.terrain,0,636,1536,267,i*913,F-31,915,157);
  else{
   c.save();c.translate(i*913+(i%2?913:0),F-23);
   if(i%2)c.scale(-1,1);
   c.drawImage(art.terrain,5,247,1526,256,-1,0,915,223);
   c.restore()
  }
 }
 for(const [x,y,w] of decks)if(x+w>cam-30&&x<cam+W+30){
  if(space)propArt(4,x+w/2,y+70,w,165);
  if(space)propArt(5,x+w*.83,y-42,100,113)
 }
 for(const x of vents){
  if(x<cam-120||x>cam+W+120)continue;
  const a=(time+x*.017)%3.6;
  if(space){
   if(a>1.29&&a<2.27){glow(x,F-9,57,'255,67,51',.8);sprite('fleetparts',5,x,(a-1.29)*90-12,74,74,t)}
  }else{
   const live=a>2.6;
   if(a>1.61)glow(x,F-11,live?101:42,'166,255,8',.86);
   const pose=live?(a<3.46?2:3):a>2.19?1:0;
   exposure('marshAct',pose,x,F+24,.48,.5,1,.48+(live?.02*sin(t*13):0))
  }
 }
 for(const z of events){
  if(!space)glow(z.x,F,42,'155,255,20',.59);
  if(space&&z.y<0)glow(z.x,F,57,'255,50,40',.84);
  if(space)sprite('fleetparts',5,z.x,z.y,90,86,t);else{bead(10,z.x,z.y,45);glow(z.x,z.y,34,'172,255,37',.8)}
 }
}
function biomeLight(){
 if(mission===4||mission===6)return districtLight();
 if(vip){
  for(const x of [194,1082]){lamp(x,339,cyan,.95,480,.65);pool(x,360,159,220,cyan,.34)}
  lamp(640,270,rose,1.15,550,.45);pool(640,190,360,265,rose,.39);
  for(let x of [255,1025]){pool(x,144,212,205,amber,.3);lamp(x,184,amber,.72,418,.58)}
 }else if(mission===1){
  for(let x=120;x<end+300;x+=575){
   lamp(x,265,'#ffad32',1,430,.44);lamp(x+263,542,'#50ffbe',.87,355);
   pool(x,177,305,317,'#ff9928',.28);pool(x+280,632,226,99,'#91ff31',.24)
  }
  for(const x of vents)if((time+x*.017)%3.6>2.6)lamp(x,501,'#baff18',1.6,219)
 }else{
  for(let x of lanternPosts){

   lamp(x+296,280,'#489eff',1.43,526,.48);pool(x+300,410,411,323,'#274fd1',.27);
   lantern(x-39,502)
  }
  for(const [x,y,w] of decks)lantern(x+w*.83-26,y-76)
 }
 function lantern(x,y){lamp(x,y,'#ffbd36',1.26,342,.69);pool(x,y,168,180,'#ff990f',.54);pool(x,y+133,176,32,'#ffbd2a',.41)}
}

// Telegraphs belong to world time, so pausing also freezes danger.
const vents=[905,1520,2690,3340,3910,4650,5310];
function field(dt){
 if(stages[mission])hazards(dt);
 for(const cp of checkpointList)if(p.hp>0&&p.x>=cp&&checkpoint<cp){
  checkpoint=cp;p.hp=Math.min(maxHP(),p.hp+1);say('MED STATION   ONE HEART');tone(490,980,.4)
 }
 if(mission===1||mission===3)for(const x of vents){
  if(Math.abs(x-p.x)>800)continue;
  const t=(time+x*.017)%3.6;
  if(mission===1&&t>2.6&&Math.abs(p.x-x)<51&&p.y>F-136)hurt(Math.sign(p.x-x));
  if(mission===3&&t>2.25&&t-dt<=2.25)events.push({x,y:-42,v:480,r:40})
 }
 for(const e of events){
  e.y+=e.v*dt;
  if(Math.abs(p.x-e.x)<e.r+17&&Math.abs(centerY()-e.y)<e.r+64-lowered()/2)hurt(Math.sign(p.x-e.x));
  if(e.y>=F){burst(e.x,F-15,'#54efff',14);crack(.11,.1,2100)}
 }
 events=events.filter(e=>e.y<F);
 if(!mission&&!vip&&!boss()&&p.x>door-105&&p.ground&&p.y===F){
  run.hp=Math.min(maxHP(),p.hp+1);vip=true;start(172);fade=.4;return true
 }
 return false
}
function ai(f,dt){
 if(f.flank){
  f.base+=dt*(F-24-f.base)*.6;
  f.x+=Math.sign(p.x-f.x)*dt*(Math.abs(p.x-f.x)>308?235:0);f.home=f.x
 }
 if(f.kind>=9)return act(f,f.flank?dt*1.15:dt);
 const k=f.kind,big=k>=6,dx=p.x-f.x,dir=f.dir=f.dash>0?f.rush:dx>=0?1:-1;
 f.hit=Math.max(0,f.hit-dt);f.flash=Math.max(0,f.flash-dt);
 if(!f.active&&Math.abs(dx)<(big?877:680)&&f.x<cam+W-34)f.active=true;
 if(!f.active||Math.abs(dx)>1040)return;
 f.phase+=dt;f.cd-=dt*(big?1.2:1.14);
 const rage=f.hp<=f.max/2,cycle=f.phase,fast=rage?1.23:1;
 if(k===0||k===4){
  const roll=k===4&&f.cd<.49;
  f.x+=dir*dt*(roll?314:k===0?159:87);
  if(f.cd<0)f.cd=2.3
 }else if(k===1||k===3||k===5){
  f.x=clamp(f.x+dir*dt*(Math.abs(dx)>245?128:-48),f.home-395,f.home+235);
  f.y=Math.min(F-24,f.base+47*sin(2.9*cycle)+88*Math.pow(Math.max(0,cos(cycle*2.25)),4))
 }else if(k===6||k===8){
  if(f.dash>0){f.dash-=dt;f.x+=f.rush*dt*637;f.y=F}
  else{
   if(f.cd>.49)f.x+=dt*dir*(Math.abs(dx)>450?101:-29);
   if(k===8)f.y=F
  }
  f.x=clamp(f.x,end-W+183,end-181)
 }
 const h=big?256:k===2?157:117;
 if(Math.abs(p.x-f.x)<(big?111:59)&&p.y>f.y-h&&topY()<f.y&&p.slam<=.12)hurt(dir);
 if(k===0||k===4||f.cd>0||f.x<cam||f.x>cam+W)return;
 const sx=f.x+dir*([0,40,58,43,0,42,104,143,80][k]),sy=f.y-h*(k===2?.65:.56);
 const target=Math.atan2(centerY()-sy,p.x-sx);
 const salvo=(n,speed,gap,a=target)=>{
  for(let j=0;j<n;j++){
   shot(sx,sy,a+(j-(n-1)/2)*gap,speed,true);
   shots[shots.length-1].spore=mission===1
  }
 };
 f.turn++;f.flash=.16;
 if(big){
  if(k===6&&f.turn%3===0||k===8&&f.turn%4===0){f.dash=.61;f.rush=dir}
  else if(k===7&&f.turn%3===0){
   for(let j=0;j<5;j++)events.push({x:clamp(p.x-370+185*j,end-W+25,end-25),y:-65-j*83,v:355,r:25})
  }else if(k===8&&f.turn%2===0)salvo(11,228,.26,dir>0?0:pi);
  else salvo(k===6?3:rage?7:5,k===6?349:272,k===6?.19:.225);
  f.cd=(k===6?1.48:k===7?1.65:1.39)/fast
 }else{
  salvo(k===2?3:1,k===5?322:285,.21);f.cd=k===1?2.35:k===5?2.19:1.99
 }
 flash(sx,sy,true);tone(big?190:444,56,.2,.07,'triangle')
}
function foeDown(f){
 if(f.type!==2)return;
 events=[];foes.forEach(other=>{if(other!==f&&other.hp>0){other.hp=0;queueFall(other,Math.sign(other.x-f.x)||1)}});
 shots=shots.filter(b=>!b.enemy);
 say(mission===4?'COLLECT YOUR SPACE SUIT':mission===1||mission===6?'CLEAR   MEET YOUR DATE':mission?'CLEAR   BOARD YOUR SHIP':'CLEAR   REACH THE BOOTH');
 for(let i=0;i<4;i++)burst(f.x-90+i*59,f.y-115,'#ffca73',22,306)
}
// Full sculpt exposures. Registration is relative to a stable body landmark,
// never the height of a raised wing, jaw or claw.
function exposure(name,id,x,y,s,ax=.5,ay=1,sy=s){
 const [l,t,w,h]=frames[name][id];
 c.drawImage(art[name],l,t,w,h,x-w*s*ax,y-h*sy*ay,w*s,h*sy)
}
function creature(f){
 if(f.kind>=9)return stageActor(f);
 const k=f.kind,major=k>=6,fly=k===1||k===3||k===5;
 const tick=Math.floor(time*12)/12;
 const charge=f.active&&f.cd<.49&&k!==0,lean=charge?clamp(1-f.cd/.49,0,1):0;
 const size=[[153,117],[133,108],[158,164],[145,118],[178,117],[138,131],[294,280],[327,337],[338,292]][k];
 const phase=tick+f.home*.016,loop=(seq,hz)=>seq[Math.floor(phase*hz)%seq.length];
 const flash=f.flash>0,wind=charge&&lean>.48;
 const roll=k===4&&charge;
 const pose=[
  f.cd<.45?3:loop([0,1,2,1],10),
  wind||flash?3:loop([0,1,2,1],12),
  flash?3:wind?2:charge?1:loop([0,0,1,1],3),
  flash?3:wind?0:loop([0,1,2,3,2,1],8),
  roll?3:loop([0,1,2,1],7),
  flash?3:wind?2:loop([0,1,3,1,0,1],5),
  f.dash>0||flash?3:charge?2:loop([0,1,0,2],5),
  flash?3:charge?1:loop([0,2,0,1],3),
  flash||f.dash>0?3:wind?2:charge?1:loop([0,1,0,3],4)
 ][k];
 const scale=[.5,.42,.465,.432,.54,.446,1.01,1.1,1.01][k];
 const rooted=k===2||k===7;
 const x=f.x+(rooted?0:flinch(f)*(f.reactDir||0)*(major?6:10));
 const grounded=rooted?f.base:F;
 const contact=grounded===F?4:mission===1?9:4;
 const y=f.y+(fly?3*sin(phase*8):contact);
 shadow(x,grounded,size[0]*(fly?.21:.37));
 lit(x,y-size[1]*.46,major?600:310,major?496:308,()=>{
  c.save();c.translate(x,y);c.scale(-f.dir,1);
  recoilBeat(f);
  if(flinch(f)>.55)c.filter='brightness(1.36)';
  if(!major&&time-f.reactAt<.092){
   const scaleHit=[.446,.408,.47,.402,.48,.411][k];
   exposure('ouchAct',2*k,0,0,scaleHit)
  }else if(major&&(wind||flash)){
   // Reserve the held extremes for the attack beat.
   if(k===6&&flash&&f.dash>0)sprite('bossmotion',1,-42,-135,378,278);
   else if(k===8&&wind)sprite('bossmotion',7,0,-147,337,300);
   else if(k===7&&flash&&f.turn%3===0)sprite('bossmotion',4,0,-165,320,338);
   else if(k===6&&wind)sprite('bossmotion',0,0,-130,290,264);
   else exposure('mobAct',4*(k-6)+pose,k===7?(pose===3?-13:-7):k===6?-31:0,0,scale)
  }else if(roll){
   c.translate(0,-64);c.rotate(3.14- (.5-f.cd)*4.9);
   exposure('iceAct',7,0,0,.54,.5,.5)
  }else{
   const id=k%3*4+pose;
   let dx=0,dy=0;
   if(k===1){dy=[5,-11,-3,-7][pose];dx=[-7,5,4,5][pose]}
   if(k===2)dx=[0,0,0,-6][pose];
   if(k===3)dx=[0,0,-6,-9][pose];
   if(k===6)dx=[0,0,-16,-31][pose];
   if(k===7)dx=[0,-7,0,-13][pose];
   
   if(fly)c.rotate(.048*sin(phase*6));
   // Stepped compression keeps feet locked to the contact plane.
   const breath=1+[0,.009,.015,.006,0,-.007,-.013,-.006][cycle(phase*6,8)];
   exposure(['mawAct','iceAct','mobAct'][Math.floor(k/3)],id,dx,dy,scale,.5,1,scale*breath)
  }
  c.restore()
 });
 if(charge){glow(x+f.dir*size[0]*.29,y-size[1]*.54,15+lean*26,mission===1?'192,255,29':'255,48,104',.72);
 if((k===6&&(f.turn+1)%3===0)||(k===8&&(f.turn+1)%4===0))
 for(let i=1;i<7;i++)bead(8,x+f.dir*(100+i*54),F-13,9+lean*5)}
}

// Pirate Run. The small light in the cockpit is the vulnerable point.
function initFlight(cp){
 outside=false;mode='play';cam=0;boxes=[];foes=[];drops=[];
 flight={x:186,y:360,vx:0,vy:0,ammo:0,wave:0,next:2,wrecks:[],enemies:[],orbs:[],lasers:[],items:[],shield:0,spread:0,rapid:0,life:maxHP(),immune:0,score:0,done:0};
 say(mission===5?'EMBER DRIFT   STOP THE WHITE FANG':pad.on?'STEER LEFT PAD    HOLD FIRE':'WASD   MOVE     HOLD FIRE OR SPACE')
}
function pilot(dt){
 const a=flight;time+=dt;notice-=dt;advanceDebris(dt);
 if(a.done){a.lasers=[];a.x+=dt*462;if(time-a.done>2.8)proceed();return}
 const ember=mission===5,count=ember?12:10;
 const axis=(l,r)=>+r.some(k=>keys.has(k)) - +l.some(k=>keys.has(k));
 const dx=axis(['KeyA','ArrowLeft'],['KeyD','ArrowRight']),dy=axis(['KeyW','ArrowUp'],['KeyS','ArrowDown']);
 const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')?195:432)/Math.max(1,Math.hypot(dx,dy));
 a.x=clamp(a.x+dx*dt*speed,55,1220);a.y=clamp(a.y+dy*dt*speed,88,666);a.vy+=(dy-a.vy)*dt*11;
 a.immune-=dt;a.ammo-=dt;a.rapid-=dt;a.spread-=dt;
 if(a.ammo<=0&&(held||keys.has('Space'))){
  fireShip(a)
 }
 if(time>=a.next&&a.wave<=count){
  const w=a.wave++;
  if(w===count){
   say(titles[mission]);a.orbs=[];
   const hp=ember?435:184;
   a.enemies=[{x:1480,y:355,k:3,hp,max:hp,cd:1.42,t:0,turn:0,r:114}]
  }else{
   const k=(ember?[4,1,2,0,1,4,2,1,0,4,1,2]:[0,1,0,2,4,1,2,0,4,2])[w];
   for(let j=0;j<(k===2?2:k===4?5:4);j++){
    let y=k===2?212+j*280:150+j*105;if(ember&&w%2)y=720-y;
    a.enemies.push({k,x:1330+j*114,y,base:y,cd:.91+j*.26,t:0,turn:0,r:k===2?48:34,hp:ember?(k===2?17:k===4?4:6):k===2?9:k===4?2:3,drop:j===1&&w%2===0?w%3:-1})
   }
   a.next=time+(ember?3.94:4.8);
   if(w%3===2){
    const gap=160+Math.random()*385;
    for(let y=94;y<=682;y+=50)if(Math.abs(y-gap)>94)a.orbs.push({x:1294,y,vx:ember?-262:-224,vy:0,pink:true});
    say('SLIP THROUGH THE GAP')
   }
   if(w===5)a.items.push({x:1190,y:240+120*(w%3),k:(w+1)%3})
  }
 }
 const hit=()=>{
  if(a.immune>0)return;
  if(protectedHit()){a.immune=.7;return}
  if(a.shield)a.shield--;else a.life--;
  a.immune=1.26;impact(a.x,a.y,-1,true);
  if(!a.life){mode='dead';knockout={at:clock,impact:.15,floor:F};held=false;keys.clear()}
 };
 for(const e of a.enemies){
  e.t+=dt;e.cd-=dt;
  const big=e.k===3;
  if(big&&ember){
   const u=clamp(e.t/2,0,1),t=Math.max(0,e.t-2);
   e.x=1020+460*(1-u)**3-363*Math.max(0,sin(t*1.08))**4;
   e.y=362+194*sin(t*.89)+34*sin(t*2.12);e.bank=-.14*cos(t*.89)*u
  }else if(big){
   // Ease into the arena, then bank through staggered firing positions.
   const u=clamp(e.t/2.15,0,1),elapsed=Math.max(0,e.t-2.15);
   const phase=.89*(elapsed-.55*(1-Math.exp(-elapsed/.55)));
   e.x=1025+455*(1-u)**3-85*(1-cos(phase*2));
   e.y=355+157*sin(phase)+21*sin(phase*2);
   e.bank=-.11*cos(phase)*u;
  }else{
   e.x-=dt*[226,162,115,0,243][e.k]*(ember?1.13:1);
   e.y=clamp(e.base+[56,99,48,0,22][e.k]*sin(e.t*2.5+e.base)+(ember?59*sin(e.t*1.6):0),99,657)
  }
  if(ember&&big&&e.cd<=0&&e.x<1265)starPattern(e,a);
  else if(e.cd<=0&&e.x<1265&&e.k!==4&&e.x>30){
   const target=Math.atan2(a.y-e.y,a.x-e.x),rage=big&&e.hp<56;
   const n=big?(e.turn%3===1?18:rage?11:7):[1,3,5][e.k];
   for(let i=0;i<n;i++){
    let theta=n===18?e.t+i*pi/9:target+(i-(n-1)/2)*(big?.18:.26);
    const speed=big?256:ember?240:208;
    a.orbs.push({x:e.x-(big?125:e.r*.54),y:e.y+(big?30-125*e.bank:0),vx:speed*cos(theta),vy:speed*sin(theta),pink:e.turn%2})
   }
   e.fired=e.t;e.turn++;e.cd=big?(rage?.59:.82):e.k===2?1.88:2.36;tone(211,58,.14,.046)
  }
  if(Math.hypot(e.x-a.x,e.y-a.y)<e.r+9)hit()
 }
 for(const b of a.orbs){
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(Math.hypot(b.x-a.x,b.y-a.y)<16){b.x=-200;hit()}
 }
 if(!a.life)return;
 for(const b of a.lasers){
  if(b.rocket){
   const goal=a.enemies.filter(e=>e.hp>0&&e.x>=b.x-18).sort((l,r)=>l.x-r.x)[0];
   if(goal){const v=Math.atan2(goal.y-b.y,goal.x-b.x);b.vx=672*cos(v);b.vy=672*sin(v)}
  }
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  for(const e of a.enemies)if(e.hp>0&&Math.hypot(e.x-b.x,e.y-b.y)<e.r+6+(b.size||6)){
   e.hp=Math.max(0,e.hp-b.damage);if(!(e.flash>time))e.flash=time+.14;burst(b.x,b.y,'#54efff',3);b.x=1800;
   if(!e.hp){
    if(e.k!==3)a.wrecks.push({...e,at:time});
    pop(e.x,e.y,e.k===3?300:107);a.score++;defeated(e.k===3);impact(e.x,e.y,1,false,true);
    if(e.drop>=0)a.items.push({x:e.x,y:e.y,k:e.drop});
    if(e.k===3&&a.life){for(const enemy of a.enemies)if(enemy.k!==3&&enemy.hp>0)a.wrecks.push({...enemy,at:time});a.wreck={x:e.x,y:e.y};a.enemies=[];a.done=time;markClear();a.orbs=[];a.items=[];say(ember?'VANE ESCAPED   FOLLOW HIM':'ROUTE OPEN   ZERO G EXPRESS');burst(e.x,e.y,'#ffca73',62,554)}
   }
   break
  }
 }
 for(const d of a.items){
  d.x-=dt*151;
  if(Math.hypot(d.x-a.x,d.y-a.y)<(rank('magnet')?198:66)){
   if(d.k===0)a.shield=Math.min(3,a.shield+1);else if(d.k===1)a.spread=13;else a.rapid=13;
   say(['SHIELD','TRIPLE SHOT','RAPID FIRE'][d.k]);tone(410,1200,.3);d.x=-250
  }
 }
 const visible=b=>b.x>-50&&b.x<1360&&b.y>-50&&b.y<770;
 a.wrecks=a.wrecks.filter(e=>time-e.at<.64);a.orbs=a.orbs.filter(visible);a.lasers=a.lasers.filter(visible);a.items=a.items.filter(d=>d.x>-40);a.enemies=a.enemies.filter(e=>e.x>-82&&e.hp>0)
}
function piratePose(e){
 const k=e.k,w=[111,108,150,336,79][k],phase=Math.floor(e.t*12);
 c.save();c.translate(e.x,e.y);
 if(e.flash>time){const kick=impactPulse(1-(e.flash-time)/.14),pressure=kick*.032;c.translate(kick*(k===3?4:7),0);c.scale(1-pressure,1+pressure)}
 if(e.flash>time+.09)c.filter='brightness(1.35)';
 if(mission===5&&k===3){
  c.rotate(e.bank||0);
  const pose=e.cd<.23?2:e.cd<.46?1:e.t-e.fired<.22?3:0;
  exposure('eclipseAct',8+pose,0,0,1.04,.5,.51);
  glow(151,8,51+7*sin(phase),'255,88,7',.92);
  if(e.cd<.4)glow(-126,0,61,'255,65,119',.84)
 }else if(mission===5&&k===1){
  c.rotate(.1*sin(e.t*3));exposure('eclipseAct',4+[0,1,2,3,2,1][Math.floor(phase/2)%6],0,0,.405,.54,.48)
 }else if(k===4){
  sprite('fleetparts',4,0,0,w,w,phase*.083);
  glow(0,0,20+9*sin(phase*.65),'255,28,49',.85)
 }else if(k===3){
  c.rotate(e.bank||0);
  const pose=e.cd<.12?7:e.cd<.23?6:e.cd<.34?5:e.cd<.44?4:e.t-e.fired<.11?6:phase%4;
  exposure('flagAct',pose,0,0,1.06,.5,.59);
  for(let j=-1;j<2;j++)glow(158,j*42,32+8*sin(phase),'255,104,19',.87);
  if(e.cd<.25)glow(-126,29,59,'255,38,155',.85)
 }else{
  const bank=cos(e.t*2.5+e.base);
  const pose=k===0?Math.round((bank+1)*1.5):e.cd<.17||e.t-e.fired<.15?3:e.cd<.36?2:[0,1,2,1][Math.floor(phase/3)%4];
  c.rotate(-bank*.14);
  exposure('pirateAct',4*k+pose,0,0,w/[302,286,303][k],.5,k===2?[.49,.47,.45,.41][pose]:.5);
  if(k===1)glow(0,24,pose===3?33:16,'255,63,221',.84);
  else glow(w*.46,0,22+6*sin(phase),'255,103,23',.85)
 }
 c.restore()
}
function drawFlight(){
 const a=flight;
 c.save();c.drawImage(mission===5?softSet('cosmos',1):art.cosmos,-15-Math.min(200,time*2.4),-18,1520,785);
 for(let j=0;j<70;j++){let u=j%3+1,x=1400-((j*109+time*94*u)%1500),y=25+(j*239)%690;
  if(j%10===1){const d=26*u;propArt(3,x,64+(Math.floor(j/10)*94),d,d,time*.34+j)}else glow(x,y,1.6*u,'166,225,255',.68)
 }
 if(rank('magnet'))for(const d of a.items){
  const distance=Math.hypot(d.x-a.x,d.y-a.y);
  if(distance<360)for(let i=0;i<6;i++){
   const t=(i+time*4)%6/6;bead(9,d.x+(a.x-d.x)*t,d.y+(a.y-d.y)*t,6)
  }
 }
 for(const d of a.items){glow(d.x,d.y,50,'64,255,244',.7);sprite('fleetparts',6+d.k,d.x,d.y,54,54)}
 for(const e of a.wrecks)debrisShip(e);
 for(const e of a.enemies)piratePose(e);
 if(a.wreck){
  const t=time-a.done;
  if(t<1.55){
   c.save();c.translate(a.wreck.x+t*70,a.wreck.y+t*t*131);c.rotate(-.42*t);
   c.globalAlpha=clamp((1.55-t)*2,0,1);
   if(mission===5)hull('eclipse',2,Math.min(3,Math.floor(t*4.6)),1.04);else exposure('flagAct',8+Math.min(3,Math.floor(t*4.6)),0,0,1.06,.5,.59);
   glow(-55,0,90+28*sin(t*36),'255,94,28',.89);c.restore()
  }
 }
 if(a.wreck&&mission===5){
  const age=time-a.done;kit(6,a.wreck.x-130*age+151*age**2,a.wreck.y-88-130*age,126,70,-.46)
 }
 drawPops();
 for(const b of a.lasers)bolt({...b,mod:2});
 for(const b of a.orbs){bead(b.pink?10:8,b.x,b.y,20);glow(b.x,b.y,18,b.pink?'255,52,197':'255,88,20',.93)}
 if(a.life){
  c.save();c.translate(a.x,a.y);c.rotate(-a.vy*.10);if(a.immune>0&&time*12%2<1)c.globalAlpha=.43;const bank=a.vy<-.34?0:a.vy<.34?1:a.vy<.92?2:3;
  glow(-51,0,29,'255,96,41',.86);hull('pilot',0,bank,.357);
  for(let i=0;i<rank('pod');i++)badge(2,3,i?19:-19,43,31);
  if(rank('seeker'))badge(2,-17,0,28,18);
  c.restore();bubble(a.x,a.y,69);
  if(a.shield){c.strokeStyle='#56dcff';c.lineWidth=3;c.beginPath();c.arc(a.x,a.y,58,0,pi*2);c.stroke()}
  glow(a.x,a.y,11,'40,224,255')
 }else if(knockout){
  const age=clamp(clock-knockout.at,0,.65);
  c.save();c.translate(a.x+age*66,Math.min(678,a.y+age*age*142));c.rotate(age*.76);
  hull('pilot',1,Math.min(3,Math.floor(age*7)),.35);c.restore()
 }
 for(const z of sparks)bead(z.col==='#54efff'?9:10,z.x,z.y,z.size);
 c.restore();
 plaque(950,16,306,61);label(missions[mission],1103,37,19);meter(986,53,233,Math.min(1,time/(mission===5?49.28:50)));
 const flagship=a.enemies.find(e=>e.k===3);
 if(flagship){plaque(437,17,406,59);label(titles[mission],640,37,17);meter(471,53,338,flagship.hp/flagship.max,true)}
 for(const [i,f] of [a.shield/3,a.spread/13,a.rapid/13].entries())if(f>0){sprite('fleetparts',6+i,48,111+48*i,37,37);meter(76,105+48*i,115,f)}
 if(notice>0||time<3){plaque(365,625,550,56);label(toast,640,654,18)}
 cv.style.cursor=mode==='play'?'none':'default'
}

// Mobile controls share the keyboard simulation, including the existing aim sectors.
const pad=(()=>{
 const coarse=matchMedia('(pointer:coarse)');
 let mobile=coarse.matches||navigator.maxTouchPoints>0&&/iPhone|iPad|Android|Macintosh/.test(navigator.userAgent);
 let enabled=mobile;
 try{const pref=localStorage.getItem('jim.pad');if(pref)enabled=pref==='on'}catch{}
 const root=document.createElement('div');root.id='thumbs';document.body.append(root);
 root.innerHTML=`<div class="playpad">
  <button id="move" aria-label="Drag to move, down to crouch"><i>MOVE</i></button>
  <button id="fire" aria-label="Hold to fire, drag to aim"><i>FIRE</i></button>
  <button id="hop">JUMP</button><button id="bash">SMASH</button>
  <button id="stop" aria-label="Pause">Ⅱ</button>
  <output></output></div><div id="tray"></div>`;
 const find=q=>root.querySelector(q),tray=find('#tray'),hud=find('output');
 let last='',dir=1,aimY=0,stickX=0;
 const active=new Map(),arrows=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','ShiftRight'];
 function release(which){
  if(which==='move'){arrows.forEach(k=>keys.delete(k));stickX=0}
  if(which==='fire'){held=false;aimY=0}
  const b=find('#'+which);b.classList.remove('down');b.style.removeProperty('--x');b.style.removeProperty('--y')
 }
 function clear(){for(const id of active.values())release(id);active.clear()}
 function set(value){
  clear();enabled=value;last='';document.body.classList.toggle('touch',enabled);root.hidden=!enabled;
  cv.style.cursor=enabled?'default':'none';
  if(value){held=false;keys.clear();dir=1}
  requestAnimationFrame(resizeCanvas)
 }
 set(enabled);
 addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat){set(!enabled);try{localStorage.setItem('jim.pad',enabled?'on':'off')}catch{}}});
 function aimAt(){
  if(!enabled||flying()||!p)return;
  if(!find('#fire').classList.contains('down')&&stickX)dir=Math.sign(stickX);
  mouse.x=p.x-cam+dir*(aimY===2?1:180);mouse.y=p.y-130+lowered()+180*aimY
 }
 function drag(e,b){
  const r=b.getBoundingClientRect(),x=(e.clientX-r.left)*2/r.width-1,y=(e.clientY-r.top)*2/r.height-1;
  const m=Math.hypot(x,y),d=Math.max(1,m);
  b.style.setProperty('--x',x/d*36+'%');b.style.setProperty('--y',y/d*36+'%');
  if(b.id==='move'){
   arrows.forEach(k=>keys.delete(k));stickX=Math.abs(x)>.23?x:0;
   if(stickX)keys.add(x>0?'ArrowRight':'ArrowLeft');
   if(y>.43&&(flying()||y>Math.abs(x)))keys.add('ArrowDown');
   if(flying()&&y<-.35)keys.add('ArrowUp');
   if(m<.62)keys.add('ShiftRight')
  }else if(!flying()){
   if(Math.abs(x)>.22)dir=Math.sign(x);
   aimY=m<.27?0:y>2.4*Math.abs(x)?2:Math.abs(y)>Math.abs(x)*.42?Math.sign(y):0
  }
  aimAt()
 }
 for(const b of root.querySelectorAll('.playpad button')){
  b.onpointerdown=e=>{
   e.preventDefault();if(!ready||!['play','ready'].includes(mode)||[...active.values()].includes(b.id))return;
   soundOn();begin();
   if(b.id==='stop'){clear();pause();return}
   b.setPointerCapture(e.pointerId);active.set(e.pointerId,b.id);b.classList.add('down');
   if(b.id==='hop')jump=.14;
   else if(b.id==='bash')strike();
   else{drag(e,b);if(b.id==='fire'){held=!outside;firePress()}}
  };
  b.onpointermove=e=>{if(active.get(e.pointerId)===b.id&&['move','fire'].includes(b.id))drag(e,b)};
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{if(active.delete(e.pointerId))release(b.id)}
 }
 root.oncontextmenu=e=>e.preventDefault();
 addEventListener('blur',clear);addEventListener('resize',clear);
 document.addEventListener('visibilitychange',()=>{clear();if(enabled&&document.hidden&&ready&&mode==='play')pause()});
 function menu(state){
  tray.replaceChildren();tray.className=state;
  const add=(text,key,small='',accent='')=>{
   const el=document.createElement(key?'button':'strong');el.textContent=text;el.className=accent;
   if(small){const note=document.createElement('span');note.textContent=small;el.append(note)}
   if(key)el.onclick=()=>{if(!ready||!enabled||state!==tray.className)return;soundOn();
    if(key==='mute')muted=!muted;else navigate(key);last='';sync()};
   tray.append(el);return el
  };
  if(state==='title')add('Start','Enter');
  if(state==='hangar'){
   if(confirmNew){add('Erase workshop progress?',null,'Coins, upgrades and best stage will be lost.');add('Cancel','Escape');add('Reset','KeyY');return}
   add('Workshop  ·  '+profile.coins+' coins',null,canSave?summary||'Permanent upgrades':'Session only');
   shop.forEach(([name,desc,_,cap],i)=>{const n=profile.levels[i],cost=price(i);
    add(name+' '+n+'/'+cap,'Digit'+(i+1),desc+' · '+(n===cap?'MAX':cost+' coins')).disabled=n===cap||profile.coins<cost});
   add('New run','Enter','Keep upgrades','gold').onclick=()=>{soundOn();focus=4;navigate('Enter')};
   add('New game','KeyN','Reset workshop')
  }
  if(state==='chart'){add(leave?'Confirm quit':'Quit','Escape');add('Launch · '+missions[selection],'Enter','','gold')}
  if(state==='paused'){add('Paused',null,missions[mission]+' · '+run.kills+' kills · '+run.earned+' coins · '+(flying()?'Redline':weaponName()+' '+kitName()));
   add('Resume','Enter','','gold');add(muted?'Sound off':'Sound on','mute');add(leave?'Confirm quit':'End run','KeyG')}
  if(state==='draft'){
   add('Level '+(activeTrack().level+1)+' · Choose one');
   offer.forEach((k,i)=>{
    const [name,a,b]=k==='orb'&&run.weapon?['PLASMA ORB','Ray gun with','piercing orbs']:perkCopy(k),limit=upgrade[k][3];
    const note=tradeNote(k);
    add(name+(limit>1&&limit<99?' '+(rank(k)+1)+'/'+limit:''),'Digit'+(i+1),tiers[grade(k)]+' · '+a+' '+b+(note?' · '+note.join(' · '):''),'tier'+grade(k))
   })
  }
  if(state==='dead'||state==='ending')add('Workshop','Enter');
  if(state==='won')add('Continue','Enter')
 }
 function sync(){
  if(!enabled||!ready)return;
  const play=mode==='play'||mode==='ready';
  const state=play?'active':mode==='dead'&&clock-knockout.at<=knockout.impact+1||mode==='won'&&clock-finish<2.5||mode==='ending'&&clock-arrived<=.8?'wait':mode;
  const tag=state+mission+!!outside+!!confirmNew+!!leave+(state==='draft'?openAt:state==='hangar'?profile.coins:'');
  if(last!==tag){
   if(!play){clear();jump=0}
   last=tag;root.dataset.screen=state;root.classList.toggle('ship',flying());
   find('#bash').hidden=outside;find('#fire i').textContent=outside?'AIM':'FIRE';
   menu(state)
  }
  if(play){aimAt();const t=outside?'Move right to the side door':missions[mission]+' · '+(flying()?flight.life:p.hp)+' HP · LV '+activeTrack().level;
   if(hud.textContent!==t)hud.textContent=t}
 }
 return {sync,aimAt,get on(){return enabled}}
})();

let last=0,acc=0;
let menuPaint=0;
function tick(now){
 pad.sync();
 if((mode==='title'||mode==='hangar'||mode==='paused')&&now-menuPaint<32){
   requestAnimationFrame(tick);return;
 }
 menuPaint=now;
 let dt=Math.min(.06,(now-last)/1000);last=now;clock+=dt;acc+=dt;
 while(acc>=1/120){if(mode==='play'){update(1/120);levelCheck()}
 else if(mode==='dead'&&clock-knockout.at<knockout.impact+1){
  time+=1/120;advanceDebris(1/120);lights=lights.filter(l=>l.end>time);downs=downs.filter(f=>time-f.at<f.life)
 }
 acc-=1/120}
 music();if(mode==='ready'){time+=dt;aim()}render();requestAnimationFrame(tick)
}
// Title and workshop use only five atlases. Stream the rest during setup.
const loader=window.arcadeLoad;
let stocked=false,queuedRun=false,missionProgress=0;
function showMissionProgress(){
 loader.show('Loading missions',missionProgress,!queuedRun);
}
async function bootGame(){
 cv.setAttribute('aria-busy','true');
 const path=name=>'assets/'+name+'.webp';
 const menu='cover console5-sheet font-sheet spiral runKit'.split(' ');
 Object.assign(art,await loader.images(menu,path,(n,total)=>loader.show('Opening the workshop',100*n/total)));
 start();mode='title';ready=true;
 cv.removeAttribute('aria-busy');
 requestAnimationFrame(tick);
 showMissionProgress();
 const missions='down-mob down-maw down-ice down-forge down-hotel down-pirate down-eclipse down-pilot crouch gallery foundry highrise stageKit forgeAct eclipseAct hotelAct soloKiss sleeves bursts salute mawAct mobAct iceAct flagAct marshAct pirateAct ouchAct bossmotion jungle vip cosmos props fleetparts terrain suitkit eva-arms street11 stride17-idle-sheet orange-parts orange-arms grip12-sheet stride17-step10-sheet stride17-run10-sheet stride17-jump10-sheet fleet11-sheet fallAlt11-sheet fans12-sheet clubbers12-sheet loot11-sheet quiet13-sheet pumps15-sheet orange-ray right12-sheet orange-faces door floor wall ko5-sheet ouch-sheet march-sheet boss-sheet pink-sheet rainbow-sheet'.split(' ');
 Object.assign(art,await loader.images(missions,path,(n,total)=>{
   missionProgress=100*n/total;showMissionProgress();
 },pad.on?3:8));
 stocked=true;loader.hide();
 if(queuedRun){queuedRun=false;newRun()}
}
bootGame().catch(error=>{ready=false;loader.error(error)});
