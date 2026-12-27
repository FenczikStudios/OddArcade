'use strict';
window.arcadeLoad=(()=>{
 const box=document.getElementById('boot'),target=document.querySelector('#stage')||document.querySelector('canvas');
 const find=s=>box.querySelector(s),meter=find('[role=progressbar]'),retry=find('button');
 let timer,failed=false;
 const compact=value=>{
   box.classList.toggle('compactLoad',value);
   target.inert=!value;
 };
 function show(message,percent=0,small=false){
   if(failed)return;
   clearTimeout(timer);
   box.hidden=false;compact(small);
   const status=find('[role=status]');
   if(status.textContent!==message)status.textContent=message;
   const n=Math.min(100,Math.floor(percent));
   find('.percent').textContent=n+'%';
   meter.setAttribute('aria-valuenow',n);
   find('.fillLoad').style.transform='scaleX('+n/100+')';
   timer=setTimeout(()=>{if(!small){retry.hidden=false;find('[role=status]').textContent='Still loading…'}},18000);
 }
 function hide(){
   if(failed)return;
   clearTimeout(timer);box.hidden=true;target.inert=false;retry.hidden=true;
 }
 function error(reason){
   console.error(reason);clearTimeout(timer);
   failed=true;box.hidden=false;compact(false);retry.hidden=false;
   find('[role=status]').textContent='Couldn’t load the game. Check your connection.';
   meter.hidden=true;find('.percent').hidden=true;
 }
 retry.onclick=()=>location.reload();
 // Limit simultaneous decodes. Re-request a failed image once before offering recovery.
 async function images(names,path,progress,limit=8){
   let next=0,done=0,stopped=false;
   const result={};
   async function worker(){
     while(!stopped&&next<names.length){
       const name=names[next++];
       for(let attempt=0;attempt<2;attempt++){
         const image=new Image();
         image.src=path(name);
         try{await image.decode();result[name]=image;break}
         catch(e){
           if(attempt){stopped=true;throw e}
           await new Promise(resolve=>setTimeout(resolve,450));
         }
       }
       if(!stopped)progress(++done,names.length);
     }
   }
   await Promise.all(Array.from({length:Math.min(names.length,limit)},worker));
   return result;
 }
 window.addEventListener('error',e=>{if(e.target instanceof HTMLScriptElement)error(e.target.src)},true);
 show(find('[role=status]').textContent);
 return {show,hide,images,error,dock:value=>box.classList.toggle("inDock",value),get blocking(){return !box.hidden&&!box.classList.contains('compactLoad')}};
})();
