import { sparks,reduceMotion } from '../play/effects';
import { paintLesson,PAINT_COLORS } from '../expansion';
import { label,panel,target,color } from '../play/draw';
import type { RoundFactory } from '../play/types';
const ROBOT=[
  {x:300,y:75,w:240,h:120,r:36},{x:300,y:240,w:220,h:180,r:35},
  {x:135,y:230,w:95,h:155,r:30},{x:465,y:230,w:95,h:155,r:30},
  {x:240,y:380,w:105,h:80,r:25},{x:360,y:380,w:105,h:80,r:25},
];
const ROCKET=[
  {x:300,y:75,w:170,h:110,r:50},{x:300,y:235,w:170,h:190,r:30},
  {x:165,y:290,w:90,h:150,r:25},{x:435,y:290,w:90,h:150,r:25},
  {x:255,y:390,w:75,h:90,r:30},{x:345,y:390,w:75,h:90,r:30},
];
const create:RoundFactory=c=>{
  const lesson=paintLesson(c.level,c.mode),done=Array<boolean>(lesson.count).fill(false);
  let selected=-1,highlight=-1,solved=false;
  const counting=c.mode==='together';
  const partColor=(i:number)=>PAINT_COLORS[counting?lesson.problems[i].answer-1:i];
  const parts=lesson.count===4?[ROBOT[0],ROBOT[1],ROBOT[4],ROBOT[5]]:lesson.theme==='rocket'?ROCKET:ROBOT;
  function choose(i:number){
    if(solved||done[i])return;selected=i;render();
    const problem=lesson.problems[i];
    c.hooks.numberQuestion(problem,answer=>{
      if(answer!==problem.answer){c.hooks.feedback(counting?'Посчитай точки ещё раз. Касайся пальцем каждой по очереди.':problem.operation==='+'?'Начни с '+problem.a+' и прибавь '+problem.b+'. Попробуй ещё.':'Начни с '+problem.a+' и отними '+problem.b+'. Попробуй ещё.','try');return false;}
      const s=Math.min(1.35,c.height*.69/450);
      sparks(c,{x:360+(parts[i].x-300)*s,y:c.height*.19+parts[i].y*s},color(partColor(i)),64);
      done[i]=true;highlight=-1;selected=-1;
      if(done.every(Boolean)){solved=true;render();c.hooks.win(counting?'Ты посчитал точки и раскрасил робота!':'Рисунок раскрашен! Все примеры решены.');}
      else{render();c.hooks.feedback(counting?'Верно! Эта часть раскрасилась.':'Верно: '+problem.expression+' = '+answer+'. Область раскрасилась!','good');}
      return true;
    });
  }
  function render(){
    c.clear();const h=c.height,s=Math.min(1.35,h*.69/450),top=h*.19;
    const rocket=lesson.theme==='rocket';
    label(c,360,h*.035,solved?(rocket?'К старту готова!':'Робот ожил!'):counting?'СКОЛЬКО ТОЧЕК?':'ЧИСЛО ПОДСКАЖЕТ ЦВЕТ',24);
    const palette=counting?Array.from({length:lesson.max},(_,i)=>i+1):lesson.problems.map(p=>p.answer);
    if(!solved)palette.forEach((answer,i)=>{
      const step=96,x=360-(palette.length-1)*step/2+i*step;
      panel(c,x,h*.11,80,62,PAINT_COLORS[i],'#ffffff',15);
      label(c,x,h*.11,String(answer),29,{color:'#304363',fontStyle:'bold'});
    });
    const g=c.scene.add.graphics();c.root.add(g);
    const px=(x:number)=>360+(x-300)*s,py=(y:number)=>top+y*s-(solved&&rocket?46*s:0);
    // Keep every example on its original part and the original hit areas.
    if(rocket){
      g.fillStyle(0x415ea2).fillTriangle(px(215),py(90),px(300),py(-12),px(385),py(90));
      g.fillStyle(0xff7961).fillTriangle(px(260),py(36),px(300),py(-12),px(340),py(36));
      for(const side of [-1,1]){
        const x=300+side*133;
        g.fillStyle(0x4a6baf).fillTriangle(px(300),py(325),px(300+side*212),py(380),px(x),py(172));
        g.fillStyle(0x29487c).fillRoundedRect(px(300+side*45-38),py(410),76*s,39*s,9*s);
      }
    }else{
      g.fillStyle(0x536e9a).fillRoundedRect(px(258),py(124),84*s,33*s,7*s)
        .fillRoundedRect(px(140),py(190),320*s,48*s,20*s)
        .fillRoundedRect(px(215),py(312),170*s,50*s,15*s);
      for(const side of [-1,1]){
        g.fillStyle(0x4377a3).fillRoundedRect(px(300+side*120-14),py(56),28*s,50*s,12*s);
        g.fillStyle(0x304f7d).fillRoundedRect(px(300+side*60-55),py(398),110*s,24*s,10*s);
      }
    }
    if(lesson.count===4)for(const arm of [ROBOT[2],ROBOT[3]]){
      g.fillStyle(0xdcecf3).fillRoundedRect(px(arm.x-arm.w/2),py(arm.y-arm.h/2),arm.w*s,arm.h*s,arm.r*s);
      g.lineStyle(4*s,0xa4b9ca).strokeRoundedRect(px(arm.x-arm.w/2),py(arm.y-arm.h/2),arm.w*s,arm.h*s,arm.r*s);
    }
    if(lesson.theme!=='rocket'){
      g.lineStyle(9*s,0xa4b6ca).lineBetween(px(300),py(0),px(300),py(12));
      g.fillStyle(0xf2ca70).fillCircle(px(300),py(-7),12*s);
    }else{
      if(!solved)g.fillStyle(0xe9f2fa).fillEllipse(360,py(456),250*s,13*s);
    }
    parts.forEach((p,i)=>{
      g.fillStyle(color(done[i]?partColor(i):'#ffffff')).fillRoundedRect(px(p.x-p.w/2),py(p.y-p.h/2),p.w*s,p.h*s,p.r*s);
      g.lineStyle((highlight===i||selected===i?6:4)*s,color(highlight===i||selected===i?'#d4af59':'#94acc4')).strokeRoundedRect(px(p.x-p.w/2),py(p.y-p.h/2),p.w*s,p.h*s,p.r*s);
      const y=p.y-(i===0?22:lesson.theme==='rocket'&&i===1?50:0),expression=done[i]?String(lesson.problems[i].answer):counting?'?':lesson.problems[i].expression;
      if(!solved){
        const text=label(c,px(p.x),py(y),expression,Math.min(31,28*s),{fontStyle:'bold',color:'#254769'});
        text.setScale(Math.min(1,(p.w-8)*s/text.width));
      }
      if(!done[i]&&!solved)target(c,'region-'+i,px(p.x),py(p.y),p.w*s,p.h*s,()=>choose(i));
    });
    if(!rocket&&!solved){
      g.fillStyle(0x526a84).fillCircle(px(260),py(90),7*s).fillCircle(px(340),py(90),7*s);
      g.lineStyle(4*s,0x687e96).beginPath().arc(px(300),py(91),19*s,.15,Math.PI-.15).strokePath();
    }else if(rocket){
      g.fillStyle(0xdceff9).fillCircle(px(300),py(250),35*s);g.lineStyle(5*s,0x8ab8cf).strokeCircle(px(300),py(250),35*s);
      g.fillStyle(0xffffff).fillCircle(px(290),py(239),9*s);
    }
    if(solved){
      if(rocket){
        for(const x of [255,345]){
          const flame=c.scene.add.graphics().setPosition(px(x),py(448));c.root.add(flame);
          flame.fillStyle(0xff713b).fillTriangle(-29*s,0,29*s,0,0,97*s)
            .fillStyle(0xffdd52).fillTriangle(-18*s,0,18*s,0,0,67*s)
            .fillStyle(0xfffee1).fillTriangle(-11*s,0,11*s,0,0,39*s);
          if(!reduceMotion())c.scene.tweens.add({targets:flame,scaleY:.58,duration:95,repeat:5,yoyo:true});
        }
      }else{
        g.fillStyle(0x213f65).fillRoundedRect(px(202),py(47),196*s,60*s,25*s);
        g.lineStyle(4*s,0x263e62).beginPath().arc(px(300),py(105),19*s,.25,Math.PI-.25).strokePath();
        for(const x of [260,340]){
          const eye=c.scene.add.circle(px(x),py(78),14*s,0x86fff3);c.root.add(eye);
          if(!reduceMotion())c.scene.tweens.add({targets:eye,scaleY:.12,delay:260,duration:90,yoyo:true,repeat:1,repeatDelay:290});
        }
        g.fillStyle(0x284c73).fillRoundedRect(px(232),py(208),136*s,59*s,12*s);
        for(let i=0;i<4;i++){
          const bar=c.scene.add.rectangle(px(253+i*31),py(237),23*s,39*s,0x91ffbd);c.root.add(bar);
          if(!reduceMotion())c.scene.tweens.add({targets:bar,alpha:{from:0,to:1},delay:i*120,duration:110});
        }
      }
    }
    if(!solved)label(c,360,h*.94,'Выбери белую область · '+done.filter(Boolean).length+' / '+lesson.count,27);
  }
  c.hooks.instruction(counting?'Коснись белой части робота. Посчитай точки и выбери число.':'Коснись белой области, реши пример и введи ответ — появится цвет.');
  return {render,hasProgress:()=>done.some(Boolean),hint(){highlight=done.findIndex(v=>!v);if(highlight>=0){render();c.hooks.feedback(counting?'Открой выделенную часть. Посчитай точки вместе со взрослым.':'Коснись выделенной части. Если трудно считать в уме, нажми «Показать на точках».');}},inspect:()=>({...lesson,done,selected,highlight,solved})};
};
export default create;
