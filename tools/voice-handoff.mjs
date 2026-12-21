import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const path='artifacts/voice';
mkdirSync(path,{recursive:true});
const {lines,samples}=JSON.parse(readFileSync('assets/voice/script.json','utf8'));
const nums='ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать двадцать'.split(' ');
const gen='нуля одного двух трёх четырёх пяти шести семи восьми девяти десяти одиннадцати двенадцати тринадцати четырнадцати пятнадцати шестнадцати семнадцати восемнадцати девятнадцати двадцати'.split(' ');
const shape={'●':'круг','▲':'треугольник','◆':'ромб','★':'звезда','✚':'плюс','■':'квадрат','♥':'сердце','✦':'звёздочка с четырьмя лучами'};
const letterNames={Б:'бэ',В:'вэ',Г:'гэ',Д:'дэ',Ж:'жэ',З:'зэ',Й:'и краткое',К:'ка',Л:'эль',М:'эм',Н:'эн',П:'пэ',Р:'эр',С:'эс',Т:'тэ',Ф:'эф',Х:'ха',Ц:'цэ',Ч:'че',Ш:'ша',Щ:'ща',Ь:'мягкий знак',Ъ:'твёрдый знак'};
function readLetters(text){
  return text.replace(/«([А-ЯЁ])»/g,(_,ch)=>'«'+(letterNames[ch]??ch)+'»')
    .replace(/(?<=: )([А-ЯЁ](?:, [А-ЯЁ])+)(?=\.)/g,list=>list.split(', ').map(ch=>letterNames[ch]??ch).join(', '))
    .replace('В обоих словах есть оро!', 'В обоих словах есть сочетание букв: «О», «эр», «О»!')
    .replace('пишем Д.', 'пишем букву «дэ».')
    .replace('Запомни Е в слове', 'Запомни букву «Е» в слове')
    .replace(/Пробирка (\S+) уже выбрана. Коснись пробирки (\S+) со стрелкой\./,'Пробирка номер $1 уже выбрана. Коснись пробирки номер $2 со стрелкой.');
}
function speak(t){
  return t.replace(/([А-ЯЁ]{2,})/g,s=>s.toLowerCase())
    .replace(/[●▲◆★✚■♥✦]/g,k=>'«'+shape[k]+'»').replaceAll(' · ',', ')
    .replace(/^Пара («[^»]+») и («.») уже выбрана\./,'Значок $1 и буква $2 уже выбраны.')
    .replace(/(\d+):(00|30)/g,(_,h,m)=>nums[+h]+(m==='00'?' ноль-ноль':' тридцать'))
    .replace('между 1 и 2','между единицей и двойкой').replaceAll('на 12','на двенадцати').replaceAll('на 6','на шести')
    .replace('из 4 слоёв','из четырёх слоёв').replaceAll('30 минут','тридцать минут')
    .replace(/Начни с (\d+)/g,(_,n)=>'Начни с '+gen[+n])
    .replace(/На месте (\d+)/g,(_,n)=>'На '+['','первом','втором','третьем','четвёртом','пятом','шестом','седьмом','восьмом','девятом'][+n]+' месте')
    .replace('ча пиши с А','Ча пиши с буквой А').replace('жи пиши с И','Жи пиши с буквой И')
    .replace(' + ',' плюс ').replace(' − ',' минус ').replace(' = ',' равно ')
    .replace(/\d+/g,n=>nums[+n]);
}
const rows=lines.map(l=>{
  let kind=l.kind;
  if(l.id.startsWith('map-')&&!['opening','ending','finale','lit'].includes(l.id.slice(4)))kind='История на карте';
  if(kind==='Правила')kind+=' 6–8 лет';
  if(l.id.includes('together')&&kind==='Задание')kind+=' 4–5 лет';
  if(l.id==='feedback-1')kind='Резерв';
  const text=l.priority===3?readLetters(speak(l.text)):speak(l.text)+(l.kind==='Пример'?'.':'');
  if(!text||/undefined|NaN|\d/.test(text))throw Error(l.filename+' '+text);
  return {voice:l.voice,file:l.filename,game:l.game,kind,text,original:l.text,p:l.priority,sample:samples.includes(l.filename)};
}).sort((a,b)=>a.p-b.p||Number(b.sample)-Number(a.sample)||(a.sample?samples.indexOf(a.file)-samples.indexOf(b.file):0));
writeFileSync(path+'/plan.json',JSON.stringify(rows,null,2));
const header='Нейроны · Озвучка на русском языке\nАлан читает правила и ведёт по карте. Герои рассказывают истории и помогают в игре. Чуть медленнее обычной речи, с короткой паузой между действиями. В загадках оставляй ответ ребёнку.\nЧитай только текст под именем файла. Каждую реплику сохраняй отдельным MP3.\n';
for(const [key,title,filter] of [
  ['00-samples','Пробы голоса. Эти реплики входят в основной пакет',r=>r.sample],
  ['01-main','Основной пакет. Первые шесть реплик — образцы голосов',r=>r.p===1],
  ['02-help','Подсказки, предметы, победы и примеры',r=>r.p===2],
  ['03-optional','Дополнительно. Варианты ответов и подсказок по ходу игры',r=>r.p===3]
]){
  const list=rows.filter(filter);
  console.log(key,list.length,list.reduce((a,r)=>a+r.text.length,0));
  writeFileSync(path+'/'+key+'.txt','\ufeff'+header+'\n'+title+' · '+list.length+'\n\n'+list.map(r=>r.file+'    /    '+r.voice+' · '+r.game+' · '+r.kind+'\n'+r.text).join('\n\n')+'\n');
}
const recorded=JSON.parse(readFileSync('src/voice-recordings.json','utf8'));
const audition=rows.map(r=>({...r,ready:recorded[r.original]===r.file}));
writeFileSync(path+'/record.html',readFileSync('tools/voice-handoff.html','utf8').replace('/*DATA*/',()=>JSON.stringify(audition).replaceAll('<','\\u003c')));
