import type Phaser from 'phaser';
import type { PlayContext } from './types';

type Point={x:number;y:number};
export const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

// Transient effects belong to the scene, not the board. A second move can
// rebuild the board without cancelling the first animation or taking input.
function animate(c:PlayContext,node:Phaser.GameObjects.GameObject,duration:number,frame:(t:number)=>void){
  if(reduceMotion()){node.destroy();return;}
  c.effects.add(node);
  frame(0);
  c.scene.tweens.addCounter({from:0,to:1,duration,
    onUpdate:tween=>frame(tween.getValue()??1),onComplete:()=>node.destroy()});
}

export function sparks(c:PlayContext,p:Point,tint=0xffbc38,radius=78){
  if(reduceMotion())return;
  const g=c.scene.add.graphics().setPosition(p.x,p.y);
  animate(c,g,460,t=>{
    g.clear().setAlpha(1-t*t);
    for(let i=0;i<9;i++){
      const a=i*2*Math.PI/9,d=radius*(.21+.79*t*(2-t))*(1-i%3*.13);
      const x=Math.cos(a)*d,y=Math.sin(a)*d+18*t*t,s=(1-t)*9+2;
      g.fillStyle(i%2?tint:0xffffff);
      if(i%3)g.fillCircle(x,y,s*.57);
      else g.fillTriangle(x-s,y,x+s,y,x,y-s*1.6).fillTriangle(x-s,y,x+s,y,x,y+s*1.6);
    }
  });
}

export function fly(c:PlayContext,from:Point,to:Point,content:{image:string}|{letter:string}){
  if(reduceMotion())return;
  const token=c.scene.add.container(0,0);
  if('image' in content){
    const img=c.scene.add.image(0,0,content.image);
    token.add(img.setScale(86/Math.max(img.width,img.height)));
  }else{
    token.add(c.scene.add.circle(0,0,38,0xffde74).setStrokeStyle(4,0xffffff));
    token.add(c.scene.add.text(0,0,content.letter,{fontFamily:'Rubik,Arial',fontSize:43,fontStyle:'bold',color:'#17396a'}).setOrigin(.5));
  }
  animate(c,token,380,t=>{
    const f=t*(2-t);
    token.setPosition(from.x+(to.x-from.x)*f,from.y+(to.y-from.y)*f-Math.sin(Math.PI*t)*64);
    token.setAngle(14*Math.sin(Math.PI*t)).setScale(1-.32*t).setAlpha(Math.min(1,(1-t)*5));
  });
}

export function pourStream(c:PlayContext,from:Point,to:Point,tint:number){
  if(reduceMotion())return;
  const g=c.scene.add.graphics();
  animate(c,g,480,t=>{
    g.clear();
    for(let i=0;i<20;i++){
      const u=t*1.48-i*.025;
      if(u<0||u>1)continue;
      const x=from.x+(to.x-from.x)*u,y=from.y+(to.y-from.y)*u-4*u*(1-u)*Math.min(80,from.y-10,to.y-10);
      g.fillStyle(tint,.95).fillCircle(x,y,10-i*.2).fillStyle(0xffffff,.6).fillCircle(x-3,y-3,3);
    }
  });
}

// Use only for art which has no hit area, never move the touch target.
export function bounce(c:PlayContext,node:Phaser.GameObjects.Image|Phaser.GameObjects.Text,dy=14,delay=0){
  if(!reduceMotion())c.scene.tweens.add({targets:node,y:node.y-dy,ease:'Sine.Out',delay,duration:145,yoyo:true});
}
