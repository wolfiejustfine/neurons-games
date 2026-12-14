import { fly,sparks,bounce } from '../play/effects';
import type Phaser from 'phaser';
import { passwordLesson } from '../password';
import { neighbors,route } from '../rules';
import { gridLayout } from '../play/maze-board';
import { panel,label,picture } from '../play/draw';
import type { RoundFactory } from '../play/types';

const create:RoundFactory=c=>{
  const {word,maze,pickups}=passwordLesson(c.level,c.mode);
  const together=c.mode==='together';
  const path=[maze.start];
  const current=()=>path[path.length-1];
  const layout=()=>gridLayout(c,maze,.155,.74);
  let part=0,solved=false,guided=false;
  let last:{x:number;y:number}|null=null;

  function render(){
    c.clear();
    const h=c.height,l=layout(),size=l.cell,n=maze.width;
    const gap=Math.min(88,630/word.length,h*.127);
    [...word].forEach((ch,i)=>{
      const x=360+(i-(word.length-1)/2)*gap;
      panel(c,x,h*.065,gap*.86,gap*.86,i<part?'#e1f6eb':'#fff',i<part?'#80bfab':'#c7deef',14);
      label(c,x,h*.065,i<part?ch:'·',gap*.55,{fontStyle:'bold',color:'#326883'});
    });
    panel(c,360,l.y+l.size/2,l.size+28,l.size+28,'#fff','#c8e4ed',20);
    const g=c.scene.add.graphics();c.root.add(g);
    const wall=Math.max(5,size*.083);
    g.lineStyle(wall,0x405e83);
    for(let i=0;i<n*n;i++){
      const p=l.point(i),x=p.x-size/2,y=p.y-size/2,links=neighbors(maze,i);
      if(i<n)g.lineBetween(x,y,x+size,y);
      if(i%n===0&&(together||i!==maze.start))g.lineBetween(x,y,x,y+size);
      if(!links.includes(i+1)&&(together||i!==maze.end))g.lineBetween(x+size,y,x+size,y+size);
      if(!links.includes(i+n))g.lineBetween(x,y+size,x+size,y+size);
      c.controls.push({id:'cell-'+i,...p,width:size,height:size});
    }
    const start=l.point(maze.start),end=l.point(maze.end);
    if(!together){
      label(c,l.x/2,start.y,'➜',30,{color:'#269277'});
      label(c,720-l.x/2,end.y,'➜',30,{color:'#cd6844'});
    }
    g.lineStyle(size*.28,0x68c8cf).beginPath().moveTo(start.x,start.y);
    for(const at of path){const p=l.point(at);g.lineTo(p.x,p.y);}
    g.strokePath();
    if(guided&&!solved){
      for(const at of route(maze,current(),maze.end).slice(1)){
        const p=l.point(at);g.fillStyle(0x8655ac).fillCircle(p.x,p.y,size*.105);
      }
    }
    if(!solved)picture(c,'house',end.x,end.y,size*.87);
    else{
      g.fillStyle(0xffdf6c,.7).fillCircle(end.x,end.y,size*.47);
      bounce(c,picture(c,'house',end.x,end.y,size*.9),size*.11);
    }
    const p=l.point(current());
    if(!solved){
      g.fillStyle(0x207c91).fillCircle(p.x,p.y,size*.37);
      g.lineStyle(3,0xffdf67).strokeCircle(p.x,p.y,size*.39);
      g.fillStyle(0xffffff).fillCircle(p.x,p.y,size*.21);
    }
    if(solved)label(c,360,h*.955,'ПАРОЛЬ СОБРАН!',28,{color:'#357b65'});
    else label(c,360,h*.955,'Буквы  '+part+' / '+word.length,27);
  }

  function step(at:number){
    if(solved||!neighbors(maze,current()).includes(at))return;
    if(path.at(-2)===at)path.pop();
    else path.push(at);
    if(at===pickups[part]){
      const gap=Math.min(88,630/word.length,c.height*.127);
      const pos=layout().point(at);
      fly(c,pos,{x:360+(part-(word.length-1)/2)*gap,y:c.height*.065},{letter:word[part]});
      sparks(c,pos,0xffc935,48);
      part++;
      if(at===maze.end){
        solved=true;render();
        c.hooks.win(word.length===1?'Ты нашёл букву «'+word+'»!':'Пароль «'+word+'» собран!');
        return;
      }
      c.hooks.feedback('Нашли букву «'+word[part-1]+'»! Продолжай путь к домику.','good');
    }
    render();
  }

  // A tap may follow a straight corridor, but never skip a turn or cross a wall.
  function walkTo(at:number){
    const from=current(),n=maze.width;
    if(at<0||at===from||solved)return;
    const sameRow=Math.floor(at/n)===Math.floor(from/n);
    if(!sameRow&&at%n!==from%n)return;
    const stride=Math.sign(at-from)*(sameRow?1:n);
    for(let i=from;i!==at;i+=stride){
      if(!neighbors(maze,i).includes(i+stride))return;
    }
    for(let i=from;i!==at&&!solved;i+=stride)step(i+stride);
  }
  function down(p:Phaser.Input.Pointer){
    last={x:p.x,y:p.y};
    const at=layout().index(p.x,p.y),from=current();
    walkTo(at);
    if(!solved&&at>=0&&at!==from&&current()===from)c.hooks.feedback('Здесь стена или поворот. Начни от белой точки и веди по проходу.');
  }
  function move(p:Phaser.Input.Pointer){
    if(!p.isDown||!last||solved)return;
    const l=layout(),dx=p.x-last.x,dy=p.y-last.y;
    const steps=Math.ceil(Math.hypot(dx,dy)/(l.cell/4));
    for(let i=1;i<=steps;i++)walkTo(l.index(last.x+dx*i/steps,last.y+dy*i/steps));
    last={x:p.x,y:p.y};
  }
  function up(){last=null;}
  function key(e:KeyboardEvent){
    const delta:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-maze.width,ArrowDown:maze.width};
    if(e.key in delta){e.preventDefault();step(current()+delta[e.key]);}
  }
  const input=c.scene.input;
  input.on('pointerdown',down);input.on('pointermove',move);input.on('pointerup',up);input.on('gameout',up);
  input.keyboard?.on('keydown',key);
  c.hooks.instruction('Веди белую точку к домику. По пути откроются буквы пароля.');
  return {
    render,hasProgress:()=>part>0||path.length>1,
    hint(){guided=true;render();c.hooks.feedback('Иди по фиолетовым точкам. В тупике вернись до поворота.');},
    dispose(){
      input.off('pointerdown',down);input.off('pointermove',move);input.off('pointerup',up);input.off('gameout',up);
      input.keyboard?.off('keydown',key);
    },
    inspect:()=>({word,part,maze,path,solved,pickups,solution:route(maze,current(),maze.end)})
  };
};
export default create;
