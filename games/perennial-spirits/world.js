'use strict';
// Coordinates in the book: +X across the page, +Y toward the reader, +Z up.
// The off-axis frustum is shared with project() and the nine accessible buttons.
const worldVertex=`
attribute vec3 point;
attribute vec2 tex;
attribute vec4 tint;
attribute float material;
uniform mat4 camera;
varying vec2 uv;
varying vec4 color;
varying float style;
varying vec3 place;
void main(){
 gl_Position=material>6.5?vec4(point.x/800.-1.,1.-point.y/450.,0.,1.):camera*vec4(point,1.0);
 uv=tex;color=tint;style=material;place=point;
}`;
const worldFragment=`
precision highp float;
uniform sampler2D sheet;
uniform sampler2D fiberSheet;
uniform bool sceneryPass;
varying vec2 uv;
varying vec4 color;
varying float style;
varying vec3 place;
void main(){
 vec4 c=color;
 if(style< -4.5){
   float d=abs(uv.x*2.-1.);
   float light=pow(1.-d,3.);
   float core=1.-smoothstep(.012,.09,d);
   c=vec4(mix(vec3(.08,.61,1.),vec3(.84,1.,1.),core+.26*light),
          color.a*(.54*light+.36*core+.11*(1.-d)));
 }else if(style< -2.5){
   vec4 ink=texture2D(sheet,uv);
   if(ink.a<.32) discard;
   c=vec4(mix(ink.rgb/ink.a,vec3(.75,.98,1.),color.r),smoothstep(.32,.68,ink.a));
 }else if(style< -1.5){
   float fiber=texture2D(sheet,vec2(.62+.19*fract(uv.x*.11),.2+uv.y*.51)).r;
   float flute=.5+.29*sin(6.2831853*uv.x);
   float liner=1.-smoothstep(.08,.2,abs(uv.y-flute));
   vec3 edge=mix(vec3(.32,.17,.08),vec3(.87,.61,.35),liner);
   edge=mix(edge,vec3(.86,.63,.38),step(.35,abs(uv.y-.5)));
   edge=mix(edge,vec3(1.,.86,.58),1.-smoothstep(.03,.14,uv.y));
   c.rgb*=edge*(.8+.53*fiber);
 }else if(style<-.5){
   vec2 fold=1.-abs(mod(uv,2.)-1.);
   float grain=dot(texture2D(sheet,vec2(.565,.12)+fold*vec2(.37,.76)).rgb,vec3(.29,.58,.13));
   c.rgb*=clamp(.36+(grain-.36)*.49,.22,.52);
 }else if(style<0.5 || style>3.5){
   vec4 sampleColor=texture2D(sheet,uv);
   if(sampleColor.a<0.32)discard;
   if(style<0.5 || style>4.5){
     vec3 rgb=sampleColor.rgb/sampleColor.a;
     float gray=dot(rgb,vec3(.29,.58,.13));
     c.rgb*=mix(rgb,vec3(gray),style>6.5?0.:max(0.,style-5.));
     c.a*=smoothstep(.32,.68,sampleColor.a);
   }else c.a*=sampleColor.a;
 }else if(style>1.5 && style<2.5){
   vec2 flow=uv+.12*sin(uv.yx*3.1);vec2 tile=1.-abs(mod(flow,2.)-1.);
   float fiber=dot(texture2D(sheet,vec2(.57,.13)+tile*vec2(.36,.74)).rgb,vec3(.29,.58,.13));
   vec3 stock=vec3(.735,.73,.275)*(.995+.74*(fiber-.36));
   float edge=smoothstep(.88,3.2,length((uv-vec2(1.4,.81))*vec2(.76,1.)));
   c.rgb*=mix(stock,vec3(.62,.67,.21),.13)*(1.-.24*edge+.035*sin(uv.x*5.+uv.y*3.));
 }else if(style>2.5){
   float r=length(uv*2.-1.);
   c.a*=1.-smoothstep(.12,1.,r);
 }
 if(c.a<.008) discard;
 // The physical print enters the earth along an uneven slit. The narrow
 // band above the cut receives occlusion from the surrounding soil.
 if(style>=4.99 && style<6.5){
   float u=place.x;
   float rim=1.8*sin(u*.095)+1.3*sin(u*.47)+1.1*sin(u*1.24);
   if(place.z<rim) discard;
   c.rgb*=mix(vec3(.61,.49,.42),vec3(1.),smoothstep(0.,11.,place.z-rim));
 }
 if(style<4.5 && style> -2.5){
   vec2 p=(place.xy-vec2(855.,480.))/vec2(1955.,1580.);
   float vignette=smoothstep(.36,1.34,length(p));
   float pool=clamp(.45-.38*p.x-.14*p.y,0.,1.);
   c.rgb*=mix(vec3(.93,.966,1.01),vec3(1.071,1.018,.965),pool);
   c.rgb*=mix(vec3(1.),vec3(.79,.84,.90),vignette);
 }
 // Vintage stock on the environment only. Anchor fibres to the model
 // so zooming never slides the print across the scenery.
 if(sceneryPass){
   vec2 paperUV=(place.xy+place.z*vec2(.31,-.87))/460.;
   vec2 mirror=1.-abs(mod(paperUV,2.)-1.);
   float pulp=texture2D(fiberSheet,vec2(.57,.13)+mirror*vec2(.36,.74)).r;
   float value=dot(c.rgb,vec3(.299,.587,.114));
   vec3 printInk=mix(c.rgb,vec3(value),.12);
   c.rgb=printInk*vec3(.98,.945,.875)+vec3(.043,.027,.016);
   // Pigment breaks along the fibres of the scenery and exposed folds.
   float wear=smoothstep(.66,.85,pulp);
   c.rgb*=1.+.31*(pulp-.59);
   c.rgb=mix(c.rgb,vec3(.94,.79,.53),wear*(style<-.5?.17:.055));
 }
 gl_FragColor=c;
}`;
function cameraMatrix(){
 const {cx,cy,d,w,h}=board,S=Math.sin(rad),C=Math.cos(rad);
 const near=35,far=6000,a=(far+near)/(far-near),b=2*near*far/(far-near);
 const off=1-lens.center/450,base=lens.distance+h*S/2;
 // Column major. Clip W is eye-space depth, including the height of a fold.
 return new Float32Array([
   d/800,0,0,0,
   0,-off*S-C*d/450,-a*S,-S,
   0,-off*C+S*d/450,-a*C,-C,
   -w*d/1600,off*base+h*C*d/900,a*base-b,base
 ]);
}
const pigment=[1,1,1,1],whole=[0,0,1,1];
function atlasUV([sheet,x,y,w,h]){
 const [u,v]=sheet==='springs'?[1536,1024]:[1254,1254];
 return [x/u,y/v,(x+w)/u,(y+h)/v];
}
// Each batch holds textured triangles with a common material source.
class Mesh {
 constructor(){this.groups=new Map()}
 quad(sheet,verts,rect=whole,tint=pigment,style=0){
   if(!this.groups.has(sheet))this.groups.set(sheet,[]);
   const data=this.groups.get(sheet),[l,t,r,b]=rect;
   for(const n of [0,1,2,0,2,3])
     data.push(...verts[n],n===0||n===3?l:r,n<2?t:b,...tint,style);
 }
 flat(x,y,z,w,h,tint,style=3,texture='stock'){
   this.quad(texture,[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],whole,tint,style);
 }
}
// Local paper grain is sampled in world coordinates, continuous across folds.
function facet(m,a,b,c,ink,light=1){
 if(!m.groups.has('stock'))m.groups.set('stock',[]);
 const batch=m.groups.get('stock');
 for(const [x,y,z] of [a,b,c]){
   const u=(x+.19*y+.28*z)/358,v=(y-.19*x-.65*z)/358;
   batch.push(x,y,z,u,v,...ink.map(n=>n*light/.36),1,-1);
 }
}
function deckle(x,y){
 const dx=Math.min(Math.abs(x-570),Math.abs(x-1140));
 const dy=Math.min(Math.abs(y-320),Math.abs(y-640));
 const notch=(t,s)=>5.2*Math.sin(t*.023+s)+3.6*Math.sin(t*.055+2*s)+3.1*Math.cos(t*.153+s)+1.4*Math.sin(t*.87+s);
 return [x+Math.max(0,1-dx/123)*notch(y,Math.round(x/570)*3.6),
         y+Math.max(0,1-dy/89)*notch(x,Math.round(y/320)*2.7)*.75];
}
// A cross-section of kraft board. U measures flute spacing, V crosses the plies.
function paperEdge(m,a,b,thickness,shade=1){
 const drop=([x,y,z])=>[x,y,z-thickness];
 const span=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 m.quad('stock',[a,b,drop(b),drop(a)],[0,0,span/10,1],[shade,shade,shade,1],-2);
}
const blend3=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function foldLine(m,a,b,c,ink,width=.025){
 const mid=blend3(a,b,.5),lift=v=>[v[0],v[1],v[2]+.31];
 const next=v=>lift(v.map((d,i)=>d+(c[i]-mid[i])*width));
 m.quad('stock',[lift(a),lift(b),next(b),next(a)],whole,ink,1);
}
// Each boulder is a scored cap with individually turned-down tabs.
// Slip the tabs over a dark, inset lining to keep the seam in shadow.
function crag(m,x,y,rx,ry,h,seed,base=-4,tone=1){
 if(base>0)m.flat(x-rx*1.21+9,y-ry*1.27+12,base+4.9,rx*2.52,ry*2.68,[.13,.092,.034,.55]);
 const n=5+(seed%3),ring=[],rim=[],feet=[];
 const tint=[.56,.51,.49].map(c=>c*tone),shadow=[.29,.225,.20];
 const center=[x-rx*.13,y-ry*.13,base+h];
 for(let i=0;i<n;i++){
   const angle=6.2831853*(i+.14*Math.sin(i*8+seed))/n+seed*.75;
   const dx=rx*Math.cos(angle),dy=ry*Math.sin(angle);
   const size=1+.076*Math.cos(3*i+seed*4);
   feet.push([x+dx*size,y+dy*size,base-5]);
   rim.push([x+dx*size*.95,y+dy*size*.95,base+16+4*Math.sin(i+seed)]);
   ring.push([x+dx*(.68+.1*Math.sin(i+seed))-.09*rx,y+dy*.68-.06*ry,base+h*(.72+.13*Math.sin(3*i+seed))]);
 }
 for(let i=0;i<n;i++){
   const j=(i+1)%n,a=ring[i],b=ring[j],c=rim[j],d=rim[i];
   const light=.87-.18*(a[0]-x)/rx-.18*(a[1]-y)/ry;
   facet(m,a,b,center,tint,light+.19);
   facet(m,a,b,c,shadow);facet(m,a,c,d,shadow);
   const tab=(u,v,t)=>{const p=blend3(u,v,t);return [p[0]+(p[0]-x)*.028,p[1]+(p[1]-y)*.028,p[2]+1.2]};
   const A=tab(a,b,.01),B=tab(b,a,.01),C=tab(c,d,.032),D=tab(d,c,.013);
   facet(m,A,B,C,tint,light*.92);facet(m,C,D,A,tint,light*.8);
   facet(m,b,a,A,tint,light);facet(m,b,A,B,tint,light);
   foldLine(m,a,b,center,[.98,.89,.72,.64],.036);
   if(i%3===1)foldLine(m,a,center,b,[.99,.88,.75,.39],.018);
   facet(m,d,c,feet[j],shadow);facet(m,d,feet[j],feet[i],shadow);
   paperEdge(m,D,C,8.4,1.04);
   if(i%2===0)paperEdge(m,A,D,3.5,.73);
 }
}
// Sample exactly the printed UVs, including the per-tile reflections. A small
// footprint rejects individual paper fibres. The wider ring separates cracks
// from broad shadow and lets the folded ridges stand above their neighbours.
function bedHeight(pixels,a,b,soil){
 const sample=(x,y)=>{
   const n=4*(Math.floor(y)*1536+Math.floor(x));
   return (pixels[n]*.3+pixels[n+1]*.57+pixels[n+2]*.13)/255;
 };
 const ring=d=>(sample(a-d,b)+sample(a+d,b)+sample(a,b-d)+sample(a,b+d))*.25;
 const fine=sample(a,b)*.4+ring(1.8)*.6;
 const tone=ring(4);
 const crack=limit((tone-fine)*3.6);
 const raised=limit((fine-tone)*3.4);
 const value=fine*.7+tone*.3;
 switch(soil){
   case 0: return -15+53*limit((value-.19)/.51)-3*crack+raised;
   case 1: return -2-12*limit((.8-value)*2.6)-6*crack;
   case 2: return -2-8*limit((.53-value)*3)-3*crack+raised;
   case 3: return -2-11*limit((.36-value)*3.5)-3*crack+raised;
   case 4: return -1.5-7*limit((.81-value)*1.9)-2*crack;
 }
}

