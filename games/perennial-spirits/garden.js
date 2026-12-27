'use strict';
const {cards,levels,runs,order,samples}=DATA;
const adjacent=(a,b)=>Math.abs(a.i%3-b.i%3)+Math.abs(Math.floor(a.i/3)-Math.floor(b.i/3))===1;
const wet=t=>t.water>0||t.soil===4;
const free=t=>!t.p&&!t.weed;
const root=t=>t.p;
const grace=p=>p.mature&&p.d.family==='tree'?5:p.d.grace;

class Garden {
  constructor(id,rng=Math.random){
    this.id=id; this.goal=levels[id]; this.rng=rng;
    const l=this.goal;
    this.tiles=l.soil.map((soil,i)=>({soil,i,water:0,sun:false,awards:0}));
    for(const t of this.tiles)t.near=this.tiles.filter(n=>adjacent(t,n));
    for(const [x,y,type] of l.weeds||[])this.tiles[3*y+x].weed={type,age:0};
    Object.assign(this,{water:l.water,sun:l.sun,turn:1,bees:0,soilPoints:0,restored:0,
      deck:[],used:new Set(),lift:new Map(),events:[],phase:'preview',vertical:false,main:false,care:false});
    this.refresh();
  }
  get plants(){return this.tiles.map(t=>t.p).filter(Boolean)}
  get hand(){return this.deck.filter(k=>!this.used.has(k))}
  get play(){return this.phase==='play'}
  start(){
    if(this.phase!=='deck'||this.deck.length!==5||
      new Set(this.deck).size!==this.deck.length||this.deck.some(k=>!cards[k]))return false;
    this.phase='play';return true;
  }
  pick(list){return list[Math.floor(this.rng()*list.length)]}
  note(t,text,kind=''){this.events.push({i:t.i,text,kind})}
  refresh(){
    for(const t of this.tiles){
      const around=t.near.map(n=>n.p).filter(Boolean);
      t.shade=this.goal.shade.includes(t.i)||[...around,t.p].some(p=>p?.mature&&p.d.family==='tree');
      if(t.shade)t.sun=false;
    }
    for(const t of this.tiles){
      t.aura=0;t.poison=0;
      for(const n of t.near){
        const p=n.p;if(!p)continue;
        switch(p.k){
          case 7: if(p.mature)t.aura+=p.awake?2:1;break;

          case 9: if(n.sun)t.aura++;break;
          case 10: if(wet(n))t.aura++;break;
          case 11:t.aura++;break;

          case 21:if(p.mature&&wet(t))t.aura++;break;


        }
      }
      if(t.near.some(n=>n.weed))t.poison=Math.max(t.poison,1);
    }
    const l=this.goal,ps=this.plants;
    this.weeds=this.tiles.filter(t=>t.weed).length;
    this.score=this.soilPoints-20*this.weeds+ps.reduce((s,p)=>s+p.v,0);
    this.awake=ps.filter(p=>p.awake).length;this.aquatic=ps.filter(p=>p.d.family==='aquatic').length;
    this.targets=[l.vitality,Math.max(50,l.vitality+20),Math.max(70,l.vitality+35)];
    this.won=this.score>=l.vitality&&ps.length>=l.living&&this.awake>=l.awake&&this.restored>=l.restore&&this.aquatic>=l.aquatic&&this.weeds<=(l.clear??9);
    this.stars=!this.won?0:this.score>=this.targets[2]&&ps.length>=4?3:this.score>=this.targets[1]?2:1;
  }
  space(t){return t.near.filter(n=>n.soil!==4&&free(n))}
  can(t,k){
    const d=cards[k];
    if(!this.play||this.main||!this.hand.includes(k)||!free(t)||!t.soil)return false;
    if(d.family==='aquatic')return t.soil===4;
    return t.soil!==4&&(t.soil!==1||d.barren)&&(d.family!=='tree'||t.soil===3);
  }
  plant(t,k){
    if(!this.can(t,k))return false;
    const d=cards[k],old=this.lift.get(k);
    const p=old||{d,k,v:d.base+Number(t.soil===3),age:0,bees:0,water:0,dry:0,sun:0,neglect:0,
      awake:false,mature:false,improvements:0};
    Object.assign(p,{t,soilTime:0,worked:false,wait:old&&k===3?2:0,seed:false});
    t.p=p; this.lift.delete(k);this.used.add(k);this.main=true;
    if(!old&&k===0)this.bees++;
    this.note(t,'','plant');this.refresh();return true;
  }
  remove(p,lift){
    p.t.p=null;
    if(lift){
      this.used.delete(p.k);p.expires=this.turn+2;this.lift.set(p.k,p);
    }else for(const n of p.t.near){
      if(n.p?.d.family==='fungus')n.p.v+=n.p.k===17?4:3;
    }
  }
  area(t,m){
    if(m==='water')return [t,...t.near].filter(n=>n.soil);
    if(m==='sun')return this.tiles.filter(n=>n.soil&&!n.shade&&(this.vertical?n.i%3===t.i%3:Math.floor(n.i/3)===Math.floor(t.i/3)));
    return [t];
  }
  use(t,m){
    if(!this.play)return false;
    if(m==='bee'&&this.bees&&t.p){
      this.bees--;t.p.bees++;this.note(t,'+1 growth');
    }else if(m==='trowel'&&!this.main&&(root(t)||t.weed)){
      if(t.weed){t.weed=null;this.note(t,'+20 cleared')}
      else {const p=root(t);this.remove(p,!p.mature);this.note(p.t,p.mature?'Removed':'Lifted')}
      this.main=true;
    }else if(['water','sun'].includes(m)&&!this.care&&this[m]>0){
      const area=this.area(t,m);
      // Full reservoirs and permanently flooded ground need no refill.
      if(!area.length||m==='water'&&!area.some(n=>n.soil!==4&&n.water<(n.soil===1?1:2)))return false;
      this[m]--;this.care=true;
      for(const n of area){
        if(m==='water'){n.water=n.soil===1?1:2}
        else n.sun=true;
        this.note(n,'',m);
      }
    }else return false;
    this.refresh();return true;
  }
  improve(p){
    const t=p.t;if(t.soil<1||t.soil>=3)return;
    if(t.soil===1)this.restored++;
    const bit=1<<t.soil;
    if(!(t.awards&bit)){this.soilPoints+=2;t.awards|=bit;this.note(t,'+2 soil')}
    t.soil++;p.improvements++;p.worked=true;
  }
  soilWork(p){
    if([4,11].includes(p.k)&&++p.soilTime>=2&&!p.worked)this.improve(p);
    if(p.k!==3||p.wait>0&&--p.wait>0)return;
    p.seed=!p.seed;this.note(p.t,'','bloom');
    if(p.seed){this.improve(p);return}
    const dest=this.pick(this.space(p.t).filter(n=>n.soil));
    if(dest){
      this.note(dest,String(p.t.i),'drift');
      p.t.p=null;dest.p=p;p.t=dest;
    }
  }
  near(p){return p.t.near.map(n=>n.p).filter(Boolean)}
  decay(p){return this.near(p).reduce((a,b)=>a+b.neglect,0)}
  family(p,f){return this.near(p).some(n=>n.d.family===f)}
  need(p,decay=this.decay(p)){
    const t=p.t;
    if(p.k===2&&t.sun)return 'Too much sun';
    if(p.d.family==='cactus')return t.water?'Keep dry':'';
    if(p.d.family==='fungus'&&decay)return '';
    return !wet(t)&&p.dry>=grace(p)?'Needs water':'';
  }
  growth(p,decay=this.decay(p)){
    const {d,k,t}=p;
    if(p.neglect||k===2&&t.sun||k===9&&!t.sun)return 0;
    let total=(t.soil===1&&d.growth?Math.max(1,d.growth-1):d.growth)+(t.soil===3?1:0)+p.bees+(p.awake?2:0)+t.aura;
    if(p.mature)total+=d.mature_growth;
    if(k===2&&t.shade)total+=2;
    if(k===9)total+=3;
    if(k===19&&this.family(p,'cactus'))total++;
    if(t.shade&&k===5)total++;
    if(d.family==='fungus')total+=Math.min(6,decay*2);
    if(k===17&&this.family(p,'tree'))total+=2;
    return total;
  }
  ready(p){
    if(p.v<p.d.wake_vital)return false;
    const w=wet(p.t),s=p.t.sun,h=p.t.shade;
    switch(p.d.wake_rule){
      case 'restored':return p.improvements>=2&&w;
      case 'wet_shade':return w&&h;
      case 'wet_sun':return w&&s;
      case 'mature':return p.mature;
      case 'decay_shade':return h&&(w||this.decay(p)>0);
      case 'dry_sun':return !w&&s;
      case 'wet_team':return w&&this.near(p).length>=2;
      case 'wet_awake':return w&&this.near(p).some(n=>n.awake);
      case 'wet_tree':return w&&this.family(p,'tree');
      case 'mature_dry_sun':return p.mature&&!w&&s;
      case 'mature_sun':return p.mature&&s;
    }
  }
  // Resolve copies through the real turn code. A single Dandelion can have
  // up to four destinations. Never consume the player's random stream.
  forecast(){
    const changes=new Map();
    if(!this.play)return changes;
    const seed=this.plants.find(p=>p.k===3&&p.seed);
    const paths=seed?Math.max(1,this.space(seed.t).filter(n=>n.soil).length):1;
    for(let i=0;i<paths;i++){
      const sim=Object.assign(Object.create(Garden.prototype),this,{
        rng:()=>(i+.5)/paths,used:new Set(this.used),lift:new Map(this.lift),events:[],
        tiles:this.tiles.map(t=>({...t,weed:t.weed&&{...t.weed}}))
      });
      for(const t of sim.tiles){
        t.near=t.near.map(n=>sim.tiles[n.i]);
        if(t.p)t.p={...t.p,t};
      }
      sim.end();
      for(const p of this.plants){
        const next=sim.plants.find(n=>n.k===p.k);
        const value=next?next.v-p.v:'lost';
        changes.set(p.k,i&&changes.get(p.k)!==value?'?':value);
      }
    }
    return changes;
  }

