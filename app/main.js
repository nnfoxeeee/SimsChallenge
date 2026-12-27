const $=q=>document.querySelector(q), main=$('main'), dialog=$('dialog')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,c='tiny')=>'<button class="'+c+'" data-act="'+a+'">'+t+'</button>'
const row=s=>'<div class="row">'+s+'</div>', grid=s=>'<div class="grid">'+s+'</div>'
const logo=''
const faces=['edaa8c','b3a5ef','72bea7','e789a7','79acd9','f0bb62','a0c773','a997c7'].map((col,i)=>{
 const fur=['ffddac','ffffff','453657','ffe5e1','dfe6fe','f49356','fffdeb','9682bc'][i]
 const ears=['M20 50L14 12L49 32M80 50L86 12L51 32','M20 49Q4 -29 44 31M80 49Q96 -29 56 31','M17 56A20 20 0 1 1 47 35M83 56A20 20 0 1 0 53 35','M29 30Q-8 39 15 79L35 51M71 30Q108 39 85 79L65 51'][i%4]
 return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle fill="#${col}" cx="50" cy="50" r="50"/><g fill="#${fur}"><path d="${ears}"/><ellipse cx="50" cy="57" rx="38" ry="33"/></g><g fill="${i===2?'white':'#392944'}"><ellipse cx="34" cy="55" rx="4" ry="6"/><ellipse cx="66" cy="55" rx="4" ry="6"/></g><ellipse fill="#fff1db" cx="50" cy="68" rx="14" ry="11"/><path d="M44 62H56L50 69Z" fill="#503955"/><path d="M43 71Q47 75 50 69Q53 75 57 71" fill="none" stroke="#503955" stroke-width="2"/><path stroke="#f48895" stroke-width="6" stroke-linecap="round" d="M23 66h5M72 66h5"/></svg>`)
})
const keys=['Черты характера','Жизненная цель','Навыки','Карьера','Предпочтения','Оккульт'], options=catalogs, groups=['Правила','Цели']
let state={nick:'',face:0,dark:false,list:[]},db,ci=-1,gi=-1,draft,locks,counts,mode,toastTimer
function toast(s){const a=$('aside');a.textContent=s;a.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>a.hidden=true,3500)}
let exported=new Map()
function syncChallenges(){
 if(!window.chrome?.webview)return
 const next=new Map()
 let assigned=false
 for(const c of state.list){
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(c.portableId)||next.has(c.portableId)){
   c.portableId=crypto.randomUUID();assigned=true
  }
  const raw=JSON.stringify(c)
  next.set(c.portableId,raw)
  if(exported.get(c.portableId)!==raw)send('portable:'+c.portableId+'\n'+c.title.replace(/[\r\n]/g,' ')+'\n'+raw)
 }
 for(const id of exported.keys())if(!next.has(id))send('portable:'+id+'\n\n')
 exported=next
 if(assigned)save()
}
function startLibrary(value){
 state=value||state;rememberGenres();purgeTrash();syncChallenges();render()
 if(state.unfinished){
  const {challenge,index,value}=state.unfinished
  ci=challenge;render();startEditor(index,value)
 }
}
function readLegacy(){
 const req=indexedDB.open('Luma',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('local')
 req.onerror=()=>alert('Локальное хранилище недоступно. Запустите SimChallenge с параметром --recover.')
 req.onsuccess=()=>{
  db=req.result
  const read=db.transaction('local').objectStore('local').get('data')
  read.onerror=req.onerror
  read.onsuccess=()=>{
   startLibrary(read.result)
   if(read.result&&window.chrome?.webview)send('store:'+JSON.stringify(state))
  }
 }
}
if(window.chrome?.webview){
 window.chrome.webview.addEventListener('message',({data})=>{
  if(typeof data!=='string')return
  if(data==='export-error'){exported.clear();toast('Не удалось обновить JSON в LumaDynasty. Проверьте доступ к папке и свободное место.')}
  if(data==='save-error')alert('Не удалось записать библиотеку на диск. Проверьте свободное место и экспортируйте челленджи в JSON.')
  if(data==='recovery')toast('Запущен режим восстановления WebView2')
  if(data.startsWith('library:')){
   const raw=data.slice(8)
   if(raw)startLibrary(JSON.parse(raw))
   else readLegacy()
  }
 })
 send('load-library')
}else readLegacy()
function save(){
 if(window.chrome?.webview){send('store:'+JSON.stringify(state));return}
 const tx=db.transaction('local','readwrite')
 tx.onabort=()=>alert('Не удалось сохранить данные. Проверьте свободное место.')
 tx.objectStore('local').put(state,'data')
}
function profile(){
 mode='profile'
 const page=state.nick?dialog:main
 page.innerHTML=(state.nick?'':'<div class="welcome"><div class="hero">'+logo+'</div><article>')+
 '<h2>'+(state.nick?'Мой профиль':'Добро пожаловать!')+'</h2><p class="muted">Выберите имя и аватар для своей коллекции.</p><label>Ваш ник</label><input id="nick" maxlength="32" placeholder="Например, Луна" value="'+esc(state.nick)+'"><label>Аватар</label><div class="faces">'+faces.map((f,i)=>btn('face '+i,'<img alt="Аватар '+(i+1)+'" src="'+f+'">',state.face===i?'chosen':'')).join('')+'</div>'+(state.nick?'<p style="margin-top:16px"><button id="checkUpdates">Проверить обновления</button> <small id="updateInfo"></small></p>':'')+'<footer>'+(state.nick?btn('cancel','Отмена','flat'):'')+btn('join',state.nick?'Сохранить':'Начать →','primary push')+'</footer>'+(state.nick?'':'</article></div>')
 if(state.nick)dialog.showModal()
}
const tasks=g=>g.items.flat()
function progress(arr){
 const done=arr.filter(x=>x.done).length,pct=arr.length?Math.round(done/arr.length*100):0
 return '<small>'+done+' из '+arr.length+' выполнено · '+pct+'%</small><div class="track"><div style="width:'+pct+'%"></div></div>'
}
function card(g){
 return `<div class="card" style="--accent:${g.color}"><div class="row"><div class="portrait" style="background-color:${g.color};${g.pic?'background-image:url('+g.pic+')':''}">${g.pic?'':'✦'}</div><div class="grow"><small>ПОКОЛЕНИЕ ${esc(g.num)}</small><h2>${esc(g.name)}</h2><p>${esc(g.desc)}</p></div></div>`+
 grid(keys.map((k,i)=>g.val[i]?'<div class="field"><small>'+k+'</small><p>'+badges(g,i)+'</p></div>':'').join(''))+
 groups.map((k,i)=>g.items[i].length?'<h3>'+k+'</h3>'+g.items[i].map((x,j)=>`<div role="checkbox" aria-checked="${x.done}" tabindex="0" data-act="tick ${i} ${j}" class="row task ${x.done?'done':''}"><span class="check">${x.done?'✓':''}</span><span class="grow">${esc(x.text)}</span></div>`).join(''):'').join('')+
 (g.note?'<h3>Заметки</h3><p>'+esc(g.note)+'</p>':'')+'</div>'
}
function render(){
 document.body.classList.toggle('dark',state.dark)
 if(!state.nick)return profile()
 main.innerHTML='<header>'+btn('history',svg('M3 11a9 9 0 1 1 2.5 7M3 4v7h7M12 7v5l4 2')+'История удалённых','flat history')+'<nav>'+btn('theme',state.dark?'☀ Светлая':'☾ Тёмная','flat')+btn('profile','<img class="avatar" src="'+faces[state.face]+'">'+esc(state.nick),'')+'</nav></header>'+
 '<div class="hero"><h1>Мои династии</h1><p>Создавайте челленджи и отмечайте достижения каждого поколения.</p>'+btn('new','＋ Новый челлендж','primary')+'</div>'+
 '<div class="row section"><h2>Челленджи · '+state.list.length+'</h2>'+filterBtn()+btn('folder',svg('M3 6V4H10L12 6H21V20H3ZM3 10H21')+'Автосохранения','')+btn('import','↥ Импорт JSON','')+'</div>'+
 (visible().map(({c,i})=>'<article class="'+(ci===i?'expanded':'collapsed')+'">'+row(btn('open '+i,chevron(ci===i)+esc(c.title)+(ci===i?'':summary(c)),'flat grow')+(ci===i?'':'<div class="compactProgress">'+progress(c.gens.flatMap(tasks))+'</div>')+btn('rename '+i,'Изменить')+btn('export '+i,'↓ JSON')+btn('remove '+i,'Удалить','tiny danger'))+(ci===i?progress(c.gens.flatMap(tasks)):'')+
 (ci!==i?'':meta(c)+c.gens.map((g,j)=>`<div class="gen" data-index="${j}"><div class="row"><span class="handle" title="Перетащите для сортировки">⠿</span>`+
 btn('expand '+j,'<span class="dot" style="background:'+g.color+'"></span>'+esc(g.num)+' · '+esc(g.name)+chevron(gi===j),'grow flat')+
 '<small>'+tasks(g).filter(t=>t.done).length+'/'+tasks(g).length+(tasks(g).length?' · '+Math.round(100*tasks(g).filter(t=>t.done).length/tasks(g).length)+'%':'')+'</small>'+btn('edit '+j,'Изменить')+btn('copy '+j,'Копия')+btn('delete '+j,'Удалить','tiny danger')+'</div>'+
 (gi===j?card(g)+row(btn('png','↓ Карточка PNG','primary push')):'')+'</div>').join('')+btn('add','＋ Добавить поколение','primary'))+'</article>').join('')||
 state.list.length&&'<article>Нет совпадений. '+btn('reset','Сбросить фильтры')+'</article>'||'<article class="empty"><b>✧</b><h3>Здесь появится ваша первая династия</h3><p class="muted">Создайте челлендж или загрузите сохранённый JSON.</p></article>')
 showSlide()
}
function form(title,content,action='ok'){
 dialog.innerHTML='<h2>'+title+'</h2>'+content+'<footer>'+btn('cancel','Отмена','flat')+btn(action,action==='yes'?'Удалить':'Сохранить',action==='yes'?'danger push':'primary push')+'</footer>'
 dialog.showModal()
}
let accept
function edit(g){
 draft=g;locks={};counts={0:3,2:2,4:2}
 const input=(key,title,type='input')=>'<label>'+title+'</label><'+type+' data-key="'+key+'" '+(type==='textarea'?'>'+esc(g[key])+'</textarea>':'value="'+esc(g[key])+'">')
 form('Карточка поколения',grid(input('num','Номер')+input('name','Название'))+
 row('<div id="preview"></div>'+btn('photo','Выбрать фото')+btn('clear','Убрать фото')+'<label>Цвет</label><input type="color" data-key="color" value="'+g.color+'">')+
 input('desc','Описание персонажа','textarea')+'<h3>Характеристики</h3><p class="muted">Выберите из списка или введите свой вариант. Замок защищает поле от общего броска.</p>'+
 btn('roll','⚄ Случайные значения','primary')+
 grid(keys.map((k,i)=>'<div><label>'+k+'</label>'+row('<input class="grow" id="v'+i+'" data-field="'+i+'" value="'+badges(g,i)+'">'+btn('dice '+i,'⚄')+btn('lock '+i,'🔓'))+
 row(picker(i)+(counts[i]?'<select style="width:72px" title="Количество при броске" data-count="'+i+'">'+[1,2,3,4,5].map(n=>'<option '+(counts[i]===n?'selected':'')+'>'+n+'</option>').join('')+'</select>':''))+'</div>').join(''))+
 groups.map((k,i)=>'<h3>'+k+'</h3><div id="items'+i+'"></div>'+btn('plus '+i,'＋ Добавить пункт')).join('')+input('note','Дополнительная информация','textarea'))
 keys.forEach((_,i)=>refresh(i));preview();drawItems()
 accept=()=>{
  if(!g.name.trim()||!g.num.trim())return alert('Введите номер и название поколения')
  g.items=g.items.map(a=>a.filter(x=>x.text.trim()))
  state.list[ci].gens[gi]=g;commit()
 }
}
function preview(){$('#preview').innerHTML=draft.pic?'<img style="width:70px;border-radius:12px" src="'+draft.pic+'">':''}
function drawItems(){draft.items.forEach((a,i)=>$('#items'+i).innerHTML=a.map((x,j)=>row('<textarea class="grow" data-item="'+i+' '+j+'">'+esc(x.text)+'</textarea>'+btn('minus '+i+' '+j,'×'))).join(''))}
function setField(i,v){draft.val[i]=v;$('#v'+i).value=v;refresh(i)}
function dice(i){
 if(locks[i])return
 let pool=options[i].slice(),out=[]
 const conflicts=[['Злой','Добрый'],['Ленивый','Активный','Лежебока'],['Одиночка','Общительный'],['Чистюля','Неряха']]
 while(out.length<(counts[i]||1)&&pool.length){
  const v=pool.splice(Math.floor(Math.random()*pool.length),1)[0]
  if(!conflicts.some(p=>p.includes(v)&&p.some(x=>out.includes(x))))out.push(v)
 }
 setField(i,out.join(', '))
}
dialog.oninput=e=>{
 const d=e.target.dataset,v=e.target.value
 if(d.key)draft[d.key]=v
 if(d.field){draft.val[d.field]=v;refresh(+d.field)}
 if(d.search)refresh(+d.search)
 if(d.level){draft.levels??={};draft.levels[splitValues(draft.val[2])[+d.level]]=+v}
 if(d.item){let [i,j]=d.item.split(' ');draft.items[i][j].text=v}
 if(d.count)counts[d.count]=+v

}
function startEditor(index,value){
 mode='editor'
 edit(value)
 const submit=accept
 accept=()=>{const prev=gi;gi=index;submit();if(dialog.open)gi=prev}
 state.unfinished={challenge:ci,index,value}
}
function discard(){if(mode==='editor'){delete state.unfinished;mode='';save()}}
dialog.oncancel=discard
dialog.addEventListener('input',()=>{if(mode==='editor')save()})
dialog.addEventListener('click',()=>setTimeout(()=>{if(mode==='editor')save()}))
function commit(changed=ci){if(state.list[changed])state.list[changed].updated=Date.now();rememberGenres();delete state.unfinished;mode='';dialog.close();save();syncChallenges();render()}

