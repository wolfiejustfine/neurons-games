import type { GameId, Hero } from './catalog';

interface Chapter {
  id:string;
  name:string;
  hero:Hero;
  line:string;
  games:GameId[];
  progress:string[];
}

export const CHAPTERS:Chapter[]=[
  {id:'craft',name:'Мастерская',hero:'Aris',line:'Арис чинит первый маяк. Найдём инструменты и покажем друзьям дорогу!',progress:['Первая искра светится! Ещё две, и маяк мастерской заработает.','Для первого маяка нужна ещё одна искра. За дело!'],games:['rearrangement','maze-sort','proofreading']},
  {id:'science',name:'Лаборатория',hero:'Newt',line:'Свет добрался до лаборатории! Поможем Ньюту запустить генератор.',progress:['В генераторе вспыхнула искра. Найдём ещё две!','Слышишь, генератор гудит? До запуска одна искра!'],games:['shadows','tangles','color-sort']},
  {id:'library',name:'Библиотека',hero:'Jays',line:'Джейс нашла записку с паролем от маяка. Но ветер перепутал буквы!',progress:['Первая искра осветила полки. Найдём ещё две!','Искры сложились в стрелку! Она укажет путь к последней искре в библиотеке.'],games:['anagrams','ciphers','maze-codes']},
  {id:'art',name:'Остров искусств',hero:'Ren',line:'Рэн готовит праздник света. Для четвёртого маяка нужны краски и отгадки!',progress:['На сцене загорелся первый прожектор. Зажжём второй!'],games:['math-coloring','riddle-wheel']},
  {id:'tree',name:'Дерево света',hero:'Vinch',line:'Остался главный маяк! Соберём друзей у Дерева света и зажжём звезду.',progress:['Первая искра уже на ветке. Ещё две, и зажжём звезду!','Дерево светится! Осталась всего одна искра.'],games:['hidden-objects','alarms','schulte']},
];

export const OPENING='Ветер погасил пять маяков! Зажжём их, чтобы друзья нашли дорогу на праздник.';
export const ENDING='Все пять маяков горят! Смотри, как светятся мосты. Теперь друзья снова могут ходить друг к другу в гости!';
export const FINALE='Искры взлетели над городом и зажгли звезду на Дереве света. Спасибо тебе! Праздник начинается!';
export const SPARK_RULE='Пройди один уровень в каждой игре острова. Каждая игра даёт одну искру.';
export const LIT_LINE='Этот маяк уже горит! Можно сыграть ещё раз.';
export const lockedLine=(name:string)=>'Сначала зажги маяк на острове «'+name+'». '+SPARK_RULE;
export const QUEST_STORY:Record<GameId,string>={
  rearrangement:'Ветер раскидал инструменты Ариса. Запомни, где они лежат, и верни их на полки. Так мы найдём искру!',
  'maze-sort':'Винты и гвозди рассыпались по дорожкам. Собери их для Ариса, чтобы он починил лестницу маяка.',
  proofreading:'К маяку ведут дорожные знаки. Кто-то перепутал буквы! Помоги Арису проверить надписи.',
  shadows:'В лаборатории темно. Ньют видит только тени. Узнай предметы, чтобы найти детали генератора!',
  tangles:'Генератор на месте, но провода запутались. Помоги Ньюту провести ток к маяку!',
  'color-sort':'Маяку нужен цветной свет. Разлей жидкости по цветам, и Ньют заправит фонарь!',
  anagrams:'Ветер сдул буквы со страниц. Помоги Джейс собрать слово по картинке!',
  ciphers:'На полке спрятана записка со значками. Разгадай шифр Джейс, чтобы узнать дорогу к маяку!',
  'maze-codes':'Вот и лабиринт! Помоги Джейс дойти до домика, и по пути откроется пароль от маяка.',
  'math-coloring':'Ньют привёз на праздник свои изобретения. Помоги их раскрасить, чтобы маяк засиял разными цветами!',
  'riddle-wheel':'Рэн спрятал искру в колесе загадок. Раскрути колесо и найди отгадки!',
  'hidden-objects':'Друзья спешили на праздник и забыли вещи у Ньюта. Найди их, пока гости не ушли далеко!',
  alarms:'Надо встретиться у Дерева света вовремя. Помоги Винчу раздать друзьям будильники!',
  schulte:'Винч нашёл пульт главного маяка! Пройди один уровень, чтобы добыть искру для звезды.',
};

// One spark per game, including earlier saves and the stand-alone Schulte profile.
// No extra progress key: a later chapter can already have sparks from free play.
export function journey(count:(id:GameId)=>number){
  const islands=CHAPTERS.map(chapter=>{
    const earned=chapter.games.filter(id=>count(id)>0);
    const next=chapter.games.find(id=>!earned.includes(id));
    return {...chapter,earned,next,lit:!next};
  });
  const active=islands.findIndex(island=>!island.lit);
  const lights=islands.filter(island=>island.lit).length;
  return {islands,active,lights,done:active===-1,
    sparks:islands.reduce((sum,island)=>sum+island.earned.length,0)};
}
