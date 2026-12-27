'use strict';
// Sheet rectangles, root insertion depths, eye centers and board heights.
// All coordinates are original pixels. The card shows the whole cutout.
const pieces={
 redwood_tower:['tall',16,0,630,1254,1080,290,1018,422,1014,681],
 sunflower_tower:['tall',656,0,526,1240,1092,892,1026,991,1026,424],
 dandelion:['springs',60,0,428,508,397,231,337,313,356,162],
 dandelion_seed:['springs',548,0,432,508,397,716,336,802,355,162],
 sunflower:['springs',1062,0,407,511,407,1225,348,1313,367,194],
 moss:['springs',42,545,444,445,877,217,817,327,827,121],
 barrel_cactus:['springs',564,516,386,497,888,711,827,808,839,150],
 columbine:['bloom',90,0,460,623,514,257,472,356,435,181],
 coneflower:['bloom',686,10,504,610,511,890,463,986,445,179],
 clover:['bloom',30,636,565,613,1093,260,1041,395,1044,141],
 purslane:['bloom',637,640,607,607,1055,874,1009,982,990,132],
 oak:['forest',65,44,499,552,470,265,422,360,412,146],
 oak_mature:['forest',608,0,635,609,494,878,437,989,437,468],
 redwood:['forest',52,635,493,612,1110,269,1061,368,1050,157],
 redwood_mature:['forest',603,611,625,643,1148,867,1094,975,1093,239],
 cactus:['sunny',72,0,490,594,466,264,416,367,414,160],
 water_lily:['sunny',659,3,553,592,464,880,410,984,412,143],
 saguaro:['sunny',63,636,511,616,1115,277,1064,390,1057,134],
 saguaro_mature:['sunny',659,597,564,657,1134,912,1078,1020,1086,472],
 oyster_mushroom:['brook',84,0,480,617,440,279,396,390,372,135],
 chanterelle:['brook',671,7,502,602,432,837,389,923,360,141],
 cattail:['brook',64,645,490,605,1087,261,1033,367,1017,131],
 cattail_mature:['brook',668,613,522,638,1077,878,1032,970,1006,183]
};
const tokens={
 tool_trowel:[41,4,352,419],tool_water:[403,36,444,362],tool_sun:[849,5,399,408],
 bee:[35,425,350,360],star_full:[433,420,384,371],water_status:[881,420,337,380],
 weed_bellflower:[9,797,381,448],weed_bindweed:[395,799,423,452],shade:[833,830,413,411]
};
const foliage=[
 [9,29,398,364],[413,19,409,374],[831,20,412,373],
 [12,412,390,389],[403,412,427,389],[833,411,412,390],
 [3,832,408,371],[412,832,411,371],[849,818,399,385]
];
function swatch([sheet,x,y,w,h],cls,style='',inside=''){
 const [size,rows]=sheet==='springs'?[1536,1024]:[1254,1254];
 return '<span aria-hidden="true" class="piece '+cls+'" style="background-image:url(assets/paper/'+sheet+'.webp);background-size:'+size/w*100+'% '+rows/h*100+'%;background-position:'+x/(size-w)*100+'% '+y/(rows-h)*100+'%;aspect-ratio:'+w+'/'+h+';'+style+'">'+inside+'</span>';
}
function img(key,cls=''){
 if(['water_pattern','sun_row','sun_column'].includes(key)){
   const water=key==='water_pattern';
   const label=water?'Water reaches the center and four neighbors':key==='sun_row'?'Sunlit row':'Sunlit column';
   return '<span role="img" aria-label="'+label+'" class="foldMap '+key+' '+cls+'"><i></i></span>';
 }
 if(key==='bee')return '<span aria-hidden="true" class="piece bee beeModel '+cls+'"><i></i></span>';
 if(key==='sun_status')key='tool_sun';
 if(key==='star_empty'){key='star_full';cls+=' unearned'}
 if(tokens[key])return swatch(['tokens',...tokens[key]],'token '+key+' '+cls);
 if(key.startsWith('spirit_'))return swatch(pieces[key.slice(7)],'miniature '+cls);
 return '<img draggable="false" class="'+cls+'" src="assets/'+key+'.png" alt="">';
}
const names={2:'Redwood Moss',3:'Dandelion',9:'Sunflower',19:'Barrel Cactus',0:'Columbine',10:'Coneflower',11:'White Clover',4:'Purslane',7:'White Oak',1:'Redwood',6:'Prickly Pear',18:'Saguaro',5:'Oyster Mushroom',17:'Chanterelle',14:'Water Lily',21:'Cattail'};
// Brush lettering for the specimen headings. Each entry is the advance,
// fine strokes, then the ink-heavy downstrokes on a 70-unit cap height.
const brush={
 P:[56,'M3 21C-7 -2 56 -11 50 18Q47 39 15 37M1 70Q12 65 25 69','M15 7L11 67'],
 C:[54,'M47 16Q54 -3 32 2C4 7 -3 73 27 69Q46 68 50 52','M22 7Q-2 32 14 63'],
 S:[49,'M42 15C50 -10 4 1 11 21C14 35 44 34 40 52C37 75 -5 75 6 53','M12 16C9 32 42 34 40 51'],
 R:[59,'M1 18C-6 -4 53 -9 48 16Q46 33 16 34M0 70Q10 67 22 69M18 34C39 33 35 79 58 66','M14 6L10 67M26 36Q35 40 42 61'],
 D:[59,'M1 10C68 -30 68 82 1 69','M14 5L10 67M39 5Q65 32 36 60'],
 B:[56,'M2 11C47 -18 64 21 16 32C67 18 54 82 1 68','M14 6L10 67M38 3Q54 17 29 28M35 31Q59 48 33 65'],
 W:[80,'M0 11Q6 -5 13 5L19 69L42 11L51 68C58 50 89 -6 67 3','M12 6L19 65M41 12L51 64'],
 O:[60,'M35 2C1 0 -6 68 24 69C56 70 65 1 35 2','M24 5Q-1 34 13 62M45 7Q59 26 38 62'],
 M:[75,'M0 69Q12 68 15 4L32 58L61 3Q54 79 71 66','M16 5L32 56M61 6Q55 58 61 65'],
 L:[51,'M5 18C-1 6 24 -8 22 8L11 66M0 70C15 59 44 82 48 59','M21 9L11 65'],
 a:[39,'M30 28C9 3 -8 76 15 68Q25 63 29 47M29 24Q21 79 36 65','M14 26Q0 43 8 64M30 25L27 62'],
 b:[38,'M0 7L13 2L5 66M8 43C18 10 39 21 29 50Q22 75 6 66','M13 4L5 66M29 29Q36 43 23 61'],
 c:[32,'M26 35C31 12 6 21 6 52Q6 80 29 61','M15 26Q2 44 9 62'],
 d:[41,'M31 30C8 3 -8 75 15 68Q24 65 30 43M24 5L36 1Q21 82 38 64','M15 26Q0 44 8 64M35 4L28 63'],
 e:[34,'M6 50C45 43 29 5 12 31C-1 52 7 83 30 60','M14 28Q0 48 11 64'],
 f:[29,'M-3 29L28 26M1 85C16 80 6 -7 32 4L34 10','M18 14Q12 25 9 66'],
 g:[40,'M31 30C8 4 -8 73 14 66Q25 61 29 42M32 24C27 59 31 95 5 84L2 79','M14 26Q0 43 8 60M32 26L24 74'],
 v:[36,'M0 28L8 24L15 68Q38 28 28 24','M8 26L15 65'],
 h:[41,'M1 7L13 2L5 68M9 46Q19 21 30 24C40 27 18 81 37 64','M13 4L5 67M31 27L28 62'],
 i:[20,'M1 29L11 24Q-1 82 18 63','M11 26L7 62M13 9L14 7'],
 k:[38,'M0 7L13 2L5 68M8 51L31 24M24 24L36 23M16 43Q25 79 36 65','M13 4L5 66M17 43L27 64'],
 l:[20,'M1 6L13 2Q-1 85 19 63','M13 4L6 61'],
 m:[58,'M0 28L9 24L5 68Q12 18 26 25L24 68Q33 18 47 25Q39 81 55 64','M10 26L5 66M27 27L24 66M48 27L44 63'],
 n:[40,'M0 29L10 24L5 68Q13 21 30 24Q21 83 38 64','M10 26L5 66M30 26L27 63'],
 o:[38,'M22 24C4 21 -3 68 15 69C35 70 40 24 22 24','M13 28Q2 44 9 62M29 30Q35 45 24 64'],
 r:[30,'M0 29L10 24L5 69Q12 19 28 26L27 31','M10 26L5 67'],
 s:[31,'M26 32C30 15 1 25 9 39C15 48 32 52 20 64Q9 75 3 63L4 59','M9 35C9 45 27 49 22 59'],
 t:[26,'M0 29L25 26M16 10Q-2 87 24 62','M16 14L9 59'],
 u:[40,'M0 28L10 24C-4 90 21 73 30 38M32 25Q19 81 38 64','M10 26L6 59M32 25L27 63'],
 w:[53,'M0 28L8 24L13 68L27 29L33 68Q54 32 45 24','M8 27L13 65M27 31L33 65'],
 y:[39,'M0 28L10 24C-4 87 23 73 31 32C26 71 19 98 -4 82','M10 27L6 58M32 26L22 72'],
 ' ':[20,'','']
};
function specimenName(name){
 let x=5,ink='',pen='';
 for(const ch of name){
   if(!brush[ch])return name;
   const [advance,fine,heavy]=brush[ch];
   const y=Math.sin(x*.09)*1.45;
   const path=d=>d?'<path transform="translate('+x+' '+y.toFixed(1)+')" d="'+d+'"/>':'';
   ink+=path(heavy);pen+=path(fine);x+=advance+4;
 }
 return '<svg role="img" aria-label="'+name+'" viewBox="-4 -6 '+(x+8)+' 96" preserveAspectRatio="none" style="width:'+Math.min(100,x*.205)+'%" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="4.6">'+pen+'</g><g stroke-width="9">'+ink+'</g></svg>';
}
const headings=Object.fromEntries(Object.entries(names).map(([id,name])=>[id,specimenName(name)]));
const rules={
 2:['Normal or fertile','+2 growth in shade. Direct sun stops growth and adds neglect.','Water and shade'],
 3:['Any land','Improve soil, then drift to free adjacent land. Repeat. Each new step scores 2.','Wet after 2 upgrades'],
 9:['Any land','Only grows in sunlight. In sun, gain +3 growth and give neighbors +1.','Water and sunlight'],
 19:['Any land','+1 growth beside another cactus. Each wet turn adds 2 neglect.','Dry with sunlight'],
 0:['Any land','Gain a bee when planted and another on awakening.','Water and sunlight'],
 10:['Any land','While wet, gives neighbors +1 growth.','Wet with 2 neighbors'],
 11:['Any land','Neighbors gain +1 growth. Improve soil once after 2 turns here.','Wet beside an awake spirit'],
 4:['Any land','Improve soil once after 2 turns here. Replant to repeat.','Water and sunlight'],
 7:['Fertile','Mature in 3 turns with 2 wet. Shade and +1 growth nearby, +2 when awake.','Mature'],
 1:['Fertile','Mature in 4 turns with 2 wet. Gain +2 growth and shade nearby.','Mature'],
 6:['Any land','Each wet turn adds 2 neglect. Keep clear of the watering can.','Dry with sunlight'],
 18:['Any land','+1 growth after 3 turns. Each wet turn adds 2 neglect.','Mature, dry and sunlit'],
 14:['Flooded','Pond water keeps it wet. Give it sunlight to awaken.','Direct sunlight'],
 21:['Flooded','After 3 turns, gain +1 growth and give wet neighbors +1.','Mature with sunlight'],
 5:['Normal or fertile','+1 growth in shade. Feed on neglect nearby and gain 3 vitality per loss.','Shade and water or decay'],
 17:['Normal or fertile','+2 growth beside a tree. Feed on neglect nearby and gain 4 vitality per loss.','Wet beside a tree']
};
function face(k){
 const c=cards[k],key=c.key,[soil,ability,wake]=rules[k];
 const adult=pieces[key+'_mature'],a=adult||pieces[key];
 const care=c.family==='cactus'?'Keep dry':c.family==='aquatic'?'Always wet':c.family==='fungus'?'Water or decay':c.family==='tree'?'Water every 3 / 5 turns':'Water every '+c.grace+' turns';
 return '<span class="face '+c.family+'"><b class="species">'+headings[k]+'</b><i>'+esc(c.science)+'</i>'+
 '<span class="portrait">'+swatch(a,'print','width:'+Math.min(88,78*a[3]/a[4])+'%')+
 (adult?'<span class="inset">'+swatch(pieces[key],'print')+'</span>':'')+'</span>'+
 '<span class="ribbon"><b>'+img('stat_vitality')+'<em>'+c.base+'</em></b>'+c.family+'<b>'+img('stat_growth')+'<em>+'+c.growth+'</em></b></span>'+
 '<span class="rules"><b>'+soil+' · '+care+'</b><span>'+ability+'</span><strong>Awaken at '+c.wake_vital+' · '+wake+'</strong></span></span>';
}
function card(k,id,cls='',extra=''){
 return btn(id+':'+k,face(k)+extra,'card '+cls,false,cards[k].title+' · Right-click to inspect');
}
// Every physical piece is a plane sharing one CSS perspective camera. The
// screen overlay uses the same projection for text and particle origins.
const board={w:1710,h:960,angle:34,d:1000,cx:800,cy:400};
// Dolly along the view axis. The focal length stays fixed.
const lens={amount:0,target:0,
 get distance(){return 1730+1260*this.amount},
 get center(){return board.cy+162*this.amount}
};
// Keep the first two stretches familiar, then give the last bloom room.
const sunflowerHeights=[pieces.sunflower[10],227,256,301,358,pieces.sunflower_tower[10]];
function plantedArt(p){
 if(p.k===1&&p.mature)return pieces.redwood_tower;
 if(p.k===9&&p.sun>0){
   const a=pieces.sunflower_tower.slice();a[10]=sunflowerHeights[Math.min(5,p.sun)];return a;
 }
 return pieces[p.d.key+(p.seed?'_seed':p.mature?'_mature':'')];
}
const rad=board.angle*Math.PI/180;
const pos=(x,y)=>'left:'+x+'px;top:'+y+'px;';
const anchor=(i,fy=.69)=>[(i%3+.5)*board.w/3,(Math.floor(i/3)+fy)*board.h/3];
function project(i,fy=.69){
 const [u,v]=anchor(i,fy),y=v-board.h/2,s=board.d/(lens.distance-y*Math.sin(rad));
 return {x:board.cx+(u-board.w/2)*s,y:lens.center+y*Math.cos(rad)*s,s};
}
function sprite(p,shadow=false){
 const a=plantedArt(p);
 const [,x,y,w,h,cut,lx,ly,rx,ry,rawHeight]=a;
 const height=rawHeight*1.55;
 const scale=height/(cut-y),width=scale*w;
 const eyes=p.awake&&!p.neglect&&!shadow?[[lx,ly],[rx,ry]].map(([ex,ey])=>'<i class="eye" style="left:'+(ex-x)/w*100+'%;top:'+(ey-y)/h*100+'%"></i>').join(''):'';
 const figure=swatch(a,'paper-body','width:'+width+'px;',eyes);
 const bees=shadow?'':Array.from({length:p.bees},(_,j)=>'<span class="flight" style="--offset:-'+(performance.now()+j*1357)+'ms;--orbit:'+(2700+j*371)+'ms">'+img('bee')+'</span>').join('');
 return '<div class="stalk" style="--delay:-'+(performance.now()%8400+p.k*233)+'ms"><div class="cut" style="left:'+(-width/2)+'px;width:'+width+'px;height:'+height+'px;transform:scaleY('+(1-p.neglect*.13)+');filter:saturate('+(1-p.neglect*.42)+')">'+figure+'</div></div>'+bees;
}
function stand(t){
 const [x,y]=anchor(t.i),p=t.p;
 if(!p&&!t.weed)return '';
 const weed=()=>img(t.weed.type?'weed_bindweed':'weed_bellflower','wild');
 return '<div class="cast" style="'+pos(x,y)+'">'+(p?sprite(p,true):weed())+'</div>'+
 '<div class="slot" style="'+pos(x,y)+'"></div><div class="figure" data-spot="'+t.i+'" style="'+pos(x,y)+'">'+(p?sprite(p):weed())+'</div>';
}

