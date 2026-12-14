import { bounce,sparks,reduceMotion } from '../play/effects';
import { riddleLesson,riddleChoices } from '../expansion';
import { PROP_NAMES } from '../catalog';
import { label,panel,picture,target,button,color } from '../play/draw';
import type { RoundFactory } from '../play/types';
import type Phaser from 'phaser';
import { narrationSource } from '../audio';
const TINTS=['#2286d6','#8961d5','#fc9f36','#2bb597'];
const create:RoundFactory=c=>{
  const {riddles,order,choiceCount}=riddleLesson(c.level,c.mode),done=Array<boolean>(riddles.length).fill(false);
  let active:number|null=null,spinning=false,solved=false,angle=0,wrong:string[]=[],highlight:string|null=null;
  let wheel:Phaser.GameObjects.Container|undefined;
  let wheelLabels:Phaser.GameObjects.Text[]=[];
  for(const riddle of riddles)void fetch(narrationSource(riddle.text,riddle.id)).catch(()=>{});
  function spin(){
    if(spinning||solved||(active!==null&&!done[active]))return;
    const next=order.find(i=>!done[i]);if(next===undefined)return;
    spinning=true;active=null;wrong=[];highlight=null;render();
    const targetAngle=Math.ceil(angle/360)*360+1080-90-(next+.5)*360/riddles.length;
    const duration=reduceMotion()?100:1000;
    if(!reduceMotion())c.scene.tweens.addCounter({from:angle,to:targetAngle,duration,ease:'Cubic.Out',onUpdate:tween=>{angle=tween.getValue()??targetAngle;if(wheel?.active)wheel.setAngle(angle);for(const text of wheelLabels)if(text.active)text.setAngle(-angle);}});
    c.scene.time.delayedCall(duration,()=>{
      angle=targetAngle;spinning=false;active=next;render();
      c.hooks.feedback('Загадка открыта. Можно послушать её или прочитать.');
      c.hooks.narrate(riddles[next].text,riddles[next].id);
    });
  }
  function answer(key:string){
    if(active===null||spinning||done[active])return;
    if(key!==riddles[active].answer){wrong.push(key);c.hooks.feedback('Эта картинка не подходит. '+riddles[active].hint,'try');render();return;}
    sparks(c,{x:360,y:c.height*.22},0xffdb45,145);
    done[active]=true;wrong=[];highlight=null;
    if(done.every(Boolean)){solved=true;render();c.hooks.win('Все загадки разгаданы!');}
    else{render();c.hooks.feedback('Это '+PROP_NAMES[key]+'! Нажми «Следующая загадка».','good');}
  }
  function render(){
    c.clear();wheelLabels=[];const h=c.height,big=active===null;
    if(solved){
      const radius=Math.min(236,h*.296),cy=h*.39;
      const g=c.scene.add.graphics();c.root.add(g);
      g.fillStyle(0x374797).fillCircle(360,cy+10,radius+8);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        g.fillStyle(color(TINTS[i%4])).beginPath().moveTo(360,cy).arc(360,cy,radius,a,a+Math.PI/4).closePath().fillPath();
      }
      g.lineStyle(7,0xffffff).strokeCircle(360,cy,radius);
      for(let i=0;i<24;i++)g.fillStyle(0xffedb5).fillCircle(360+radius*.9*Math.cos(i*Math.PI/12),cy+radius*.9*Math.sin(i*Math.PI/12),6);
      bounce(c,picture(c,'spark-star',360,cy,radius*1.25),16);
      const gap=Math.min(192,644/riddles.length);
      riddles.forEach(({answer},i)=>{
        const x=360+(i-(riddles.length-1)/2)*gap;
        panel(c,x,h*.855,gap-14,Math.min(190,h*.232),'#fffae9','#ffca53',32);
        bounce(c,picture(c,answer,x,h*.855,Math.min(gap-32,h*.18)),13,i*112);
      });
      return;
    }
    const r=big?Math.min(277,h*.30):Math.min(150,h*.135),cy=h*(big?.407:.222);
    label(c,360,h*.025,'РАЗГАДАНО: '+done.filter(Boolean).length+' / '+riddles.length,24);
    c.root.add(c.scene.add.circle(360,cy+9,r+6,0x235097));
    const g=c.scene.add.graphics();wheel=c.scene.add.container(360,cy,[g]).setAngle(angle);c.root.add(wheel);
    riddles.forEach((_,i)=>{
      const a=i*Math.PI*2/riddles.length,b=(i+1)*Math.PI*2/riddles.length;
      if(riddles.length===1)g.fillStyle(color(done[i]?'#43b888':TINTS[0])).fillCircle(0,0,r);
      else g.fillStyle(color(done[i]?'#43b888':TINTS[i])).beginPath().moveTo(0,0).arc(0,0,r,a,b).closePath().fillPath();
      if(riddles.length>1)g.lineStyle(4,0xffffff).lineBetween(0,0,Math.cos(a)*r,Math.sin(a)*r);
      const mid=(a+b)/2;
      const t=c.scene.add.text(Math.cos(mid)*r*.61,Math.sin(mid)*r*.61,done[i]?'✓':'?',{fontFamily:'Rubik,Arial',fontSize:r*.34,color:'#fff',fontStyle:'bold'}).setOrigin(.5).setAngle(-angle);wheel!.add(t);wheelLabels.push(t);
    });
    if(big){
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        g.fillStyle(0xffffff,.09).beginPath().moveTo(0,0).arc(0,0,r*.9,a,a+.18).closePath().fillPath();
      }
      g.lineStyle(r*.086,0x243b8e).strokeCircle(0,0,r*.952);
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        g.fillStyle(i%2?0xffdb63:0xfff8d7).fillCircle(Math.cos(a)*r*.952,Math.sin(a)*r*.952,r*.024);
      }
    }
    const hub=r*.17;
    g.lineStyle(7,0xfafcff).strokeCircle(0,0,r);
    g.fillStyle(0xc87c28).fillCircle(0,hub*.1,hub);
    g.fillStyle(0xffca50).fillCircle(0,0,hub);
    g.lineStyle(4,0xfff8b8).strokeCircle(0,0,hub);
    g.fillStyle(0xfff7ce).fillCircle(-hub*.32,-hub*.42,hub*.22);
    const pointer=c.scene.add.graphics();c.root.add(pointer);const tip=big?30:16;
    pointer.fillStyle(0xffbd30).fillTriangle(360-tip,cy-r-15,360+tip,cy-r-15,360,cy-r+tip);
    pointer.lineStyle(4,0xffffff).strokeTriangle(360-tip,cy-r-15,360+tip,cy-r-15,360,cy-r+tip);
    if(active===null){
      if(!spinning)target(c,'wheel',360,cy,2*r,2*r,spin);
      button(c,'spin',360,h*.849,474,Math.min(116,h*.16),spinning?'Колесо крутится…':'Крутить колесо',spin);
      return;
    }
    if(done[active]){
      button(c,'spin',360,h*.442,404,Math.min(98,h*.105),'Следующая загадка',spin);
    }else button(c,'listen-riddle',360,h*.442,404,Math.min(98,h*.105),'Послушать загадку',()=>c.hooks.narrate(riddles[active!].text,riddles[active!].id,true));
    const question=riddles[active].text;
    panel(c,360,h*.596,658,h*.16,'#fffdf8','#e8e1d6',23);
    label(c,360,h*.596,question,26,{wordWrap:{width:604},lineSpacing:5});
    {
      const choices=riddleChoices(riddles[active].answer,c.level,active,choiceCount);
      choices.forEach((key,i)=>{
        const step=choiceCount===2?280:choiceCount===3?200:153;
        const x=360-(choiceCount-1)*step/2+i*step,y=h*.815,w=step-16;
        const correct=done[active!]&&key===riddles[active!].answer;
        panel(c,x,y,w,Math.min(182,h*.24),correct?'#edf8ef':wrong.includes(key)?'#fff1ed':'#fff',highlight===key||correct?'#82b69b':'#dbe6ef',22);
        picture(c,key,x,y-10,Math.min(w-25,h*.145));
        label(c,x,y+Math.min(62,h*.09),PROP_NAMES[key],23);
        if(!done[active!]&&!solved)target(c,'answer-'+key,x,y,w,Math.min(182,h*.24),()=>answer(key));
      });
    }

  }
  c.hooks.instruction('Крути колесо, слушай загадку и выбирай картинку-ответ.');
  return {render,hasProgress:()=>active!==null||spinning||done.some(Boolean),hint(){if(spinning){c.hooks.feedback('Колесо крутится. Дождись загадки.');return;}if(active===null){c.hooks.feedback('Нажми «Крутить колесо», чтобы открыть загадку.');return;}if(done[active]){c.hooks.feedback('Ты уже нашёл ответ. Нажми «Следующая загадка».');return;}highlight=riddles[active].answer;render();c.hooks.feedback(riddles[active].hint+' Подходящая картинка выделена.');},inspect:()=>({riddles,order,done,active,spinning,solved,angle,choices:active===null?[]:riddleChoices(riddles[active].answer,c.level,active,choiceCount)})};
};
export default create;