  end(){
    if(!this.play)return false;
    // Resolve health before growth in board order.
    const plants=this.plants;
    for(const p of plants){
      const {t,d}=p;p.age++;p.before=p.v;
      if(wet(t)){p.water++;p.dry=0}else p.dry++;
      if(t.sun){p.sun++;if(p.k===9&&p.sun<=5)this.note(t,'','stretch')}
      if(!p.mature&&d.mature_age&&p.age>=d.mature_age&&p.water>=d.mature_water){
        p.mature=true;this.note(t,'Mature','mature');
      }
      this.soilWork(p);
    }
    this.refresh();
    for(const p of plants)p.decay=this.decay(p);
    for(const p of plants){
      const need=this.need(p,p.decay),old=p.neglect;
      p.neglect=need||p.t.poison?old+(need?(p.d.family==='cactus'?2:1):0)+p.t.poison:Math.max(0,old-2);
      if(p.neglect>=3){this.note(p.t,'Lost','loss');continue}
      if(p.neglect>=2)p.v=Math.floor(p.v/2);
    }
    for(const p of plants)if(p.neglect>=3)this.remove(p,false);
    // Recompute after losses so a missing neighbor cannot provide an aura.
    this.refresh();
    const survivors=this.plants;
    for(const p of survivors)p.v+=this.growth(p,p.decay);
    // Resolve independent awakenings before checking Clover, regardless
    // of whether its neighbor sits earlier or later in the tile array.
    for(const p of [...survivors.filter(p=>p.k!==11),...survivors.filter(p=>p.k===11)]){
      if(!p.awake&&!p.neglect&&this.ready(p)){
        p.awake=true;this.note(p.t,'Awakened','glow');
        if(p.k===0)this.bees++;
      }
      const gain=p.v-p.before;
      if(gain)this.note(p.t,(gain>0?'+':'')+gain,'gain');
    }
    for(const t of this.tiles.filter(n=>n.weed&&++n.weed.age%2===0)){
      const n=this.pick(this.space(t).filter(a=>a.soil));
      if(n){n.weed={type:t.weed.type,age:0};this.note(n,'−20 runner','loss')}
    }
    for(const t of this.tiles){t.water=Math.max(0,t.water-1);t.sun=false}
    for(const [k,p] of this.lift)if(p.expires<=this.turn){this.lift.delete(k);this.used.add(k)}
    if(this.turn===this.goal.rounds)this.phase='ended';
    else{this.turn++;this.main=this.care=false}
    this.refresh();return true;
  }
}


// Always available, independent of the ten player-owned save slots.
function quickDecks(goal){
 if(goal.aquatic)return [
   ['Pond Life',[14,21,0,11,10]],
   ['Seed Drift',[14,21,0,3,11]],
   ['Sun Pool',[14,21,9,0,11]],
   ['Shoreline',[14,21,4,10,11]]
 ];
 if(goal.region==='arid')return [
   ['Dry Garden',[18,6,4,0,11]],
   ['Cactus Club',[6,18,19,11,4]],
   ['Seed Drift',[3,0,11,4,18]],
   ['Sun Garden',[9,18,0,11,4]]
 ];
 return [
   ['Backyard',[0,11,4,10,7]],
   ['Seed Drift',[0,3,11,4,10]],
   ['Sun Garden',[0,9,11,4,10]],
   ['Woodland',[7,17,2,11,4]]
 ];
}

