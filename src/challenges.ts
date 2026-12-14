import { random,shuffled } from './rules.ts';
import { PROPS,type AgeMode } from './catalog.ts';
import proofreadingContent from '../assets/proofreading-content.json' with {type:'json'};

export const SHADOW_OPTIONS=[3,3,3,4,4,4,4,4] as const;
export const SHADOW_ROUNDS=[2,2,3,3,3,3,4,4] as const;
export const SHADOW_FAMILIES=['key','cup','flask','rocket'] as const;
export const SHADOW_TEXTURES=SHADOW_FAMILIES.flatMap(family=>[0,1,2,3].map(i=>'shadow-'+family+'-'+i));
// Distances between centres in units of the first sprite. Tuned per pair so
// the silhouettes overlap while the handle, teeth or fins stay identifiable.
const SHADOW_GAPS=[
  [],[],[.36,.39,.54],[.49,.30,.49],[.30,.45,.54],[.45,.27,.39],
  [.49,.45,.24,.45],[.39,.30,.49,.33],
];
export function shadowLesson(level:number,part:number,mode:AgeMode='solo'){
  const together=mode==='together';
  const rng=random((together?981:2251)+level*187+part*53);
  const family=together&&level===0?null:SHADOW_FAMILIES[(level+part+(together?3:0))%4];
  const pool=family?[0,1,2,3].map(i=>'shadow-'+family+'-'+i):PROPS;
  const options=shuffled(pool,rng).slice(0,SHADOW_OPTIONS[level]);
  const answer=options[Math.floor(rng()*options.length)];
  const tilt=together?[0,0,0,12,12,22,22,22]:[90,135,180,60,105,155,90,135];
  const turnRight=part%2===1&&(together||level<6||(level===7&&part===3));
  const rotation=(turnRight?1:-1)*tilt[level];
  const cover=together||level<2?null:['box','ball','book'][(level+part)%3];
  return {answer,options,family,rotation,cover,gap:cover?SHADOW_GAPS[level][part]:0};
}

export const PROOFREAD_COUNTS=[4,4,6,6,6,9,9,9] as const;
export const PROOFREAD_WORDS:readonly string[]=proofreadingContent.solo;
export function buildProofreadingLesson(target:string,count:number,seed:number){
  if(!/^[А-ЯЁ]{3,8}$/.test(target))throw new Error('Proofreading words must contain 3–8 uppercase Russian letters.');
  const variants=new Set<string>();
  for(let i=0;i<target.length;i++){
    variants.add(target.slice(0,i)+target.slice(i+1));
    if(i+1<target.length)variants.add(target.slice(0,i)+target[i+1]+target[i]+target.slice(i+2));
    const similar:Record<string,string>={О:'С',С:'О',П:'Л',Т:'Г',А:'Д',Р:'Ь',М:'Л',К:'Ж',Л:'П',И:'Н'};
    variants.add(target.slice(0,i)+(similar[target[i]]??(target[i]==='А'?'О':'А'))+target.slice(i+1));
  }
  variants.delete(target);
  const spelling:Record<string,string>={МОРОЗ:'МАРОЗ',БЕРЁЗА:'БИРЁЗА',СОБАКА:'САБАКА',ВОРОБЕЙ:'ВАРОБЕЙ',МАШИНА:'МАШЫНА',СУББОТА:'СУБОТА',КАРАНДАШ:'КОРАНДАШ'};
  const trap=spelling[target];
  if(trap)variants.delete(trap);
  const wrong=shuffled([...variants],random(seed));
  if(trap)wrong.unshift(trap);
  const words=shuffled(Array.from({length:count},(_,i)=>i%2===0?target:wrong[Math.floor(i/2)%wrong.length]),random(seed+17));
  return {target,words};
}
export function proofreadingLesson(level:number,mode:AgeMode='solo'){
  if(mode==='together'){
    const target=proofreadingContent.together[level],count=[2,2,3,3,4,4,4,4][level];
    if(level<2)return {target,words:shuffled([target,target.slice(0,-1)],random(340+level))};
    return buildProofreadingLesson(target,count,340+level);
  }
  return buildProofreadingLesson(PROOFREAD_WORDS[level%PROOFREAD_WORDS.length],PROOFREAD_COUNTS[level],517+level);
}