const bedCols=96,bedRows=54;
function printBed(m,i,soil,grain){
 const col=i%3,row=Math.floor(i/3),page=[3,1,0,2,4][soil];
 const l=page%3*512+5,t=Math.floor(page/3)*512+5;
 const nx=bedCols,ny=bedRows,points=[];
 const data=m.groups.get('terrain');
 let offset=i*bedCols*bedRows*60;
 function triangle(a,b,c){
   data.set(a,offset);data.set(b,offset+10);data.set(c,offset+20);offset+=30;
 }
 for(let j=0;j<=ny;j++){
   const line=[];points.push(line);
   for(let k=0;k<=nx;k++){
     const u=k/nx,v=j/ny;
     const [x,y]=deckle((col+u)*570,(row+v)*320);
     const a=l+502*((row+col)%2?1-u:u),b=t+502*((row+2*col)%3===1?1-v:v);
     const edge=Math.min(k,nx-k,j,ny-j);
     const height=bedHeight(grain,a,b,soil);
     // Pin the perimeter to a shared seam, and leave the planting slit at
     // the original level. The highest plantable point sits below care washes.
     const centre=soil===0?1:limit(Math.hypot((u-.5)*5,(v-.5)*10));
     const margin=Math.min(x-col*570,(col+1)*570-x,y-row*320,(row+1)*320-y);
     const fade=limit(edge/(soil===0?6:3))*centre*(soil===0?limit(margin/28):1);
     const z=-1.55+fade*(height+1.55);
     const contact=.57+.43*limit((Math.min(x,1710-x,y,960-y)-7)/39);
     const shade=contact*(edge===0?.78:edge===1?1.075:1);
     line.push([x,y,z,a/1536,b/1024,shade,shade,shade,1,0]);
   }
 }
 // Smooth the broad rock faces without smoothing across deep printed faults.
 if(soil===0){
   const next=new Float32Array((nx+1)*(ny+1));
   for(let pass=0;pass<3;pass++){
     for(let y=1;y<ny;y++)for(let x=1;x<nx;x++){
       const z=points[y][x][2];
       let total=z*2,weight=2;
       for(let v=y-1;v<=y+1;v++)for(let u=x-1;u<=x+1;u++){
         const h=points[v][u][2],w=1/(1+((h-z)/16)**2);
         total+=h*w;weight+=w;
       }
       const [px,py]=points[y][x];
       const clipped=px<=col*570||px>=(col+1)*570||py<=row*320||py>=(row+1)*320;
       next[y*(nx+1)+x]=clipped?-1.55:total/weight;
     }
     for(let y=1;y<ny;y++)for(let x=1;x<nx;x++)points[y][x][2]=next[y*(nx+1)+x];
   }
 }
 // Bake raking light and contact shadows once when the soil changes.
 for(let j=1;j<ny;j++)for(let k=1;k<nx;k++){
   const p=points[j][k],l=points[j][k-1][2],r=points[j][k+1][2];
   const t=points[j-1][k][2],b=points[j+1][k][2];
   const dx=(r-l)*nx/1140,dy=(b-t)*ny/640;
   const light=(.45*dx+.58*dy)/Math.sqrt(1+dx*dx+dy*dy);
   const occlusion=limit(((l+r+t+b)*.25-p[2])*.12);
   const gain=1+light*.46-occlusion*.22;
   p[5]*=gain;p[6]*=gain;p[7]*=gain;
 }
 for(let j=0;j<ny;j++)for(let k=0;k<nx;k++){
   const a=points[j][k],b=points[j][k+1],c=points[j+1][k],d=points[j+1][k+1];
   // Follow the crease instead of cutting across it.
   if(Math.abs(a[2]-d[2])<Math.abs(b[2]-c[2])){triangle(a,b,d);triangle(a,d,c)}
   else{triangle(a,b,c);triangle(c,b,d)}
 }
 // Paper lips turn down over the neighbouring print. Keep the viewer-facing
 // edges warm and let the cut fibres interrupt the shadow.
 for(const side of [0,1]){
   if(side?row===2:col===2)continue;
   const line=side?points[ny]:points.map(p=>p[nx]);
   for(let n=1;n<line.length;n++){
     const [x,y,z]=line[n-1],[u,v,w]=line[n];
     const lip=1.7+1.3*Math.sin(7*n);
     m.quad('stock',[[x,y,-1.1],[u,v,-1.1],[u+1,v+lip,w-6],[x+1,y+lip,z-6]],whole,[.38,.19,.08,1],1);
     m.quad('stock',[[x-lip,y-1,z+.25],[u-lip,v-1,w+.25],[u,v,-1.05],[x,y,-1.05]],whole,[1,.84,.54,.56],1);
   }
 }
}
function relief(soils,grain){
 const m=new Mesh();
 // Allocate once for the whole static bed instead of growing a JS array.
 m.groups.set('terrain',new Float32Array(soils.length*bedCols*bedRows*60));
 m.flat(-64,-64,-26,1838,1088,[.25,.109,.045,1],1);
 soils.forEach((s,i)=>printBed(m,i,s,grain));
 return m;
}
function planks(mesh,region){
 const {x,y,w,h,z}=turf;
 const green=region==='arid'?[1.13,.86,1.33,1]:region==='aquatic'?[.67,.96,1.94,1]:[.87,.96,1.05,1];
 const grass=(a,b,c,d)=>mesh.quad('stock',[[a,b,z],[c,b,z],[c,d,z],[a,d,z]],
   [a/590,b/590,c/590,d/590],green,2);
 grass(x,y,x+w,0);grass(x,960,x+w,y+h);grass(x,0,0,960);grass(1710,0,x+w,960);
 // Let the printed surface end a few units before the tear. The exposed
 // fibres slope down to a darker paper core above the tile contact shadow.
 const top=lawnTear.map(({base,face,tip})=>({
   outer:[...base,z],lip:[...face,z],pulp:[...tip,z-2],foot:[...tip,-2]
 }));
 for(let i=0;i<top.length;i++){
   const a=top[i],b=top[(i+1)%top.length];
   mesh.quad('stock',[a.outer,b.outer,b.lip,a.lip],whole,green,2);
   const list=mesh.groups.get('stock');
   for(let j=list.length-60;j<list.length;j+=10){
     list[j+3]=list[j]/590;list[j+4]=list[j+1]/590;
   }
   const shade=.97+.055*Math.sin(i*4.73);
   const pulp=[.89,.81,.59],core=[.57,.43,.26];
   facet(mesh,a.lip,b.lip,b.pulp,pulp,shade);
   facet(mesh,a.lip,b.pulp,a.pulp,pulp,shade*.95);
   facet(mesh,a.pulp,b.pulp,b.foot,core,shade);
   facet(mesh,a.pulp,b.foot,a.foot,core,shade*.86);
 }
}
// A hinge rotates about its base. Its shadow follows the same vertices.
function hinge(x,y,z,w,h,yaw=0,angle=Math.PI/2){
 const dx=w*.5*Math.cos(yaw),dy=w*.5*Math.sin(yaw);
 const u=h*Math.cos(angle)*Math.sin(yaw),v=-h*Math.cos(angle)*Math.cos(yaw),up=h*Math.sin(angle);
 return [[x-dx+u,y-dy+v,z+up],[x+dx+u,y+dy+v,z+up],[x+dx,y+dy,z],[x-dx,y-dy,z]];
}
function cast(mesh,crop,points,z,opacity){
 const footprint=points.map(([x,y,h])=>[x+(h-z)*.52,y+(h-z)*.88,z+.35]);
 mesh.quad(crop[0],footprint,atlasUV(crop),[.1,.07,.025,opacity],4);
}
// Sink the print into its mounting plane. Cast from the actual intersection,
// never from the padded bottom of the texture.
function rooted(m,crop,x,y,w,h,yaw,angle,burial,tint=pigment,mirror=false,ground=turf.z){
 const z=ground,foot=hinge(x,y,z,w,h,yaw,angle);
 if(mirror)foot.splice(0,4,foot[1],foot[0],foot[3],foot[2]);
 const buried=foot.map(v=>v.slice());
 for(const j of [2,3])for(let k=0;k<3;k++)buried[j][k]+=(foot[j][k]-foot[3-j][k])*burial;
 const visible=crop.slice();visible[4]/=1+burial;
 cast(m,visible,foot,z,.19);
 m.flat(x-w*.48,y-w*.085,z+.55,w*.96,w*.175,[.09,.105,.025,.58]);
 m.flat(x-w*.34,y-w*.024,z+.8,w*.68,w*.05,[.065,.065,.01,.64]);
 // The backing follows the silhouette, including cutouts between leaves.
 // Only scenic prints use this path. Animated actors have independent rigs.
 const ply=Math.min(3.8,w*.016);
 const backing=buried.map(([a,b,c])=>[a+ply*Math.sin(yaw),b-ply*Math.cos(yaw),c-ply*.58]);
 m.quad(crop[0],backing,atlasUV(crop),[.39,.24,.12,1],4);
 m.quad(crop[0],buried,atlasUV(crop),tint);
}
// Each garden belongs to a different home. Measurements are in board units.
// The front wall, foundation, deck and stairs are real solids with paper caps.
const homes={
 garden: {door:-150,wall:0xe6ad56,trim:0xffedc1,paint:0x39796a,roof:0x9c4432,span:1540,front:-1300},
 arid:   {door:1830,wall:0xd98557,trim:0xffdd9d,paint:0x256d76,roof:0x9c4936,span:1080,front:-1080},
 aquatic:{door:-210,wall:0x739fa3,trim:0xfff3d7,paint:0x2b5163,roof:0x3c5f70,span:2530,front:-1370},
 weeds:  {door:1750,wall:0xa64736,trim:0xf5d5a4,paint:0x41503c,roof:0x51443e,span:1310,front:-1180}
};
function backyard(m,region){
 const {door:X,front:Y,wall,trim,paint,roof,span}=homes[region]||homes.garden;
 const clay=region==='arid',dock=region==='aquatic',barn=region==='weeds';
 const timber=clay?0xbd7251:dock?0x97643f:0xb67843;
 function panel(a,b,c,d,hex,amount=1){
   const ink=[hex>>16,hex>>8&255,hex&255].map(n=>n/255);
   facet(m,a,b,c,ink,amount);facet(m,c,d,a,ink,amount);
 }
 function box(x,y,z,w,d,h,ink,light=1){
   const a=[x,y,z+h],b=[x+w,y,z+h],c=[x+w,y+d,z+h],e=[x,y+d,z+h];
   const f=[x,y+d,z],g=[x+w,y+d,z];
   panel(a,b,c,e,ink,light*1.09);
   panel(e,c,g,f,ink,light*.9);
   // Exposed paper ply along the folded front of boards and window sills.
   if(w>48&&h>8&&d>6){
     const lip=Math.min(2.5,h*.12);
     panel([x,y+d+.24,z+h],[x+w,y+d+.24,z+h],[x+w,y+d+.24,z+h-lip],[x,y+d+.24,z+h-lip],0xf6d8a0,light*.93);
   }
   if(x<855)panel(c,b,[x+w,y,z],g,ink,light*.68);
   if(x+w>855)panel(a,e,f,[x,y,z],ink,light*.79);
 }
 const wallPart=(x,z,w,h,color,d=25,light=1)=>box(x,Y-5,z,w,d,h,color,light);
 const floor=clay?140:dock?270:212;
 const L=dock?-1560:-1100,R=2810;
 m.flat(L-300,Y-430,12.2,R-L+760,1090,[.09,.085,.03,.54]);
 box(L,Y-1770,0,R-L,1770,1370,wall);
 wallPart(L,0,R-L,floor,0x6e5848,27);
 for(let j=0;j<3;j++)for(let k=0;k<15;k++){
   const x=L+k*269-(j%2)*133;
   wallPart(x,5+j*floor/3,264,floor/3-6,clay?0xb37657:0x9f8c77,35,.91+.09*Math.sin(k*23+j));
 }
 wallPart(L-5,floor-15,R-L+10,31,trim,56);
 if(!clay){
   for(let k=0;k<(barn?41:14);k++){
     if(barn)wallPart(L+k*96,floor+17,17,1120,wall,22,1.13);
     else wallPart(L,floor+20+k*81,R-L,78,wall,23,1+.055*Math.sin(k*4));
   }
 }else for(let k=0;k<14;k++)wallPart(L+270*k,899,66,64,timber,172);
 for(const side of [L,R-66])wallPart(side,0,66,1320,trim,56);
 // Deep reveals and contrasting shutters. Use separate rails and mullions.
 for(const x of [-578,535,1200,2315]){
   if(Math.abs(x-X)<520)continue;
   const z=floor+202,w=barn?389:428,h=441;
   wallPart(x-w/2-30,z-31,w+60,h+63,paint,49);
   wallPart(x-w/2,z,w,h,trim,61);
   for(let j=0;j<2;j++)for(let k=0;k<2;k++){
     const left=x-w/2+20+k*w/2,low=z+20+j*h/2;
     wallPart(left,low,w/2-35,h/2-35,j?0x86b5c2:0x527683,68);
     const y=Y+66;
     panel([left,y,low+90],[left+80,y,low+183],[left+120,y,low+183],[left+31,y,low+90],0xb1d4d6);
   }
   for(const s of [-1,1]){
     const u=x+s*(w/2+93)-48;
     wallPart(u,z-12,96,h+22,paint,59);
     for(let j=0;j<7;j++)wallPart(u+8,z+8+j*60,80,31,paint,75,1.22);
   }
   wallPart(x-w/2-51,z-52,w+102,43,trim,114);
   // A planted window box.
   wallPart(x-w/2,z-142,w,101,timber,149);
   wallPart(x-w/2-12,z-63,w+24,26,trim,165);
   for(let j=0;j<4;j++){
     const index=(dock?3:clay?6:0)+[0,2,1,0][j],a=['cutouts',...foliage[index]];
     m.quad('cutouts',hinge(x-151+j*99,Y+107,z-62,162,183,.04,1.36),atlasUV(a));
   }
 }
 const width=barn?560:390;
 wallPart(X-width/2-47,floor,width+94,748,trim,58);
 wallPart(X-width/2-13,floor,width+26,716,0x452e22,70);
 wallPart(X-width/2,floor,width,701,paint,83);
 for(let j=0;j<2;j++){
   const a=X-width/2+29+j*width/2;
   wallPart(a,floor+53,width/2-58,235,paint,100,1.21);
   wallPart(a+14,floor+67,width/2-86,207,paint,110,.84);
   for(let k=0;k<2;k++){
     wallPart(a,floor+362+144*k,width/2-58,134,trim,94);
     wallPart(a+11,floor+373+144*k,width/2-80,112,0x658994,103);
   }
 }
 wallPart(X+width/2-59,floor+292,37,71,0x6c4325,112);
 wallPart(X+width/2-57,floor+317,36,36,0xffc752,140);
 const deck=X-span/2,depth=dock?456:clay?238:336;
 box(deck,Y+35,9,span,depth-35,floor-14,timber,.75);
 for(let k=0;k<8;k++)box(deck-14,Y+33+k*(depth-20)/8,floor-7,span+28,(depth-20)/8-4,20,clay?0xe7b77e:timber,1+.05*Math.cos(k*7));
 const stair=clay?3:dock?5:4;
 m.flat(X-width*.5-240,Y+depth-130,12.3,width+548,stair*83+352,[.14,.065,.02,.57]);
 for(let k=0;k<stair;k++){
   const z=(floor-12)*(1-k/stair),y=Y+depth+16+k*83,w=width+190+(clay?k*43:0);
   box(X-w/2,y,6,w,86,z,timber);
   box(X-w/2-11,y,z,w+22,95,16,clay?0xe9af74:0xd99b5e);
 }
 for(const sign of [-1,1]){
   const a=X+sign*(span/2-56),b=X+sign*(width/2+122);
   if(!clay){
     for(const x of [a,b]){
       box(x-34,Y+depth-72,floor,68,68,312,trim);
       box(x-46,Y+depth-84,floor+298,92,92,32,trim);
     }
     for(let x=Math.min(a,b)+92;x<Math.max(a,b)-48;x+=83)
       box(x-14,Y+depth-52,floor,28,29,248,trim);
     box(Math.min(a,b),Y+depth-72,floor+242,Math.abs(a-b),71,32,paint);
   }
   box(a-31,Y+122,floor,62,66,775,clay?timber:trim);
 }
 // Folded awning with alternating seams.
 const half=span/2+94;
 for(let k=0;k<16;k++){
   const x=X-half+k*half/8,d=half/8;
   const end=Y+depth+54,z=floor+741;
   panel([x,Y,z+185],[x+d,Y,z+185],[x+d,end,z],[x,end,z],roof,k%2?1:.89);
   box(x,end,z-41,d,15,42,k%2&&clay?trim:roof);
 }
 // The façade is built as overlapping sheets. Lines under the caps and
 // individual exposed flutes pick up the same warm rim as the pavers.
 function cap(x,y,z,w,d,h,ink){
   box(x,y,z,w,d,h,ink);
   paperEdge(m,[x,y+d+.7,z+h],[x+w,y+d+.7,z+h],Math.min(h,7),.93);
 }
 function lamp(x,z){
   wallPart(x-28,z-21,56,157,0x503322,101);
   cap(x-44,Y+86,z-6,88,73,17,0x584532);
   box(x-33,Y+89,z+11,66,62,89,0xffd576);
   for(const a of [-36,27])box(x+a,Y+144,z+6,9,11,99,0x503322);
   cap(x-48,Y+73,z+100,96,90,17,0x413d32);
   const apex=[x,Y+117,z+163];
   const edge=[[-58,69],[58,69],[58,172],[-58,172]];
   edge.forEach(([u,v],i)=>{
     const [r,t]=edge[(i+1)%4];
     facet(m,[x+u,Y+v,z+116],[x+r,Y+t,z+116],apex,[.31,.29,.21],1+.2*Math.sin(i*4));
   });
 }
 lamp(X+(X<855?1:-1)*(width/2+116),floor+370);
 const matY=Y+104,matZ=floor+14,matW=width*.83;
 cap(X-matW/2,matY,matZ,matW,109,7,0xa16a3e);
 box(X-matW/2+12,matY+11,matZ+7,matW-24,86,3,0xe4b672);
 for(let j=-3;j<=3;j++)box(X+j*31-7,matY+24,matZ+10,13,59,2,paint);
 for(let k=0;k<stair;k++){
   const z=(floor-12)*(1-k/stair),y=Y+depth+16+k*83,w=width+190+(clay?k*43:0);
   paperEdge(m,[X-w/2-11,y+95.8,z+12],[X+w/2+11,y+95.8,z+12],8);
   box(X-w/2,y+86.5,z-9,w,2,9,0x804d2f,.79);
   for(const side of [-1,1]){
     const u=X+side*(w/2-35);
     box(u-5,y+58,z+16,10,9,1,0x915535);
     box(u-4,y+58,z+17,8,4,1,0xe2b487);
   }
 }
 // A shallow valance with a cut-paper scallop at the foot of each fold.
 const eave=Y+depth+71;
 for(let j=0;j<16;j++){
   const x=X-half+j*half/8,w=half/8,z=floor+712;
   const ink=clay&&j%2?[.97,.84,.61]:[roof>>16,roof>>8&255,roof&255].map(q=>q/255);
   const lip=[[0,12],[.12,-9],[.32,-19],[.68,-19],[.88,-9],[1,12]];
   for(let n=1;n<lip.length;n++){
     const [u,h]=lip[n-1],[v,k]=lip[n],a=[x+u*w,eave,z+h],b=[x+v*w,eave,z+k],c=[x+v*w,eave,z+32],d=[x+u*w,eave,z+32];
     facet(m,a,b,c,ink,j%2?.89:1);facet(m,a,c,d,ink,j%2?.89:1);
     paperEdge(m,a,b,5);
   }
 }
 // Paired folded brackets tucked beneath the porch rail.
 for(const s of [-1,1]){
   const q=X+s*(span/2-56);
   if(!clay)cap(q-56,Y+depth-99,floor+340,112,115,21,trim);
   if(!clay){
     const end=X+s*(width/2+122),w=Math.abs(q-end);
     cap(Math.min(q,end)-21,Y+depth-81,floor+272,w+42,92,14,trim);
   }
 }


 // Hand-cut stepping stones connect the deck, bed and front gate.
 const steps=Y+depth+stair*83+30;
 const dir=X<855?1:-1, lane=dir>0?-334:2044,gate=lane+dir*273;
 function pave(x,y,index,radius=129,length=107,turn=0){
   const z=25+2*Math.cos(index*11),ink=clay?[.86,.60,.41]:dock?[.57,.61,.57]:[.78,.68,.54];
   const shape=[[-.85,-.5],[.64,-.5],[1,-.32],[.95,.27],[.72,.5],[-.81,.5],[-1,.23],[-1,-.33]];
   const center=[x,y,z+8+3*Math.sin(index*4)];
   const ring=shape.map(([u,v],j)=>{
     const dx=radius*(u+.047*Math.sin(26*index+j*5)),dy=v*length;
     return [x+dx*Math.cos(turn)-dy*Math.sin(turn),y+dx*Math.sin(turn)+dy*Math.cos(turn),z+Math.cos(j+index)];
   });
   m.flat(x-radius*1.31+9,y-length*.86+8,12.65,radius*2.62,length*1.72,[.21,.115,.05,.48]);
   for(let j=0;j<8;j++){
     const a=ring[j],b=ring[(j+1)%8],A=[a[0],a[1],10],B=[b[0],b[1],10];
     facet(m,a,b,center,ink,.97+.05*Math.sin(index*3+j));
     facet(m,a,b,A,ink,.59);facet(m,b,B,A,ink,.59);
     paperEdge(m,a,b,6.4,.94);
     if(j===4||j===1)foldLine(m,a,b,center,[1,.89,.68,.85],.062);
   }
 }
 const count=Math.round((1380-steps)/127);
 for(let j=0;j<count;j++){
   const y=steps+57+j*(1380-steps)/count;
   const t=limit((y-790)/561),a=limit((y-steps)/515);
   const x=X+(lane-X)*a*a*(3-2*a)+dir*273*t*t*(3-2*t)+11*Math.sin(j*4);
   pave(x,y,j,128+8*Math.sin(j*2),106,dir*(.048*Math.sin(j*7)-.04+.18*t));
 }
 for(let j=0;j<5;j++)pave(gate,1441+126*j,j+9);
 // One short spur is the gardener's standing place alongside the bed.
 for(let j=0;j<3;j++)pave(lane+dir*204,390+j*119,21+j,60,104);
 // Return the side rails across the front, leaving a working gateway.
 const front=1385;
 for(const [a,b] of [[L,gate-218],[gate+218,R]]){
   box(a,front,71,b-a,35,34,timber);
   const count=Math.round((b-a)/109);
   for(let j=0;j<count;j++)rooted(m,['pickets',...pickets[j%4]],a+(b-a)*(j+.5)/count,front+28,92,198,0,1.57,.14);
 }
 for(const x of [gate-214,gate+214]){
   box(x-38,front-25,8,76,80,274,trim);
   box(x-51,front-38,267,102,106,27,paint);
   box(x-41,front-28,294,82,86,15,trim);
 }
 // A single hinged leaf. The two rails and diagonal stay share its transform.
 const gateAt=(u,v,z)=>[gate-dir*(212+.29*u)+.957*v,front-.957*u-dir*.29*v,z];
 const slat=(u,v,z,w,d,h,ink)=>{
   const a=gateAt(u,v,z+h),b=gateAt(u+w,v,z+h),c=gateAt(u+w,v+d,z+h),e=gateAt(u,v+d,z+h);
   panel(a,b,c,e,ink);panel(e,c,gateAt(u+w,v+d,z),gateAt(u,v+d,z),ink,.83);
   panel(b,c,gateAt(u+w,v+d,z),gateAt(u+w,v,z),ink,.72);
 };
 for(let j=0;j<5;j++)slat(4+j*76,0,24,63,21,166+23*Math.sin(j*.7854),trim);
 for(const z of [43,143])slat(0,21,z,378,14,21,paint);
 panel(gateAt(4,37,51),gateAt(4,37,77),gateAt(376,37,161),gateAt(376,37,135),paint);
 // Cap the porch foundation with alternating planks, recessed seams and trim.
 for(const sign of [-1,1]){
   const len=(span-width-215)*.5;
   const u=sign===1?X+width*.5+107:deck;
   if(len>0){
     const size=Math.ceil(len/83);
     for(let k=0;k<size;k++)box(u+k*len/size,Y+depth,12,len/size-4,6,floor-24,timber,k%2?.87:.8);
     cap(u,Y+depth+2,floor-39,len,13,19,paint);
   }
 }
 // A double layer of quiet greenery outside the property frames the paper pickets.
 const gardenPrint=(n,x,y,w,yaw=0,mirror=false,light=1,base=turf.z)=>{
   const cut=[[16,188,608,357],[641,13,601,589],[5,678,615,518],[623,644,626,567]][n];
   rooted(m,['courtyard',...cut],x,y,w,w*cut[3]/cut[2]*.956,yaw,1.38,.047,[light,light,light,1],mirror,base);
 };
 for(const side of [-1,1]){
   const edge=side<0?L:R;
   for(let k=0;k<9;k++){
     const y=Y+445*k;
     gardenPrint(0,edge+side*(463+45*Math.sin(k)),y,632+70*Math.cos(k*5),side*1.04,k%2,.78);
     gardenPrint(0,edge+side*(307+41*Math.cos(k)),y+190,496+53*Math.sin(k*7),side*1.16,k%2,.84);
   }
 }
 // A work station, a seat and flowering borders flank the lawn.
 const work=dir===1?1760:65,seat=dir===1?2380:-764;
 // Plank pads tie the furniture feet to a common plane. End grain faces out.
 const pad=(cx,cy,w,d)=>{
   m.flat(cx-w*.59,cy-d*.79,12.66,w*1.24,d*1.84,[.12,.07,.03,.54]);
   for(let j=0;j<6;j++)cap(cx-w/2,cy-d*.5+j*d/6,11,w,d/6-2,18,clay?0xc0855b:dock?0x956441:0xb28355);
 };
 const seatY=-526;
 pad(work,Y+383,614,298);
 gardenPrint(1,work,Y+350,536,0,dir<0,1,29);
 pad(seat,seatY+29,493,248);
 gardenPrint(2,seat,seatY,414,0,dir<0,1,29);
 for(const [cx,cy,w] of [[work,Y+350,536],[seat,seatY,414]]){
   for(const side of [-1,1])m.flat(cx+side*w*.425-w*.13,cy-17,30,w*.26,48,[.14,.068,.035,.82]);
 }
 function ornament(n,x,y,w,mirror=false){
   const c=[[128,2,367,610],[602,24,640,546],[42,616,529,634],[643,630,566,620]][n];
   rooted(m,['ornaments',...c],x,y,w,w*c[3]/c[2]*.958,0,1.31,.044,pigment,mirror);
 }
 if(dock){
   ornament(3,2504,568,273,true);
   ornament(3,-683,211,221);
 }else if(clay){
   ornament(2,-549,540,284);
   ornament(2,2442,30,213,true);
 }else if(barn){
   // Two strawberry boxes against the barn fence.
   for(let j=0;j<2;j++){
     const x=-732+416*j,y=825;
     m.flat(x-224,y-143,12.38,498,304,[.14,.07,.025,.59]);
     box(x-194,y-87,7,388,170,86,timber);
     cap(x-203,y-98,88,406,192,19,0xe6ba7f);
     box(x-184,y-80,104,368,156,7,0x603020);
     for(const u of [-171,150])box(x+u,y+82,14,21,8,73,paint);
     for(let k=0;k<4;k++){
       const cut=['cutouts',...foliage[k===j+1?2:0]];
       rooted(m,cut,x-132+88*k,y+19*(k%2),130,94,0,1.21,.22,pigment,k%2,111);
     }
   }
   ornament(1,-521,397,522,true);
   ornament(0,2400,96,169,true);
 }else{
   // Low lattice with climbing hydrangeas behind the birdhouse.
   const start=1970;
   for(let j=0;j<=6;j++)box(start+75*j,67,11,17,21,228,trim);
   for(let k=0;k<3;k++)cap(start-16,84,55+k*79,495,19,19,trim);
   for(const [u,w] of [[46,214],[223,176],[387,217]])gardenPrint(3,start+u,136,w,.04,u===223);
   ornament(0,2204,385,213,true);
   gardenPrint(3,2305,431,165);
 }

 for(const x of [L+258,R-262]){
   gardenPrint(0,x,Y+219,603,0,x<0);
   if(clay)ornament(2,x,Y+390,236,x<0);else gardenPrint(3,x,Y+374,313,0,x<0);
 }
 for(const side of [-1,1]){
   const edge=side<0?L:R;
   for(const [j,y] of [123,612,1120].entries()){
     gardenPrint(0,edge-side*151,y,419+19*j,side*1.09,j%2);
     if(!clay&&!dock&&j!==(side===dir?1:0))gardenPrint(3,edge-side*235,y+47,259+j*19,.3*side,j%2);
   }
 }

 // Die-cut garden tools and pots sit on the landing or just off the path.
 const tools=[null,[672,24,545,590],[8,790,618,390],[722,636,440,603]];
 function prop(n,x,y,w,flip=false,z=turf.z){
   const crop=['yardbits',...tools[n]];
   rooted(m,crop,x,y,w,w*crop[4]/crop[3]/1.045,0,1.34,.045,pigment,flip,z);
 }

 prop(clay?3:1,X-dir*(span/2-152),Y+depth-95,186,false,floor+13);
 prop(clay?3:1,X+dir*(span/2+107),Y+depth+56,245,clay);
 const canX=X+dir*(width/2+(clay?285:210)),canY=steps+99;
 rooted(m,['tokens',...tokens.tool_water],canX,canY,231,183,0,1.34,.026,pigment,dir<0);
 // Rest the trowel on its blade with the handle tilted up from the lawn.
 const spade=['tokens',...tokens.tool_trowel];
 const blade=hinge(canX+dir*86,canY+106,turf.z+3,129,154,-.24*dir,.29);
 cast(m,spade,blade,turf.z,.34);
 m.quad('tokens',blade.map(([a,b,c])=>[a,b,c-2]),atlasUV(spade),[.31,.18,.09,1],4);
 m.quad('tokens',blade,atlasUV(spade),pigment);
 prop(2,dir>0?1160:477,-399,barn||clay?486:524,dir<0);
 // Side runs leave an uninterrupted route between the door and the garden.
 for(const side of [-1,1]){
   const edge=side<0?L:R;
   box(edge-24,Y,76,48,front-Y,31,timber);
   for(const height of [65,145])box(side<0?edge-1530:edge,Y-34,height,1530,25,26,timber);
   for(let j=0;Y+j*109<front;j++){
     const y=Y+j*109;
     rooted(m,['pickets',...pickets[j%4]],edge,y,93,201,side*1.42,1.57,.14);
   }
   for(let j=0;j<14;j++)rooted(m,['pickets',...pickets[j%4]],edge+side*(j+1)*109,Y,92,220,0,1.57,.14);
 }
}
// Nested sheets make the shore, shallow shelf and pool. The gravel beds
// share the same cutting pattern, mirrored across the garden walk.
function borderBeds(m,region){
 const wet=region==='aquatic',dry=region==='arid';
 const cx=wet?2225:-575,cy=480;
 if(!wet&&!dry)return;
 const radii=wet?[390,552]:[384,637];
 const point=(angle,size,z)=>{
   const scallop=1+.088*Math.cos(angle*3)+.054*Math.sin(angle*6)+.027*Math.cos(angle*11);
   const dx=Math.cos(angle)*radii[0]*scallop+61*Math.sin(angle*2);
   const dy=Math.sin(angle)*radii[1]*scallop;
   return [cx+size*dx,cy+size*dy,z];
 };
 const palette=wet?[[.22,.31,.18],[.65,.58,.40],[.33,.72,.68],[.13,.57,.58],[.085,.39,.47]]:
 [[.39,.33,.14],[.75,.48,.26],[.96,.79,.48],[.9,.69,.40],[.86,.62,.36]];
 const sizes=[1,.975,.91,.82,.70];
 for(let k=0;k<5;k++){
   const z=13+k*1.3;
   for(let j=0;j<42;j++){
     const a=point(j*Math.PI/21,sizes[k],z),b=point((j+1)*Math.PI/21,sizes[k],z);
     facet(m,a,b,[cx,cy,z],palette[k],1+.035*Math.cos(j*1.24+k));
     if(k===2&&j%5<3)foldLine(m,a,b,[cx,cy,z],[.93,.97,.78,.78],.023);
   }
 }
 for(let j=0;j<25;j++){
   if(wet?j===4||j===17||j===12:j%5>2)continue;
   const [x,y]=point(j*Math.PI*2/25,.966,0);
   const size=45+17*Math.sin(8*j);
   crag(m,x,y,size*1.38,size,23+.42*size,j+11,14,dry?1.25:.96);
 }
 if(!wet){
   for(const [u,v,w] of [[-140,117,72],[104,-169,64],[78,-99,37],[-87,193,38],[66,332,54]])
     crag(m,cx+u,cy+v,w,w*.84,w*.87,Math.abs(u),18,1.23);
   return;
 }
 // Lily pads have a notch cut out and a raised midrib.
 for(const [x,y,r,a] of [[2035,199,62,1],[1971,245,42,3],[2382,794,71,-.5],[2285,835,48,2],[2357,708,52,.6]]){
   for(let j=0;j<11;j++){
     const edge=t=>[x+Math.cos(t)*r,y+Math.sin(t)*r*.84,21+2*Math.cos(2*t)];
     const u=edge(j*Math.PI/6+a),v=edge((j+1)*Math.PI/6+a);
     facet(m,u,v,[x,y,26],[.53,.72,.25],j<5?1:.77);
     if(j%4===1)foldLine(m,[x,y,26],v,u,[.95,.98,.62,.68],.1);
   }
 }
}
function pondLife(m,time){
 // Two origami koi move on separate short arcs, below the lily pads.
 for(let j=0;j<2;j++){
   const q=time*.00034+j*3.14,angle=Math.atan2(167*Math.cos(q),-189*Math.sin(q));
   const x=2213+189*Math.cos(q),y=470+167*Math.sin(q);
   const fin=12*Math.sin(time*.0045+2*j);
   const p=(u,v,h=0)=>[x+u*Math.cos(angle)-v*Math.sin(angle),y+v*Math.cos(angle)+u*Math.sin(angle),19+h];
   const mid=p(0,0,3),head=p(59,0),tail=p(-44,0),ink=j?[.97,.69,.22]:[.94,.37,.17];
   for(const side of [-1,1]){
     const a=p(20,side*20),b=p(-22,side*12);
     facet(m,head,a,mid,[1,.93,.73]);facet(m,a,b,mid,ink,side>0?.91:1.06);
     facet(m,b,tail,mid,[.97,.91,.72]);facet(m,tail,p(-73,fin+side*17),p(-62,fin),ink);
     facet(m,a,p(-7,side*32),mid,[.95,.63,.34]);
   }
   for(let k=0;k<2;k++){
     const u=-75-26*k;
     m.quad('stock',[p(u,-29,4),p(u-5,0,4),p(u,29,4),p(u-9,0,4)],whole,[.83,1,1,.47],1);
   }
 }
}


