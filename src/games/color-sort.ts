import { pourStream,sparks,bounce } from '../play/effects';
import { TUBE_LEVELS,TOGETHER_TUBES,CAPACITY,pour,sortedTubes,tubeSolution,type Tubes } from '../rules';
import { label,panel,target,button } from '../play/draw';
import type { RoundFactory } from '../play/types';
const COLORS=[0x75afdf,0xeaae65,0xac8bce,0x80baa0];
const SYMBOLS=['●','▲','■','★'];
const create:RoundFactory=(c)=>{
  let tubes:Tubes=(c.mode==='together'?TOGETHER_TUBES:TUBE_LEVELS)[c.level].map((t)=>[...t]),selected:number|null=null,moves=0,solved=false;
  const history:Tubes[]=[];
  let destination:number|null=null;
  function render(){
    c.clear();const h=c.height;
    label(c,360,h*.047,solved?'Все цвета собраны!':'Собери 4 слоя одного цвета',30,{fontStyle:'bold'});
    const cols=tubes.length>4?3:tubes.length,rows=Math.ceil(tubes.length/cols),stepX=cols===3?205:158;
    const tubeH=Math.min(300,h*(rows===2?.29:.48)),tubeW=96,layer=(tubeH-23)/CAPACITY;
    const centers=tubes.map((_,i)=>{
      const countThisRow=Math.min(cols,tubes.length-Math.floor(i/cols)*cols);
      const x=360-(countThisRow-1)*stepX/2+(i%cols)*stepX,y=h*(rows===2?.258+Math.floor(i/cols)*.393:.45);
      return {x,y};
    });
    const rack=c.scene.add.graphics();c.root.add(rack);
    for(let row=0;row<rows;row++){
      const left=centers[row*cols],right=centers[Math.min(centers.length,(row+1)*cols)-1];
      const width=right.x-left.x+186,y=left.y+tubeH*.215;
      rack.fillStyle(0x467caa).fillRoundedRect(left.x-93,y,width,25,10)
        .fillStyle(0xb3dfed).fillRoundedRect(left.x-93,y,width,11,6);
      for(const x of [left.x-82,right.x+82])rack.fillStyle(0x4581a9).fillRoundedRect(x-9,y,18,tubeH*.28,7);
    }
    tubes.forEach((tube,i)=>{
      const {x,y}=centers[i];
      if(selected===i||destination===i)panel(c,x,y,tubeW+30,tubeH+18,destination===i?'#fff6d8':'#f0ebfc',destination===i?'#b78322':'#b4a4de',25);

      const g=c.scene.add.graphics();c.root.add(g);
      g.fillStyle(0xf3fbff,.88).fillRoundedRect(x-tubeW/2,y-tubeH/2,tubeW,tubeH,{tl:8,tr:8,bl:30,br:30});
      tube.forEach((color,j)=>{
        const bottom=y+tubeH/2-8-j*layer;
        g.fillStyle(COLORS[color],1).fillRoundedRect(x-tubeW/2+7,bottom-layer,tubeW-14,layer+1,j===0?{tl:0,tr:0,bl:22,br:22}:0);
        label(c,x,bottom-layer/2,SYMBOLS[color],21,{color:'#ffffff',fontStyle:'bold'});
      });
      g.lineStyle(4,0x518ec1).beginPath().moveTo(x-tubeW/2,y-tubeH/2).lineTo(x-tubeW/2,y+tubeH/2-tubeW/2).arc(x,y+tubeH/2-tubeW/2,tubeW/2,Math.PI,0,true).lineTo(x+tubeW/2,y-tubeH/2).strokePath();
      g.lineStyle(5,0xffffff,.6).lineBetween(x-tubeW/2+14,y-tubeH/2+15,x-tubeW/2+14,y+tubeH/2-45);
      if(destination===i)label(c,x,y-tubeH/2+layer/2+5,'↓',Math.min(46,layer),{fontStyle:'bold',color:'#895108'});
      g.lineStyle(6,0x518ec1).lineBetween(x-tubeW/2-6,y-tubeH/2,x+tubeW/2+6,y-tubeH/2);
      const full=tube.length===CAPACITY&&tube.every(v=>v===tube[0]);
      if(full){
        g.fillStyle(0xfac878).fillRoundedRect(x-42,y-tubeH/2-8,84,17,5);
        if(solved)bounce(c,label(c,x,y-tubeH/2,'★',40,{color:'#884008'}),9,i*80);
      }
      label(c,x,y+tubeH/2+32,'№ '+(i+1)+(full?' ✓':''),23,{color:full?'#10694e':'#18396b'});
      if(!solved)target(c,'tube-'+i,x,y,tubeW+30,tubeH+20,()=>{
        if(selected===null){if(tube.length){selected=i;render();c.hooks.feedback('Теперь выбери пустую пробирку или такой же верхний цвет.');}else c.hooks.feedback('Сначала выбери пробирку с жидкостью.');return;}
        if(selected===i){selected=null;destination=null;render();c.hooks.feedback('Выбери другую пробирку.');return;}
        const next=pour(tubes,selected,i);
        if(!next){const full=tubes[i].length>=CAPACITY;render();c.hooks.feedback(full?'Эта пробирка заполнена. Выбери другую.':'Верхние цвета разные. Выбери такой же цвет или пустую пробирку.','try');return;}
        const tint=COLORS[tubes[selected].at(-1)!];
        const from=centers[selected];
        pourStream(c,{x:from.x,y:from.y-tubeH/2},{x,y:y-tubeH/2},tint);
        if(next[i].length===CAPACITY)sparks(c,{x,y:y-tubeH/2},tint);
        history.push(tubes.map((t)=>[...t]));tubes=next;selected=null;destination=null;moves++;render();
        if(sortedTubes(tubes)){solved=true;render();c.hooks.win('Каждый цвет собран в полную пробирку!');}
        else if(!tubes.some((_,a)=>tubes.some((__,b)=>pour(tubes,a,b))))c.hooks.feedback('Попробуй отменить ход или начни задание ещё раз.');
        else if(tubes.every(t=>!t.length||t.every(v=>v===t[0])))c.hooks.feedback('Цвета разделены! Теперь соедини одинаковые: в полной пробирке должно быть 4 слоя.','good');
        else c.hooks.feedback('Перелили! Какой цвет соберём дальше?','good');
      });
    });
    label(c,190,h*.93,'Ходов: '+moves,27);
    if(!solved)button(c,'undo',510,h*.93,258,Math.min(104,h*.115),'Отменить ход',()=>{
      const prev=history.pop();if(prev&&!solved){tubes=prev;moves=Math.max(0,moves-1);selected=null;destination=null;render();c.hooks.feedback('Ход отменён. Выбери пробирку.');}
    });
  }
  c.hooks.instruction('Собери весь цвет в одну полную пробирку. Выбери, откуда и куда перелить.');
  return {render,hasProgress:()=>moves>0,hint(){const path=tubeSolution(tubes);if(path?.length){[selected,destination]=path[0];render();c.hooks.feedback('Пробирка '+(selected+1)+' уже выбрана. Коснись пробирки '+(destination+1)+' со стрелкой.');}else if(!solved)c.hooks.feedback('Отмени несколько ходов или начни задание заново.');},inspect:()=>({tubes,selected,moves,solution:tubeSolution(tubes),solved})};
};
export default create;
