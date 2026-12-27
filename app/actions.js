function download(name,url){
 const a=document.createElement('a');a.href=url;a.download=name.replace(/[\\/:*?"<>|]/g,'_');a.click()
 if(url.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(url),60000)
}
async function png(g){
 const node=$('.card').cloneNode(true)
 Object.assign(node.style,{position:'absolute',top:'0',left:'-2000px',width:'760px',margin:0})
 document.body.append(node)
 try{
 const icons=[...node.querySelectorAll('img.game')]
 await Promise.all(icons.map(img=>img.decode()))
 icons.forEach(img=>img.style.visibility='hidden')
 await document.fonts.ready
 const scale=Math.min(2,15000/node.offsetHeight)
 const bounds=node.getBoundingClientRect()
 const positions=icons.map(img=>img.getBoundingClientRect())
 const canvas=await html2canvas(node,{scale,backgroundColor:null,logging:false})
 const ctx=canvas.getContext('2d')
 ctx.setTransform(scale,0,0,scale,0,0)
 icons.forEach((img,i)=>{
  const box=positions[i]
  ctx.drawImage(img,box.left-bounds.left,box.top-bounds.top,box.width,box.height)
 })
 canvas.toBlob(b=>b?download(g.name+'.png',URL.createObjectURL(b)):alert('Не удалось создать PNG'))
 }catch(e){alert(e.message)}finally{node.remove()}
}
function validate(c){
 const str=s=>typeof s==='string'
 if(!str(c.title)||!Array.isArray(c.gens))throw Error()
 for(const g of c.gens){
 if(![g.num,g.name,g.desc,g.note,g.pic,g.color].every(str)||!/^#[0-9a-f]{6}$/i.test(g.color)||
 (g.pic&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(g.pic))||
 !Array.isArray(g.val)||![6,7].includes(g.val.length)||!g.val.every(str)||
 !Array.isArray(g.items)||g.items.length!==2||!g.items.every(a=>Array.isArray(a)&&a.every(x=>str(x.text)&&typeof x.done==='boolean')))throw Error()
 }
 return c
}
$('#importer').onchange=async e=>{
 const files=Array.from(e.target.files);if(!files.length)return
 e.target.value=''
 const added=[],failed=[]
 for(const file of files){
  try{
   const c=validate(JSON.parse(await file.text()))
   delete c.portableId
   c.created=+c.created||Date.now()
   added.push(c)
  }catch{failed.push(file.name)}
 }
 if(added.length){
  filters={...initialFilters};state.list.unshift(...added);ci=0;gi=-1;commit()
  toast('Добавлено челленджей — '+added.length)
 }
 if(failed.length)alert('Не удалось импортировать файлы:\n'+failed.join('\n'))
}
$('#photo').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value=''
 const target=draft
 try{const pic=await createImageBitmap(f),c=document.createElement('canvas'),s=Math.min(pic.width,pic.height)
 c.width=c.height=Math.min(900,s)
 c.getContext('2d').drawImage(pic,(pic.width-s)/2,(pic.height-s)/2,s,s,0,0,c.width,c.height)
 pic.close();if(target===draft&&dialog.open&&mode==='editor'){draft.pic=c.toDataURL('image/jpeg',.9);preview();save()}
 }catch{alert('Не удалось открыть фото')}
}
document.onclick=e=>{
 const b=e.target.closest('[data-act]');if(!b)return
 const [a,x,y]=b.dataset.act.split(' '),i=+x,j=+y,c=state.list[ci]
 switch(a){
 case 'history':return historyDialog()
 case 'restore':return restoreChallenge(i)
 case 'filters':return filterDialog()
 case 'reset':return resetFilters()
 case 'genre':return addGenre(i)
 case 'choose':case 'drop':case 'unemployed':return pickAction(a,i,j,b)
 case 'profile':return profile()
 case 'face':$('.chosen').classList.remove('chosen');b.classList.add('chosen');return
 case 'join':{
 const n=$('#nick').value.trim();if(!n)return $('#nick').focus()
 state.nick=n;state.face=+$('.chosen').dataset.act.split(' ')[1];return commit(-1)}
 case 'theme':state.dark=!state.dark;return commit(-1)
 case 'cancel':discard();return dialog.close()
 case 'yes':case 'ok':return accept()
 case 'import':return $('#importer').click()
 case 'folder':exported.clear();syncChallenges();return send('open-exports')
 case 'export':return download(state.list[i].title+'.json',URL.createObjectURL(new Blob([JSON.stringify(state.list[i])],{type:'application/json'})))
 case 'png':return png(c.gens[gi])
 case 'new':case 'rename':
 form(a==='new'?'Новый челлендж':'Переименовать',metaForm(a==='new'?{}:state.list[i]))
 $('#title').focus()
 accept=()=>{const title=$('#title').value.trim();if(!title)return $('#title').focus()
 if(!$('#duration').reportValidity())return
 const props={title,genre:$('#genre').value.trim(),duration:$('#duration').value,difficulty:$('#difficulty').value}
 if(a==='new'){filters={...initialFilters};state.list.unshift({...props,created:Date.now(),gens:[]});ci=0;gi=-1}else Object.assign(state.list[i],props)
 commit(a==='new'?0:i)};return
 case 'remove':case 'delete':
 form('Удалить '+(a==='remove'?'челлендж':'поколение')+'?','<p>«'+esc(a==='remove'?state.list[i].title:c.gens[i].name)+(a==='remove'?'» можно будет восстановить вместе с прогрессом в течение 7 дней.':'» и весь прогресс будут удалены безвозвратно.')+'</p>','yes')
 accept=()=>{if(a==='remove'){state.trash.unshift({challenge:state.list.splice(i,1)[0],index:i,deleted:Date.now()});ci=-1}else c.gens.splice(i,1)
 gi=-1;commit()};return
 case 'open':ci=ci===i?-1:i;gi=-1;return render()
 case 'expand':gi=gi===i?-1:i;return render()
 case 'add':case 'edit':{
 const index=a==='edit'?i:c.gens.length
 startEditor(index,a==='edit'?structuredClone(c.gens[i]):{num:String(index+1),name:'',desc:'',note:'',color:'#00b281',pic:'',val:keys.map(()=>''),items:[[],[]]})
 return}
 case 'copy':{const g=structuredClone(c.gens[i]);g.num=String(c.gens.length+1);g.name+=' (копия)';tasks(g).forEach(t=>t.done=false);gi=c.gens.push(g)-1;break}
 case 'tick':{const t=c.gens[gi].items[i][j];t.done=!t.done;break}
 case 'photo':return $('#photo').click()
 case 'clear':draft.pic='';return preview()
 case 'roll':return keys.forEach((_,n)=>dice(n))
 case 'dice':return dice(i)
 case 'lock':locks[i]=!locks[i];b.textContent=locks[i]?'🔒':'🔓';return
 case 'plus':draft.items[i].push({text:'',done:false});drawItems();return $('#items'+i+' .row:last-child textarea').focus()
 case 'minus':draft.items[i].splice(j,1);return drawItems()
 }
 commit()
}
document.onkeydown=e=>{
 if(e.target.matches('.task')&&[' ','Enter'].includes(e.key)){e.preventDefault();e.target.click()}
 if(e.key==='Enter'&&e.target.matches('#nick,#title'))$(e.target.id==='nick'?'[data-act=join]':'[data-act=ok]').click()
}
document.onpointerdown=e=>{
 if(!e.target.matches('.handle'))return
 const el=e.target,from=+el.closest('.gen').dataset.index
 el.setPointerCapture(e.pointerId)
 let to=from
 el.onpointermove=ev=>{
 const next=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.gen')
 if(!next)return
 $('.over')?.classList.remove('over');next.classList.add('over');to=+next.dataset.index
 }
 el.onpointerup=el.onpointercancel=ev=>{
 el.onpointermove=null;$('.over')?.classList.remove('over')
 if(to===from||ev.type==='pointercancel')return
 const arr=state.list[ci].gens,current=arr[gi]
 arr.splice(to,0,arr.splice(from,1)[0]);gi=arr.indexOf(current);commit()
 }
}

