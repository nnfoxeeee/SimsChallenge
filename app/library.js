const initialFilters={genre:'',difficulty:'',min:'',max:'',from:'',to:'',sort:'new'}
let filters={...initialFilters}
const sortLabels={new:'Сначала новые',old:'Сначала старые',updated:'Недавно изменённые',az:'Название А–Я',za:'Название Я–А',high:'Прогресс по убыванию',low:'Прогресс по возрастанию',short:'Сначала короткие',long:'Сначала длинные'}
const duration=c=>Number(c.duration)||c.gens.length
const percent=c=>{
 const a=c.gens.flatMap(tasks)
 return a.length?Math.round(a.filter(t=>t.done).length*100/a.length):0
}
function rememberGenres(){
 const all=state.list.flatMap(c=>String(c.genre||'').split(','))
 state.genres=[...new Map(all.map(x=>x.trim()).filter(Boolean).map(x=>[fold(x),x])).values()].sort((a,b)=>a.localeCompare(b,'ru'))
 if(filters.genre&&!state.genres.some(x=>fold(x)===fold(filters.genre)))filters.genre=''
}
const retention=7*24*60*60*1000
function purgeTrash(){
 const now=Date.now()
 state.trash??=[]
 const size=state.trash.length
 state.trash=state.trash.filter(entry=>entry.deleted+retention>now)
 if(size!==state.trash.length)save()
 return size!==state.trash.length
}
function historyDialog(){
 purgeTrash()
 mode='history'
 const stamp=t=>new Date(t).toLocaleString('ru-RU')
 dialog.innerHTML='<h2>История удалённых</h2><p class="muted">Челленджи можно восстановить в течение 7 дней после удаления.</p>'+
 (state.trash.map(({challenge,deleted},i)=>'<article>'+row('<div class="grow"><h3>'+esc(challenge.title)+'</h3><small>Удалено '+stamp(deleted)+'<br>Восстановить до '+stamp(deleted+retention)+'</small></div>'+btn('restore '+i,'Восстановить','primary'))+'</article>').join('')||'<article>Нет удалённых челленджей за последние 7 дней.</article>')+
 '<footer>'+btn('cancel','Закрыть','push')+'</footer>'
 if(!dialog.open)dialog.showModal()
}
function restoreChallenge(i){
 const entry=state.trash[i]
 if(!entry||entry.deleted+retention<=Date.now())return historyDialog()
 state.trash.splice(i,1)
 ci=Math.min(entry.index,state.list.length)
 state.list.splice(ci,0,entry.challenge)
 filters={...initialFilters};gi=-1
 commit(-1);toast('Челлендж восстановлен')
}
setInterval(()=>{
 if(state.trash?.length&&purgeTrash()&&mode==='history'&&dialog.open)historyDialog()
},60000)
function genreButtons(){
 return '<div class="row suggestions">'+state.genres.map((g,i)=>btn('genre '+i,'＋ '+esc(g))).join('')+'</div>'
}
function addGenre(i){
 const el=$('#genre'),list=el.value.split(',').map(s=>s.trim()).filter(Boolean),v=state.genres[i]
 if(!list.some(s=>fold(s)===fold(v)))list.push(v)
 el.value=list.join(', ');el.focus()
}
function visible(){
 const f=filters
 const list=state.list.map((c,i)=>({c,i,n:duration(c),p:percent(c)})).filter(({c,n,p})=>
 (!f.genre||String(c.genre||'').split(',').some(g=>fold(g)===fold(f.genre)))&&
 (!f.difficulty||(c.difficulty||'Средняя')===f.difficulty)&&
 n>=+f.min&&(!f.max||n<=+f.max)&&p>=+f.from&&(!f.to||p<=+f.to))
 return list.sort((a,b)=>{
 const x=a.c,y=b.c
 const byDate=(y.created||0)-(x.created||0)||a.i-b.i
 switch(f.sort){
 case 'old':return -byDate
 case 'updated':return (y.updated||y.created||0)-(x.updated||x.created||0)||byDate
 case 'az':case 'za':return x.title.localeCompare(y.title,'ru',{numeric:true})*(f.sort==='az'?1:-1)
 case 'high':return b.p-a.p
 case 'low':return a.p-b.p
 case 'short':return a.n-b.n
 case 'long':return b.n-a.n
 default:return byDate
 }
 })
}
function filterDialog(){
 const select=(key,label,values)=>'<div><label>'+label+'</label><select id="f-'+key+'">'+Object.entries(values).map(([v,t])=>'<option value="'+esc(v)+'" '+(filters[key]===v?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></div>'
 const range=(label,a,b,max='')=>'<div><label>'+label+'</label>'+row([a,b].map((k,i)=>'<input class="grow" id="f-'+k+'" type="number" min="0" max="'+max+'" placeholder="'+(i?'До':'От')+'" value="'+esc(filters[k])+'">').join(''))+'</div>'
 form('Фильтры и сортировка',grid(select('genre','Жанр',Object.fromEntries(['',...state.genres].map(x=>[x,x||'Все жанры'])))+select('difficulty','Сложность',Object.fromEntries(['',...difficulties].map(x=>[x,x||'Любая'])))+range('Количество поколений','min','max')+range('Выполнено, %','from','to',100))+select('sort','Порядок',sortLabels)+btn('reset','Сбросить','flat'))
 $('dialog [data-act=ok]').textContent='Применить'
 accept=()=>{
 const next={}
 for(const k in filters){
 const el=$('#f-'+k);if(!el.reportValidity())return
 next[k]=el.value
 }
 if(next.max&&+next.max<+next.min||next.to&&+next.to<+next.from)return alert('Верхняя граница меньше нижней')
 filters=next;dialog.close();render()
 }
}
function filterBtn(){
 const active=Object.keys(filters).some(k=>filters[k]!==initialFilters[k])
 return btn('filters',svg('M3 6H21M6 12H18M9 18H15')+'Фильтры'+(active?' · '+visible().length:''),'push'+(active?' primary':''))
}
function resetFilters(){filters={...initialFilters};dialog.close();render()}
function summary(c){
 const n=duration(c)
 return '<span class="summary"><span>'+(n?n+' '+generationWord(n):'Срок не задан')+'</span><span>'+esc(c.difficulty||'Средняя')+'</span></span>'
}
function generationWord(n){return n%100>=11&&n%100<=14?'поколений':n%10===1?'поколение':[2,3,4].includes(n%10)?'поколения':'поколений'}

