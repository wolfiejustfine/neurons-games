import { bounce,fly } from '../play/effects';
import { PROP_NAMES } from '../catalog';
import { SHADOW_ROUNDS,shadowLesson } from '../challenges';
import { panel,picture,target,label,confetti,button } from '../play/draw';
import type { RoundFactory } from '../play/types';
const create:RoundFactory=(c)=>{
  let part=0,question=shadowLesson(c.level,part,c.mode),solved=false,itemSolved=false,hinted=false,wrong:string[]=[];
  const count=SHADOW_ROUNDS[c.level];
  let separated=false;
  const name=(key:string)=>PROP_NAMES[key.startsWith('shadow-')?key.split('-')[1]:key];
  function compareEdges(){
    switch(question.family){
      case 'key': return 'Сравни зубчики ключей и форму верхней части.';
      case 'cup': return 'Посмотри, с какой стороны ручка и есть ли носик.';
      case 'rocket': return 'Сравни нос ракеты и форму крыльев.';
      case 'flask': return 'Сравни дно колб и выступы по бокам.';
      default: return 'Обведи глазами край тени. Найди картинку с таким же краем.';
    }
  }
  function next(){
    part++;separated=false;question=shadowLesson(c.level,part,c.mode);itemSolved=false;hinted=false;wrong=[];
    render();c.hooks.feedback('Новая тень. Сравни детали.');
  }
  function render(){
    c.clear();const w=c.width,h=c.height;
    label(c,w/2,h*.025,'ПРЕДМЕТ '+(part+1)+' ИЗ '+count,27);
    const screen=c.scene.add.graphics();c.root.add(screen);
    screen.fillStyle(0x4654a1).fillRoundedRect(60,h*.06,600,h*.35,34)
      .fillStyle(0x293d7a).fillRoundedRect(60,h*.395,600,16,8);
    panel(c,w/2,h*.232,562,h*.302,itemSolved?'#fff5c8':'#e9eaf8','#b9ceff',23);
    for(const x of [70,650])screen.fillStyle(itemSolved?0x6fffbc:0xffdd85).fillCircle(x,h*.24,6);
    const size=Math.min(232,h*.272);
    const cover=question.cover;
    const reveal=separated||itemSolved;
    const shift=cover?size*(reveal?.53:question.gap/2):0;
    const center=360-shift;
    picture(c,question.answer,center,h*.24,size,!itemSolved).setAngle(reveal?0:question.rotation);
    if(cover){
      picture(c,cover,360+shift,h*.24+size*(reveal?0:.09),size*.86,!reveal);
    }
    if(itemSolved){
      label(c,360,h*.52,'Это '+name(question.answer)+'!',36,{color:'#105b4f',fontStyle:'bold'});
      if(solved){
        const light=c.scene.add.graphics();c.root.add(light);
        light.fillStyle(0xffef99,.56).fillTriangle(360,h*.78,132,h*.57,588,h*.57);
        bounce(c,picture(c,'lamp',360,h*.807,Math.min(178,h*.245)),14);
      }
      if(!solved)button(c,'next-shadow',360,h*.76,400,90,'Следующая тень',next);
      return;
    }
    const sameName=question.options.every(key=>name(key)===name(question.answer));
    const cardW=288,cardH=Math.min(190,h*.245);
    question.options.forEach((key,i)=>{
      const x=question.options.length===3&&i===2?360:i%2===0?205:515,y=h*(i<2?.55:.825),isAnswer=key===question.answer;
      panel(c,x,y,cardW,cardH,hinted&&isAnswer?'#edf9f2':wrong.includes(key)?'#fff5f1':'#fff',hinted&&isAnswer?'#72bd9a':'#dbe7f1');
      picture(c,key,x,sameName?y:y-12,Math.min(cardH-(sameName?10:32),180));
      if(!sameName)label(c,x,y+cardH/2-21,name(key),26);
      target(c,'choice-'+key,x,y,cardW,cardH,()=>{
        if(isAnswer){
          fly(c,{x,y},{x:center,y:h*.24},{image:question.answer});
          itemSolved=true;solved=part+1===count;render();confetti(c,360,h*.24);
          if(solved)c.hooks.win('Все тени узнаны! Ты внимательно сравнил детали.');
          else c.hooks.feedback('Точно! Рассмотри предмет и нажми «Следующая тень».','good');
        }else{if(!wrong.includes(key))wrong.push(key);render();c.hooks.feedback(compareEdges(),'try');}
      });
    });
  }
  c.hooks.instruction(c.mode==='together'?'Найди предмет по тени. Сравни края и выступы.':question.cover?'Две тени слились. Узнай предмет слева по видимой части.':'Предмет повернули. Представь его прямо и выбери точную пару.');
  return {
    render,hasProgress:()=>part>0||itemSolved||wrong.length>0,
    hint(){
      if(itemSolved){c.hooks.feedback('Ты уже узнал предмет. Нажми «Следующая тень».');return;}
      if(!separated&&(question.cover||question.rotation)){
        separated=true;render();
        c.hooks.feedback(question.cover?'Теперь тени разделились. Сравни левую тень с картинками.':'Теперь предмет стоит прямо. Сравни края.');
        return;
      }
      hinted=true;render();c.hooks.feedback('Нужный предмет подсвечен. Сравни его края с тенью.');
    },
    inspect:()=>({...question,part,count,itemSolved,solved,separated})
  };
};
export default create;
