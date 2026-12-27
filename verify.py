import os,subprocess,time,tempfile,pathlib
from playwright.sync_api import sync_playwright
import uuid
profile=str(uuid.uuid4())
d=tempfile.mkdtemp()
def launch(p):
 global proc
 proc=subprocess.Popen(['SimChallenge/SimChallenge.exe','--test-profile',profile],env=dict(os.environ,WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port=19877',WEBVIEW2_USER_DATA_FOLDER=d))
 time.sleep(2)
 b=p.chromium.connect_over_cdp('http://127.0.0.1:19877')
 page=b.contexts[0].pages[0]
 page.set_default_timeout(10000)
 page.on('pageerror',lambda e: print(e))
 page.on('console',lambda msg: print(msg.text[:150]) if msg.type=='error' else None)
 page.wait_for_selector('main button',timeout=7000);return page
with sync_playwright() as p:
 try:
  t=launch(p)
  def click(x):t.locator('[data-act="'+x+'"]').click()
  print(t.url)
  assert t.evaluate('state.nick')==''
  t.fill('#nick','Луна');click('face 3');click('join');click('theme');click('new');t.fill('#title','Тест');t.fill('#duration','10');t.fill('#genre','Садоводство');click('ok')
  assert '10 поколений' in t.inner_text('article')
  assert t.evaluate("document.fonts.check('26px Sim')")
  print(t.evaluate('catalogs.map(a=>a.length)'))
  t.screenshot(path='preview.png')
  click('open 0');assert '10 поколений' in t.inner_text('.summary')
  click('filters');t.select_option('#f-genre','Садоводство');click('ok')
  click('open 0');assert t.locator('.summary').count()==0
  click('add')
  t.fill('[data-key=name]','Мятное');click('roll');click('lock 0');v=t.input_value('#v0');click('roll');assert v==t.input_value('#v0')
  click('unemployed')
  t.fill('#v2','')
  t.locator('details summary').nth(2).click()
  t.fill('#search2','Логика')
  t.locator('#menu2 button').first.click()
  assert 'Логика' not in t.inner_text('#menu2')
  t.select_option('[data-level="0"]','7')
  t.screenshot(path=d+'/test.png')
  t.set_input_files('#photo',d+'/test.png');t.wait_for_selector('#preview img')
  for i in range(2):
   click('plus '+str(i));t.fill('#items'+str(i)+' textarea','Проверка')
  t.wait_for_timeout(600);proc.terminate();proc.wait();time.sleep(1)
  t=launch(p);assert t.input_value('[data-key=name]')=='Мятное'
  click('ok');click('tick 0 0');click('copy 0');click('expand 0')
  print(t.evaluate('state.list[0].gens.length'))
  t.wait_for_timeout(600);proc.terminate();proc.wait();time.sleep(1)
  t=launch(p);click('open 0');click('expand 0')
  assert t.locator('.done').count()==1
  assert 'Логика · ур. 7' in t.inner_text('.card') and 'Без работы' in t.inner_text('.card')
  t.evaluate("window.blobs=[];URL.createObjectURL=b=>{blobs.push(b);return 'blob:test'};download=()=>{}")
  t.on('dialog',lambda a:(print(a.message),a.dismiss()));click('png');t.wait_for_timeout(2600);click('export 0')
  print(t.evaluate('blobs.map(b=>[b.type,b.size])'))
  import base64
  encoded=t.evaluate('''async()=>{const f=new FileReader();return new Promise(resolve=>{f.onload=()=>resolve(f.result);f.readAsDataURL(blobs.find(b=>b.type==='image/png'))})}''')
  pathlib.Path('export-test.png').write_bytes(base64.b64decode(encoded.split(',')[1]))
  from PIL import Image
  im=Image.open('export-test.png')
  assert len(im.crop((84,480,141,536)).getcolors(10000))>20
  t.evaluate('''async()=>{let dt=new DataTransfer();dt.items.add(new File([blobs.find(b=>b.type==="application/json")],"test.json"));importer.files=dt.files;await importer.onchange({target:importer})}''')
  assert t.evaluate('state.list.length')==2
  folder=pathlib.Path(os.environ['TEMP'])/'SimChallengeTests'/profile/'LumaDynasty'/'Challenges'
  t.wait_for_timeout(500)
  assert len(list(folder.glob('*.json')))==2
  print(t.evaluate("""async()=>{
   const icons=catalogs.flatMap((xs,i)=>xs.map(x=>icon(i,x)))
   await Promise.all(icons.map(s=>{const el=document.createElement('span');el.innerHTML=s;return el.firstChild.decode()}))
   return icons.length
  }"""))
  t.evaluate("""()=>{state.list[1].title='Альфа';state.list[1].genre='Семья';state.list[1].duration='4';state.list[1].difficulty='Лёгкая';rememberGenres();render()}""")
  click('filters');t.select_option('#f-sort','az');click('ok')
  assert 'Альфа' in t.locator('article').first.inner_text()
  click('filters');t.select_option('#f-genre','Семья');t.select_option('#f-difficulty','Лёгкая');t.fill('#f-max','4');t.fill('#f-from','20');t.fill('#f-to','30');click('ok')
  assert t.locator('article').count()==1
  click('rename 1');assert t.input_value('#title')=='Альфа';click('cancel')
  click('filters');click('reset');click('theme')
  for width in [1920,560,1180]:
   t.set_viewport_size(dict(width=width,height=1000))
   assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
   if width==1920:t.screenshot(path='light-preview.png')
  click('open 0')
  assert t.locator('.compactProgress').count()==2
  t.wait_for_timeout(1300)
  t.screenshot(path='compact.png')
  click('remove 1');click('yes')
  assert t.evaluate('state.genres')==['Садоводство']
  t.wait_for_timeout(1000);proc.terminate();proc.wait();time.sleep(1)
  t=launch(p);click('history');click('restore 0')
  assert t.evaluate("state.genres.includes('Семья')&&percent(state.list[1])===25")
  click('remove 1');click('yes')
  t.evaluate('state.trash[0].deleted-=retention')
  click('history')
  assert t.evaluate('state.trash.length')==0
  click('cancel');click('theme')
  t.evaluate("paused=true;slide=1;showSlide()")
  t.wait_for_timeout(1300)
  t.screenshot(path='night-preview.png')
  print('Import and history OK')
  assert len(list(folder.glob('*.json')))==1
  click('rename 0');t.fill('#title','Сад: весна / лето');click('ok')
  t.wait_for_timeout(500)
  files=list(folder.glob('*.json'))
  assert len(files)==1 and 'весна' in files[0].name
  import json
  saved=json.loads(files[0].read_text('utf8'))
  assert saved['gens'][0]['pic'].startswith('data:image/jpeg')
  t.evaluate("send('close')");proc.wait(timeout=8);time.sleep(1)
  profile=str(uuid.uuid4());d=tempfile.mkdtemp()
  t=launch(p)
  t.fill('#nick','Перенос');click('join')
  t.set_input_files('#importer',[files[0],files[0]])
  t.wait_for_function('state.list.length===2')
  assert t.evaluate("state.list.every(c=>percent(c)===25 && c.gens[0].levels['Логика']===7)")
  assert t.evaluate('state.list[0].portableId!==state.list[1].portableId')
  print('Portable JSON OK')
 finally:
  proc.terminate()



