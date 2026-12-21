import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

// The speaker button also reads feedback assembled at runtime. Keep rare
// combinations in their own optional batch, with stable IDs across levels.
export async function addVariants(server,add){
  const load=name=>server.ssrLoadModule('/src/'+name+'.ts');
  const {gameById,PROP_NAMES,PROPS}=await load('catalog');
  const {searchLesson,paintLesson,riddleLesson}=await load('expansion');
  const {clockLesson,FIRST_PICTURES,PICTURE_WORDS,CIPHER_WORDS,MEMORY_COUNTS}=await load('learning');
  const {formatClock,random,shuffled,TUBE_LEVELS,TOGETHER_TUBES}=await load('rules');
  const {passwordLesson}=await load('password');
  const {proofreadingLesson}=await load('challenges');
  const seen=new Set();
  function line(game,text,kind='Подсказка',priority=3){
    if(seen.has(text))return;
    seen.add(text);
    const key=createHash('sha256').update(text).digest('hex').slice(0,10);
    add('cue-'+game+'-'+key,kind,gameById(game,'together').title,text,priority);
  }
  const cipher=ts.createSourceFile('ciphers.ts',readFileSync('src/games/ciphers.ts','utf8'),ts.ScriptTarget.Latest,true);
  function strings(name){
    const value=cipher.statements.flatMap(s=>s.declarationList?.declarations??[]).find(d=>d.name.text===name).initializer;
    return value.elements.map(e=>e.text);
  }
  const glyphs=strings('GLYPHS'),spelling=strings('spelling');
  for(const first of ['Иди по стрелке к ','Следуй по точкам к '])
    for(const end of ['нужному ящику.','ближайшему предмету.'])line('maze-sort',first+end,'Подсказка',2);
  for(const label of ['Продолжить','Запомнил!'])line('rearrangement','Назови вещи слева направо. Готов? Нажми «'+label+'».','Подсказка',2);
  const max=Math.max(...[...TUBE_LEVELS,...TOGETHER_TUBES].map(t=>t.length));
  for(let a=1;a<=max;a++)for(let b=1;b<=max;b++)if(a!==b)
    line('color-sort','Пробирка '+a+' уже выбрана. Коснись пробирки '+b+' со стрелкой.');
  for(const mode of ['together','solo'])for(let n=0;n<8;n++){
    const junior=mode==='together';
    const {targets}=searchLesson(n,mode);
    for(const key of targets){
      const name=PROP_NAMES[key];
      line('hidden-objects','Найди предмет: '+name+'. Он спрятан в комнате.','Название предмета',2);
      line('hidden-objects','Предмет «'+name+'» выделен тёплой рамкой в комнате.');
      for(let left=1;left<targets.length;left++)line('hidden-objects','Нашли: '+name+'! Осталось '+left+'.','Обратная связь');
    }
    for(const key of shuffled(PROPS,random(450+n)).slice(0,junior?(n<4?2:3):MEMORY_COUNTS[n])){
      line('rearrangement','На выделенном месте стоял предмет: '+PROP_NAMES[key]+'.');
      line('rearrangement','Выбрано: '+PROP_NAMES[key]+'. Теперь коснись прежнего места.');
    }
    const {riddles,order}=riddleLesson(n,mode);
    for(const i of order){
      const r=riddles[i];
      line('riddle-wheel','Эта картинка не подходит. '+r.hint);
      line('riddle-wheel',r.hint+' Подходящая картинка выделена.');
      if(i!==order.at(-1))line('riddle-wheel','Это '+PROP_NAMES[r.answer]+'! Нажми «Следующая загадка».','Обратная связь');
    }
    for(const time of clockLesson(n,mode).times){
      const dir={3:'вправо',6:'вниз',9:'влево',12:'вверх'}[time/60];
      line('alarms',junior?'На выбранных часах короткая стрелка смотрит '+dir+'. Найди героя с такой же стрелкой.':'На выбранных часах '+formatClock(time)+'. Коснись выделенной встречи.');
    }
    const [word]=(junior?FIRST_PICTURES:PICTURE_WORDS)[n];
    for(const ch of new Set(word)){
      line('anagrams','Буква «'+ch+'» выбрана. '+(junior?'Коснись такой же буквы под картинкой.':'Теперь коснись пустой клеточки.'));
      line('anagrams',junior?'Ты держишь букву «'+ch+'». Найди такую же в клеточках.':'Буква «'+ch+'» выбрана. Посмотри, где она стоит в слове «'+word+'».');
      line('anagrams','Выбери внизу букву «'+ch+'», затем коснись выделенной клеточки.');
    }
    line('anagrams','Получилось слово «'+word+'»!','Победа');
    const code=junior?['АУ','МЫ','УХ','ОН','МАМА','ПАПА','КОТ','ДОМ'][n]:CIPHER_WORDS[n].join('');
    const abc=shuffled([...new Set(code)],random(811+n));
    abc.forEach((ch,i)=>{
      const symbol=glyphs[i];
      line('ciphers','Выбран значок '+symbol+'. Найди такой же '+(junior?'внизу.':'в середине.'));
      line('ciphers','Пара '+symbol+' и «'+ch+'» уже выбрана. Коснись выделенного значка.');
      if(!junior)line('ciphers','Буква «'+ch+'» встала на место.','Обратная связь');
    });
    line('ciphers',junior?'Послание «'+code+'» открыто!':spelling[n],'Победа');
    const pass=passwordLesson(n,mode).word;
    for(const ch of pass.slice(0,-1))line('maze-codes','Нашли букву «'+ch+'»! Продолжай путь к домику.','Обратная связь');
    line('maze-codes',pass.length===1?'Ты нашёл букву «'+pass+'»!':'Пароль «'+pass+'» собран!','Победа');
    const {target,words}=proofreadingLesson(n,mode);
    for(const w of words)if(w!==target){
      let i=0;
      while(i<w.length&&w[i]===target[i])i++;
      const clue=w.length<target.length?'В этой надписи пропала буква «'+target[i]+'».':'На месте '+(i+1)+' в образце «'+target[i]+'», а здесь «'+w[i]+'».';
      line('proofreading',clue+(junior?' Найди слово, где всё совпадает.':' Выбери «Зачеркнуть» и нажми на эту надпись.'));
    }
    if(!junior){
      line('proofreading','Сравни выделенную надпись с образцом: '+target.split('').join(' · ')+'. Инструмент уже выбран.');
      for(const p of paintLesson(n).problems){
        line('math-coloring','Верно: '+p.expression+' = '+p.answer+'. Область раскрасилась!','Обратная связь');
        line('math-coloring','Начни с '+p.a+(p.operation==='+'?' и прибавь ':' и отними ')+p.b+'. Попробуй ещё.');
      }
    }
  }
  if([...seen].some(text=>/undefined|NaN/.test(text)))throw new Error('Invalid voice variant');
}
