import { sparks,bounce } from '../play/effects';
import { random,shuffled } from '../rules';
import { label,panel,target,picture } from '../play/draw';
import type { RoundFactory } from '../play/types';

const create:RoundFactory=c=>{
  const count=[2,2,3,3,4,4,5,6][c.level];
  const numbers=shuffled(Array.from({length:count},(_,i)=>i+1),random(709+c.level));
  let next=1,hinted=false;
  function render(){
    c.clear();
    const cols=count>4?3:2,rows=Math.ceil(count/cols);
    const stepY=Math.min(214,c.height*.55/rows),top=c.height*.61-(rows-1)*stepY/2;
    const h=c.height;
    if(next>count){
      const ribbon=c.scene.add.graphics();c.root.add(ribbon);
      ribbon.fillStyle(0x356cb2).fillTriangle(335,h*.26,252,h*.58,380,h*.47)
        .fillTriangle(385,h*.26,468,h*.58,340,h*.47);
      bounce(c,picture(c,'spark-star',360,h*.278,Math.min(290,h*.37)),20);
      const gap=Math.min(104,620/count);
      for(let value=1;value<=count;value++){
        const x=360+(value-(count+1)/2)*gap;
        panel(c,x,h*.735,gap-10,104,'#fff9e0','#ffd26a',25);
        bounce(c,label(c,x,h*.735,String(value),61,{fontStyle:'bold'}),14,value*72);
      }
      return;
    }
    const rail=c.scene.add.graphics();c.root.add(rail);
    rail.fillStyle(0x365fa8).fillRoundedRect(128,h*.158-9,464,18,8);
    for(let i=0;i<count;i++){
      const side=i<Math.ceil(count/2)?-1:1;
      const x=360+side*(134+i%Math.ceil(count/2)*49);
      rail.fillStyle(0x34599b).fillCircle(x,h*.158,23).fillStyle(i<next-1?0xffde58:0xf5fbff).fillCircle(x,h*.158,18);
    }
    panel(c,360,c.height*.158,184,c.height*.25,'#ffec9e','#ffffff',42);
    label(c,360,c.height*.158,String(next),Math.min(112,c.height*.18),{fontStyle:'bold'});
    numbers.forEach((value,i)=>{
      const row=Math.floor(i/cols),inRow=Math.min(cols,count-row*cols);
      const x=360+(i%cols-(inRow-1)/2)*216,y=top+row*stepY,done=value<next;
      panel(c,x,y,194,stepY-12,done?'#edf8ee':'#ffffff',hinted&&value===next?'#527eae':'#c4dbea',20);
      label(c,x,y,done?'✓':String(value),Math.min(84,stepY*.52),{fontStyle:'bold',color:done?'#137554':'#17396a'});
      if(!done)target(c,'number-'+value,x,y,194,stepY-12,()=>{
        if(value!==next){c.hooks.feedback('Посмотри на число вверху. Найди такое же.','try');return;}
        sparks(c,{x,y},0xfabc35,85);next++;hinted=false;render();
        if(next>count)c.hooks.win('Ты нашёл все числа по порядку!');
        else c.hooks.feedback('Есть! Найди следующее число.','good');
      });
    });
  }
  c.hooks.instruction('Найди на поле число, которое показано вверху.');
  return {render,hasProgress:()=>next>1,hint(){hinted=true;render();c.hooks.feedback('Нужное число обведено синей рамкой.');},inspect:()=>({numbers,next,solved:next>count})};
};
export default create;
