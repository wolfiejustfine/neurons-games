import { bounce,reduceMotion } from '../play/effects';
import { clockHands,formatClock,random,shuffled } from '../rules';
import { clockLesson } from '../learning';
import { panel,label,target,button } from '../play/draw';
import type { RoundFactory } from '../play/types';
const HEROES=[['Aris','Арис'],['Jays','Джейс'],['Ren','Рэн'],['Newt','Ньют']];
const create:RoundFactory=(c)=>{
  const {count,times,halfHours,afternoon}=clockLesson(c.level,c.mode);
  const sources=shuffled(times,random(805+c.level)),matched=Array<boolean>(count).fill(false);
  let selected:number|null=null,highlight=-1,solved=false;
  // Reserve one band each for meetings, draggable faces and the zoom control.
  function layout(){
    const h=c.height, zoomH=Math.min(106,h*.16), bottom=h-zoomH-26;
    const r=Math.min(count===2?110:count===3?92:72,h*.135);
    const y=bottom-r-13;
    return {zoomH,r,y,cardH:y-r-38};
  }
  function cardPositions(){
    const {cardH}=layout(),cols=count===4?2:count,step=696/cols;
    const h=count===4?(cardH-24)/2:cardH-8;
    return Array.from({length:count},(_,i)=>({
      x:12+step*(.5+i%cols),y:8+h/2+Math.floor(i/cols)*(h+16),w:step-20,h,
    }));
  }
  function dial(x:number,y:number,r:number,value:number,numbers:boolean){
    const group=c.scene.add.container(x,y);c.root.add(group);
    const g=c.scene.add.graphics();group.add(g);
    if(numbers){
      const chosen=selected===value;
      g.fillStyle(chosen?0xb96b18:0x21498e).fillCircle(0,7,r+9);
      g.fillStyle(chosen?0xffbe35:0x468fdd).fillCircle(0,0,r+9);
      g.lineStyle(4,chosen?0xfff29e:0xffffff).strokeCircle(0,0,r+9);
    }
    g.fillStyle(0xffffff).fillCircle(0,0,r);
    g.lineStyle(3,0x71afd8).strokeCircle(0,0,r);
    for(let hour=1;hour<=12;hour++){
      const a=hour*Math.PI/6-Math.PI/2,dx=Math.cos(a)*r*.8,dy=Math.sin(a)*r*.8;
      if(numbers){
        group.add(c.scene.add.text(dx,dy,String(hour),{fontFamily:'Rubik,Arial',fontSize:r*.255,fontStyle:'bold',color:'#173967'}).setOrigin(.5));
      }else g.fillStyle(0x71a4cf).fillCircle(dx,dy,r*(hour%3?.03:.055));
    }
    const hands=clockHands(value);
    function hand(angle:number,length:number,width:number,ink:number){
      const a=Math.cos(angle)*r*length,b=Math.sin(angle)*r*length;
      g.lineStyle(width,ink).lineBetween(0,0,a,b).fillStyle(ink).fillCircle(a,b,width/2);
    }
    hand(hands.hour,.46,r*.135,0x7446c9);
    hand(hands.minute,.64,r*.075,0x156cba);
    g.fillStyle(0x183861).fillCircle(0,0,r*.09);
    return group;
  }
  const direction=(minutes:number)=>({3:'вправо',6:'вниз',9:'влево',12:'вверх'}[Math.floor(minutes/60)]);
  function place(value:number,index:number){
    if(solved||index<0){render();return;}
    if(matched[index]){selected=null;render();return;}
    if(times[index]!==value){
      selected=value;render();
      c.hooks.feedback(c.mode==='together'?'На выбранных часах короткая стрелка смотрит '+direction(value)+'. Найди героя с такой же стрелкой.':times[index]%60!==value%60?'Проверь длинную стрелку: на 12 — 00 минут, на 6 — 30 минут.':afternoon?'Проверь короткую стрелку. После полудня 1 — это 13 часов, 2 — 14 и так далее.':'Проверь короткую стрелку: она показывает час встречи.','try');return;
    }
    if(!reduceMotion()){
      const {r,y}=layout();
      const clock=dial(360+(sources.indexOf(value)-(count-1)/2)*(count===2?306:696/count),y,r,value,true);
      const card=cardPositions()[index];
      c.effects.add(clock);
      c.scene.tweens.add({targets:clock,x:card.x,y:card.y,scale:.32,alpha:0,duration:350,ease:'Sine.Out',onComplete:()=>clock.destroy()});
    }
    matched[index]=true;selected=null;highlight=-1;render();
    if(matched.every(Boolean)){solved=true;render();c.hooks.win('Ура! Теперь у каждого свои часы!');}else c.hooks.feedback('Встреча запланирована!','good');
  }
  function render(){
    c.clear();const h=c.height;
    const {zoomH,r,y}=layout();
    cardPositions().forEach((p,i)=>{
      const done=matched[i],together=c.mode==='together';
      panel(c,p.x,p.y,p.w,p.h,done?'#dffbec':'#ffffff',done?'#24b180':highlight===i?'#fbad16':'#e6f4ff',34);
      const hero=c.scene.add.image(p.x,p.y-p.h*(together?.265:.125),'hero-'+HEROES[i][0]);
      hero.setScale(Math.min(p.w*.8/hero.width,p.h*(together?.41:.66)/hero.height));c.root.add(hero);
      if(solved)bounce(c,hero,Math.min(12,p.h*.04),i*115);
      if(together)dial(p.x,p.y+p.h*.255,Math.min(p.w*.36,p.h*.194),times[i],false);
      const name=label(c,p.x,p.y+p.h*(together?-.002:.328),HEROES[i][1]+(together?'':' · '+formatClock(times[i])),Math.min(34,p.h*.183),{fontStyle:'bold'});
      name.setScale(Math.min(1,(p.w-15)/name.width));
      if(done){
        c.root.add(c.scene.add.circle(p.x+p.w/2-24,p.y-p.h/2+24,22,0x088562));
        label(c,p.x+p.w/2-24,p.y-p.h/2+24,'✓',30,{color:'#ffffff',fontStyle:'bold'});
      }
      if(!solved&&!done)target(c,'meeting-'+i,p.x,p.y,p.w,p.h,()=>{if(selected!==null)place(selected,i);else c.hooks.feedback('Сначала выбери часы внизу.');});
    });
    if(solved){
      const bell=c.scene.add.image(360,h*.731,'clock');
      bell.setScale(Math.min(186,h*.228)/Math.max(bell.width,bell.height));c.root.add(bell);
      const rings=c.scene.add.graphics();c.root.add(rings);
      for(const side of [-1,1])for(const radius of [108,128]){
        const angle=side===1?0:Math.PI;
        rings.lineStyle(8,0xfffcde).beginPath().arc(360,bell.y,radius,angle-.38,angle+.38).strokePath();
      }
      if(!reduceMotion())c.scene.tweens.add({targets:bell,angle:{from:-12,to:12},duration:85,yoyo:true,repeat:3,onComplete:()=>bell.setAngle(0)});
      label(c,360,h*.922,'Все встречи запланированы!',35,{fontStyle:'bold'});return;
    }
    sources.forEach((value,i)=>{
      if(times.some((t,j)=>t===value&&matched[j]))return;
      const x=360+(i-(count-1)/2)*(count===2?306:696/count);
      const group=dial(x,y,r,value,true);
      if(selected===value){
        group.add(c.scene.add.circle(r*.72,r*.72,21,0x088562));
        group.add(c.scene.add.text(r*.72,r*.72,'✓',{fontSize:30,fontStyle:'bold',color:'#fff'}).setOrigin(.5));
      }
      group.setSize(r*2+16,r*2+16).setInteractive({useHandCursor:true});c.scene.input.setDraggable(group);
      let dragged=false;
      group.on('pointerdown',()=>{dragged=false;});group.on('dragstart',()=>{dragged=true;c.root.bringToTop(group);});
      group.on('drag',(_p:unknown,dx:number,dy:number)=>group.setPosition(dx,dy));
      group.on('dragend',()=>place(value,cardPositions().findIndex((p)=>Math.abs(group.x-p.x)<p.w/2&&Math.abs(group.y-p.y)<p.h/2)));
      group.on('pointerup',()=>{if(!dragged){selected=value;render();c.hooks.feedback('Часы выбраны. Теперь коснись карточки нужного героя.');}});
      c.controls.push({id:'clock-'+value,x,y,width:r*2+16,height:r*2+16});
    });
    button(c,'zoom-clock',360,h-zoomH/2-10,408,zoomH,'Увеличить часы',()=>{
      if(selected===null){c.hooks.feedback('Сначала коснись часов, которые хочешь рассмотреть.');return;}
      c.hooks.clockPreview(selected);
    });
  }
  c.hooks.instruction(c.mode==='together'?'Найди каждому герою такие же часы.':halfHours?'Длинная стрелка на 6 — 30 минут. Короткая — между часами. Подбери будильники.':afternoon?'Теперь встречи после полудня: например, 13:00 — час дня. Раздай будильники.':'Короткая стрелка показывает часы. Подбери будильник для каждой встречи.');
  return {render,hasProgress:()=>matched.some(Boolean),hint(){highlight=matched.findIndex((v)=>!v);if(highlight>=0){selected=times[highlight];render();c.hooks.feedback(c.mode==='together'?'Часы уже выбраны. Теперь коснись героя в рамке.':'На выбранных часах '+formatClock(selected)+'. Коснись выделенной встречи.');}},inspect:()=>({times,sources,matched,selected,solved})};
};
export default create;
