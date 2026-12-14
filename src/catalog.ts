export type AgeMode = 'together' | 'solo';
export type SceneGameId = 'schulte' | 'shadows' | 'anagrams' | 'ciphers' | 'proofreading' | 'alarms' | 'rearrangement' | 'color-sort' | 'maze-codes' | 'maze-sort' | 'tangles' | 'hidden-objects' | 'math-coloring' | 'riddle-wheel';
export type GameId = SceneGameId;
export type Hero = 'Vinch' | 'Newt' | 'Jays' | 'Aris' | 'Ren';
interface GameDetails {
  title: string; short: string; story: string; action: string;
  skill: string; hero: Hero; accent: string; icon: string; age: string; levels: number;
}
export interface SceneGameInfo extends GameDetails { id:SceneGameId; standalone?:never; }
export interface StandaloneGameInfo extends GameDetails { id:'schulte'; standalone:'schulte/'; }
export type GameInfo = SceneGameInfo | StandaloneGameInfo;
export const GAMES: GameInfo[] = [
  { id:'shadows', title:'Тени в лаборатории', short:'Узнай по силуэту', story:'В лаборатории Ньюта погас свет. Помоги узнать знакомые предметы по их теням!', action:'Посмотри на тень и коснись подходящего предмета.', skill:'Восприятие', hero:'Newt', accent:'#6c70dc', icon:'lamp', age:'6+', levels:8 },
  { id:'anagrams', title:'Буквы на ветру', short:'Собери слово', story:'Ветер перемешал карточки Джейс. Давай вернём буквы на места!', action:'Перетаскивай буквы в клеточки под картинкой. Можно также нажать на букву, а затем на клетку.', skill:'Чтение', hero:'Jays', accent:'#df9f31', icon:'book', age:'6+ · читаю', levels:8 },
  { id:'ciphers', title:'Секретное послание', short:'Разгадай шифр', story:'Ветер перепутал два секретных слова Джейс. Помоги расшифровать значки, и буквы вернутся на свои места!', action:'Посмотри в таблицу-подсказку и найди букву для каждого значка.', skill:'Логика', hero:'Jays', accent:'#c086ce', icon:'key', age:'6+ · читаю', levels:8 },
  { id:'proofreading', title:'Стоп, ошибка!', short:'Найди верные знаки', story:'Винч помогал Арису готовить дорожные знаки и перепутал несколько букв. Проверим их вместе?', action:'Выбери инструмент: подчеркнуть верную надпись или зачеркнуть ошибочную. Затем нажми на знак.', skill:'Внимание', hero:'Aris', accent:'#e98959', icon:'sign', age:'6+ · читаю', levels:8 },
  { id:'alarms', title:'Всё по часам', short:'Спланируй встречи', story:'У Винча столько встреч! Помоги раздать героям будильники с нужным временем.', action:'Перетащи часы к герою с таким же временем. Можно нажать на часы, затем на героя.', skill:'Время', hero:'Vinch', accent:'#42aab3', icon:'clock', age:'6+ · знаком с часами', levels:8 },
  { id:'rearrangement', title:'Всё на своих местах', short:'Запомни и восстанови', story:'Винч переставил вещи в мастерской Ариса. Запомни, где что лежало, и наведи порядок!', action:'Рассмотри полки и нажми «Запомнил». Затем верни вещи на прежние места.', skill:'Память', hero:'Aris', accent:'#5ab48c', icon:'box', age:'6+', levels:8 },
  { id:'color-sort', title:'Цветная лаборатория', short:'Разложи по цветам', story:'Винч перепутал цветные жидкости Ньюта. Хорошо, что их можно аккуратно разлить обратно!', action:'Нажми на пробирку, затем на другую. Переливать можно на такой же цвет или в пустую пробирку.', skill:'Мышление', hero:'Newt', accent:'#8d78d4', icon:'flask', age:'6+', levels:8 },
  { id:'maze-codes', title:'Дорожки к паролю', short:'Собери пароль по пути', story:'Джейс спрятала пароль в лабиринте. Собери буквы по пути к выходу!', action:'Веди точку к выходу между стенами лабиринта.', skill:'Логика', hero:'Jays', accent:'#48a4d2', icon:'compass', age:'6+ · читаю', levels:8 },
  { id:'maze-sort', title:'Порядок на острове', short:'Найди и рассортируй', story:'На острове Ариса вещи оказались вперемешку. Собери винты и гвозди и разложи их по ящикам!', action:'Веди героя по дорожкам. Собери предмет и отнеси его в ящик с таким же значком.', skill:'Пространство', hero:'Aris', accent:'#d99f42', icon:'hammer', age:'6+', levels:8 },
  { id:'tangles', title:'Распутай провода', short:'Проследи дорожку', story:'Провода в лаборатории Ньюта перепутались. Помоги проследить каждый провод от начала до конца!', action:'Коснись светящегося начала и веди пальцем по проводу. На пересечениях сохраняй направление.', skill:'Восприятие', hero:'Newt', accent:'#d27fb0', icon:'cable', age:'6+', levels:8 },
  { id:'hidden-objects', title:'Забытые вещи', short:'Найди предметы гостей', story:'В лаборатории Ньюта гостили друзья. Они забыли свои вещи! Найди предметы, показанные в списке, и помоги вернуть их гостям.', action:'Найди в комнате вещи гостей. Их картинки показаны внизу.', skill:'Наблюдательность', hero:'Newt', accent:'#54b8be', icon:'compass', age:'6+', levels:8 },
  { id:'math-coloring', title:'Цветные открытия', short:'Решай и раскрашивай', story:'Ньют собрал робота и ракету. Помоги ему раскрасить их! Каждый верный ответ добавит цвет.', action:'Коснись белой области и реши пример, чтобы появился цвет.', skill:'Математика', hero:'Newt', accent:'#a18bd7', icon:'palette', age:'6+ · считаю', levels:8 },
  { id:'riddle-wheel', title:'Колесо загадок', short:'Слушай и отгадывай', story:'Рэн приготовил колесо с загадками. Крути его, слушай и выбирай подходящие картинки!', action:'Крути колесо, слушай загадку и выбирай картинку-ответ.', skill:'Логика и речь', hero:'Ren', accent:'#d5a653', icon:'wheel', age:'6+', levels:8 },
  { id:'schulte', standalone:'schulte/', title:'Таблицы Шульте', short:'30 уровней и таблица дня', story:'Твоя готовая игра с Винчем: пять миров, таблица дня и экран для родителей.', action:'Нажимай числа или буквы в порядке, который показан в задании.', skill:'Внимание', hero:'Vinch', accent:'#638fd2', icon:'table', age:'6–9 лет', levels:30 },
];
export function gameById(id:string,mode:AgeMode='solo'):GameInfo|undefined {
  const game=GAMES.find(g=>g.id===id);
  if(mode==='together'&&game?.id==='ciphers')return {...game,story:'Джейс нашла записку на языке символов. У каждого значка есть своя буква!'};
  if(mode==='together'&&game?.id==='math-coloring')return {...game,short:'Считай точки и раскрашивай',story:'Ньют собрал робота. Помоги посчитать точки, и рисунок станет цветным!',action:'Коснись части робота, посчитай точки и нажми число.'};
  if(mode==='together' && game?.standalone){
    const {standalone, ...details}=game;
    return {...details, levels:8, short:'Найди числа по образцу', story:'Винч разложил карточки с числами. Помоги ему найти их по порядку!', action:'Посмотри на число вверху. Найди такое же на поле.'};
  }
  return game;
}
export const GAME_GROUPS:readonly {id:string;title:string;description:string;games:readonly GameId[]}[]=[
  {id:'attention',title:'Внимание и восприятие',description:'Замечаем детали, сравниваем формы и ищем нужное.',games:['shadows','proofreading','tangles','hidden-objects','schulte']},
  {id:'reading',title:'Чтение и речь',description:'Собираем слова, открываем послания и разгадываем загадки.',games:['anagrams','ciphers','maze-codes','riddle-wheel']},
  {id:'logic',title:'Логика и пространство',description:'Находим путь и наводим порядок.',games:['color-sort','maze-sort']},
  {id:'memory',title:'Память',description:'Запоминаем расположение и возвращаем вещи на места.',games:['rearrangement']},
  {id:'math',title:'Математика и время',description:'Считаем, раскрашиваем и знакомимся с часами.',games:['math-coloring','alarms']},
];
export const HERO_NAMES: Record<Hero,string> = { Vinch:'Винч', Newt:'Ньют', Jays:'Джейс', Aris:'Арис', Ren:'Рэн' };
export const PROP_NAMES: Record<string,string> = { lamp:'лампа', book:'книга', key:'ключ', sign:'знак', clock:'часы', box:'коробка', flask:'колба', compass:'компас', hammer:'молоток', cable:'провод', apple:'яблоко', leaf:'лист', cup:'чашка', rocket:'ракета', fish:'рыба', house:'дом', ball:'мяч', cheese:'сыр', cake:'торт', moon:'луна', cat:'кот', beetle:'жук', screw:'винт', nail:'гвоздь' };
export const PROPS = ['key','book','flask','hammer','apple','cup','rocket','lamp','leaf','clock','ball','fish'];