function scenery(region){
 const m=new Mesh();
 planks(m,region);
 yardProps(m,region);
 return m;
}
function yardProps(m,region){
 borderBeds(m,region);
 backyard(m,region);
 const {props,group}=sprouts(region);
 props.forEach(([x,y,w,n],j)=>{
   if(region==='garden'&&x>1800&&x<2340&&y<260)return;
   if(region==='weeds'&&x<0&&y>263&&y<900)return;
   if(region==='aquatic'&&x>1780&&y>105&&y<925&&x<2380)return;
   const crop=n===-1?['springs',1030,638,471,308]:['cutouts',...foliage[group+n]];
   const distant=y<-255;
   const buried=n===-1?.12:n===1&&group===3?.17:.29;
   rooted(m,crop,x,y,w,w*crop[4]/crop[3]/(1+buried),.24*Math.sin(j*23),1.12+.15*Math.sin(j*4.2),buried,
     distant?[.89,.93,.82,1]:pigment,j%3===0);
 });
}

// Back to front. PNG name, parent, atlas rectangle and hinge in source pixels.
const artLayers={
 redwood_tower:[
  ["body",null,78,892,551,353,331,1080],
  ["rear-boughs","body",50,6,565,939,340,762],
  ["trunk","body",166,77,332,877,342,922],
  ["left-bough-0","rear-boughs",33,591,277,260,308,638],
  ["right-bough-0","rear-boughs",428,677,206,200,338,680],
  ["left-bough-1","rear-boughs",77,438,251,251,328,488],
  ["right-bough-1","rear-boughs",383,516,234,198,358,530],
  ["left-bough-2","rear-boughs",67,278,279,264,348,322],
  ["right-bough-2","rear-boughs",370,342,242,216,378,364],
  ["left-bough-3","rear-boughs",118,134,226,260,342,178],
  ["right-bough-3","rear-boughs",362,194,207,224,372,220],
  ["left-bough-4","rear-boughs",191,15,151,198,342,44],
  ["right-bough-4","rear-boughs",358,58,125,143,372,86],
  ["eye-left","body",253,987,74,62,290,1018],
  ["eye-right","body",385,984,74,60,422,1014],
  ["mouth","body",330,1035,52,22,356,1046]
 ],
 sunflower_tower:[
  ["body",null,732,922,409,316,919,1092],
  ["stem","body",697,333,412,623,936,962],
  ["leaf-0","stem",681,368,225,174,904,464],
  ["leaf-1","stem",697,538,211,161,906,618],
  ["leaf-2","stem",710,698,214,197,922,776],
  ["leaf-3","stem",930,404,219,148,932,490],
  ["leaf-4","stem",936,571,195,160,938,662],
  ["leaf-5","stem",956,739,197,191,958,816],
  ["petals","stem",697,12,459,383,930,282],
  ["disc","petals",839,119,187,167,934,256],
  ["eye-left","body",858,996,68,60,892,1026],
  ["eye-right","body",958,996,66,60,991,1026],
  ["mouth","body",920,1042,44,22,942,1053]
 ],
 dandelion:[
  ["body",null,116,248,316,254,274,397],
  ["stem-main","body",179,91,202,209,296,292],
  ["stem-side","stem-main",294,119,116,173,298,292],
  ["leaf-upper-left","stem-main",76,132,217,156,286,278],
  ["leaf-upper-right","stem-main",304,178,171,96,306,282],
  ["leaf-left","stem-main",82,208,214,89,292,292],
  ["leaf-right","stem-main",298,228,150,103,304,292],
  ["head-main","stem-main",147,11,185,151,244,122],
  ["head-side","stem-side",299,93,130,106,356,178],
  ["eye-left","body",199,310,64,54,231,337],
  ["eye-right","body",283,331,60,50,313,356],
  ["mouth","body",249,357,38,24,268,369]
 ],
 dandelion_seed:[
  ["body",null,603,248,315,255,764,397],
  ["stem-main","body",669,127,199,173,784,292],
  ["stem-side","stem-main",782,171,73,121,786,292],
  ["leaf-upper-left","stem-main",564,133,217,155,774,278],
  ["leaf-upper-right","stem-main",792,179,172,95,794,282],
  ["leaf-left","stem-main",572,208,212,90,780,292],
  ["leaf-right","stem-main",786,228,148,100,792,292],
  ["head-main","stem-main",638,11,163,147,726,140],
  ["head-side","stem-side",779,85,121,114,838,180],
  ["eye-left","body",683,309,66,54,716,336],
  ["eye-right","body",772,330,60,50,802,355],
  ["mouth","body",736,356,38,24,755,368]
 ],
 sunflower:[
  ["body",null,1105,270,320,239,1265.5,407],
  ["stem","body",1212,185,121,117,1268,294],
  ["leaf-left","stem",1074,171,184,136,1252,286],
  ["leaf-right","stem",1286,177,171,147,1290,290],
  ["petals","stem",1139,4,271,246,1272,200],
  ["disc","petals",1213,65,123,103,1274,156],
  ["eye-left","body",1193,319,64,58,1225,348],
  ["eye-right","body",1281,340,64,54,1313,367],
  ["mouth","body",1246,368,38,22,1265,379]
 ],
 moss:[
  ["body",null,54,746,418,229,264,877],
  ["cushion","body",71,658,378,167,266,766],
  ["crest","cushion",173,620,205,84,270,682],
  ["spore-0","cushion",104,718,25,36,122,746],
  ["spore-1","cushion",124,696,27,36,144,726],
  ["spore-2","cushion",133,648,38,62,164,700],
  ["spore-3","cushion",162,661,20,40,174,694],
  ["spore-4","cushion",169,589,45,91,206,668],
  ["spore-5","cushion",201,562,32,107,220,654],
  ["spore-6","cushion",217,602,20,57,230,650],
  ["spore-7","cushion",236,581,34,67,242,638],
  ["spore-8","cushion",335,637,24,60,348,688],
  ["spore-9","cushion",352,614,33,97,360,698],
  ["spore-10","cushion",385,679,22,47,392,718],
  ["spore-11","cushion",396,665,36,71,402,726],
  ["spore-12","cushion",422,720,24,44,434,754],
  ["eye-left","body",181,786,72,62,217,817],
  ["eye-right","body",293,797,68,60,327,827],
  ["mouth","body",252,836,44,22,274,847]
 ],
 barrel_cactus:[
  ["body",null,576,752,362,252,757,888],
  ["barrel","body",593,588,323,213,744,792],
  ["flower","barrel",649,525,170,117,730,624],
  ["bud","barrel",806,576,89,76,856,640],
  ["eye-left","body",677,797,68,60,711,827],
  ["eye-right","body",776,813,64,52,808,839],
  ["mouth","body",737,846,40,22,757,857]
 ],
 columbine:[
  ["body",null,130,336,368,281,320,514],
  ["stem","body",254,208,152,208,326,358],
  ["bud-stem","stem",151,175,78,65,246,282],
  ["leaf-left","stem",161,185,157,219,316,330],
  ["leaf-right","stem",338,249,181,173,342,348],
  ["bud","bud-stem",113,177,75,121,166,192],
  ["petals","stem",205,7,323,343,346,222],
  ["center","petals",347,32,118,156,364,168],
  ["eye-left","body",229,446,56,52,257,472],
  ["eye-right","body",324,406,64,58,356,435],
  ["mouth","body",289,477,36,24,307,489]
 ],
 coneflower:[
  ["body",null,722,333,417,277,938,511],
  ["stem","body",843,193,169,208,910,378],
  ["leaf-left-top","stem",704,224,206,137,908,350],
  ["leaf-left","stem",709,327,192,137,900,370],
  ["leaf-right-top","stem",940,252,234,96,940,352],
  ["leaf-right","stem",932,322,193,114,938,378],
  ["petals","stem",761,97,385,178,946,128],
  ["cone","petals",866,27,178,115,950,132],
  ["eye-left","body",860,436,60,54,890,463],
  ["eye-right","body",957,418,58,54,986,445],
  ["mouth","body",925,473,40,22,945,484]
 ],
 clover:[
  ["body",null,52,946,529,286,312.5,1093],
  ["leaf-mass","body",139,705,445,325,318,960],
  ["stem","leaf-mass",260,777,58,131,296,900],
  ["left-spray","leaf-mass",49,799,215,219,234,964],
  ["right-spray","leaf-mass",366,844,211,214,366,956],
  ["bloom","leaf-mass",344,652,168,127,418,770],
  ["sprig","stem",186,669,146,131,290,798],
  ["eye-left","body",222,1008,76,66,260,1041],
  ["eye-right","body",356,1013,78,62,395,1044],
  ["mouth","body",304,1059,50,22,329,1070]
 ],
 purslane:[
  ["body",null,744,895,407,342,940.5,1055],
  ["stems","body",715,706,420,364,944,936],
  ["leaf-top","stems",816,688,114,136,922,848],
  ["left-spray","stems",656,693,260,342,876,918],
  ["right-spray","stems",974,702,246,301,982,918],
  ["flower-left","left-spray",722,777,85,92,782,852],
  ["flower-top","stems",896,653,125,107,954,754],
  ["flower-right","right-spray",1092,733,60,56,1122,768],
  ["flower-low","right-spray",1088,844,64,70,1108,912],
  ["leaf-front","stems",842,851,93,67,896,916],
  ["eye-left","body",839,976,70,66,874,1009],
  ["eye-right","body",951,965,62,50,982,990],
  ["mouth","body",917,1016,42,22,938,1027]
 ],
 oak:[
  ["body",null,129,282,368,303,314.5,470],
  ["stem","body",192,213,254,113,316,312],
  ["leaf-left","stem",108,129,204,155,310,264],
  ["leaf-right","stem",342,229,196,126,338,308],
  ["leaf-top","stem",295,62,186,189,328,258],
  ["eye-left","body",234,397,62,50,265,422],
  ["eye-right","body",329,385,62,54,360,412],
  ["mouth","body",297,432,44,22,319,443]
 ],
 oak_mature:[
  ["body",null,676,142,498,466,925.5,494],
  ["rear-canopy","body",654,34,523,280,924,322],
  ["trunk","body",729,112,371,300,932,398],
  ["left-leaves","rear-canopy",623,212,227,192,840,298],
  ["right-leaves","rear-canopy",979,193,243,202,1002,310],
  ["crown","rear-canopy",838,6,250,189,922,212],
  ["fan-left","rear-canopy",738,108,145,136,842,220],
  ["fan-right","rear-canopy",940,150,106,109,956,244],
  ["acorn-1","rear-canopy",834,138,38,46,841.3006893177754,142],
  ["acorn-2","rear-canopy",859,156,42,52,875.4404495292962,162],
  ["acorn-3","rear-canopy",1047,170,40,47,1058.3792967892539,174],
  ["acorn-4","rear-canopy",1110,266,40,49,1121.7172801669378,270],
  ["acorn-5","rear-canopy",692,268,40,47,719.7635449376581,272],
  ["acorn-6","rear-canopy",782,220,40,44,809.2355835108297,224],
  ["acorn-7","rear-canopy",811,232,38,46,830.3942441457784,238],
  ["eye-left","body",845,408,66,58,878,437],
  ["eye-right","body",957,410,64,54,989,437],
  ["mouth","body",910,451,48,22,934,462]
 ],
 redwood:[
  ["body",null,107,938,389,295,298.5,1110],
  ["stem","body",242,746,140,236,302,972],
  ["left-0","stem",82,832,216,144,300,910],
  ["right-0","stem",302,867,220,126,314,944],
  ["left-1","stem",161,731,151,85,298,780],
  ["right-1","stem",307,753,186,104,306,822],
  ["crown","stem",265,658,76,122,304,760],
  ["eye-left","body",237,1035,64,52,269,1061],
  ["eye-right","body",338,1026,60,48,368,1050],
  ["mouth","body",305,1072,44,22,327,1083]
 ],
 redwood_mature:[
  ["body",null,668,995,508,254,915.5,1148],
  ["stem","body",700,612,458,470,924,972],
  ["left-0","stem",620,870,278,154,924,924],
  ["right-0","stem",980,870,230,148,924,924],
  ["left-1","stem",657,782,253,130,924,820],
  ["right-1","stem",928,766,214,137,924,820],
  ["left-2","stem",734,680,208,104,924,716],
  ["right-2","stem",922,679,190,127,924,716],
  ["eye-left","body",834,1067,66,54,867,1094],
  ["eye-right","body",943,1067,64,52,975,1093],
  ["mouth","body",900,1106,44,22,922,1117]
 ],
 cactus:[
  ["body",null,110,306,408,274,317,466],
  ["pads","body",171,80,236,264,300,324],
  ["pad-left","pads",87,154,163,172,222,312],
  ["pad-right","pads",344,196,186,163,344,334],
  ["bud-left","pad-left",102,116,57,82,142,182],
  ["bud-rear","pads",164,65,83,103,200,154],
  ["bloom","pads",228,6,193,140,320,126],
  ["bud","pad-right",426,129,120,106,482,222],
  ["eye-left","body",234,389,60,54,264,416],
  ["eye-right","body",337,387,60,54,367,414],
  ["mouth","body",292,429,50,22,317,440]
 ],
 water_lily:[
  ["body",null,719,316,443,265,935.5,464],
  ["stems","body",827,216,240,175,952,340],
  ["pad-left","stems",681,183,209,171,886,292],
  ["pad-right","stems",998,226,198,152,1016,314],
  ["outer-petals","stems",743,43,416,225,944,236],
  ["inner-petals","outer-petals",775,17,329,209,940,222],
  ["center","inner-petals",904,83,108,87,950,148],
  ["lip","outer-petals",856,112,194,128,946,234],
  ["eye-left","body",850,383,60,54,880,410],
  ["eye-right","body",956,385,56,54,984,412],
  ["mouth","body",909,424,52,22,935,435]
 ],
 saguaro:[
  ["body",null,86,956,470,285,318.5,1115],
  ["column","body",216,692,218,318,318,978],
  ["tip","column",244,655,151,81,322,766],
  ["eye-left","body",246,1036,62,56,277,1064],
  ["eye-right","body",360,1031,60,52,390,1057],
  ["mouth","body",309,1077,52,22,335,1088]
 ],
 saguaro_mature:[
  ["body",null,695,974,511,270,941,1134],
  ["column","body",820,664,240,356,940,1006],
  ["arm-left","column",697,733,167,192,862,880],
  ["arm-right","column",996,786,166,187,1010,934],
  ["buds-left","arm-left",688,678,141,113,758,770],
  ["buds-top","column",813,606,215,108,936,694],
  ["buds-right","arm-right",1029,749,139,85,1092,816],
  ["flower-left","buds-left",703,707,85,68,742,764],
  ["flower-top","buds-top",905,628,102,68,958,686],
  ["flower-right","buds-right",1074,764,83,67,1122,822],
  ["eye-left","body",882,1053,60,50,912,1078],
  ["eye-right","body",991,1061,58,50,1020,1086],
  ["mouth","body",940,1094,50,22,965,1105]
 ],
 oyster_mushroom:[
  ["body",null,106,278,438,332,324,440],
  ["stalks","body",115,150,358,201,306,318],
  ["stem-tall","stalks",229,46,304,162,354,224],
  ["high-cap","stem-tall",229,5,306,134,360,92],
  ["right-stem","stalks",360,193,189,131,390,320],
  ["right-cap","right-stem",362,171,187,96,450,232],
  ["middle-cap","stalks",113,108,283,110,288,188],
  ["low-cap","stalks",133,218,175,91,216,310],
  ["front-cap","stalks",115,272,125,55,210,320],
  ["eye-left","body",245,368,68,56,279,396],
  ["eye-right","body",355,344,70,56,390,372],
  ["mouth","body",321,400,40,24,341,412]
 ],
 chanterelle:[
  ["body",null,691,278,448,323,922,432],
  ["stalks","body",788,90,360,243,922,302],
  ["stem-left","stalks",724,170,182,136,848,298],
  ["stem-right","stalks",947,242,168,124,980,342],
  ["high-cap","stalks",797,21,354,159,934,130],
  ["left-cap","stem-left",718,147,175,96,806,204],
  ["right-cap","stem-right",932,218,194,81,1022,278],
  ["eye-left","body",804,360,66,58,837,389],
  ["eye-right","body",891,332,64,56,923,360],
  ["mouth","body",880,390,36,24,898,402]
 ],
 cattail:[
  ["body",null,90,928,448,312,309,1087],
  ["blades","body",173,663,261,326,322,946],
  ["blade--1-0","blades",102,739,204,210,274,946],
  ["blade--1-1","blades",109,845,197,111,274,946],
  ["blade-1-0","blades",338,723,194,226,370,946],
  ["blade-1-1","blades",338,835,194,121,370,946],
  ["eye-left","body",228,1001,66,64,261,1033],
  ["eye-right","body",333,986,68,62,367,1017],
  ["mouth","body",299,1045,42,22,320,1056]
 ],
 cattail_mature:[
  ["body",null,712,922,442,315,929,1077],
  ["blades","body",784,668,280,320,934,948],
  ["blade-left-high","blades",696,733,196,190,886,914],
  ["blade-left-low","blades",688,833,190,139,870,956],
  ["blade-right-high","blades",945,759,223,158,952,928],
  ["blade-right-low","blades",954,846,202,141,962,948],
  ["reed-0","blades",852,815,34,53,882,866],
  ["spike-0","reed-0",814,661,63,130,824.0419088402876,792],
  ["reed-1","blades",894,748,45,132,906,878],
  ["spike-1","reed-1",897,623,69,148,946.9865942732704,754],
  ["reed-2","blades",936,846,49,66,948,910],
  ["spike-2","reed-2",954,713,75,131,1016.5110233311774,826],
  ["eye-left","body",845,1001,66,62,878,1032],
  ["eye-right","body",938,979,64,54,970,1006],
  ["mouth","body",922,1036,38,24,941,1048]
 ]
};
const layerTextures=Object.entries(artLayers).flatMap(([name,list])=>list.map(([id])=>'layers/'+name+'/'+id));
const rigKeys=new Map(Object.entries(pieces).map(([k,v])=>[v,k]));
const limit=v=>Math.max(0,Math.min(1,v));
// A shared die line drives mouse, touch and drag targeting, including notches.
// The same die used for the bed and its input polygon also cuts the live
// care highlights. Cache the perimeter so a hover never tessellates a tile.
const careLines=Array.from({length:9},(_,i)=>{
 const line=[],x=i%3*570,y=Math.floor(i/3)*320;
 const add=(u,v)=>line.push(deckle(x+570*u/bedCols,y+320*v/bedRows));
 for(let u=0;u<bedCols;u++)add(u,0);
 for(let v=0;v<bedRows;v++)add(bedCols,v);
 for(let u=bedCols;u>0;u--)add(u,bedRows);
 for(let v=bedRows;v>0;v--)add(0,v);
 return line;
});
const gardenCuts=careLines.map((line,i)=>{
 const x=i%3*570,y=Math.floor(i/3)*320;
 const path=line.map(([u,v])=>(u-x+42).toFixed(2)+'px '+(v-y+42).toFixed(2)+'px');
 return 'polygon('+path.join(',')+')';
});
// Tempo, root sway, secondary swing, phase lag and idle pulse for each print.
// All angular values are in radians. A long bough settles later than its trunk.
const cadence={
 columbine:[6.3,.044,1.06,.57,1.1],coneflower:[5.8,.041,1.1,.49,1.12],
 sunflower:[5.2,.041,.91,.47,.82],sunflower_tower:[4.7,.039,.98,.65,.86],
 dandelion:[7.4,.049,1.15,.68,1.22],dandelion_seed:[4.8,.034,.91,.59,1.29],
 moss:[6.2,.027,1.41,.81,.49],clover:[7.2,.041,1.04,.53,.9],
 purslane:[6.1,.039,1.16,.72,.88],water_lily:[4.8,.036,.93,.57,.86],
 redwood:[5.3,.029,.86,.39,.73],redwood_mature:[4.4,.025,.75,.41,.64],
 redwood_tower:[3.8,.023,.76,.33,.72],oak:[5.8,.04,.83,.56,.96],
 oak_mature:[4.3,.024,.74,.43,.67],cactus:[6.6,.041,.81,.54,.37],
 saguaro:[5.6,.042,.78,.74,.32],saguaro_mature:[5.2,.036,.93,.77,.4],
 barrel_cactus:[6.9,.049,1.12,.68,.4],oyster_mushroom:[6.5,.04,1.01,.81,.71],
 chanterelle:[6.8,.042,1.21,.84,.7],cattail:[5.9,.039,.92,.49,1.07],
 cattail_mature:[4.7,.034,.89,.65,1.16]
};
// Rotate each physical cut around its attachment in the parent's coordinate
// system. Only the expression pieces have interior vertices.
function puppet(m,frame,p,i,time,events,x,y,w,h,yaw,angle,still,rootScale=1,headScale=1){
 const [,l,top,width,,cut]=frame;
 const name=rigKeys.get(frame)||(p.k===9?'sunflower_tower':p.d.key);
 const since=k=>time-(events.get(i+':'+k)??-1e5);
 const speed=events.get(i+':speed')||1,wake=since('glow')*speed;
 const smile=p.awake&&!p.neglect?limit((wake-320)/210):0;
 const [tempo,sway,accent,lag,wind]=cadence[name];
 const beat=time*tempo*.001+i*1.82;
 const cactus=name==='saguaro_mature',reed=name.startsWith('cattail');
 const tick=Math.sin(beat),skip=Math.pow(Math.max(0,Math.sin(beat*2)),3);
 const breeze=still?0:wind*(.65*Math.sin(.0017*time+i*.95)+.35*Math.sin(.0029*time+i*.41));
 const flutter=still||p.neglect||smile?0:Math.max(0,1-Math.abs(((time+i*1517)%4760)-103)/103);
 const nod=still?0:Math.sin(Math.PI*limit(since('gain')*speed/530));
 const cheer=still?0:Math.sin(Math.PI*limit((wake-294)/540))*smile;
 const dance=still?0:smile*(.78+.48*Math.sin(Math.PI*limit((wake-290)/980)));
 const lift=Math.min(since('plant'),since('drift'),since('mature')*speed);
 const open=Math.min(lift,since('bloom')*speed,since('stretch')*speed);
 const fan=still?1:limit((open-110)/(cactus?740:475));
 const rise=still?1:limit(lift/(cactus?720:510));
 const pitch=angle*(1-(1-rise)**3)+.16*Math.sin(Math.PI*rise)+.035*nod+.045*cheer;
 const lean=still?0:.026*smile*Math.sin(beat*2-.8);
 const bounce=name==='moss'?.036*skip:name==='water_lily'?.023*Math.sin(beat*.5):name.includes('mushroom')||name==='chanterelle'?.045*Math.sin(beat*2):0;
 const settledPitch=pitch+lean+bounce*dance;
 const co=Math.cos(yaw),si=Math.sin(yaw),sx=w/width,sy=h/(cut-top);
 const health=1-(p.neglect||0)*.14;
 const transforms=new Map();
 const sinP=Math.sin(settledPitch),cosP=Math.cos(settledPitch);
 const project=(X,Y,Z,depth)=>{
   const dx=(X-l-width/2)*sx,up=(cut-Y)*sy;
   const D=up*cosP-Z*sinP-depth;
   return [x+dx*co+D*si,y+dx*si-D*co,-1+up*sinP+Z*cosP+depth*.32];
 };
 artLayers[name].forEach(([id,parent,a,b,W,H,ax,ay],index)=>{
   const sheet='layers/'+name+'/'+id;
   const eye=id.startsWith('eye-'),mouth=id==='mouth',face=eye||mouth;
   const nut=id.startsWith('acorn-'),base=!parent;
   const flower=/petals|head|flower|bloom|cap|bud/.test(id);
   const stalk=/stem|stalk|rear|column|trunk|blades/.test(id);
   const side=a+W/2<l+width/2?-1:1;
   const phase=base?0:stalk?-.27:-(index%6)*lag;
   const wave=nut?Math.sin(beat*2.3+index*1.32):.78*Math.sin(beat+phase)+.22*Math.sin(beat*2+phase);
   const swing=base?sway:face?0:nut?.4:accent*(stalk?.014:flower?.095:.063);
   const arm=id.startsWith('arm-'),spore=id.startsWith('spore-');
   const delay=base||stalk||face?0:cactus?(arm?(side<0?.05:.16):.29+.055*(index%3)):(index%4)*.036;
   const progress=limit((fan-delay)/(1-delay));
   const opening=1-progress;
   const snap=Math.sin(progress*Math.PI*2.4)*opening;
   const follow=face||base||nut?0:(stalk?.006:.013)*breeze+(nod+cheer)*side*(stalk?.008:.046);
   // Mechanical stops keep overlapping cuts together. Small details can swing
   // further than the long blades, broad caps and tightly nested petals.
   const nested=/cap|center|lip|disc|buds|inner-petals|spike|cone/.test(id);
   const travel=nested?.38:reed?.57:name==='purslane'?.61:1;
   let gesture=0;
   if(spore)gesture=.17*Math.sin(beat*2+ax*.022)*dance;
   if(arm)gesture=side*(.079*skip*dance+.59*opening**2-.22*snap);
   if(id.startsWith('reed-'))gesture=.073*Math.sin(beat*.8+index*.27)*dance+.019*breeze;
   if(id.startsWith('head-'))gesture=.061*Math.sin(beat*1.6+side)*dance;
   if(id.startsWith('flower-')&&cactus)gesture=side*.17*skip*dance;
   if(id==='bud-stem')gesture=.075*tick*dance;
   const turn=gesture+travel*(swing*dance*wave+follow+(face||base||nut||stalk||arm?0:side*(.24*opening**2-.11*snap)));
   const c=Math.cos(turn),s=Math.sin(turn);
   const parentPose=transforms.get(parent);
   // Fold in physical board units, before projection. Local normal offsets
   // pass through the parent hinge so a flower centre rides its petal cup.
   const leaf=/leaf|spray|blade|pad-|bough-|arm-/.test(id);
   const hingeAngle=travel*(flower?.88:leaf?.49:0)*(opening**2-.18*snap);
   const fold=flower&&b+H*.5<ay?-hingeAngle:hingeAngle;
   const cf=Math.cos(fold),sf=Math.sin(fold);
   const light=health*(1-.19*(1-cf)-.086*sf);
   const pose=(u,v,d=0)=>{
     let dx=(u-ax)*sx,dy=(v-ay)*sy,z=d;
     // Scale the face with its root. The stem follows the socket without
     // inheriting the root scale. Petals carry the central disc with them.
     if(base){dx*=rootScale;dy*=rootScale}
     if(id==='stem'){dx/=rootScale;dy/=rootScale}
     if(id==='petals'){dx*=headScale;dy*=headScale}
     if(leaf){
       z=d*cf+side*dx*sf;
       dx=dx*cf-side*d*sf;
     }else if(flower){
       z=d*cf+dy*sf;
       dy=dy*cf-d*sf;
     }
     const X=ax+(dx*c-dy*s)/sx,Y=ay+(dx*s+dy*c)/sy;
     return parentPose?parentPose(X,Y,z):[X,Y,z];
   };
   transforms.set(id,pose);
   const depth=index*.52;
   function point(u,v){
     let X=a+W*u,Y=b+H*v;
     if(eye&&flutter)Y+=(.5-v)*H*flutter*.93;
     if(face&&smile){
       const q=u*2-1;
       X+=mouth?q*W*.12*smile:0;
       Y+=H*smile*(eye?(.5-v)*.73+(q*q-.36)*.47:(.5-v)*.47+(.36-q*q)*.94);
     }
     return project(...pose(X,Y),depth);
   }
   const strips=face&&smile?14:1;
   for(let j=0;j<strips;j++){
     const u=j/strips,v=(j+1)/strips;
     m.quad(sheet,[point(u,0),point(v,0),point(v,1),point(u,1)],[u,0,v,1],
       eye&&smile?[smile,1,1,1]:[light,light,light,1],eye&&smile?-3:5+(p.neglect||0)*.4);
   }
   if(eye&&smile){
     const halo=(u,v)=>project(...pose(ax+u*W,ay+v*H),depth+.32);
     m.quad(sheet,[halo(-1,-1),halo(1,-1),halo(1,1),halo(-1,1)],whole,[.16,.77,1,.31*smile],3);
   }
 });
}
function ceremony(m,x,y,w,t){
 if(t<0||t>1510)return;
 const strike=limit((t-225)/132),fade=1-limit((t-400)/560),reach=Math.min(220,w*.41);
 const power=strike*fade;
 const beam=(r,c,z)=>{
   const a=r*(.52+.48*strike),b=r*.38;
   m.quad('stock',[[x-a,y-42,z],[x+a,y-42,z],[x+b,y+7,0],[x-b,y+7,0]],whole,c,-5);
 };
 if(power>0){
   beam(reach*1.42,[1,1,1,power],1840);
   m.flat(x-262,y-129,4,524,258,[.27,.85,1,power]);
 }
 for(let j=0;j<23;j++){
   const a=j*2.39996,q=limit((t-296-j%6*32)/990);
   const r= t<296?(1-limit(t/296))*151:reach*(.48+q*1.42);
   const X=x+r*Math.cos(a),Y=y+35+r*.45*Math.sin(a);
   const z=t<296?25+155*(1-t/296):22+q*(180+j%5*59);
   const size=t<296?5:Math.sin(Math.PI*q)*(8+j%4*4);
   if(size<.4)continue;
   for(const f of [.34,1]){
     const dx=size*f,dz=size*(f===1?.28:1.32);
     m.quad('stock',[[X-dx,Y,z],[X,Y,z+dz],[X+dx,Y,z],[X,Y,z-dz]],whole,j%3?[.72,1,1,.93]:[1,.87,.41,.98],1);
   }
 }
}
function appendTileHighlight(m,i,color,z,outline){
 const line=careLines[i],x=i%3*570+285,y=Math.floor(i/3)*320+160;
 const band=p=>[p[0]+(x-p[0])*.023,p[1]+(y-p[1])*.038,z+.024];
 if(!m.groups.has('stock'))m.groups.set('stock',[]);
 const data=m.groups.get('stock');
 for(let j=0;j<line.length;j++){
   const a=line[j],b=line[(j+1)%line.length];
   data.push(x,y,z,.5,.5,...color,3);
   for(const q of [a,b])data.push(...q,z,.5+(q[0]-x)/742,.5+(q[1]-y)/427,...color,3);
   if(outline)m.quad('stock',[[...a,z+.024],[...b,z+.024],band(b),band(a)],whole,outline,1);
 }
}
// A painted body and two die-cut wings, each hinged about its pointed tip.
const beeSheets=['wing-back','body','wing-front'].map(id=>'layers/bee/'+id);
function flyingBee(m,x,y,w,h,time,i,j,still){
 const t=still?0:time*.001,phase=j*2.4+i;
 const q=t*2.06+phase+.22*Math.sin(t*3.1+phase);
 const cx=x+Math.min(w*.50,310)*Math.sin(q),cy=y-h*.27+Math.cos(q)*Math.min(135,w*.43);
 const cz=h*.69+20*Math.sin(q*2+.6)+4*Math.sin(t*13+phase);
 const facing=Math.cos(q),turn=(facing<0?-1:1)*(.32+.68*Math.tanh(6*Math.abs(facing))),bank=.19*Math.cos(q*2)-.09*Math.cos(q);
 const sn=Math.sin(bank),cs=Math.cos(bank);
 const at=(a,b,d)=>{
   const u=(cs*a-sn*b)*turn,v=sn*a+cs*b;
   return [cx+u,cy-v*.55+d*.84,cz+v*.84+d*.55];
 };
 function wing(back){
   const flap=still?.4:Math.sin(t*39+phase+(back?.61:0));
   const tilt=(back?.52:-.12)+flap*.54;
   const width=back?32:39,height=width*.86;
   const corner=(u,v)=>{
     const a=(u-.96)*width,b=(.96-v)*height;
     return at(4+a*Math.cos(tilt)+b*Math.sin(tilt),11+b*Math.cos(tilt)-a*Math.sin(tilt),back?-3:3);
   };
   m.quad(beeSheets[back?0:2],[corner(0,0),corner(1,0),corner(1,1),corner(0,1)],whole,back?[.78,.85,.91,1]:pigment);
 }
 wing(true);
 m.quad(beeSheets[1],[at(-33,19,0),at(33,19,0),at(33,-19,0),at(-33,-19,0)]);
 wing(false);
}


