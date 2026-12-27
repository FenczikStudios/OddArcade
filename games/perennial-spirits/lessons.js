'use strict';
// Each row describes one real move. The coach only advances after the same
// planting, care or turn handler used by free play accepts it.
const lessons=[
 {name:'First flowers',topic:'Decks, bees and awakening',soil:[0,3,2,1,3,1,2,0,1],target:18,living:3,awake:1,
  steps:[
   ['build',null,'Check the board. Rocks block planting. Reach 18 points with three living spirits and one awake. Open Build Deck.'],
   ['preset:0',null,'Choose the Backyard quick deck. In a regular garden you can pick any five different cards.'],
   ['start',null,'Right-click any card to read it. Start Garden when ready.'],
   ['hand:0',4,'Plant Columbine in the center. Click the card and then the marked soil, or drag it there.'],
   ['bee',4,'Columbine brought a bee. Give it to the flower for +1 growth each turn. Bees are free.'],
   ['water',4,'Water the center. The can covers a cross. Normal and fertile soil stay wet for two growth phases.'],
   ['end',null,'End Turn. You get one plant or dig and one water or sun each turn. Red fruit shows vitality. The green leaf predicts its change at End Turn.'],
   ['hand:11',5,'Plant White Clover to the right. Its four direct neighbors gain +1 growth. Diagonals never count.'],
   ['sun',4,'Light the middle row. Columbine is still wet. It needs both water and sun at 8 vitality to awaken.'],
   ['end',null,'Watch for glowing eyes. A healthy awakened plant gets +2 growth from the following turn.'],
   ['bee',5,'Awakening gave you another bee. Give it to Clover.'],
   ['hand:10',1,'Plant Coneflower above Columbine. Fertile soil gives +1 starting vitality and +1 growth each turn.'],
   ['water',4,'Water the center again. A wet Coneflower also shares growth with its neighbors.'],
   ['end',null,'End the final turn to score. Add living vitality and soil points, then subtract 20 per weed. Meet every objective to win.']
  ],recap:'You awakened Columbine by combining water and sun. Free-play goals also show the score for each star. Three stars require four living spirits.'},
 {name:'Second chances',topic:'Weeds, soil and transplanting',soil:[1,2,2,0,1,1,2,0,2],target:6,living:2,restore:1,weed:5,deck:[11,3,4,0,6],
  steps:[
   ['trowel',5,'Clear the weed on the right. Each clump costs 20 points, chokes neighbors and sends a runner every two turns.'],
   ['end',null,'Clearing restored 20 points and spent your digging action. You can save water and daylight by ending early.'],
   ['hand:11',4,'Plant Clover in the center. Depleted soil cuts positive base growth by one, down to a minimum of one.'],
   ['water',4,'Water here. Depleted ground holds water for only one growth phase.'],
   ['end',null,'This is Clover’s first turn in place. Leave it here for one more to restore the soil.'],
   ['hand:3',0,'Plant Dandelion on the upper left. It improves the soil, then drifts to open land next turn. Seed heads announce the move.'],
   ['end',null,'Each new quality step banks 2 points. Only depleted to normal counts for restoration. Clover and Purslane work once per planting.'],
   ['trowel',4,'Lift Clover from the center. It keeps its health, vitality and bees. You have the next two full turns to replant it.'],
   ['end',null,'Check the countdown on the card. A lifted spirit stops scoring until replanted. Let Dandelion drift.'],
   ['hand:11',5,'Replant Clover at middle right. Soil work restarts after a move. You cannot earn the initial planting bonuses twice.'],
   ['end',null,'Finish the garden. Your soil points remain even if the spirit moves or dies.']
  ],recap:'Young plants can move. The second following End Turn spends an unplanted card. Manually moved Dandelion waits two growth phases before improving soil.'},
 {name:'Under the oak',topic:'Maturity, shade and fungi',soil:[2,2,1,2,3,2,0,1,2],target:12,living:4,deck:[7,5,2,17,10],
  steps:[
   ['hand:7',4,'Plant White Oak in fertile soil. It needs three growth phases including two wet phases to mature.'],
   ['water',4,'Water the tree. One cross also prepares nearby ground for the next planting.'],
   ['end',null,'Age and wet phases carry over. Right-click a planted spirit to see its age and water history.'],
   ['hand:5',3,'Plant Oyster Mushroom beside the tree. Fungi can use nearby neglect instead of water and gain vitality when a neighbor dies.'],
   ['end',null,'End the turn. Unmet care adds neglect and pauses growth. At two marks vitality halves. At three the plant dies.'],
   ['hand:2',1,'Plant Redwood Moss above the oak. It gains +2 growth in shade. Direct sunlight hurts it.'],
   ['water',4,'Water the center. Meeting care removes up to two neglect marks if no weed is choking the plant.'],
   ['end',null,'Watch the oak unfold. Mature trees shade themselves and their four neighbors. Shade stops sunlight.'],
   ['hand:17',5,'Plant Chanterelle at middle right. It gains +2 growth beside a tree. The oak now supports nearby growth too.'],
   ['end',null,'Finish the garden. Mature trees, Saguaro and Cattail are permanent. Digging removes them for good, even if they are not awake.']
  ],recap:'Maturity depends on age and sometimes water. Awakening has separate conditions printed on each card. Use Z to see the entire canopy.'},
 {name:'Sun and water',topic:'Ponds, cacti and sunlight',soil:[2,4,0,0,2,1,2,0,4],target:16,living:4,aquatic:1,deck:[14,6,19,9,21],
  steps:[
   ['hand:14',1,'Plant Water Lily in the upper pond. Only aquatic cards fit flooded ground, which stays wet without watering.'],
   ['sun',1,'Light the upper row. Aquatic plants still need direct sun to awaken.'],
   ['end',null,'Sun only lasts one growth phase. Check your remaining uses beside each tool.'],
   ['hand:6',4,'Plant Prickly Pear in the dry center. Water adds two neglect marks per wet turn to cacti. Keep them outside the watering cross.'],
   ['rotate',null,'Click the pattern beside Sun or press R to switch from a row to a column.'],
   ['sun',4,'Light the center column to reach both the cactus and the lily.'],
   ['end',null,'The lily stays wet and the cactus stays dry. Both can benefit from the same sunlight.'],
   ['hand:19',5,'Plant Barrel Cactus on the right for +1 growth beside another cactus.'],
   ['end',null,'End Turn. Unused supplies carry over, but unused actions do not.'],
   ['hand:9',6,'Plant Sunflower in the bottom left. It only grows in direct sunlight but still needs regular water.'],
   ['water',6,'Water the bottom left. Rocks block planting, and neither cactus is in this cross.'],
   ['end',null,'The flower stays wet for one more phase. Give it sunlight next turn.'],
   ['sun',6,'Light the left column. In direct sun Sunflower gets +3 growth and gives its neighbors +1.'],
   ['end',null,'Finish the garden. Sunflower grows taller on its first five sunlit turns. Z switches between close and wide views.']
  ],recap:'Read each card’s soil, care and awakening lines when building your own team. The four runs each contain eight gardens.'}
];
let practice=null;
function lessonMenu(){
 modal.innerHTML='<section class="lessons"><h1>How to play</h1><p>Pick a practice garden. Each takes three to five turns.</p>'+
 lessons.map((l,i)=>btn('lesson:'+i,'<b>'+l.name+'</b><span>'+l.topic+'</span>')).join('')+btn('notes','Field notes')+btn('close','Back')+'</section>';
}
function beginLesson(id){
 const l=lessons[id];practice={id,step:0};
 region=l.aquatic?'aquatic':l.weed!=null?'weeds':'garden';run=runs[region];
 enter(run[0],l);
}
function prepareLesson(l){
 const rounds=l.steps.filter(s=>s[0]==='end').length;
 const goal={...g.goal,name:l.name,soil:l.soil,shade:[],rounds,water:4,sun:4,living:l.living,vitality:l.target,
   awake:l.awake||0,restore:l.restore||0,aquatic:l.aquatic||0,clear:l.weed!=null?0:undefined};
 g.goal=goal;g.water=goal.water;g.sun=goal.sun;
 g.tiles.forEach((t,i)=>{t.soil=l.soil[i];t.weed=i===l.weed?{type:0,age:0}:null});
 g.refresh();
 if(l.deck){g.phase='deck';g.deck=l.deck.slice();g.start()}
}
function task(){return practice&&lessons[practice.id].steps[practice.step]}
function taskTarget(){
 const step=task();if(!step)return '';
 const [key,cell]=step;
 if(cell==null)return key;
 const ready=key.startsWith('hand:')?mode==='plant'&&selected===+key.slice(5):mode===key;
 return ready?'tile:'+cell:key;
}
function coach(){
 const l=lessons[practice.id],s=task();
 return '<aside class="goals coach"><small>Practice '+(practice.id+1)+' / 4</small><h2>'+l.name+'</h2>'+
 '<div class="lessonGoal">Score '+g.score+' / '+l.target+' · Living '+g.plants.length+' / '+l.living+'</div>'+
 '<p aria-live="polite">'+(busy?'Watch the garden grow…':s?.[2]||l.recap)+'</p>'+
 '<progress value="'+practice.step+'" max="'+l.steps.length+'"></progress>'+btn('home','Leave practice')+'</aside>';
}
function lessonResult(){
 const l=lessons[practice.id];
 return '<div class="result learned"><h1>'+l.name+' complete</h1><p>'+l.recap+'</p>'+
 (practice.id<3?btn('lesson:'+(practice.id+1),'Next lesson','primary'):btn('new','Play Backyard','primary'))+
 btn('retry','Try again')+btn('home','Main Menu')+'</div>';
}