// The landscape uses the same world coordinates as the planted figures.
// Only the materials are painted. The ground, fence and folds occupy distinct planes.
const turf={x:-3260,y:-2960,w:8230,h:4920,z:12};
const textures=new Map();
let paperStock;
function paintGround(){
 if(typeof Image==='undefined')return;
 if(!paperStock){
   paperStock=new Image();
   paperStock.onload=paintGround;
   paperStock.src='assets/paper/terrain.webp';
 }
 const plane=document.querySelector('.plane');
 if(!plane||!paperStock.naturalWidth)return;
 const soils=g.tiles.map(t=>t.soil);
 function material(selector,key,draw){
   const target=plane.querySelector(selector);
   if(!target||target.dataset.stock===key)return;
   let canvas=textures.get(key);
   if(!canvas){
     canvas=target;canvas.dataset.stock=key;
     draw(canvas.getContext('2d'));
     if(textures.size>=6)textures.delete(textures.keys().next().value);
     textures.set(key,canvas);
   }else target.replaceWith(canvas);
 }
 material('.lawn','grass',grass);
 material('.ground',soils.join(''),ctx=>soilSheet(ctx,soils));
}
function stamp(ctx,index,x,y,w,h){
 if(index===0&&ctx.stock){
   ctx.drawImage(ctx.stock,895,8,870,870,x,y,w,h);return;
 }
 ctx.drawImage(ctx.terrain||paperStock,index%3*512+6,Math.floor(index/3)*512+6,500,500,x,y,w,h);
}
// Reflect alternate pieces of paper at joins to continue the grain.
function roll(ctx,index,w,h,size){
 for(let y=0;y<h;y+=size)for(let x=0;x<w;x+=size){
   const flipX=x/size%2,flipY=y/size%2;
   ctx.save();ctx.translate(x+size*flipX,y+size*flipY);
   ctx.scale(flipX?-1:1,flipY?-1:1);
   stamp(ctx,index,-.5,-.5,size+1,size+1);ctx.restore();
 }
}
function contour(ctx,x,y,w,h,rough){
 const edge=(x,y,u,v)=>{
   const n=Math.ceil(Math.hypot(u-x,v-y)/17);
   for(let j=1;j<n;j++){
     const a=x+(u-x)*j/n,b=y+(v-y)*j/n;
     const noise=rough*2*(.64*Math.sin(a*.048+b*.053)+.36*Math.cos(a*.16-b*.19));
     ctx.lineTo(a+(x===u?noise:0),b+(y===v?noise:0));
   }
   ctx.lineTo(u,v);
 };
 ctx.moveTo(x,y);edge(x,y,x+w,y);edge(x+w,y,x+w,y+h);edge(x+w,y+h,x,y+h);edge(x,y+h,x,y);ctx.closePath();
}
// Each section runs from the uncut panel through the green face to the
// exposed pulp. Both renderers follow the same tear, including the mitres.
const lawnTear=(()=>{
 const result=[];
 let seed=7241;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [x,y,u,v] of [[0,0,1710,0],[1710,0,0,960],[1710,960,-1710,0],[0,960,0,-960]]){
   const length=Math.abs(u||v),dx=Math.sign(u),dy=Math.sign(v);
   let drift=0,peel=0;
   for(let t=0;t<length;t+=2+random()*4){
     const end=Math.min(t,length-t),fade=Math.min(1,end/16);
     drift=.86*drift+1.65*(random()-.5);
     peel=.79*peel+random()-.5;
     const nick=random()<.055?2.7:0;
     const depth=9+fade*(Math.max(-2,Math.min(2,drift))+2*(random()-.5)-nick);
     const width=3+fade*(Math.max(-1.3,Math.min(1.3,peel))+1.8*(random()-.5)+nick*.6);
     // Taper along the diagonal so neighbouring sides share a corner.
     const at=d=>[x+dx*(t+d*(1-2*t/length))-dy*d,y+dy*(t+d*(1-2*t/length))+dx*d];
     result.push({base:at(0),face:at(Math.max(1,depth-width)),tip:at(depth)});
   }
 }
 return result;
})();
function opening(ctx,z,layer='tip'){
 const cameraY=board.h/2+board.d*Math.sin(rad),cameraZ=board.d*Math.cos(rad);
 const k=z===undefined?1:(cameraZ+1)/(cameraZ-z);
 ctx.save();ctx.translate(board.w/2,cameraY);ctx.scale(k,k);ctx.translate(-board.w/2,-cameraY);
 ctx.moveTo(...lawnTear[0][layer]);
 for(let i=1;i<lawnTear.length;i++)ctx.lineTo(...lawnTear[i][layer]);
 ctx.closePath();ctx.restore();
}
function grass(ctx){
 const {x,y,w,h}=turf;ctx.scale(.5,.5);
 for(const layer of ['tip','face']){
   ctx.beginPath();ctx.rect(0,0,w,h);ctx.save();ctx.translate(-x,-y);
   opening(ctx,undefined,layer);ctx.restore();ctx.clip('evenodd');
   if(layer==='tip'){ctx.fillStyle='#e3ce97';ctx.fillRect(0,0,w,h)}
 }
 ctx.fillStyle='#a5ac49';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.globalAlpha=.22;ctx.globalCompositeOperation='luminosity';
 for(let a=0;a<w;a+=435)for(let b=0;b<h;b+=435)ctx.drawImage(paperStock,1035,524,485,485,a,b,435,435);
 ctx.restore();
 const wash=ctx.createRadialGradient(855-x,480-y,350,855-x,480-y,2110);
 wash.addColorStop(0,'#fff49a22');wash.addColorStop(1,'#10391777');
 ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
}
function soilSheet(ctx,soils){
 // Each material has a continuous grain across all matching squares.
 ctx.translate(64,64);
 if(ctx.stock){
   ctx.save();ctx.translate(-64,-64);roll(ctx,0,1838,1088,490);ctx.restore();
 }else stamp(ctx,0,-64,-64,1838,1088);
 for(const soil of [0,1,3,4]){
   ctx.save();ctx.beginPath();
   soils.forEach((s,i)=>{
     if(s!==soil)return;
     const x=i%3*570,y=Math.floor(i/3)*320;
     const left=x===0?64:0,top=y===0?64:0;
     contour(ctx,x-left-1,y-top-1,572+left+(x===1140?64:0),322+top+(y===640?64:0),5);
   });
   ctx.clip();ctx.translate(-64,-64);
   roll(ctx,[3,1,0,2,4][soil],1838,1088,549);
   ctx.restore();
 }
 if(ctx.stock)return;
 // Project the darker core and pale torn fibres onto the full soil sheet.
 for(const [z,color] of [[2,'#59452a'],[7,'#aa8654'],[10,'#d4bb83']]){
   ctx.beginPath();ctx.rect(-72,-72,1854,1104);opening(ctx,z);
   ctx.shadowColor=z===2?'#341804a8':'transparent';
   ctx.shadowBlur=10;ctx.shadowOffsetX=3;ctx.shadowOffsetY=6;
   ctx.fillStyle=color;ctx.fill('evenodd');
 }
}
const pickets=[[184,0,263,620],[806,0,262,620],[184,628,263,626],[806,628,262,626]];
function fence(){
 let out='';
 for(const z of [37,79])out+='<div class="rail" style="transform:translateZ('+z+'px) rotateX(-90deg)"></div>';
 for(let i=0;i<32;i++){
   const x=-833+i*109,h=176+Math.round(6*Math.sin(i*6.65));
   out+='<i class="picket-shadow" style="'+pos(x,-188)+'"></i>'+
     '<div class="picket" style="'+pos(x,-193)+'height:'+h+'px;transform:translateZ(0px) rotateX(-90deg) rotate('+Math.sin(i*4.3)*1.6+'deg)">'+
     swatch(['pickets',...pickets[i%4]],'post','height:100%;width:100%;')+'</div>';
 }
 return out;
}
function sprouts(region){
 const group=region==='arid'?6:region==='aquatic'?3:0;
 const props=[];
 // Plant in groups with clear gaps, low companions and an occasional accent.
 function drift(x,y,w,n,side=1){
   props.push([x-side*w*.46,y+4,w*.68,0],[x+side*w*.43,y+18,w*.72,n===2?1:0],
     [x,y,w,n],[x-side*w*.21,y+39,w*.38,0]);
 }
 for(const side of [-1,1]){
   const near=(region==='arid'||region==='weeds')?side===1:side===-1;
   for(const [u,y,w,n] of [[1570,-260,310,1],[1560,115,254,2],[1520,633,253,1],[1580,1068,309,0],
     [667,1202,208,1],...(near?[]:[[934,1220,274,2],[1077,551,194,2],[1018,459,147,1]]),
     ...(near?[[1510,-97,203,2],[640,-124,192,1]]:[[920,-165,220,2],[777,-135,171,1],[1120,72,221,0]])])
     drift(855+u*side,y+side*23,w,n,side);
 }
 props.push([1562,1090,152,-1],[63,1120,126,0]);
 return {props,group};
}
function fringe(region){
 const {props,group}=sprouts(region);
 return props.map(([x,y,w,n],j)=>{
   const crop=n===-1?['springs',1030,638,471,308]:['cutouts',...foliage[group+n]];
   // Allow for the full sweep from flat paper to upright in the CSS view.
   if(y>board.h)y=Math.max(y,board.h+w*1.25+16);
   else if(y<0)y=Math.min(y,-w*.32-16);
   else if(x<0)x=Math.min(x,-w-16);
   else x=Math.max(x,board.w+w+16);
   const detail=swatch(crop,'sprig','width:'+w+'px;left:'+(-w/2)+'px;transform:scaleX('+(j%3?1:-1)+');');
   return '<div class="cast foliage-shadow" style="'+pos(x,y)+'">'+detail+'</div><div class="fold" style="'+pos(x,y)+'--lean:'+(-63-j*13%21)+'deg;--yaw:'+((j*31%43)-21)+'deg;--beat:'+((j*117)%340)+'ms;--wind:-'+((j*617)%7800)+'ms">'+detail+'</div>';
 }).join('');
}
function layer(l,kind){
 const b=board;
 return '<div class="camera '+kind+'" style="perspective:'+b.d+'px;perspective-origin:'+b.cx+'px '+b.cy+'px"><div class="plane '+l.region+'" style="'+pos(b.cx-b.w/2,b.cy-b.h/2)+'width:'+b.w+'px;height:'+b.h+'px;--tilt:'+b.angle+'deg">';
}
function landscape(l){
 return layer(l,'scenery')+
 '<canvas class="ground" width="1838" height="1088"></canvas>'+
 '<canvas class="lawn" width="'+turf.w/2+'" height="'+turf.h/2+'" style="'+pos(turf.x,turf.y)+'width:'+turf.w+'px;height:'+turf.h+'px;transform:translateZ('+turf.z+'px)"></canvas>'+
 fence()+fringe(l.region)+'</div></div>';
}
function popup(l){
 return layer(l,'actors')+g.tiles.map(surface).join('')+(diorama.ready?'':g.tiles.map(stand).join(''))+'<div id="ghost"></div></div></div>';
}
