import { fly,bounce } from '../play/effects';
import { PROPS,PROP_NAMES } from '../catalog';
import { random,shuffled } from '../rules';
import { MEMORY_COUNTS } from '../learning';
import { panel,label,picture,movable,target,button } from '../play/draw';
import type { RoundFactory } from '../play/types';
const create:RoundFactory=(c)=>{
  const count=c.mode==='together'?(c.level<4?2:3):MEMORY_COUNTS[c.level],rng=random(450+c.level);
  const order=shuffled(PROPS,rng).slice(0,count),tray=shuffled(order,rng),placed=Array<boolean>(count).fill(false);
  let preview=true,started=false,selected:string|null=null,hintIndex=-1,solved=false;
  const shelfRows=count<=3?[.28]:[.16,.41];
  const column=(i:number)=>count===2?232+i*256:145+(i%3)*215;
  const positions=()=>order.map((_,i)=>({x:column(i),y:c.height*shelfRows[Math.floor(i/3)]}));
  function place(prop:string,index:number){
    if(preview||solved||index<0){render();return;}
    if(placed[index]){render();return;}
    if(order[index]!==prop){selected=prop;render();c.hooks.feedback('Вещь всё ещё выбрана. Коснись другого места или нажми «Посмотреть ещё».','try');return;}
    const i=tray.indexOf(prop);
    fly(c,{x:column(i),y:c.height*(count>3?.74+Math.floor(i/3)*.16:.82)},positions()[index],{image:prop});
    placed[index]=true;selected=null;hintIndex=-1;render();
    if(placed.every(Boolean)){solved=true;render();c.hooks.win('Все вещи на своих местах!');}else c.hooks.feedback('Да, здесь его место!','good');
  }
  function render(){
    c.clear();const h=c.height;
    panel(c,360,h*.285,674,h*.536,'#d48748','#9c5638',32);
    panel(c,360,h*.28,632,h*.482,'#fff0cc','#a85f37',18);
    const shelves=c.scene.add.graphics();c.root.add(shelves);
    for(let i=1;i<6;i++)shelves.lineStyle(3,0xeccf9d,.7).lineBetween(45+i*105,h*.048,45+i*105,h*.515);
    for(const x of [36,684])for(const y of [h*.08,h*.49]){
      shelves.fillStyle(0xffda85).fillCircle(x,y,7).lineStyle(2,0xa5713e).lineBetween(x-4,y,x+4,y);
    }
    shelfRows.forEach(row=>{
      const y=h*row;
      shelves.fillStyle(0xb86737).fillRoundedRect(42,y+69,636,21,6);
      shelves.fillStyle(0xffbc66).fillRoundedRect(42,y+67,636,12,4);
    });
    positions().forEach((p,i)=>{
      if(preview||placed[i]){
        shelves.fillStyle(0x9b5932,.18).fillEllipse(p.x,p.y+59,109,16);
        const item=picture(c,order[i],p.x,p.y,125);
        if(solved)bounce(c,item,14,100*i);
      }
      else{
        panel(c,p.x,p.y,154,132,hintIndex===i?'#fffcf5':'#f4eee7',hintIndex===i?c.info.accent:'#e4d9cc',20);
        if(hintIndex===i||(c.mode==='together'&&c.level<2))picture(c,order[i],p.x,p.y,113).setAlpha(.35);
        else label(c,p.x,p.y,'?',40,{color:'#c4b8a5'});
        target(c,'shelf-'+i,p.x,p.y,154,132,()=>{if(selected)place(selected,i);else c.hooks.feedback('Сначала выбери вещь внизу, затем коснись её прежнего места.');});
      }
      label(c,p.x-65,p.y+56,String(i+1),20,{color:'#a3927e'});
    });
    if(preview){
      label(c,360,h*.69,'Рассмотри предметы. Не торопись.',29);
      button(c,'memorized',360,h*.84,360,100,started?'Продолжить':'Запомнил!',()=>{preview=false;started=true;render();c.hooks.instruction('Верни каждый предмет туда, где он стоял.');c.hooks.feedback('Выбери вещь внизу.');});
    }else{
      if(!solved)button(c,'peek',360,h*.628,390,Math.min(98,h*.093),'Посмотреть ещё',()=>{preview=true;selected=null;render();c.hooks.instruction('Рассмотри образец ещё раз. Расставленные вещи сохранятся.');});
      else{
        picture(c,'box',360,h*.756,Math.min(160,h*.23));
        label(c,360,h*.926,'В мастерской порядок!',34,{fontStyle:'bold'});
      }
      tray.forEach((prop,i)=>{
        if(placed[order.indexOf(prop)])return;
        const x=column(i),y=h*(count>3?.74+Math.floor(i/3)*.16:.82);
        if(selected===prop)panel(c,x,y,160,125,'#eaf5ff',c.info.accent,20);
        movable(c,'item-'+prop,prop,x,y,115,(dx,dy)=>place(prop,positions().findIndex((p)=>Math.abs(dx-p.x)<90&&Math.abs(dy-p.y)<80)),()=>{selected=prop;render();c.hooks.feedback('Выбрано: '+PROP_NAMES[prop]+'. Теперь коснись прежнего места.');});
      });
    }
  }
  c.hooks.instruction('Запомни, где стоят предметы. Когда будешь готов, нажми «Запомнил».');
  return {render,hasProgress:()=>started,hint(){if(preview){c.hooks.feedback('Назови вещи слева направо. Готов? Нажми «'+(started?'Продолжить':'Запомнил!')+'».');return;}hintIndex=placed.findIndex((v)=>!v);if(hintIndex>=0){render();c.hooks.feedback('На выделенном месте стоял предмет: '+PROP_NAMES[order[hintIndex]]+'.');}},inspect:()=>({order,tray,preview,placed,selected,solved})};
};
export default create;