function fieldNotes(){
 const pages=[
 ['Build a team','Preview the goals, soil and shade first. Choose five different cards or a quick deck. Sort the spread, clear the selection, or load and save named teams. Right-click a card for its complete rules.'],
 ['Spend a turn','Plant or dig once. Water or light once, in either order. Bees cost nothing and add 1 growth each. Click a card and a tile, or drag. Esc cancels selection. End Turn resolves growth and spends a turn.'],
 ['Read the land','Rocks block planting. Trees need fertile soil. Only aquatic spirits fit ponds. Fertile grants 1 starting vitality and 1 growth. Depleted reduces positive base growth by 1, minimum 1. Clover and Purslane upgrade after two turns in place. Dandelion alternates work and drift.'],
 ['Care and light','Water in a cross for two turns, one on depleted ground. Flooded stays wet. Sun lasts one turn in a row or column. R rotates it. Mature trees shade their own space and direct neighbors. Sunflower needs light, Moss avoids it and cacti avoid water.'],
 ['Stay healthy','Red fruit is vitality. Leaves predict the next vitality change. A ? means drift can change it. × means loss. Neglect stops growth, halves vitality at two marks and kills at three. Wet cacti take two marks. Good care clears two without weeds. Fungi feed on nearby neglect and deaths. Awakening needs the vitality and conditions on the card, then gives +2 growth.'],
 ['Move or clear','The trowel lifts a young spirit for two full following turns. It keeps progress, but soil work resets. Mature trees, Saguaro and Cattail can only be removed. Clear weeds before they spread every two turns. A neighboring clump adds one neglect per turn, even with care.'],
 ['Earn stars','Meet every goal on the final turn. Score counts living vitality plus 2 per new soil upgrade minus 20 per weed. Restoration counts only depleted to normal. Check both higher score targets. Three stars also need four living spirits. Retry keeps your best result in the run.'],
 ['Look closer','Click a planted spirit with no tool selected or right-click it to inspect. Click empty ground to read soil details. Z switches camera views. Settings controls sound and growth speed. Try How to play on the title screen for hands-on practice.']
 ];
 modal.innerHTML='<section class="notes"><h1>Field notes</h1><div>'+pages.map(([name,text])=>'<article><h2>'+name+'</h2><p>'+text+'</p></article>').join('')+'</div>'+btn('close',g?'Return to garden':'Back','primary')+'</section>';
}

