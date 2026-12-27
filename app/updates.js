(()=>{
 const bridge=window.chrome?.webview
 if(!bridge)return
 const panel=document.createElement('dialog')
 panel.id='updates'
 panel.innerHTML='<button class="flat dismiss" aria-label="Напомнить позже">×</button><img src="cup.png" width="72"><h2>Обновиииииимся?</h2><p></p><p class="muted">SimChallenge перезапустится. Ваши династии и прогресс сохранятся.</p><progress max="100" hidden></progress><footer><button class="later">Позже</button><button class="primary">Обновить</button></footer>'
 const flash=document.createElement('div')
 flash.id='laterFlash';flash.hidden=true
 flash.innerHTML='<img src="update-later.png" alt="">'
 document.body.append(panel,flash)
 const label=panel.querySelector('p'),bar=panel.querySelector('progress')
 let manual=false,busy=false,checking=false
 function later(){
  if(busy)return
  panel.close();flash.hidden=false
  setTimeout(()=>flash.hidden=true,800)
 }
 panel.querySelector('.later').onclick=panel.querySelector('.dismiss').onclick=later
 panel.oncancel=e=>{e.preventDefault();later()}
 panel.onclick=e=>{
  if(e.target!==panel)return
  const b=panel.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)later()
 }
 function lock(value){
  busy=value
  panel.querySelectorAll('button').forEach(b=>b.disabled=value)
  bar.hidden=!value
 }
 panel.querySelector('.primary').onclick=()=>{
  lock(true);bar.value=0;label.textContent='Скачиваем обновление…'
  send('install')
 }
 bridge.addEventListener('message',({data})=>{
  if(typeof data!=='object')return
  const {status,detail,current}=data
  checking=false
  if(status==='available'){
   label.textContent='Доступна версия '+detail+' · Установлена '+current
   if(!panel.open)panel.showModal()
  }else if(status==='progress'){
   bar.value=Number(detail);label.textContent='Загрузка · '+detail+'%'
  }else if(status==='installing')label.textContent='Устанавливаем обновление…'
  else if(busy){lock(false);label.textContent='Не удалось загрузить или проверить установщик. Попробуйте ещё раз.'}
  else if(manual){
   const msg=status==='latest'?'Установлена последняя версия · '+current:'Не удалось проверить обновления. Проверьте подключение.'
   const info=document.querySelector('#updateInfo')
   if(dialog.open&&info)info.textContent=msg
   else toast(msg)
  }
 })
 document.addEventListener('click',e=>{
  if(!e.target.closest('#checkUpdates'))return
  manual=true
  document.querySelector('#updateInfo').textContent='Проверяем…'
  if(!checking){checking=true;send('check')}
 })
 checking=true;send('check')
})()
