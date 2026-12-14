import {chromium} from 'playwright';
import {solve,next} from './browser-helpers.mjs';
import {CHAPTERS,QUEST_STORY} from '../src/journey.ts';
import assert from 'node:assert/strict';
// Run alongside npm run dev. Each browser context starts with an empty, isolated save.
const b=await chromium.launch({channel:'chrome',args:['--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-background-timer-throttling']});
async function nativeWin(p){
 const textPos=label=>{
   const sc=window.__game?.scene.getScenes(true)[0];if(!sc)return null;
   function scan(objs){for(const item of objs){if(item.text===label&&item.type==='Text'){
      const m=item.getWorldTransformMatrix(),cam=sc.cameras.main;
      return {x:m.tx-cam.scrollX*item.scrollFactorX,y:m.ty-cam.scrollY*item.scrollFactorY};}
      if(item.list){const found=scan(item.list);if(found)return found;}
   }return null;}
   return scan(sc.children.list);
 };
 async function tap(a){const r=await p.locator('#game canvas').boundingBox();await p.touchscreen.tap(r.x+a.x*r.width/720,r.y+a.y*r.height/1280);}
 async function button(label,ms){await p.waitForFunction(textPos,label);await p.waitForTimeout(ms);await tap(await p.evaluate(textPos,label));}
 await button('СТАРТ',1000);await button('1',400);
 for(let level=1;level<=1;level++){
   if(level===1)await button('Поехали!',1150);
   await p.waitForFunction(n=>{const sc=window.__game?.scene.getScenes(true)[0];return sc?.level===n&&sc.running;},level);
   const cells=await p.evaluate(()=>{const sc=window.__game.scene.getScenes(true)[0];return sc.targets.map(id=>{const {x,y}=sc.cells.find(v=>v.id===id);return {x,y};});});
   for(let i=0;i<cells.length;i++){
      await tap(cells[i]);await p.waitForFunction(n=>window.__game.scene.getScenes(true)[0].idx===n,i+1);
   }
   await p.waitForFunction(()=>window.__game.scene.getScenes(true)[0].finished);
   await p.waitForTimeout(1000);

 }
 await p.locator('#collection-home.spark-earned').waitFor();
 await p.locator('#collection-home').tap();
 await p.waitForURL('**/?mode=solo');
}
async function check(mode){
 const p=await b.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,locale:'ru-RU',reducedMotion:'reduce'});
 p.setDefaultTimeout(15500);
 let errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('http://127.0.0.1:5173/?mode='+mode);
 const shot=async n=>{if(process.env.MAP_SHOTS)await p.screenshot({path:'artifacts/map-'+mode+n+'.png'});};
 await p.locator('.isle.locked').last().tap();
 await p.locator('#dialog .primary').tap();
 assert.equal(await p.locator('[data-quest]').count(),3);
 await p.locator('#island-close').tap();
 for(const [j,chapter] of CHAPTERS.entries()){
   assert.equal(await p.locator('.isle.lit').count(),j);
   assert.equal(await p.locator('.isle.active').getAttribute('data-island'),String(j));
   for(const [n,id] of chapter.games.entries()){
     if(!n){await p.locator('.isle.active').tap();await p.locator('[data-quest="'+id+'"]').tap();}
     else await p.locator('#continue').tap();
     assert.equal(await p.locator('#story-text').innerText(),QUEST_STORY[id]);
     await p.locator('#story-next').tap();
     if(mode==='solo'&&id==='schulte') await nativeWin(p);
     else{
       await p.locator('#intro-start').tap();
       await p.waitForFunction(id=>window.__neurons?.inspect()?.game===id&&window.__neurons.inspect().controls?.length,id);
       await p.waitForTimeout(170);await solve(p,id);
       if(id==='rearrangement')await shot('reward');
       await p.locator('#map-reward').tap();
     }
     await p.locator('#journey').waitFor();
     assert.equal(await p.evaluate(()=>scrollY),0);
     if(!j&&!n){await p.reload();await p.locator('#journey').waitFor();await shot('one');}
     console.log(mode,id,'passed');
   }
   await shot('chapter'+j);
 }
 assert.equal(await p.locator('.isle.lit').count(),5);
 await p.locator('#continue').tap();await p.locator('.lighthouse').waitFor();await shot('finish');
 await p.locator('#dialog .primary').tap();
 await p.locator('[data-mode="'+(mode==='solo'?'together':'solo')+'"]').tap();
 assert.equal(await p.locator('.isle.lit').count(),0);
 await p.locator('[data-mode="'+mode+'"]').tap();
 assert.equal(await p.locator('.isle.lit').count(),5);
 await p.locator('#all-games').tap();await p.locator('[data-game=shadows]').tap();
 await p.locator('#story-next').tap();await p.locator('#intro-start').tap();await p.locator('#loading').waitFor({state:'hidden'});
 await p.waitForTimeout(180);await solve(p,'shadows');assert.ok(await p.locator('#map-reward').isHidden());await next(p);
 assert.deepEqual(errors,[]);
 console.log(mode,'FINISH');
}
try{for(const r of await Promise.allSettled(['together','solo'].map(check)))if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}}finally{await b.close()}