function actors(game,time,events,selection,rays=new Mesh()){
 const m=new Mesh(),{mode,selected,hover}=selection;
 if(game.goal?.region==='aquatic'&&game.goal.clear==null)pondLife(m,selection.still?0:time);
 const t=game.tiles[hover],area=t&&['sun','water'].includes(mode)?game.area(t,mode):[];
 for(const tile of game.tiles){
   const i=tile.i,[x,y]=anchor(i);
   const valid=mode==='plant'?game.can(tile,selected):mode==='bee'?!!tile.p:mode==='trowel'?!!(tile.p||tile.weed):false;
   const wash=(color,z)=>appendTileHighlight(m,i,color,z,z===-.1?[...color.slice(0,3),.88]:z===-.27?[.86,1,.58,.71]:null);
   if(tile.soil===4){
     // Sparse folded highlights on the water, inside the tile's safe centre.
     for(let j=0;j<4;j++){
       const phase=(selection.still?0:time*.00135)+i*3+j*1.7;
       const u=x-173+j*111+12*Math.sin(phase),v=y-119+((j*73+i*53)%186);
       const r=12+8*Math.sin(phase);
       m.quad('stock',[[u-r,v,-1],[u,v-3,-1],[u+r,v,-1],[u,v+3,-1]],whole,[.93,1,.92,.44+.29*Math.sin(phase)],1);
     }
   }
   if(tile.shade)wash([.08,.18,.38,.65],-.84);
   if(tile.water)wash([.14,.63,.98,.55],-.65);
   if(tile.sun)wash([1,.85,.32,.65],-.52);
   if(tile.p?.neglect)wash([.95,.16,.04,.5],-.42);
   if(valid)wash([.78,1,.45,.53],-.27);
   if(area.includes(tile)||tile===t)wash(mode==='water'?[.53,.94,1,.78]:[1,.93,.58,valid||area.length?.72:.22],-.1);
   const ghost=tile===t&&mode==='plant'&&valid;
   const p=ghost?(game.lift.get(selected)||{k:selected,d:cards[selected],bees:0,neglect:0}):tile.p;
   if(!p&&!tile.weed)continue;
   const frame=p?plantedArt(p):
     ['tokens',...tokens[tile.weed.type?'weed_bindweed':'weed_bellflower']];
   const [sheet,l,top,width,height,cut,lx,ly,rx,ry,H]=frame;
   const visible=p?cut-top:height;
   const card=[sheet,l,top,width,visible];
   const age=time-(events.get(i+':plant')??-1e5),gain=time-(events.get(i+':gain')??-1e5);
   const drift=time-(events.get(i+':drift')??-1e5);
   const grow=Math.min(1,Math.max(0,drift)/280)*(1+.065*Math.sin(Math.PI*Math.min(1,Math.max(0,gain)/520)));
   if(grow===0)continue;
   let size=H;
   if(p?.k===9&&p.sun>0&&p.sun<=5&&!selection.still){
     const progress=limit((time-(events.get(i+':stretch')??-1e5))*(events.get(i+':speed')||1)/650);
     size-=(H-sunflowerHeights[p.sun-1])*(1-progress)**2;
   }
   const w=(p?size*width/visible:151)*grow*(p?.k===1&&p.mature?1.83:p?.k===18&&p.mature?1.32:1.55),h=(p?size:151*height/width)*grow*1.59*(1-(p?.neglect||0)*.13);
   const angle=(p?.mature&&(p.d.family==='tree'||p.k===18)?1.19:1.08)+(selection.still?0:.014*Math.sin(time*.002+i*3));
   const yaw=Math.sin(i*4)*.065;
   const quad=hinge(x,y,-1,w,h,yaw,angle);
   // Extend the print through the slot, keeping the face anchored while it moves.
   const sunk=quad.map(v=>v.slice());
   const bleed=Math.min(height-visible,p?18:0)/visible;
   for(const j of [2,3])for(let k=0;k<3;k++)sunk[j][k]+=(quad[j][k]-quad[3-j][k])*(p?bleed:.14);
   const print=[sheet,l,top,width,visible*(1+bleed)];
   m.flat(x-w*.45,y-21,.1,w*.9,42,[.12,.055,.02,.67]);
   m.flat(x-w*.32,y-7,.6,w*.64,14,[.09,.035,.015,.95]);
   const stamp=k=>time-(events.get(i+':'+k)??-1e5);
   const lift=limit(Math.min(age,drift,stamp('mature'))/650);
   cast(m,card,quad,0,ghost?.12:.235*lift);
   if(p?.awake&&!p.neglect&&!ghost)ceremony(rays,x,y,w,stamp('glow')*(events.get(i+':speed')||1));
   // Backing stock slightly behind the printed face reveals the paper thickness.
   if(!ghost&&!p)m.quad(sheet,sunk.map(([a,b,c])=>[a+1.3,b-2,c-1.2]),atlasUV(print),[.52,.32,.16,1],4);
   const health=1-(p?.neglect||0)*.14;
   const tallSun=p?.k===9&&p.sun>0;
   const rootScale=tallSun?400/size:1;
   const headScale=tallSun?1+.04*limit((size-301)/(pieces.sunflower_tower[10]-301)):1;
   if(p&&!ghost)puppet(m,frame,p,i,time,events,x,y,w,h,yaw,angle,selection.still,rootScale,headScale);
   else m.quad(sheet,sunk,atlasUV(print),[health,health,health,ghost?.54:1],5+(p?.neglect||0)*.4);
   if(!p||ghost)continue;
   for(let j=0;j<p.bees;j++)flyingBee(m,x,y,w,h,time,i,j,selection.still);

 }
 return m;
}
function renderer(canvas,images){
 const options={alpha:false,antialias:true,depth:true};
 const modern=canvas.getContext('webgl2',options);
 const gl=modern||canvas.getContext('webgl',options);
 if(!gl)throw Error('WebGL unavailable');
 const program=gl.createProgram();
 for(const [kind,source] of [[gl.VERTEX_SHADER,worldVertex],[gl.FRAGMENT_SHADER,worldFragment]]){
   const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);const camera=gl.getUniformLocation(program,'camera');
 const layout=[['point',3,0],['tex',2,12],['tint',4,20],['material',1,36]].map(([key,n,offset])=>[gl.getAttribLocation(program,key),n,offset]);
 for(const [location] of layout)gl.enableVertexAttribArray(location);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 const sheets={},aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const anisotropy=aniso?Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
 function upload(key,image){
   const tex=sheets[key]??=gl.createTexture(),T=gl.TEXTURE_2D;
   gl.bindTexture(T,tex);
   gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   const mip=modern||(image.width&(image.width-1))===0&&(image.height&(image.height-1))===0;
   if(mip)gl.generateMipmap(T);
   gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,axis,gl.CLAMP_TO_EDGE);
   if(aniso)gl.texParameterf(T,aniso.TEXTURE_MAX_ANISOTROPY_EXT,anisotropy);
 }
 for(const [key,img] of Object.entries(images))upload(key,img);
 const sceneryPass=gl.getUniformLocation(program,'sceneryPass');
 gl.activeTexture(gl.TEXTURE1);
 gl.bindTexture(gl.TEXTURE_2D,sheets.stock);
 gl.uniform1i(gl.getUniformLocation(program,'fiberSheet'),1);
 gl.activeTexture(gl.TEXTURE0);
 function batch(){
   const buffer=gl.createBuffer();let ranges=[];
   return {
     set(mesh,usage){
       let count=0;ranges=[];
       for(const [name,data] of mesh.groups){ranges.push([name,count/10,data.length/10]);count+=data.length}
       const array=new Float32Array(count);let offset=0;
       for(const data of mesh.groups.values()){array.set(data,offset);offset+=data.length}
       gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,array,usage);
     },
     draw(){
       gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
       for(const [loc,n,offset] of layout)gl.vertexAttribPointer(loc,n,gl.FLOAT,false,40,offset);
       for(const [name,start,count] of ranges){
         gl.bindTexture(gl.TEXTURE_2D,sheets[name]);gl.drawArrays(gl.TRIANGLES,start,count);
       }
     }
   };
 }
 // Screen-space stars sit between scenery and canopies. Never zoom the HUD.
 const paper=document.createElement('canvas');
 paper.width=1536;paper.height=1024;
 const paperCtx=paper.getContext('2d');paperCtx.drawImage(images.terrain,0,0);
 const grain=paperCtx.getImageData(0,0,1536,1024).data;
 const flash=batch(),earth=batch(),yard=batch(),plants=batch(),stars=batch();
 let starCount=-1;
 let region,soilKey;
 const max=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),3840);
 return function draw(game,now,events,selection){
   const w=Math.max(1,Math.min(max,Math.round(1600*scale()*(window.devicePixelRatio||1))));
   if(canvas.width!==w||canvas.height!==Math.round(w*9/16)){canvas.width=w;canvas.height=Math.round(w*9/16)}
   gl.viewport(0,0,canvas.width,canvas.height);gl.uniformMatrix4fv(camera,false,cameraMatrix());
   const home=game.goal.clear!=null?"weeds":game.goal.region;
   if(region!==home){
     region=home;yard.set(scenery(region),gl.STATIC_DRAW);
   }
   const soils=game.tiles.map(t=>t.soil);
   if(soilKey!==soils.join('')){
     soilKey=soils.join('');
     earth.set(relief(soils,grain),gl.STATIC_DRAW);
   }
   const rays=new Mesh();
   plants.set(actors(game,now,events,selection,rays),gl.DYNAMIC_DRAW);
   gl.clearColor(.32,.5,.15,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform1i(sceneryPass,1);
   yard.draw();earth.draw();
   gl.uniform1i(sceneryPass,0);
   if(game.phase!=='ended'||busy||view){
     if(starCount!==game.stars){
       starCount=game.stars;
       const icons=new Mesh();
       for(let j=0;j<3;j++){
         const w=j===1?99:85,x=800+(j-1)*103-w/2,y=j===1?13:20;
         icons.quad('tokens',[[x,y,0],[x+w,y,0],[x+w,y+w*.95,0],[x,y+w*.95,0]],
           atlasUV(['tokens',...tokens.star_full]),j<starCount?pigment:[.53,.48,.42,.9],7);
       }
       stars.set(icons,gl.STATIC_DRAW);
     }
     gl.disable(gl.DEPTH_TEST);stars.draw();gl.enable(gl.DEPTH_TEST);
   }
   plants.draw();
   if(rays.groups.size){
     flash.set(rays,gl.DYNAMIC_DRAW);
     gl.depthMask(false);flash.draw();gl.depthMask(true);
   }
 };
}


