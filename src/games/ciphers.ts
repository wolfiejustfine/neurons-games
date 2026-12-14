import { panel,label,target,token,confetti } from '../play/draw';
import { shuffled,random } from '../rules';
import { CIPHER_WORDS } from '../learning';
import type { RoundFactory } from '../play/types';
const GLYPHS=['●','▲','◆','★','✚','■','♥','✦'];
const spelling=[
  'ЧА пиши с А. Сравни начало обоих слов!',
  'ЖИ пиши с И. Посмотри на конец слова «ЛЫЖИ».',
  'В слове «ЗАЯЦ» запомни букву Я.',
  'В конце слова «ГОРОД» пишем Д. Проверь словом «ГОРОДА».',
  'В словах МОРОЗ и ЗАВОД проверь последнюю букву. Скажи «морозы», «заводы».',
  'Запомни Е в слове «БЕРЁЗА».',
  'ВОРОНА и СОРОКА. В обоих словах есть ОРО!',
  'МОЛОКО и МОЛОТОК. В каждом слове три буквы О!',
];
const create:RoundFactory=(c)=>{
  const together=c.mode==='together';
  const words=together?[['АУ','МЫ','УХ','ОН','МАМА','ПАПА','КОТ','ДОМ'][c.level]]:CIPHER_WORDS[c.level];
  const word=words.join('');
  const rng=random(811+c.level);
  const alphabet=shuffled([...new Set(word)],rng);
  const indices=Array.from(word,(_,i)=>i);
  const order=together?indices:shuffled(indices,rng);
  const mapping=Object.fromEntries(alphabet.map((letter,i)=>[letter,GLYPHS[i]]));
  const solved=Array<boolean>(word.length).fill(false);let selected:string|null=null,highlight=-1,finished=false;
  function points(){
    const columns=together?word.length:Math.ceil(word.length/2);
    const step=Math.min(108,676/columns);
    return order.map((index,pos)=>{
      const row=Math.floor(pos/columns);
      const length=Math.min(columns,word.length-row*columns);
      return {index,x:360+(pos%columns-(length-1)/2)*step,y:c.height*(together?.75:.475+row*.145),step};
    });
  }
  function drawWords(){
    let offset=0;
    words.forEach((value,row)=>{
      const y=c.height*(.806+row*.123),step=Math.min(80,600/value.length);
      [...value].forEach((letter,j)=>{
        const x=360+(j-(value.length-1)/2)*step;
        const open=solved[offset+j];
        panel(c,x,y,step-7,Math.min(74,c.height*.104),open?'#ddf5eb':'#f2f6fc',open?'#88c4ab':'#cbd9ed',13);
        label(c,x,y,open?letter:'·',Math.min(39,c.height*.07),{color:open?'#326e5a':'#879ebc',fontStyle:'bold'});
      });
      offset+=value.length;
    });
  }
  function place(letter:string,index:number){
    if(finished||index<0){render();return;}
    if(solved[index]){render();return;}
    if(word[index]!==letter){
      selected=letter;render();c.hooks.feedback('Выбран значок '+mapping[letter]+'. Найди такой же '+(together?'внизу.':'в середине.'),'try');return;
    }
    solved[index]=true;selected=null;highlight=-1;
    if(solved.every(Boolean)){
      finished=true;render();confetti(c,360,c.height*.56);
      c.hooks.win(together?'Послание «'+word+'» открыто!':spelling[c.level]);
    }else {render();c.hooks.feedback(together?'Буква открылась!':'Буква «'+letter+'» встала на место.','good');}
  }
  function render(){
    c.clear();const h=c.height;
    const cols=together?3:4;
    const cardW=together?176:152,cardH=Math.min(105,h*(together?.18:.131));
    label(c,360,h*.04,'ТАБЛИЦА-ПОДСКАЗКА',25,{color:'#67799b',letterSpacing:1});
    alphabet.forEach((letter,i)=>{
      const row=Math.floor(i/cols),length=Math.min(cols,alphabet.length-row*cols);
      const x=360+(i%cols-(length-1)/2)*(cardW+16),y=h*(together?.23+row*.23:.15+row*.152);
      if(!indices.some(j=>word[j]===letter&&!solved[j])){
        panel(c,x,y,cardW,cardH,'#edf5f1','#cfddd7',18);
        label(c,x,y,mapping[letter]+' '+letter+' ✓',Math.min(32,cardH*.44),{color:'#5b776b'});
        return;
      }
      token(c,'key-'+letter,mapping[letter]+'  '+letter,x,y,cardW,cardH,(dx,dy)=>{
        const hit=points().find(p=>Math.abs(p.x-dx)<p.step/2&&Math.abs(p.y-dy)<Math.min(60,h*.072));
        place(letter,hit?.index??-1);
      },()=>{
        selected=letter;highlight=-1;render();
        c.hooks.feedback(together?'Теперь коснись такого же значка в записке.':'Теперь найди такой же значок в середине.');
      },selected===letter);
    });
    if(together)label(c,360,h*.59,'СЕКРЕТНОЕ СЛОВО',26,{color:'#67799b'});
    const cardHeight=Math.min(112,h*(together?.18:.125));
    points().forEach(({x,y,index:i,step})=>{
      const w=step-9;
      panel(c,x,y,w,cardHeight,solved[i]?'#edf9f2':'#f5f0fb',highlight===i?c.info.accent:'#d5caed',16);
      const value=solved[i]?(together?word[i]:'✓'):mapping[word[i]];
      label(c,x,y,value,Math.min(45,cardHeight*.68),{fontStyle:'bold',color:solved[i]?'#528b70':'#604e86'});
      if(!solved[i])target(c,'code-'+i,x,y,w,cardHeight,()=>{
        if(selected)place(selected,i);
        else c.hooks.feedback('Сначала выбери значок с буквой в таблице наверху.');
      });
    });
    if(together)label(c,360,h*.94,finished?'Прочитай получившееся слово':'Значок превращается в букву',24,{color:'#67799b'});
    else drawWords();
  }
  c.hooks.instruction(c.mode==='together'?'Выбери значок с буквой в таблице и коснись такого же в записке.':'Выбери пару вверху и найди такой же значок в середине. Открой оба слова!');
  return {render,hasProgress:()=>solved.some(Boolean),hint(){const i=solved.findIndex((v)=>!v);if(i>=0){highlight=i;selected=word[i];render();c.hooks.feedback('Пара '+mapping[word[i]]+' и «'+word[i]+'» уже выбрана. Коснись выделенного значка.');}},inspect:()=>({word,words,order,mapping,solved,finished})};
};
export default create;
