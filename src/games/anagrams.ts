import { fly,bounce } from '../play/effects';
import { panel,picture,label,target,token,button } from '../play/draw';
import { shuffled,random } from '../rules';
import type { RoundFactory } from '../play/types';
import { FIRST_PICTURES,PICTURE_WORDS,pictureHint } from '../learning';
const create:RoundFactory=(c)=>{
  const [word,prop]=(c.mode==='together'?FIRST_PICTURES:PICTURE_WORDS)[c.level],letters=shuffled([...word],random(816+c.level));
  if(letters.join('')===word)letters.push(letters.shift()!);
  const slots:(number|null)[]=Array(word.length).fill(null);
  let selected:number|null=null,solved=false,hinted=-1,hintStep=0;
  const coords=()=>{const step=Math.min(118,666/word.length),start=360-(word.length-1)*step/2;return slots.map((_,i)=>({x:start+i*step,y:c.height*.57}));};
  function place(source:number,dest:number){
    if(solved||slots.includes(source)){render();return;}
    if(dest<0){render();return;}
    if(slots[dest]!==null){c.hooks.feedback('Эта клеточка уже занята. Выбери пустую.');render();return;}
    if(letters[source]!==word[dest]){
      selected=source;render();
      c.hooks.feedback(c.mode==='together'?'Ты держишь букву «'+letters[source]+'». Найди такую же в клеточках.':'Буква «'+letters[source]+'» выбрана. Посмотри, где она стоит в слове «'+word+'».','try');return;
    }
    fly(c,{x:coords()[source].x,y:c.height*.86},coords()[dest],{letter:letters[source]});
    slots[dest]=source;selected=null;hinted=-1;hintStep=0;render();
    if(slots.every((s)=>s!==null)){solved=true;render();c.hooks.win('Получилось слово «'+word+'»!');}
    else c.hooks.feedback('Верно! Продолжай собирать слово.','good');
  }
  function render(){
    c.clear();const h=c.height;
    // Wind curls frame the picture without pointing at any letter.
    const wind=c.scene.add.graphics();c.root.add(wind);
    for(const side of [-1,1]){
      const x=360+side*248,y=h*.2;
      wind.lineStyle(7,0xffffff,.82).beginPath().arc(x,y,24,Math.PI*.48,Math.PI*2).strokePath()
        .lineBetween(x,y+24,x+side*83,y+24).lineBetween(x+side*36,y,x+side*70,y);
      if(solved)bounce(c,picture(c,'leaf',x,h*.81,78).setFlipX(side<0),22);
    }
    panel(c,360,h*.20,380,h*.30,'#fff6dc','#f1e5bf',34);
    picture(c,prop,360,h*.20,Math.min(200,h*.25));
    if(!solved)button(c,'name-picture',360,h*.417,380,Math.min(102,h*.11),'Что на картинке?',()=>c.hooks.listen('Это '+word.toLowerCase()+'. Собери слово «'+word+'».'));
    else label(c,360,h*.425,'ПРОЧИТАЙ СЛОВО',25,{letterSpacing:1});
    coords().forEach((p,i)=>{
      panel(c,p.x,p.y,Math.min(100,620/word.length),Math.min(112,h*.18),slots[i]===null?'#edf4fa':'#eff9f2',hinted===i?c.info.accent:'#d7e5ee',18);
      const letter=label(c,p.x,p.y,slots[i]===null?(c.mode==='together'?word[i]:''):letters[slots[i]!],44,{fontStyle:'bold',color:slots[i]===null?'#7a89a2':'#314b68'});
      if(solved)bounce(c,letter,11,i*65);
      if(!solved&&slots[i]===null)target(c,'slot-'+i,p.x,p.y,Math.min(100,620/word.length),Math.min(112,h*.18),()=>{if(selected!==null)place(selected,i);else c.hooks.feedback('Сначала выбери букву внизу, затем коснись клеточки.');});
    });
    label(c,360,h*.71,solved?'СЛОВО СОБРАНО!':selected===null?'Перенеси буквы в клеточки':'Теперь выбери клеточку',26);
    if(solved)bounce(c,picture(c,'spark-star',360,h*.825,Math.min(140,h*.17)));
    letters.forEach((letter,i)=>{
      if(slots.includes(i))return;
      const x=coords()[i].x,y=h*.86;
      token(c,'letter-'+i,letter,x,y,Math.min(100,620/word.length),Math.min(110,h*.19),(dx,dy)=>{
        const dest=coords().findIndex((p)=>Math.abs(dx-p.x)<Math.min(58,333/word.length)&&Math.abs(dy-p.y)<76);place(i,dest);
      },()=>{selected=i;render();c.hooks.feedback('Буква «'+letter+'» выбрана. '+(c.mode==='together'?'Коснись такой же буквы под картинкой.':'Теперь коснись пустой клеточки.'));},selected===i);
    });
  }
  c.hooks.instruction(c.mode==='together'?'Положи каждую букву на такую же букву в клеточке.':'Собери слово: переставь буквы под картинкой.');
  return {render,hasProgress:()=>slots.some(s=>s!==null),hint(){const i=slots.findIndex((s)=>s===null);if(i>=0){if(c.mode==='solo'&&i===0&&hintStep++===0){c.hooks.feedback(pictureHint(word));return;}hinted=i;selected=null;render();c.hooks.feedback('Выбери внизу букву «'+word[i]+'», затем коснись выделенной клеточки.');}},inspect:()=>({word,letters,slots,solved})};
};
export default create;
