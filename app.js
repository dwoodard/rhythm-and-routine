const $=s=>document.querySelector(s), sheet=$('#sheet'), player=$('#player')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const item=(name,icon,min,source='rise')=>({name,icon,min,source})
let lists=[
 {name:'Morning',items:[item('Get dressed','👕',4),item('Eat breakfast','🥣',12),item('Brush your teeth','🪥',2),item('Pack your bag','🎒',3)]},
 {name:'Evening',items:[item('Pick up clothes','🧺',4,'drift'),item('Put on pajamas','🌙',3,'drift'),item('Brush your teeth','🪥',2,'drift'),item('Story time','📖',10,'drift')]}
],idx=0,db
const current=()=>lists[idx]
const request=indexedDB.open('rhythm-routine',1)
request.onupgradeneeded=()=>request.result.createObjectStore('data')
request.onerror=()=>alert('Device storage unavailable. Open in Safari with storage enabled.')
request.onsuccess=()=>{
 db=request.result
 const r=db.transaction('data').objectStore('data').get('lists')
 r.onsuccess=()=>{lists=r.result||lists;render()}
}
async function save(next=idx){
 try{
 await new Promise((resolve,reject)=>{
 const tx=db.transaction('data','readwrite')
 tx.oncomplete=resolve;tx.onabort=reject
 tx.objectStore('data').put(lists,'lists')
 })
 idx=next;sheet.close();render()
 }catch{alert('Could not save. Check free storage. Changes will be reverted.');location.reload()}
}
function render(){
 const {name,items}=current(),night=idx===1
 $('nav').innerHTML=lists.map((l,i)=>'<button class="'+(i===idx?'selected':'')+'" onclick="idx='+i+';render()">'+esc(l.name)+'</button>').join('')+'<button onclick="playlist(true)">＋ New</button>'
 $('nav .selected').scrollIntoView({block:'nearest',inline:'nearest'})
 $('main').innerHTML='<article class="'+(night?'night':'')+'"><strong>YOUR PLAYLIST</strong><h1>'+esc(name)+'</h1>'+items.length+' tasks · '+items.reduce((t,a)=>t+a.min,0)+' min'+
 '<svg viewBox="0 0 360 145" preserveAspectRatio="none"><circle cx="267" cy="65" r="43" fill="#fff6cf"/>'+(night?'<circle cx="250" cy="49" r="37" fill="#655592"/>':'')+
 '<path fill="'+(night?'#554f92':'#ee9069')+'" d="M0 117Q75 57 165 91T360 59V145H0"/><path fill="'+(night?'#343867':'#527c72')+'" d="M0 125Q120 170 217 105T360 96V145H0"/><path fill="#293b50" d="M0 125Q96 96 206 128T360 110V145H0"/><text x="303" y="38" font-size="26" fill="#25304c">♫</text></svg>'+
 '<button id=play class=dark onclick="start()" '+(!items.length?'disabled':'')+'>▶　Play routine</button></article><div class="line spread"><h2>Up next</h2><button class=plain onclick="playlist(false)">Edit playlist</button></div>'+
 items.map((a,i)=>'<div class=row><span class=badge>'+esc(a.icon)+'</span><button class=grow onclick="edit('+i+')">'+esc(a.name)+'<small>'+(a.voice?'Voice + ':'')+esc(track(a))+'</small></button><small>'+a.min+' min</small><button aria-label="Move up" onclick="move('+i+')" '+(!i?'disabled':'')+'>↑</button></div>').join('')+
 '<button class=wide onclick="edit()">＋ Add task</button>'
}
function track(a){return ({rise:'Sunny steps',drift:'Moonlight',silent:'Timer only',yt:'YouTube',apple:a.apple?.title,file:a.file?.name})[a.source]}
function move(i){let a=current().items;a.splice(i-1,0,a.splice(i,1)[0]);save()}
function openSheet(title,body){
 sheet.innerHTML='<div class="line spread"><h2>'+title+'</h2><button onclick="sheet.close()" aria-label="Close">✕</button></div>'+body
 sheet.showModal()
}
function playlist(add){
 openSheet(add?'New playlist':'Edit playlist','<label>Name<input id=name maxlength=45 value="'+(add?'':esc(current().name))+'"></label><button class="wide dark" id=save>Save playlist</button>'+(idx>1&&!add?'<button class="wide red" id=delete>Delete playlist</button>':''))
 $('#save').onclick=()=>{
 const name=$('#name').value.trim()
 if(!name)return
 if(add)lists.push({name,items:[]})
 else current().name=name
 save(add?lists.length-1:idx)
 }
 if($('#delete'))$('#delete').onclick=()=>{if(confirm('Delete playlist and its recordings?')){lists.splice(idx,1);save(0)}}
}
function youtube(link){
 try{
 const u=new URL(link),host=u.hostname.replace(/^(www\.|m\.|music\.)/,'')
 const id=host==='youtu.be'?u.pathname.split('/')[1]:host==='youtube.com'?(u.searchParams.get('v')||u.pathname.split('/')[2]):''
 return /^[\w-]{11}$/.test(id||'')?id:null
 }catch{return null}
}
function edit(i=current().items.length){
 const items=current().items,a={...(items[i]||item('','🎵',3,idx===1?'drift':'rise'))}
 openSheet(items[i]?'Edit task':'New task','<label>Task<input id=name maxlength=80 value="'+esc(a.name)+'" placeholder="Brush your teeth"></label><div class=line><label>Symbol<input id=icon maxlength=8 value="'+esc(a.icon)+'"></label><label>Minutes<input id=min type=number inputmode=numeric min=1 max=180 value="'+a.min+'"></label></div>'+
 '<label>Voice instruction</label><button class=wide id=record>● Record instruction</button><div id=clip></div>'+
 '<label>Music<select id=source><option value=rise>Sunny steps · built in</option><option value=drift>Moonlight · built in</option><option value=file>Audio from Files</option><option value=yt>YouTube link</option><option value=apple>Apple Music library</option><option value=silent>Timer only</option></select></label>'+
 '<div id=extra></div><small>Music repeats until time is up. Voice plays before the timer.</small><br><button class="wide dark" id=save>Save task</button>'+(items[i]?'<button class="wide red" id=delete>Delete task</button>':''))
 const rec=$('#record'),done=$('#save'),extra=$('#extra')
 let recorder,url,closed=false
 sheet.onclose=()=>{closed=true;sheet.onclose=null;recorder?.stream.getTracks().forEach(t=>t.stop());URL.revokeObjectURL(url)}
 function preview(){
 URL.revokeObjectURL(url)
 $('#clip').innerHTML=a.voice?'<audio controls></audio><button id=remove class=plain>Remove recording</button>':''
 if(a.voice){
 $('#clip audio').src=url=URL.createObjectURL(a.voice)
 $('#remove').onclick=()=>{delete a.voice;preview()}
 }
 }
 preview()
 rec.onclick=async()=>{
 if(recorder?.state==='recording'){recorder.stop();rec.disabled=true;return}
 let stream
 try{
 rec.disabled=done.disabled=true
 $('#clip audio')?.pause()
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 if(closed){stream.getTracks().forEach(t=>t.stop());return}
 const chunks=[]
 recorder=new MediaRecorder(stream)
 recorder.ondataavailable=e=>chunks.push(e.data)
 recorder.onstop=()=>{
 stream.getTracks().forEach(t=>t.stop())
 if(closed)return
 const blob=new Blob(chunks,{type:recorder.mimeType})
 if(blob.size){a.voice=blob;preview()}else alert('Empty recording. Try again.')
 rec.disabled=done.disabled=false;rec.textContent='● Record again'
 }
 recorder.start();rec.textContent='■ Stop recording';rec.disabled=false
 }catch{stream?.getTracks().forEach(t=>t.stop());alert('Allow microphone access on HTTPS to record.');rec.disabled=done.disabled=false}
 }
 const select=$('#source')
 select.value=a.source
 select.onchange=()=>{
 a.source=select.value
 extra.innerHTML=''
 if(a.source==='file'){
 extra.innerHTML='<input type=file accept="audio/*"><small>'+esc(a.file?.name)+'</small>'
 extra.firstChild.onchange=e=>{if(e.target.files[0])a.file=e.target.files[0]}
 }
 if(a.source==='yt'){
 extra.innerHTML='<input type=url placeholder="Paste a YouTube video link" value="'+esc(a.link)+'">'
 extra.firstChild.oninput=e=>a.link=e.target.value
 }
 if(a.source==='apple'){
 extra.innerHTML='<p>'+esc(a.apple?.title)+'</p><button class=wide>Browse Apple Music</button><div id=songs></div>'
 extra.querySelector('button').onclick=()=>browse(extra.lastChild,s=>{a.apple=s;select.onchange()})
 }
 }
 select.onchange()
 done.onclick=()=>{
 a.name=$('#name').value.trim();a.icon=$('#icon').value.trim()||'🎵';a.min=Number($('#min').value)
 if(!a.name||!Number.isInteger(a.min)||a.min<1||a.min>180)return alert('Enter a task and 1–180 whole minutes.')
 if(a.source==='yt'&&!youtube(a.link))return alert('Paste a YouTube video URL.')
 if(a.source==='apple'&&!a.apple||a.source==='file'&&!a.file)return alert('Choose a song first.')
 if(a.source!=='file')delete a.file
 items[i]=a;save()
 }
 if($('#delete'))$('#delete').onclick=()=>{if(confirm('Delete this task?')){items.splice(i,1);save()}}
}
let kit,appleReady
function settings(){
 openSheet('Settings','<p>Install from Safari using Share → Add to Home Screen. Set up routines inside the installed app. Recordings and files stay in this browser’s storage. Clearing site data removes them.</p><details><summary>Apple Music setup</summary><small>Requires an Apple Music subscription and a signed developer token. Never enter a private key. The token stays on this device until replaced or cleared.</small><input type=password autocomplete=off placeholder="MusicKit developer token"><button class=wide id=token>Save token</button><button class=wide id=connect>Connect Apple Music</button><button class=wide id=clear>Forget token</button></details>')
 $('#token').onclick=()=>{
 const token=sheet.querySelector('input').value.trim()
 if(!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))return alert('Enter a signed developer JWT.')
 localStorage.rrToken=token;location.reload()
 }
 $('#clear').onclick=async()=>{localStorage.removeItem('rrToken');try{await kit?.unauthorize()}finally{location.reload()}}
 $('#connect').onclick=async()=>{try{await authorize();alert('Connected')}catch(e){alert(e.message)}}
}
function script(src){
 return new Promise((ok,fail)=>{
 const s=document.createElement('script')
 s.src=src;s.onload=ok;s.onerror=()=>fail(Error('Cannot load music service. Check your connection.'));document.head.append(s)
 })
}
if(localStorage.rrToken){
 appleReady=script('https://js-cdn.music.apple.com/musickit/v3/musickit.js').then(async()=>{
 await MusicKit.configure({developerToken:localStorage.rrToken,app:{name:'Rhythm & Routine',build:'1'}})
 kit=MusicKit.getInstance()
 }).catch(()=>{})
}
async function authorize(){
 if(!localStorage.rrToken)throw Error('Add your MusicKit developer token in Settings first.')
 if(!kit)await appleReady
 if(!kit)throw Error('MusicKit unavailable. Check the token and connection.')
 if(!kit.isAuthorized)await kit.authorize()
}
async function browse(box,choose){
 box.textContent='Loading songs…'
 try{
 await authorize()
 box.textContent=''
 async function page(path){
 const {data}=await kit.api.music(path)
 for(const song of data.data){
 const b=document.createElement('button'),id=song.attributes.playParams?.catalogId||song.attributes.playParams?.catalogAdamId
 b.className='wide';b.textContent=song.attributes.name+' · '+song.attributes.artistName
 b.disabled=!id;b.onclick=()=>choose({id:String(id),title:b.textContent});box.append(b)
 }
 if(data.next){
 const more=document.createElement('button');more.textContent='More songs'
 more.onclick=()=>{more.remove();page(data.next).catch(e=>alert(e.message))};box.append(more)
 }
 if(!box.children.length)box.textContent='No songs in this library.'
 }
 await page('/v1/me/library/songs?limit=100')
 }catch(e){box.textContent=e.message}
}
const audio=new Audio(), toggle=$('#toggle'),notice=$('#notice')
let pos,task,version=0,phase,remaining,deadline,playing=false,objectURL,yt,wake,watch,retry,ytReady
function clock(){
 const sec=Math.ceil(remaining/1000)
 $('#timer').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 $('progress').value=1-remaining/(task.min*60000)
}
function freeze(){
 if(playing)remaining=Math.max(0,deadline-Date.now())
 playing=false;toggle.textContent='Resume'
}
function run(){
 clearTimeout(watch)
 if(!playing)deadline=Date.now()+remaining
 playing=true;toggle.disabled=false;toggle.textContent='Pause';notice.textContent=track(task)
}
setInterval(()=>{
 if(!playing)return
 remaining=Math.max(0,deadline-Date.now());clock()
 if(!remaining)advance()
},150)
function cleanup(){
 ++version;clearTimeout(watch);playing=false;retry=null
 audio.onended=audio.onerror=null;audio.pause();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(objectURL)
 yt?.destroy?.();yt=null;$('#video').innerHTML=''
 if(phase==='music'&&task?.source==='apple')kit?.stop()?.catch?.(()=>{})
}
function finish(){
 cleanup();player.close();wake?.release();wake=null
}
player.oncancel=finish
async function keepAwake(){
 try{const lock=await navigator.wakeLock.request('screen');if(player.open)wake=lock;else lock.release()}catch{}
}
document.addEventListener('visibilitychange',()=>{
 if(!player.open)return
 if(!document.hidden)keepAwake()
 else if(task?.source==='yt'&&phase==='music')pause()
})
function start(){
 pos=-1;player.showModal();keepAwake();advance()
}
function advance(){
 cleanup()
 task=current().items[++pos]
 if(!task){finish();openSheet('Routine complete!','<p>You finished '+esc(current().name)+'.</p><button class="dark wide" onclick="sheet.close()">Done</button>');return}
 $('#task').textContent=task.icon+' '+task.name
 $('#step').textContent='TASK '+(pos+1)+' OF '+current().items.length
 $('#up').textContent=current().items[pos+1]?'Next · '+current().items[pos+1].name:'Last task'
 remaining=task.min*60000;clock()
 begin(task.voice?'voice':'music')
}
function pause(){
 freeze();clearTimeout(watch)
 if(phase==='voice'||['file','rise','drift'].includes(task.source))audio.pause()
 else if(task.source==='yt')yt?.pauseVideo?.()
 else if(task.source==='apple')kit?.pause()
}
function blocked(message,action){
 freeze();clearTimeout(watch);notice.textContent=message;retry=action;toggle.disabled=false;toggle.textContent='Try play'
}
toggle.onclick=()=>{
 if(retry){const fn=retry;retry=null;fn();return}
 if(playing||phase==='voice'&&!audio.paused)pause()
 else resume()
}
async function resume(){
 const key=version
 try{
 if(phase==='voice'){
 await audio.play()
 if(key===version){toggle.textContent='Pause';notice.textContent='Voice instruction'}
 return
 }
 if(task.source==='yt'){yt.playVideo();return}
 if(task.source==='apple')await kit.play()
 else if(task.source!=='silent')await audio.play()
 if(key===version)run()
 }catch{if(key===version)blocked('Tap Try play to allow audio, or skip this task.',resume)}
}
async function begin(mode){
 const key=++version
 phase=mode;retry=null;toggle.disabled=false;toggle.textContent='Pause'
 const voice=mode==='voice'
 notice.textContent=voice?'Voice instruction':'Starting '+track(task)+'…'
 try{
 if(!voice&&task.source==='yt'){
 toggle.disabled=true
 if(!window.YT?.Player){
 ytReady??=new Promise((ok,fail)=>{window.onYouTubeIframeAPIReady=ok;script('https://www.youtube.com/iframe_api').catch(fail)})
 await ytReady
 }
 if(key!==version)return
 $('#video').innerHTML='<div id=embed></div>'
 const id=youtube(task.link)
 yt=new YT.Player('embed',{width:'100%',height:215,videoId:id,playerVars:{playsinline:1,loop:1,playlist:id,origin:location.origin},events:{
 onReady:e=>{if(key!==version)return;toggle.disabled=false;toggle.textContent='Play';notice.textContent='Tap the video if it doesn’t start.';e.target.playVideo()},
 onStateChange:e=>{if(key!==version)return;if(e.data===1){retry=null;run()}else if([0,2,3].includes(e.data))freeze()},
 onAutoplayBlocked:()=>{if(key===version)blocked('Tap the video to start music.',resume)},
 onError:()=>{if(key===version)blocked('Video unavailable. Try another link or skip.',resume)}
 }})
 return
 }
 if(!voice&&task.source==='apple'){
 toggle.disabled=true;await authorize()
 if(key!==version)return
 await kit.setQueue({song:task.apple.id})
 if(key!==version)return
 kit.repeatMode=MusicKit.PlayerRepeatMode?.one??1
 toggle.disabled=false
 }else if(voice||task.source!=='silent'){
 URL.revokeObjectURL(objectURL)
 audio.loop=!voice
 audio.onended=()=>{if(key===version&&voice)begin('music')}
 audio.src=voice||task.source==='file'?(objectURL=URL.createObjectURL(voice?task.voice:task.file)):task.source+'.mp3'
 }
 resume()
 }catch(e){if(key===version)blocked(e.message||'Music unavailable.',()=>begin(mode))}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
