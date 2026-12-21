import './style.css';
import './map.css';
import './play.css';
import { journey,QUEST_STORY } from './journey';
import { renderMap } from './journey-view';
import { GAMES, GAME_GROUPS, gameById, HERO_NAMES, type AgeMode, type GameInfo, type SceneGameInfo } from './catalog';
import { ageMode, selectMode, save, persist, complete, nextLevel, finishedCount, isLevelUnlocked } from './save';
import { tone, say, silence, narrate } from './audio';
import { ADULT_PROMPT, guideForLevel } from './learning';
import { clockFace,guideVisual } from './guide-visuals';
import type { PaintProblem } from './expansion';
import type { Engine } from './play/engine';

const base=import.meta.env.BASE_URL;
function modeFromUrl(){
  const requested=new URL(location.href).searchParams.get('mode');
  if(requested==='together'||requested==='solo')selectMode(requested);
}
modeFromUrl();
const catalogGame=(id:string)=>gameById(id,ageMode);
const app=document.querySelector<HTMLDivElement>('#app')!;
const svg=(name:string)=>{
  const paths:Record<string,string>={
    sound:'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
    mute:'<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m16 9 5 6m0-6-5 6"/>',
    back:'<path d="m14 5-7 7 7 7"/>',
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
    help:'<path d="M9 8a3 3 0 0 1 6 0c0 2-3 2-3 5m0 4h.01"/><circle cx="12" cy="12" r="10"/>',
    bulb:'<path d="M9 17h6m-5 4h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 3H9c0-1 0-2-1-3Z"/>',
    reset:'<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>',
    star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  };
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]??paths.star)+'</svg>';
};
app.innerHTML=[
  '<main id="home" class="home">',
  '<section class="atlas" id="map" aria-labelledby="map-title"><div class="sky-clouds" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>',
  '<header class="sky-bar"><button id="all-games"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="9" height="9" rx="3"/><rect x="13" y="2" width="9" height="9" rx="3"/><rect x="2" y="13" width="9" height="9" rx="3"/><rect x="13" y="13" width="9" height="9" rx="3"/></svg>Все игры</button>',
  '<div class="age-switch" role="group" aria-label="Возраст и формат игры"><button data-mode="together"><strong>4–5 лет</strong><span>Со взрослым</span></button><button data-mode="solo"><strong>6–8 лет</strong><span>Самостоятельно</span></button></div>',
  '<button class="icon-button sound-toggle" aria-label="Выключить звук">'+svg('sound')+'</button></header>',
  '<div class="journey" id="journey"></div></section><div class="catalog-wrap">',
  '<button id="to-map" class="secondary">'+svg('back')+'Карта Мозгополиса</button>',
  '<section class="adventures"><div class="section-heading"><div><span class="eyebrow">ТВОИ ПРИКЛЮЧЕНИЯ</span><h2>Что откроем сегодня?</h2></div><span id="collection-progress" class="collection-progress"></span></div><nav class="category-nav" aria-label="Направления развития">'+GAME_GROUPS.map(g=>'<a href="#group-'+g.id+'" data-category="'+g.id+'">'+g.title+'</a>').join('')+'</nav><div id="game-grid" class="catalog-groups"></div></section>',
  '<section class="world-note"><img loading="lazy" src="'+base+'art/world.webp" alt="Парящие острова Мозгополиса"><div><span class="eyebrow">ДОБРО ПОЖАЛОВАТЬ ДОМОЙ</span><h2>Здесь живёт любопытство</h2><p>На каждом острове тебя ждёт новое открытие.</p></div></section>',
  '<footer class="site-footer"><span>Нейроны · Учимся играя</span><button id="about-open" class="text-button">Для родителей</button></footer>',
  '</div></main>',
  `<main id="play" class="play hidden">
    <header class="play-header">
      <button id="back-home" class="icon-button" aria-label="К выбору игр">${svg('back')}</button>
      <button id="round-count" aria-label="Выбрать уровень">
        <img src="${base}art/star.webp" alt="">
        <span><span id="round-label"></span><span id="round-dots" aria-hidden="true"></span></span>
        ${svg('back')}
      </button>
      <button class="icon-button sound-toggle" aria-label="Выключить звук">${svg('sound')}</button>
    </header>
    <h1 id="play-title"></h1>
    <div class="task">
      <p id="instruction"></p>
      <button id="read-aloud" aria-label="Послушать подсказку или текущее задание">${svg('sound')}</button>
    </div>
    <div id="stage" class="stage" role="application" aria-label="Игровое поле"><div id="loading" class="loading hidden"><span class="spinner"></span>Открываем приключение…</div></div>
    <div class="coach">
      <div class="portrait"><img id="coach-hero" alt=""></div>
      <div class="speech">
        <div id="feedback" role="status" aria-live="polite"></div>
        <p id="stage-caption"></p>
      </div>
    </div>
    <footer id="play-tools" class="play-tools"><button id="how-to" class="tool-button">${svg('help')}Как играть</button><button id="hint" class="tool-button">${svg('bulb')}Подсказка</button><button id="restart" class="tool-button">${svg('reset')}Ещё раз</button></footer><div id="completion" class="completion hidden"><button id="replay-round" class="secondary">Ещё раз</button><button id="map-reward" class="hidden"></button><button id="next-round" class="primary">Дальше</button></div>
  </main>`,
  '<div id="rotate-notice" class="rotate-notice"><div><span class="rotate-symbol">↻</span><h2>Поверни экран</h2><p>Приключения удобнее проходить вертикально.<br>Мы подождём тебя здесь.</p><button id="rotate-home" class="secondary">К приключениям</button></div></div>',
  '<div id="modal" class="modal hidden"><section id="dialog" class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1"></section></div>',
  '<div id="update-notice" class="update-notice hidden">Готово обновление игр.<button id="update-button">Обновить</button></div>'
].join('');
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
let engine:Engine|undefined, enginePromise:Promise<Engine>|undefined, current:SceneGameInfo|undefined, level=0, runToken=0, won=false, modalClose:(()=>void)|undefined;
let fromMap=false;
let focusBeforeModal:HTMLElement|null=null;
let modalCleanup:(()=>void)|undefined;