// The original CSS stage remains available during loading and on devices
// without WebGL. Offline builds load the same PNG bytes from a classic script.
const diorama=(()=>{
 let game,draw,loading=false,frame=null,dirty=true,last=0,clock=0,ready=false;
 const events=new Map();
 const reduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Both invalidation and continuous animation use this single pending slot.
 // An update requested during draw must not start a second animation chain.
 function schedulePaint(){
   if(ready&&game&&frame===null)frame=requestAnimationFrame(paint);
 }
 function invalidate(){
   dirty=true;
   schedulePaint();
 }
 function failed(error){
   window.arcadeLoad?.hide();
   ready=false;draw=null;console.warn('Paper scene fallback',error);
   document.querySelector('#world').hidden=true;
   stage.classList.remove('gpu');
   if(game){displayedGarden=null;render()}
 }
 function paint(now){
   frame=null;
   if(!game||!ready)return;
   const animate=!paused&&!reduced&&(game.goal.region==='aquatic'||game.tiles.some(t=>t.p||t.weed||t.soil===4));
   if(!paused&&!reduced)clock+=Math.min(85,Math.max(0,now-last));
   last=now;
   if(dirty||animate){
     dirty=false;
     try{draw(game,clock,events,{mode,selected,hover,still:reduced})}catch(error){failed(error);return}
   }
   if(animate)schedulePaint();
 }
 async function start(){
   loading=true;
   const canvas=document.querySelector('#world');
   try{
     const offline=location.protocol==='file:';
     if(offline&&!window.paperPNGs)await new Promise((resolve,reject)=>{
       const script=document.createElement('script');script.src='textures.js';
       script.onload=resolve;script.onerror=reject;document.head.append(script);
     });
     const loader=window.arcadeLoad;
     const names=[...'bloom forest sunny brook springs tokens pickets cutouts terrain stock tall yardbits courtyard ornaments'.split(' '),...layerTextures,...beeSheets];
     let images={};
     if(loader&&!offline){
       loader.show('Preparing the garden');
       images=await loader.images(names,name=>'assets/paper/'+name+'.webp',
         (n,total)=>loader.show(n===total?'Planting the scenery':'Preparing the garden',98*n/total),12);
     }else await Promise.all(names.map(async name=>{
       const image=new Image();
       image.src=offline?window.paperPNGs[name]:'assets/paper/'+name+'.webp';
       await image.decode();images[name]=image;
     }));
     const init=()=>{
       draw=renderer(canvas,images);ready=true;
       if(loader){loader.hide();}
       if(game){displayedGarden=null;render()}
     };
     canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed('context lost')});
     canvas.addEventListener('webglcontextrestored',()=>{try{init()}catch(e){failed(e)}});
     window.addEventListener('resize',invalidate);
     init();
   }catch(error){failed(error)}
 }
 return {
   get ready(){return ready},
   show(next){
     if(typeof Image==='undefined')return;
     if(game!==next){events.clear();last=performance.now()}
     game=next;
     if(game&&!loading)start();
     const active=!!(game&&ready);
     stage.classList.toggle('gpu',active);
     document.querySelector('#world').hidden=!active;
     invalidate();
   },
   invalidate,
   event(i,kind){
     if(reduced)return;
     if(kind==='plant'||kind==='drift')for(const key of ['plant','glow','mature','stretch','bloom','drift'])events.delete(i+':'+key);
   if(kind==='glow'||kind==='mature')events.set(i+':speed',fast?2.5:1);
   if(['plant','gain','drift','stretch','mature','glow','bloom'].includes(kind))events.set(i+':'+kind,clock+(kind==='drift'?(fast?144:552):0));
     invalidate();
   }
 };
})();
