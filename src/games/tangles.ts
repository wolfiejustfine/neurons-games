import { sparks,reduceMotion } from '../play/effects';
import { FIRST_ROUTES,WIRE_ROUTES } from '../learning';
import { label,color,distance } from '../play/draw';
import type { RoundFactory } from '../play/types';
import type Phaser from 'phaser';
const COLORS=['#ffb128','#49c3fe','#c896ff','#56d9ad'];
const create:RoundFactory=(c)=>{
  let active=0,progress=0,tracing=false,solved=false,busy=false,showHint=false,last:{x:number;y:number}|null=null;
  const ringsVisible=()=>c.mode==='together'||showHint;
  const nextIndex=(points:{x:number;y:number}[])=>{
    let i=progress;
    while(i<100&&i<progress+12&&distance(points[i],points[progress])<68)i++;
    return i;
  };
  const patterns=c.mode==='together'?FIRST_ROUTES:WIRE_ROUTES;
  const bends=patterns[c.level];
  const count=bends.length;
  function paths(){
    return bends.map(row=>Array.from({length:101},(_,i)=>{
      const t=i/100,at=t*(row.length-1),k=Math.min(row.length-2,Math.floor(at));
      const blend=(1-Math.cos((at-k)*Math.PI))/2;
      const lane=row[k]+(row[k+1]-row[k])*blend;
      return {x:85+550*t,y:c.height*(.085+.078*lane)};
    }));
  }
  function render(){
    c.clear();const h=c.height,all=paths();
    label(c,360,h*.07,solved?'ВСЕ ПРОВОДА ПРОВЕРЕНЫ':'ПРОВОД '+Math.min(active+1,count)+' ИЗ '+count,26,{letterSpacing:1});
    const board=c.scene.add.graphics();c.root.add(board);
    board.fillStyle(0x213566).fillRoundedRect(12,h*.13,696,h*.727,38)
      .lineStyle(5,0x597fc2).strokeRoundedRect(12,h*.13,696,h*.727,38);
    for(let x=45;x<700;x+=35)for(let y=h*.16;y<h*.84;y+=35)board.fillStyle(0x86c8f5,.24).fillCircle(x,y,3);
    const drawOrder=[...all.keys()].filter(wire=>wire!==active).concat(active<count?[active]:[]);
    drawOrder.forEach((wire)=>{
      const points=all[wire];
      const done=wire<active;
      const g=c.scene.add.graphics();c.root.add(g);
      const stroke=(width:number,tint:number,alpha:number,upto=100)=>{
        g.lineStyle(width,tint,alpha).beginPath();points.slice(0,upto+1).forEach((p,i)=>{if(!i)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);});g.strokePath();
      };
      stroke(34,0x122852,1);stroke(23,color(COLORS[wire]),done?.78:wire===active?1:.38);
      if(done)stroke(6,0xfffcab,1);
      if(wire===active){stroke(8,0xfff5cf,1,progress);if(showHint){points.filter((_,i)=>i%7===0&&i>progress).forEach((p)=>g.fillStyle(0xffffff).fillCircle(p.x,p.y,5));}}
      const start=points[0],end=points[100];
      g.fillStyle(color(COLORS[wire]),1).fillCircle(start.x,start.y,27).fillRoundedRect(end.x-22,end.y-28,44,56,11);
      if(done){
        label(c,start.x,start.y,'✓',32,{fontStyle:'bold'});
        g.fillStyle(0xffde68,.25).fillCircle(end.x,end.y,45).fillStyle(0xffda4c).fillCircle(end.x,end.y,28)
          .fillStyle(0xfffee4).fillCircle(end.x,end.y,18);
        if(solved&&!reduceMotion()){
          const pulse=c.scene.add.circle(start.x,start.y,10,0xffffff);c.root.add(pulse);
          c.scene.tweens.addCounter({from:0,to:100,delay:wire*90,duration:740,onUpdate:t=>{
            const p=points[Math.round(t.getValue()??100)];
            if(pulse.active)pulse.setPosition(p.x,p.y);
          },onComplete:()=>pulse.destroy()});
        }
      }
      if(wire===active){
        g.lineStyle(5,0xffffff).strokeCircle(start.x,start.y,29);label(c,start.x,start.y,String(wire+1),25,{color:'#fff',fontStyle:'bold'});
        const p=points[progress];g.fillStyle(0xffeb7b,.35).fillCircle(p.x,p.y,35).fillStyle(0xffd66b).fillCircle(p.x,p.y,20).fillStyle(0xffffff).fillCircle(p.x,p.y,13);
        c.controls.push({id:'wire-start',x:p.x,y:p.y,width:66,height:66});
        if(ringsVisible()&&progress<100){
          const ring=points[nextIndex(points)];
          g.fillStyle(0xfff7db).fillCircle(ring.x,ring.y,21).lineStyle(5,0x8a631f).strokeCircle(ring.x,ring.y,21);
          c.controls.push({id:'wire-next',x:ring.x,y:ring.y,width:72,height:72});
        }
      }
    });
    label(c,360,h*.91,solved?'Каждый провод доведён до своего разъёма!':ringsVisible()?'Нажми на кружок или веди от белой точки':progress>0?'Продолжай по яркому проводу от белой точки':'Начни у белой точки слева',26);
  }
  function advance(p:{x:number;y:number}){
    if(!tracing||busy||solved)return;
    const points=paths()[active];let best=progress,bestD=Infinity;
    for(let i=Math.max(0,progress-2);i<=Math.min(100,progress+12);i++){
      const d=distance(p,points[i]);if(d<bestD){bestD=d;best=i;}
    }
    if(bestD>(c.mode==='together'?49:34)){
      tracing=false;
      const otherWire=paths().some((line,wire)=>wire>active&&line.some(point=>distance(p,point)<28));
      c.hooks.feedback(otherWire?'Ты перешёл на другой провод. Вернись к белой точке и продолжай по яркому.':'Палец вышел за край провода. Продолжи от белой точки — пройденный путь сохранён.');return;
    }
    if(best>progress){progress=best;render();}
    if(progress>=98&&distance(p,points[100])<35){
      busy=true;tracing=false;sparks(c,points[100],0xffda56,70);c.hooks.feedback('Провод распутан!','good');
      c.scene.time.delayedCall(350,()=>{active++;progress=0;showHint=false;busy=false;if(active===count){solved=true;render();c.hooks.win('Все лампочки горят!');}else render();});
    }
  }
  const down=(p:Phaser.Input.Pointer)=>{
    if(busy||solved)return;
    const points=paths()[active],next=points[nextIndex(points)];
    if(ringsVisible()&&distance(p,next)<38&&distance(p,next)<distance(p,points[progress])){
      tracing=true;advance(next);tracing=false;last=null;return;
    }
    tracing=distance(p,points[progress])<45;last={x:p.x,y:p.y};if(tracing)advance(p);else c.hooks.feedback(ringsVisible()?'Коснись кружка на ярком проводе.':'Коснись белой точки на выделенном проводе.');
  };
  const move=(p:Phaser.Input.Pointer)=>{
    if(!p.isDown||!tracing)return;
    const from=last??p,n=Math.ceil(Math.hypot(p.x-from.x,p.y-from.y)/7)||1;
    for(let i=1;i<=n;i++)advance({x:from.x+(p.x-from.x)*i/n,y:from.y+(p.y-from.y)*i/n});
    last={x:p.x,y:p.y};
  };
  const up=()=>{tracing=false;last=null;};
  c.scene.input.on('pointerdown',down);c.scene.input.on('pointermove',move);c.scene.input.on('pointerup',up);c.scene.input.on('gameout',up);
  c.hooks.instruction(c.mode==='together'?'Нажимай на кружки вдоль яркого провода. Можно и вести пальцем.':'Проследи выделенный провод от белой точки до разъёма справа.');
  return {render,hasProgress:()=>active>0||progress>0,hint(){showHint=true;render();c.hooks.feedback('Нажми на обведённый кружок. Следующий появится дальше по тому же проводу.');},dispose(){c.scene.input.off('pointerdown',down);c.scene.input.off('pointermove',move);c.scene.input.off('pointerup',up);c.scene.input.off('gameout',up);},inspect:()=>({count,active,progress,solved,busy,paths:paths()})};
};
export default create;