function updateSound(){
  document.querySelectorAll<HTMLButtonElement>('.sound-toggle').forEach((button)=>{button.innerHTML=svg(save.sound?'sound':'mute');button.setAttribute('aria-label',save.sound?'Выключить звук':'Включить звук');button.setAttribute('aria-pressed',String(save.sound));});
}
function enableSound(){
  if(!save.sound){save.sound=true;persist();updateSound();}
}
function home(){
  runToken++;silence();engine?.stop();current=undefined;won=false;
  hideModal();el('home').classList.remove('hidden');el('play').classList.add('hidden');
  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===ageMode)));
  updateSound();
  const catalog=GAMES.map(g=>catalogGame(g.id)!);
  const completeGames=catalog.filter((g)=>finishedCount(g.id)===g.levels).length;
  el('collection-progress').innerHTML=svg('star')+completeGames+' / '+GAMES.length;
  const card=(g:GameInfo)=>{
    const i=GAMES.findIndex(item=>item.id===g.id);
    const count=finishedCount(g.id);
    return '<button class="game-card" data-game="'+g.id+'" style="--accent:'+g.accent+';--delay:'+(i*30)+'ms"><div class="card-art"><img src="'+base+'props/'+g.icon+'.svg" alt="" loading="lazy"><span class="card-number">'+String(i+1).padStart(2,'0')+'</span></div><div class="card-copy"><span class="card-skill">'+g.skill+'</span><h3>'+g.title+'</h3><p>'+g.short+'</p><div class="card-bottom"><span>'+(count?count+' из '+g.levels+' пройдено':(g.levels+' уровней'))+'</span>'+svg(count===g.levels?'star':'arrow')+'</div></div></button>';
  };
  el('game-grid').innerHTML=GAME_GROUPS.map(group=>'<section class="game-group" id="group-'+group.id+'" aria-labelledby="group-title-'+group.id+'"><header class="group-heading"><h3 id="group-title-'+group.id+'">'+group.title+'</h3><p>'+group.description+'</p></header><div class="game-grid">'+group.games.map(id=>card(catalogGame(id)!)).join('')+'</div></section>').join('');
  fromMap=false;
  renderMap(el('journey'),journey(finishedCount),ageMode,{
    svg,show:showModal,hide:hideModal,chime:tone,
    read:text=>{enableSound();return say(text);},
    play:id=>{hideModal();fromMap=true;intro(catalogGame(id)!);}
  });
}
function showModal(html:string,onClose:()=>void,kind='default'){
  modalCleanup?.();modalCleanup=undefined;silence();
  engine?.setInputEnabled(false);
  if(el('modal').classList.contains('hidden'))focusBeforeModal=document.activeElement as HTMLElement;
  el('dialog').innerHTML=html;el('dialog').dataset.kind=kind;el('modal').classList.remove('hidden');modalClose=onClose;
  (el('dialog').querySelector<HTMLElement>('.primary')??el('dialog')).focus({preventScroll:true});
  el('dialog').scrollTop=0;
}
function hideModal(){
  silence();
  modalCleanup?.();modalCleanup=undefined;
  el('modal').classList.add('hidden');modalClose=undefined;
  engine?.setInputEnabled(true);
  if(focusBeforeModal?.isConnected)focusBeforeModal.focus();focusBeforeModal=null;
}
function guideSteps(info:SceneGameInfo,n=level){
  const adult=ageMode==='together'?'<details class="adult-cue"><summary>Взрослому · когда помочь</summary><p>'+ADULT_PROMPT[info.id]+'</p></details>':'';
  return adult+'<ol class="guide-steps">'+guideForLevel(info.id,n,ageMode).map((text,i)=>'<li><span class="guide-number">'+(i+1)+'</span><span>'+text+'</span></li>').join('')+'</ol>'+guideVisual(info.id,n,ageMode);
}
const guideReadButton=()=>'<button id="guide-read" class="guide-read">'+svg('sound')+'Послушать правила</button>';
function numberQuestion(problem:PaintProblem,accept:(answer:number)=>boolean){
  const {expression}=problem;
  if(ageMode==='together'){
    const max=level<3?3:5;
    showModal('<button id="number-close" class="dialog-close icon-button" aria-label="Вернуться к рисунку">'+svg('close')+'</button><h2 id="dialog-title">Сколько точек?</h2><div class="counting-dots" id="number-value">'+Array.from({length:problem.answer},(_,i)=>'<button type="button" class="count-dot" aria-label="Отметить точку '+(i+1)+'"></button>').join('')+'</div><p id="number-note" role="status">Коснись точек по одной. Затем нажми число.</p><div class="counting-choices">'+Array.from({length:max},(_,i)=>'<button class="secondary" data-number="'+(i+1)+'">'+(i+1)+'</button>').join('')+'</div>',hideModal);
    el('number-close').onclick=hideModal;
    let counted=0;
    el('dialog').querySelectorAll<HTMLButtonElement>('.count-dot').forEach(dot=>dot.onclick=()=>{
      if(dot.disabled)return;
      counted++;
      dot.textContent=String(counted);dot.disabled=true;
      dot.setAttribute('aria-label','Сосчитано: '+counted);
      el('number-note').textContent=counted===problem.answer?'Все точки отмечены. Теперь нажми число.':'Отмечено: '+counted+'. Найди ещё точку.';
    });
    el('dialog').querySelectorAll<HTMLButtonElement>('[data-number]').forEach(button=>button.onclick=()=>{
      if(accept(Number(button.dataset.number)))hideModal();
      else el('number-note').textContent=counted===problem.answer?'Найди на точках самый большой номер. Нажми такую же цифру внизу.':counted?'Посчитай оставшиеся синие точки.':'Коснись каждой синей точки один раз.';
    });
    return;
  }
  showModal('<button id="number-close" class="dialog-close icon-button" aria-label="Вернуться к рисунку">'+svg('close')+'</button><span class="eyebrow">ЦВЕТНЫЕ ОТКРЫТИЯ</span><h2 id="dialog-title">Реши пример</h2><div class="number-expression">'+expression+' = <output id="number-value" aria-live="polite">?</output></div><p id="number-note" class="number-note" role="status">Набери ответ и нажми зелёную галочку.</p><details class="math-help" id="number-help"><summary>Показать на точках</summary><div id="dot-model"></div></details><div class="number-pad">'+['1','2','3','4','5','6','7','8','9','⌫','0','✓'].map(key=>'<button data-number="'+key+'" class="'+(key==='✓'?'number-check':'')+'" aria-label="'+(key==='⌫'?'Стереть цифру':key==='✓'?'Проверить ответ':key)+'">'+key+'</button>').join('')+'</div><button id="number-read" class="guide-read">'+svg('sound')+'Послушать пример</button>',hideModal);
  const addition=problem.operation==='+';
  const dots=(n:number,style:string)=>Array.from({length:n},()=>'<i class="'+style+'" aria-hidden="true"></i>').join('');
  const model=addition?dots(problem.a,'')+'<b aria-hidden="true">+</b>'+dots(problem.b,'extra'):dots(problem.a-problem.b,'')+dots(problem.b,'removed');
  const strategy=addition?'Сосчитай точки в обеих группах.':'Сосчитай точки без крестика.';
  el('dot-model').innerHTML='<div class="model-dots" role="img" aria-label="'+problem.a+(addition?' точек и ещё ':' точек, зачёркнуто ')+problem.b+'">'+model+'</div><span>'+strategy+'</span>';
  let value='';
  const press=(key:string)=>{
    if(key==='✓'){
      if(!value){el('number-note').textContent='Сначала набери ответ.';return;}
      if(accept(Number(value))){hideModal();return;}
      el<HTMLDetailsElement>('number-help').open=true;el('number-note').textContent='Попробуй ещё раз. Введи число и нажми галочку.';value='';
    }else if(key==='⌫')value=value.slice(0,-1);
    else if(value.length<2)value=(value==='0'?'':value)+key;
    el('number-value').textContent=value||'?';
  };
  el('dialog').querySelectorAll<HTMLButtonElement>('[data-number]').forEach(button=>button.onclick=()=>press(button.dataset.number!));
  el('number-close').onclick=hideModal;
  el('number-read').onclick=()=>{enableSound();if(!say(expression.replace('−','минус').replace('+','плюс')))el('number-note').textContent=save.sound?'Пример можно прочитать на экране.':'Звук выключен. Пример написан выше.';};
  const keydown=(event:KeyboardEvent)=>{
    if(event.ctrlKey||event.altKey||event.metaKey)return;
    if(/^\d$/.test(event.key)){event.preventDefault();press(event.key);}
    else if(event.key==='Backspace'){event.preventDefault();press('⌫');}
    else if(event.key==='Enter'&&!(event.target instanceof Element&&event.target.closest('button,summary'))){event.preventDefault();press('✓');}
  };
  document.addEventListener('keydown',keydown);modalCleanup=()=>document.removeEventListener('keydown',keydown);
}
function bindGuideRead(info:SceneGameInfo,n:number){
  el('guide-read').onclick=()=>{
    enableSound();
    const text=guideForLevel(info.id,n,ageMode).join(' ');
    if(!say(text))el('guide-read').textContent=save.sound?'Голос недоступен · правила выше':'Включи звук кнопкой вверху';
  };
}
function intro(info:GameInfo){
  if(info.standalone&&!fromMap){silence();location.href=base+info.standalone;return;}
  const story=fromMap?QUEST_STORY[info.id]:info.story;
  const n=nextLevel(info.id);
  showModal('<button class="dialog-close icon-button" id="intro-close" aria-label="Вернуться к выбору игр">'+svg('close')+'</button><span class="intro-step">История <span aria-hidden="true">● ○</span></span><h2 id="dialog-title">'+info.title+'</h2><div class="intro-content"><div class="story-hero"><img src="'+base+'art/'+info.hero+'.webp" alt="'+HERO_NAMES[info.hero]+'"><span>'+HERO_NAMES[info.hero]+'</span></div><blockquote class="story-bubble" id="story-text">'+story+'</blockquote></div><div class="intro-actions"><button id="story-read" class="guide-read">'+svg('sound')+'Послушать историю</button><button id="story-next" class="primary">Далее '+svg('arrow')+'</button></div>',hideModal,'story');
  el('intro-close').onclick=hideModal;
  el('story-read').onclick=()=>{enableSound();if(!say(story))el('story-read').textContent='История написана в окошке выше';};
  el('story-next').onclick=()=>{
    if(info.standalone){silence();location.href=base+info.standalone+'?from=map';return;}
    introGuide(info,n);
  };
}
function introGuide(info:SceneGameInfo,n:number){
  const allowed=isLevelUnlocked(info.id,n)?n:nextLevel(info.id);
  showModal('<button class="dialog-close icon-button" id="intro-close" aria-label="Закрыть">'+svg('close')+'</button><span class="intro-step">Уровень '+(allowed+1)+' из '+info.levels+' <span aria-hidden="true">○ ●</span></span><h2 id="dialog-title">Что будем делать?</h2><div class="intro-content">'+guideSteps(info,allowed)+'</div><div class="intro-actions">'+guideReadButton()+'<button id="intro-start" class="primary">Начать игру '+svg('arrow')+'</button><button id="intro-back" class="text-button intro-back">Вернуться к истории</button></div>',hideModal,'guide');
  el('intro-close').onclick=hideModal;bindGuideRead(info,allowed);
  el('intro-back').onclick=()=>intro(info);
  el('intro-start').onclick=()=>{
    hideModal();
    if(location.hash.slice(1)!==info.id)history.pushState(null,'','#'+info.id);
    void start(info,allowed);
  };
}
async function ensureEngine(){
  if(engine)return engine;
  enginePromise??=import('./play/engine').then((m)=>m.createEngine(el('stage')));
  engine=await enginePromise;
  if(import.meta.env.DEV)(window as unknown as {__neurons:unknown}).__neurons={inspect:()=>engine?.inspect()};
  return engine;
}
// The portrait gives a short, actionable first step until the game responds.
const firstMove:Record<SceneGameInfo['id'],string>={
  alarms:'Выбери часы внизу.',
  anagrams:'Начни с первой буквы.',
  ciphers:'Коснись пары в таблице.',
  'color-sort':'Выбери пробирку с краской.',
  'hidden-objects':'Посмотри, что нужно найти в комнате.',
  'math-coloring':'С какой детали начнём?',
  'maze-codes':'Начни с белой точки.',
  'maze-sort':'Сначала подойди к винту или гвоздю.',
  proofreading:'Сравни буквы по порядку.',
  rearrangement:'Рассмотри полку слева направо.',
  'riddle-wheel':'Нажми на колесо!',
  schulte:'Какое число вверху?',
  shadows:'Сравни края тени и предмета.',
  tangles:'Начни с белой точки слева.',
};
async function start(info:GameInfo,n:number){
  if(info.standalone){silence();location.href=base+info.standalone;return;}
  if(!isLevelUnlocked(info.id,n))n=nextLevel(info.id);
  const firstSpark=finishedCount(info.id)===0;
  current=info;level=n;won=false;const token=++runToken;
  silence();hideModal();
  el('completion').classList.add('hidden');el('play-tools').classList.remove('hidden');
  el('home').classList.add('hidden');el('play').classList.remove('hidden');
  el('play').style.setProperty('--accent',info.accent);
  el('play').classList.remove('won');
  el('play').dataset.scene=info.id;
  el('play').querySelector('.celebration')?.remove();
  const hero=el('coach-hero') as HTMLImageElement;
  hero.src=base+'art/'+info.hero+'.webp';hero.alt=HERO_NAMES[info.hero];hero.dataset.hero=info.hero;
  el('back-home').setAttribute('aria-label',fromMap?'На карту':'К выбору игр');
  el('play-title').textContent=info.title;
  el('round-label').textContent='Уровень '+(n+1)+' из '+info.levels;
  el('stage-caption').textContent=firstMove[info.id];
  el('round-dots').innerHTML=Array.from({length:info.levels},(_,i)=>'<span class="'+(i===n?'active':save.completed[info.id]?.includes(i)?'done':'')+'"></span>').join('');
  el('instruction').textContent=info.action;
  el('feedback').textContent='';el('feedback').dataset.kind='info';
  el('loading').classList.remove('hidden');
  try{
    const e=await ensureEngine();if(token!==runToken)return;
    await e.play(info,n,ageMode,{
      instruction(text){if(token!==runToken)return;el('feedback').textContent='';el('instruction').textContent=text;el('loading').classList.add('hidden');},
      feedback(text,kind='info'){if(token!==runToken)return;el('feedback').textContent=text;el('feedback').dataset.kind=kind;if(kind==='try'||kind==='good')silence();if(kind==='try')tone('try');else if(kind==='good')tone('good');},
      listen(text){if(token!==runToken)return;enableSound();say(text);el('feedback').textContent=text;el('feedback').dataset.kind='info';},
      numberQuestion(problem,accept){if(token===runToken)numberQuestion(problem,accept);},
      narrate(text,id,requested){if(token!==runToken)return;if(requested)enableSound();void narrate(text,id);},
      clockPreview(minutes){
        if(token!==runToken)return;
        showModal('<h2 id="dialog-title">Рассмотри часы</h2>'+clockFace(minutes)+'<p>Фиолетовая короткая стрелка — часы.<br>Голубая длинная — минуты.</p><button id="clock-resume" class="primary">Вернуться к встречам</button>',hideModal);
        el('clock-resume').onclick=hideModal;
      },
      win(message){
        if(token!==runToken||won)return;
        won=true;complete(info.id,n);tone('win');
        const praise=message??'Получилось! Можно рассмотреть решение и идти дальше.';
        el('feedback').textContent=praise;el('feedback').dataset.kind='good';
        say(praise);
        result(info,n,firstSpark);
      },
    });
  }catch(error){
    if(token!==runToken)return;el('loading').classList.add('hidden');
    el('feedback').textContent='Не удалось загрузить игру. Проверь соединение и нажми «Ещё раз».';
    console.error(error);enginePromise=undefined;
  }
}
function result(info:SceneGameInfo,n:number,firstSpark:boolean){
  const last=n+1>=info.levels;
  const dot=el('round-dots').children[n];
  dot.className='done earned';
  let heading=finishedCount(info.id)===info.levels?'Все уровни пройдены!':'Уровень '+(n+1)+' пройден!';
  el('play-tools').classList.add('hidden');el('completion').classList.remove('hidden');
  const reward=el('map-reward');
  reward.classList.toggle('hidden',last||!firstSpark);
  el('completion').classList.toggle('has-spark',firstSpark&&!last);
  if(firstSpark){
    const state=journey(finishedCount);
    const island=state.islands.find(item=>item.games.includes(info.id))!;
    heading=state.done?'Все маяки горят!':island.lit?'Маяк зажжён!':island.name+' · искра '+island.earned.length+' из '+island.games.length;
    reward.innerHTML='<img src="'+base+'art/star.webp" alt="">На карту';
    reward.onclick=()=>{fromMap=true;location.hash='';};
  }
  el('next-round').innerHTML=(last?'К приключениям':'Дальше')+svg('arrow');
  el('next-round').onclick=()=>{if(last)location.hash='';else void start(info,n+1);};
  el('play').classList.add('won');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const burst=document.createElement('div');
    burst.className='celebration';
    burst.setAttribute('aria-hidden','true');
    for(let i=0;i<18;i++){
      const glint=document.createElement('i');
      glint.style.cssText='--origin:'+(i%2?96:1)+'%;--x:'+(i%2?-1:1)*((i*13)%72+15)+'px;--y:'+((i*23)%36+8)+'vh;--delay:'+(i%5)*55+'ms';
      burst.append(glint);
    }
    burst.addEventListener('animationend',event=>{if(event.target===burst)burst.remove();});
    el('play').append(burst);
  }
  el('instruction').textContent=heading;
  el('replay-round').onclick=()=>void start(info,n);
}
el('game-grid').onclick=(event)=>{const button=(event.target as HTMLElement).closest<HTMLElement>('[data-game]');if(button){tone();fromMap=false;intro(catalogGame(button.dataset.game!)!);}};
el('all-games').onclick=()=>{silence();el('to-map').scrollIntoView({block:'start'});el('to-map').focus({preventScroll:true});};
el('to-map').onclick=()=>{window.scrollTo(0,0);el('all-games').focus({preventScroll:true});};
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(button=>button.onclick=()=>{
  const mode=button.dataset.mode as AgeMode;
  selectMode(mode);
  const url=new URL(location.href);url.searchParams.set('mode',mode);url.hash='';
  history.replaceState(null,'',url);home();
});
document.querySelectorAll<HTMLAnchorElement>('[data-category]').forEach(link=>link.onclick=event=>{
  event.preventDefault();document.getElementById('group-'+link.dataset.category)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
});
el('back-home').onclick=()=>{tone();location.hash='';};
el('rotate-home').onclick=()=>{location.hash='';};
function hint(){
  if(won||!current)return;tone();
  engine?.hint();
  const clue=el('feedback').textContent;
  if(clue)say(clue);
}
el('hint').onclick=hint;
el('how-to').onclick=()=>{
  if(!current||won)return;
  const info=current;
  showModal('<button id="how-close" class="dialog-close icon-button" aria-label="Закрыть">'+svg('close')+'</button><span class="eyebrow">'+info.title+'</span><h2 id="dialog-title">Как играть</h2><div class="intro-content">'+guideSteps(info)+'</div><div class="intro-actions">'+guideReadButton()+'<button id="how-resume" class="primary">Понятно, играем</button><button id="how-hint" class="secondary">Нужна подсказка</button></div>',hideModal,'guide');
  el('how-close').onclick=hideModal;el('how-resume').onclick=hideModal;
  bindGuideRead(info,level);
  el('how-hint').onclick=()=>{hideModal();hint();};
};
el('restart').onclick=()=>{
  if(!current)return;tone();
  const info=current,n=level;
  if(!engine?.hasProgress()||won){void start(info,n);return;}
  showModal('<span class="eyebrow">'+info.title+'</span><h2 id="dialog-title">Попробовать сначала?</h2><p>Это задание начнётся заново. Все пройденные задания сохранятся.</p><button id="keep-playing" class="primary">Продолжить задание</button><button id="confirm-restart" class="secondary">Начать заново</button>',hideModal);
  el('keep-playing').onclick=hideModal;el('confirm-restart').onclick=()=>void start(info,n);
};
el('read-aloud').onclick=()=>{
  enableSound();
  const text=el('feedback').textContent||el('instruction').textContent;
  if(text)say(text);
};
el('round-count').onclick=()=>{
  if(!current)return;
  const info=current;
  showModal('<button id="levels-close" class="dialog-close icon-button" aria-label="Закрыть">'+svg('close')+'</button><span class="eyebrow">'+info.title+'</span><h2 id="dialog-title">Выбери уровень</h2><p class="levels-note">Пройди открытый уровень, чтобы открыть следующий. К пройденным можно возвращаться.</p><div class="level-grid">'+Array.from({length:info.levels},(_,i)=>{const unlocked=isLevelUnlocked(info.id,i),done=save.completed[info.id]?.includes(i);return '<button class="level-choice '+(i===level?'selected':'')+(done?' completed':'')+'" data-level="'+i+'" '+(unlocked?'':'disabled ')+'aria-label="Уровень '+(i+1)+(unlocked?'':', пока закрыто')+'">'+(i+1)+'<small>'+(done?'✓':unlocked?'':svg('lock'))+'</small></button>';}).join('')+'</div>',hideModal,'levels');
  el('levels-close').onclick=hideModal;
  el('dialog').querySelectorAll<HTMLButtonElement>('[data-level]:not(:disabled)').forEach(button=>button.onclick=()=>void start(info,Number(button.dataset.level)));
};
document.querySelectorAll<HTMLButtonElement>('.sound-toggle').forEach((button)=>button.onclick=()=>{save.sound=!save.sound;persist();updateSound();if(save.sound)tone();else silence();});
el('about-open').onclick=()=>{
  showModal('<span class="eyebrow">ДЛЯ РОДИТЕЛЕЙ</span><h2 id="dialog-title">Открытия в своём темпе</h2><p>В коллекции '+GAMES.length+' игр. На карте одна победа в каждой игре даёт искру. Соберите все искры острова, чтобы зажечь маяк и открыть путь дальше. В разделе «Все игры» можно выбрать любую игру. Победы там тоже засчитываются. Идеи предложила психолог Анастасия Левшина. Возрастные варианты и подборку слов подготовила команда игр. Часть заданий предполагает знакомство с буквами, часами или счётом — ориентируйтесь на интерес и умения ребёнка.</p><p>В режиме 4–5 лет взрослый читает и показывает пример, ребёнок отвечает касанием. В режиме 6–8 лет ребёнок проходит задания самостоятельно. У каждого режима свой прогресс. Следующее задание открывается после успешного завершения текущего. Готовые задания можно повторять, пользоваться подсказками и пробовать снова.</p><p>Прогресс сохраняется только в этом браузере на этом устройстве. Регистрации и рекламы нет. Чтение вслух использует готовые записи или доступный голос устройства. Для первого открытия игры требуется интернет; посещённые игры могут работать без сети после сохранения браузером.</p><button id="about-close" class="primary">Понятно</button>',hideModal);
  el('about-close').onclick=hideModal;
};
document.addEventListener('keydown',(event)=>{
  if(el('modal').classList.contains('hidden'))return;
  if(event.key==='Escape'){event.preventDefault();modalClose?.();}
  if(event.key==='Tab'){
    const controls=[...el('dialog').querySelectorAll<HTMLElement>('button:not(:disabled),a[href],[tabindex="0"]')];
    const first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();});
window.addEventListener('hashchange',()=>{modeFromUrl();const info=catalogGame(location.hash.slice(1));if(info){fromMap=false;intro(info);}else{
  const cardId=fromMap?undefined:current?.id;
  home();
  if(cardId){
    const card=document.querySelector<HTMLButtonElement>('[data-game="'+cardId+'"]');
    card?.scrollIntoView({block:'center'});card?.focus({preventScroll:true});
  }else window.scrollTo(0,0);
}});
window.addEventListener('pageshow',event=>{if(event.persisted&&!current){modeFromUrl();home();}});
updateSound();home();
const initial=catalogGame(location.hash.slice(1));if(initial)intro(initial);
if(import.meta.env.PROD&&'serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register(base+'sw.js',{scope:base}).then((registration)=>{
      const offer=()=>{if(registration.waiting&&navigator.serviceWorker.controller)el('update-notice').classList.remove('hidden');};
      offer();registration.addEventListener('updatefound',()=>registration.installing?.addEventListener('statechange',offer));
      el('update-button').onclick=()=>{registration.waiting?.postMessage('activate-update');};
      navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!el('update-notice').classList.contains('hidden'))location.reload();});
    }).catch(()=>{/* The online collection also works without service workers. */});
  });
}
