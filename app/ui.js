const extra=[
 'Любитель растений|Мистик|Нарушитель спокойствия|Соревновательный',
 'Добросердечная фея|Своенравная фея|Легенды о феях|Дитя природы|Любитель эликсиров|Охотник за насекомыми|Самый крутой ребёнок|Кукловод|Мастер обид',
 'Знахарство|Жизнь на природе|Стрельба из лука|Прыжки в воду|Энтомология|Создание поделок из бумаги|Владение клинком',
 'Натуропат|Аристократ|Сотрудник нацпарка|Владелец ресторана|Владелец магазина|Владелец ветеринарной клиники',
 'Стрельба из лука|Прыжки в воду|Создание поделок из бумаги|Энтомология|Владение клинком',
 'Человек|Призрак|Вампир|Оборотень|Русалка|Чародей|Пришелец|Фея|Растоман|Серво|Скелет'
]
const fold=s=>s.trim().toLowerCase().replaceAll('ё','е')
const catalogs=catalog.map((o,i)=>[...new Map([...extra[i].split('|'),...Object.keys(o)].map(x=>[fold(x),x])).values()].sort((a,b)=>a.localeCompare(b,'ru')))
const svg=path=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
const chevron=open=>svg(open?'M6 15L12 9L18 15':'M6 9L12 15L18 9')
const difficulties=['Лёгкая','Средняя','Сложная']
function meta(c){
 const n=Number(c.duration)||c.gens.length
 const word=n%100>=11&&n%100<=14?'поколений':n%10===1?'поколение':[2,3,4].includes(n%10)?'поколения':'поколений'
 return grid([['Жанр',c.genre||'Не указан'],['Продолжительность',n?n+' '+word:'Не указана'],['Сложность',c.difficulty||'Средняя']].map(([k,v])=>'<div class="detail"><small>'+k+'</small><div>'+esc(v)+'</div></div>').join(''))
}
function metaForm(c={}){
 return '<label>Название челленджа</label><input id="title" maxlength="100" value="'+esc(c.title)+'"><label>Жанры через запятую</label><input id="genre" placeholder="Семейная династия, лайфстайл, садоводство" value="'+esc(c.genre)+'">'+genreButtons()+grid('<div><label>Продолжительность в поколениях</label><input id="duration" type="number" min="1" placeholder="По числу карточек" value="'+esc(c.duration)+'"></div><div><label>Сложность</label><select id="difficulty">'+difficulties.map(d=>'<option '+((c.difficulty||'Средняя')===d?'selected':'')+'>'+d+'</option>').join('')+'</select></div>')
}
const splitValues=s=>s.split(/,\s*(?!не вижу препятствий)/i).map(x=>x.trim()).filter(Boolean)
function icon(i,x){
 const aliases={'Учёный':'Ученый','Врач':'Доктор','Без карьеры':'Без работы','Актёр':'Актер','Ленивый':'Лежебока','Музыкант':'Меломан','Общительный':'Дружелюбный','Большая счастливая семья':'Счастливая семья','Мастер обид':'Враг народа'}
 const id=Object.hasOwn(catalog[i],x)?catalog[i][x]:catalog[i][aliases[x]]||catalog[i][Object.keys(catalog[i]).find(k=>fold(k)===fold(x))]
 return id?'<img class="game" src="icons/'+id+'.png">':''
}
function badges(g,i,editing=false){
 return splitValues(g.val[i]).map((v,j)=>{
 const level=g.levels?.[v]
 const max=v==='Вампиризм'?15:10
 const selector='<select title="Уровень навыка" data-level="'+j+'"><option value="">Ур. —</option>'+Array.from({length:max},(_,n)=>'<option value="'+(n+1)+'" '+(level==n+1?'selected':'')+'>Ур. '+(n+1)+'</option>').join('')+'</select>'
 return '<span class="badge">'+icon(i,v)+esc(v)+(i===2?(editing?selector:level?' · ур. '+esc(level):''):'')+(editing?btn('drop '+i+' '+j,svg('M6 6L18 18M6 18L18 6'),'tiny flat'):'')+'</span>'
 }).join('')
}
function refresh(i){
 $('#tags'+i).innerHTML=badges(draft,i,true)
 const chosen=splitValues(draft.val[i]).map(fold)
 const menu=$('#menu'+i)
 const search=fold($('#search'+i).value)
 menu.innerHTML=catalogs[i].map((x,j)=>chosen.includes(fold(x))||!fold(x).includes(search)?'':btn('choose '+i+' '+j,icon(i,x)+esc(x),'flat')).join('')||'<small>Нет совпадений</small>'
}
function picker(i){
 return '<div id="tags'+i+'"></div><details><summary>Из списка '+chevron(false)+'</summary><input type="search" data-search="'+i+'" id="search'+i+'" placeholder="Поиск"><div class="menu" id="menu'+i+'"></div></details>'+(i===3?btn('unemployed','Без работы'):'')
}
function pickAction(a,i,j,b){
 if(a==='unemployed')setField(3,'Без работы')
 if(a==='drop')setField(i,splitValues(draft.val[i]).filter((_,k)=>k!==j).join(', '))
 if(a==='choose'){
 const values=counts[i]?splitValues(draft.val[i]):[]
 values.push(catalogs[i][j]);$('#search'+i).value=''
 const parent=b.closest('details');setField(i,values.join(', '))
 if(!counts[i])parent.open=false
 }
}
const send=a=>window.chrome?.webview?.postMessage(a)
const bar=document.createElement('div')
bar.id='bar'
bar.innerHTML='<img src="cup.png"><strong>SimChallenge</strong>'+['M4 12H20','M5 5H19V19H5Z','M5 5L19 19M5 19L19 5'].map((p,i)=>'<button aria-label="'+['Свернуть','Развернуть','Закрыть'][i]+'">'+svg(p)+'</button>').join('')
document.body.prepend(bar)
bar.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>send(['min','max','close'][i]))
bar.onmousedown=e=>{if(!e.target.closest('button')&&e.button===0)send(e.detail===2?'max':'drag')}
const grip=document.createElement('div');grip.id='grip';document.body.append(grip);grip.onmousedown=()=>send('resize')
const landscapes=[
 ['hills','#66bea7','#24605a'],
 ['sea','#03bdd6','#136078'],
 ['winter','#96c6ef','#35557b'],
 ['night','#758ac9','#313d75'],
 ['farm','#aacb56','#475c3b']
]
let slide=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
function showSlide(){
 const h=document.querySelector('main>.hero');if(!h)return
 document.body.style.setProperty('--edge',landscapes[slide][state.dark?2:1])
 if(!h.querySelector('.scene')){
 h.insertAdjacentHTML('beforeend',landscapes.map(([name])=>'<div class="scene" style="background-image:url('+name+(state.dark?'-dark':'')+'.svg)"></div>').join('')+'<div class="controls"></div>')
 }
 h.querySelectorAll('.scene').forEach((el,i)=>el.classList.toggle('visible',i===slide))
 h.querySelector('.controls').innerHTML=Array.from({length:landscapes.length},(_,i)=>'<button aria-label="Слайд '+(i+1)+'" class="'+(i===slide?'current':'')+'"></button>').join('')+'<button aria-label="Пауза">'+svg(paused?'M7 5L18 12L7 19Z':'M8 6V18M16 6V18')+'</button>'
 h.querySelectorAll('.controls button').forEach((b,i)=>b.onclick=()=>{if(i===landscapes.length)paused=!paused;else slide=i;showSlide()})
}
setInterval(()=>{if(!paused&&!document.hidden&&!document.querySelector('dialog').open){slide=(slide+1)%landscapes.length;showSlide()}},7500)

