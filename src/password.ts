import {random,route,shuffled,type Maze} from './rules.ts';
import type {AgeMode} from './catalog';

const PASSWORDS=['ЛИСА','ЗИМА','МОРОЗ','БЕРЁЗА','ВОРОНА','ДОРОГА','КАПУСТА','МАШИНА'];
const FIRST_WORDS=['А','О','У','И','АУ','ОЙ','МЫ','ДА'];

// Build a tree of rooms. A wall is the missing edge between two adjacent rooms.
function carve(size:number,rng:()=>number,together:boolean):Maze {
  const count=size*size;
  const passages=Array.from({length:count},()=>[] as number[]);
  const groups=Array.from({length:count},(_,i)=>i);
  const edges:[number,number][]=[];
  for(let i=0;i<count;i++){
    if(i%size<size-1)edges.push([i,i+1]);
    if(i+size<count)edges.push([i,i+size]);
  }
  for(const [a,b] of shuffled(edges,rng)){
    if(groups[a]===groups[b])continue;
    const merged=groups[b];
    for(let i=0;i<count;i++)if(groups[i]===merged)groups[i]=groups[a];
    passages[a].push(b);
    passages[b].push(a);
  }
  const start=together?count-1:count-size*2;
  const end=together?Math.floor(size/2):2*size-1;
  return {width:size,height:size,cells:Array(count).fill(true),start,end,passages};
}

export function passwordLesson(level:number,mode:AgeMode){
  const together=mode==='together';
  const size=(together?[5,5,5,5,6,6,6,6]:[8,8,9,9,10,10,11,11])[level];
  const word=(together?FIRST_WORDS:PASSWORDS)[level];
  const rng=random((together?618:3258)+level*79);
  const targetLength=(together?8:18)+level*(together?1:3);
  let maze=carve(size,rng,together),best=Infinity;
  for(let attempt=0;attempt<48;attempt++){
    const candidate=carve(size,rng,together);
    const path=route(candidate);
    const forks=path.filter(i=>candidate.passages![i].length>2).length;
    const score=Math.abs(targetLength-path.length)+2*Math.max(0,(together?2:5)-forks);
    if(score<best){maze=candidate;best=score;}
    if(!score)break;
  }
  const path=route(maze);
  const pickups=[...word].map((_,i)=>path[Math.ceil((i+1)*(path.length-1)/word.length)]);
  return {maze,word,pickups};
}
