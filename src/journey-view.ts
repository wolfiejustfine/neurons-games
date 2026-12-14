import { HERO_NAMES, gameById, type AgeMode, type GameId } from './catalog';
import { OPENING, ENDING, FINALE, SPARK_RULE, LIT_LINE, lockedLine, journey } from './journey';

const base=import.meta.env.BASE_URL+'art/';
type State=ReturnType<typeof journey>;
type Actions={
  svg:(name:string)=>string;
  show:(html:string,close:()=>void,kind:string)=>void;
  hide:()=>void;
  play:(id:GameId)=>void;
  read:(text:string)=>boolean;
  chime:(kind:'tap'|'win')=>void;
};
const routes=['M21 19 Q50 3 79 19','M79 19 Q87 49 50 50','M50 50 Q12 48 21 81','M21 81 Q50 66 79 81'];

export function renderMap(root:HTMLElement,state:State,mode:AgeMode,actions:Actions){
  const {active,lights,islands,done,sparks}=state;
  const {svg,hide,read,show,chime}=actions;
  const current=islands[active];
  const line=done?ENDING:!sparks?OPENING:current.progress[current.earned.length-1]??current.line;
  const hero=done||!sparks?'Vinch':current.hero;
  const star='<img src="'+base+'star.webp" alt="">';
  const close='<button id="island-close" class="dialog-close icon-button" aria-label="Вернуться на карту">'+svg('close')+'</button>';
  const listen='<button class="listen-map" aria-label="Послушать историю">'+svg('sound')+'</button>';
  const locked=(idx:number)=>!done&&idx>active&&!islands[idx].lit;
  const sky=islands.map((island,i)=>{
    const status=island.lit?'lit':i===active?'active':'locked';
    const alt=island.name+(island.lit?', маяк зажжён':locked(i)?', остров пока закрыт':', искр '+island.earned.length+' из '+island.games.length);
    return '<button class="isle '+status+'" data-island="'+i+'" aria-label="'+alt+'">'+
      '<img class="miniature" src="'+base+'quest-'+island.id+'.webp" alt="">'+
      '<span class="isle-name"><b>'+(island.lit?star:locked(i)?svg('lock'):i+1)+'</b>'+island.name+'</span></button>';
  }).join('');
  root.innerHTML=`
    <div class="journey-title"><h1 id="map-title">Огни Мозгополиса</h1>
      <span class="beacons" aria-label="Горит маяков ${lights} из 5"><img src="${base}quest-light.webp" alt="">${lights} / 5</span>
    </div>
    <div class="isle-chart" aria-label="Карта Мозгополиса" role="group">
      <svg class="bridges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${routes.map((path,i)=>'<path d="'+path+'" class="'+(islands[i].lit?'shining':'')+'"/>').join('')}
      </svg>${sky}
    </div>
    <div class="quest-panel">
      <div class="guide-figure"><img src="${base}cloud.webp" alt=""><img src="${base}${hero}.webp" alt="${HERO_NAMES[hero]}"></div>
      <div class="quest-words">${listen}<p>${line}</p></div>
      <button id="continue" class="launch">${done?'Зажечь звезду':!sparks?'Начать путь':'Играть <span class="spark-badge">✦ '+current.earned.length+' / '+current.games.length+'</span>'}${svg('arrow')}</button>
    </div>`;
  root.classList.toggle('whole',done);
  function bindRead(container:HTMLElement,text:string){
    const button=container.querySelector<HTMLButtonElement>('.listen-map')!;
    button.onclick=()=>{if(!read(text)){button.textContent='Нет голоса';button.setAttribute('aria-label','Голос недоступен');}};
  }
  bindRead(root,line);
  function popup(title:string,html:string,text:string){
    show(close+'<h2 id="dialog-title">'+title+'</h2>'+html,hide,'island');
    const dialog=document.getElementById('dialog')!;
    dialog.querySelector<HTMLButtonElement>('#island-close')!.onclick=hide;
    bindRead(dialog,text);
    return dialog;
  }
  function finish(){
    const dialog=popup('Мозгополис сияет!',`
      <div class="lighthouse"><img src="${base}quest-tree.webp" alt="Дерево света">${star.repeat(5)}<i></i><i></i><i></i></div>
      <div class="island-story">${listen}<p>${FINALE}</p></div>
      <button class="primary">Вернуться на карту</button>`,FINALE);
    dialog.querySelector<HTMLButtonElement>('.primary')!.onclick=hide;
    chime('win');
  }
  function visit(index:number){
    const island=islands[index];
    chime('tap');
    const text=locked(index)?lockedLine(current.name):
      island.lit?LIT_LINE:island.line;
    const count=island.earned.length;
    const choices=island.games.map(id=>{
      const game=gameById(id,mode)!;
      return '<button data-quest="'+id+'"><img src="'+import.meta.env.BASE_URL+'props/'+game.icon+'.svg" alt="">'+game.title+
        (island.earned.includes(id)?'<span aria-label="Искра собрана">'+star+'</span>':svg('arrow'))+'</button>';
    }).join('');
    const dialog=popup(island.name,`
      <img class="island-view" src="${base}quest-${island.id}.webp" alt="">
      <div class="island-story">${listen}<p>${text}</p></div>
      ${locked(index)?'<button class="primary">К маяку · '+current.name+'</button>':
        '<div class="quest-count">Искры '+count+' из '+island.games.length+'</div><div class="quest-choices">'+choices+'</div>'}
      ${!locked(index)&&!island.lit?'<p class="quest-rule">'+SPARK_RULE+'</p>':''}`,text+(!locked(index)&&!island.lit?' '+SPARK_RULE:''));
    if(locked(index))dialog.querySelector<HTMLButtonElement>('.primary')!.onclick=()=>visit(active);
    dialog.querySelectorAll<HTMLButtonElement>('[data-quest]').forEach(button=>button.onclick=()=>actions.play(button.dataset.quest as GameId));
  }
  root.querySelectorAll<HTMLButtonElement>('[data-island]').forEach(button=>button.onclick=()=>visit(Number(button.dataset.island)));
  root.querySelector<HTMLButtonElement>('#continue')!.onclick=()=>done?finish():actions.play(current.next!);
}
