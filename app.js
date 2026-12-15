const $=s=>document.querySelector(s), sheet=$('#sheet'), player=$('#player')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const exampleTracks={
 dressed:["Wham! - Wake Me Up Before You Go-Go (Official Video) [pIgZ7gMze7A].mp3",'Wake Me Up Before You Go-Go'],
 breakfast:["Katrina & The Waves - Walking On Sunshine (Official Music Video) [iPUmE-tne5U].mp3",'Walking on Sunshine'],
 morningTeeth:["Smash Mouth - All Star [L_jWHffIx5E].mp3",'All Star'],
 bag:["WALK THE MOON - Shut Up and Dance (Official Video) [6JCLY0Rlx6Q].mp3",'Shut Up and Dance'],
 clothes:["Mark Ronson - Uptown Funk (Official Video) ft. Bruno Mars [OPf0YbXqDm0].mp3",'Uptown Funk'],
 pajamas:["OFFICIAL Somewhere over the Rainbow - Israel ＂IZ＂ Kamakawiwoʻole [V1bFr2SWP1I].mp3",'Somewhere Over the Rainbow'],
 eveningTeeth:["Jason Mraz - I'm Yours (Official Video) [4K Remaster] [EkHTsc9PU2A].mp3",'I’m Yours'],
 story:["Garth Brooks - To Make You Feel My Love.mp3",'To Make You Feel My Love']
}
function exampleSong(key){
 const [fileName,title]=exampleTracks[key],entry=bundledSongs.find(([name])=>name===fileName)
 return {source:'bundled',id:'bundled:'+fileName,title,seconds:entry?.[1]||0}
}
const exampleByTask={'Get dressed':'dressed','Eat breakfast':'breakfast','Brush your teeth':'morningTeeth','Pack your bag':'bag','Pick up clothes':'clothes','Put on pajamas':'pajamas','Story time':'story'}
function exampleForTask(name,source){
 const key=name==='Brush your teeth'&&source==='drift'?'eveningTeeth':exampleByTask[name]||(source==='drift'?'pajamas':'dressed')
 return exampleSong(key)
}
const item=(name,icon,song,voiceClip)=>({name,icon,songs:song?[song]:[],...(voiceClip?{voiceClip}:{})})
let lists=[
 {name:'Morning',items:[
  item('Start the day','☀️',null,'morning-start'),
  item('Get dressed','👕',exampleSong('dressed'),'get-dressed'),
  item('Eat breakfast','🥣',exampleSong('breakfast'),'eat-breakfast'),
  item('Brush your teeth','🪥',exampleSong('morningTeeth'),'brush-your-teeth'),
  item('Say your prayers','🙏',null,'say-your-prayers'),
  item('Ready for the day','⭐',null,'morning-finish')
 ]},
 {name:'Evening',items:[
  item('Put your clothes away','🧺',exampleSong('clothes'),'put-your-clothes-away'),
  item('Put on your pajamas','🌙',exampleSong('pajamas'),'put-on-your-pajamas'),
  item('Brush your teeth','🪥',exampleSong('eveningTeeth'),'brush-your-teeth'),
  item('Say your prayers','🙏',null,'say-your-prayers'),
  item('Go to bed','🛏️',exampleSong('story'),'go-to-bed'),
  item('All set for bed','⭐',null,'night-finish')
 ]}
],idx=0,db
const current=()=>lists[idx]
const request=indexedDB.open('rhythm-routine',1)
request.onupgradeneeded=()=>request.result.createObjectStore('data')
request.onerror=()=>alert('Device storage unavailable. Open in Safari with storage enabled.')
request.onsuccess=()=>{
 db=request.result
 const tx=db.transaction('data')
 const store=tx.objectStore('data')
 const r=store.get('lists')
 const saved=store.getAll(IDBKeyRange.bound('audio:','audio;'))
 tx.oncomplete=()=>{
  for(const entry of saved.result)collection.set(entry.id,entry)
  lists=r.result||lists;upgrade();render()
 }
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
 $('main').innerHTML='<article class="'+(night?'night':'')+'"><strong>YOUR PLAYLIST</strong><h1>'+esc(name)+'</h1>'+items.length+' tasks · '+lengthLabel(items.flatMap(sequence))+
 '<svg viewBox="0 0 360 145" preserveAspectRatio="none"><circle cx="267" cy="65" r="43" fill="#fff6cf"/>'+(night?'<circle cx="250" cy="49" r="37" fill="#655592"/>':'')+
 '<path fill="'+(night?'#554f92':'#ee9069')+'" d="M0 117Q75 57 165 91T360 59V145H0"/><path fill="'+(night?'#343867':'#527c72')+'" d="M0 125Q120 170 217 105T360 96V145H0"/><path fill="#293b50" d="M0 125Q96 96 206 128T360 110V145H0"/><text x="303" y="38" font-size="26" fill="#25304c">♫</text></svg>'+
 '<button id=play class=dark onclick="start()" '+(!items.length?'disabled':'')+'>▶　Play routine</button></article><div class="line spread"><h2>Up next</h2><button class=plain onclick="playlist(false)">Edit playlist</button></div>'+
 items.map((a,i)=>'<div class=row><span class=badge>'+esc(a.icon)+'</span><button class=grow onclick="edit('+i+')">'+esc(a.name)+'<small>'+esc(summary(a))+'</small></button><small>'+lengthLabel(sequence(a))+'</small><button aria-label="Move up" onclick="move('+i+')" '+(!i?'disabled':'')+'>↑</button></div>').join('')+
 '<button class=wide onclick="edit()">＋ Add task</button>'
}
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
 const items=current().items,a={...(items[i]||{name:'',icon:'🎵',songs:[]})}
 a.songs=a.songs.map(s=>({...s}))
 openSheet(items[i]?'Edit task':'New task','<label>Task<input id=name maxlength=80 value="'+esc(a.name)+'" placeholder="Brush your teeth"></label><div class="line spread"><label style="width:30%">Symbol<input id=icon maxlength=8 value="'+esc(a.icon)+'"></label><div><small>Task length</small><b id=total></b></div></div>'+
 '<label>Voice instruction<select id=instruction aria-label="Choose a Hope instruction"></select></label><small>Choose Hope or record your own.</small><button class=wide id=record>● Record instruction</button><div id=clip></div>'+
 '<h2>Songs <span id=count></span></h2><div id=queue></div><small>Each song plays once, in order. Total includes your voice.</small>'+
 '<label>Available songs<input type=search id=filter placeholder="Search songs"></label><select id=suggest aria-label="Choose a song"></select>'+importControls()+
 '<button class="wide dark" id=save>Save task</button>'+(items[i]?'<button class="wide red" id=delete>Delete task</button>':''))
 const rec=$('#record'),done=$('#save'),instruction=$('#instruction')
 let recorder,url,closed=false
 sheet.onclose=()=>{closed=true;sheet.querySelector('audio')?.pause();sheet.onclose=null;recorder?.stream.getTracks().forEach(t=>t.stop());URL.revokeObjectURL(url)}
 function preview(){
 URL.revokeObjectURL(url)
  url=undefined
  const selected=findInstruction(a.voiceClip),title=a.voice?'Your recording':selected?.title
  $('#clip').innerHTML=title?'<small>'+esc(title)+'</small><audio controls></audio><button id=remove class=plain>Remove instruction</button>':''
  if(title){
  $('#clip audio').src=a.voice?(url=URL.createObjectURL(a.voice)):selected.url
  $('#remove').onclick=()=>{delete a.voice;delete a.voiceSeconds;delete a.voiceClip;instruction.value='';preview();draw()}
 }
  rec.textContent=a.voice?'● Record again':selected?'● Record instead':'● Record instruction'
 }
 instruction.replaceChildren(new Option('＋ Choose a Hope instruction',''),...instructionClips.map(clip=>new Option(clip.title,clip.id)))
 instruction.value=a.voiceClip||''
 instruction.onchange=()=>{delete a.voice;delete a.voiceSeconds;if(instruction.value)a.voiceClip=instruction.value;else delete a.voiceClip;preview();draw()}
 preview()
 rec.onclick=async()=>{
 if(recorder?.state==='recording'){recorder.stop();rec.disabled=true;return}
 let stream
 try{
 rec.disabled=done.disabled=instruction.disabled=true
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
 if(blob.size){a.voice=blob;delete a.voiceClip;instruction.value='';a.voiceSeconds=(performance.now()-started)/1000;preview();draw();measure(blob,a,'voiceSeconds',draw)}else alert('Empty recording. Try again.')
 rec.disabled=done.disabled=instruction.disabled=false;rec.textContent='● Record again'
 }
 const started=performance.now();recorder.start();rec.textContent='■ Stop recording';rec.disabled=false
 }catch{stream?.getTracks().forEach(t=>t.stop());alert('Allow microphone access on HTTPS to record.');rec.disabled=done.disabled=instruction.disabled=false}
 }
 function draw(){
 if(closed)return
 $('#total').textContent=lengthLabel(sequence(a))
 $('#count').textContent='· '+a.songs.length
 $('#queue').innerHTML=a.songs.map((s,n)=>'<div class=row><div class=grow>'+esc(s.title)+'<small>'+lengthLabel([s])+'</small></div><button aria-label="Move song up" '+(!n?'disabled':'')+'>↑</button><button aria-label="Remove song">✕</button></div>').join('')
 Array.from($('#queue').children).forEach((row,n)=>{
 if(missing(a.songs[n])){
  const match=document.createElement('select')
  match.className='match';match.setAttribute('aria-label','Match '+a.songs[n].title)
  listOptions(match,'','Choose local copy')
  match.onchange=()=>{if(match.value){a.songs[n]=songRef(findSong(match.value));draw()}}
  row.firstChild.append(match)
 }
 row.children[1].onclick=()=>{a.songs.splice(n-1,0,a.songs.splice(n,1)[0]);draw()}
 row.lastChild.onclick=()=>{a.songs.splice(n,1);draw()}
 })
 }
 const pick=$('#suggest')
 function options(){listOptions(pick,$('#filter').value)}
 options();draw()
 $('#filter').oninput=options
 pick.onchange=()=>{if(pick.value){a.songs.push(songRef(findSong(pick.value)));pick.value='';draw()}}
 connectImport(()=>{options();draw()})
 done.onclick=()=>{
 a.name=$('#name').value.trim();a.icon=$('#icon').value.trim()||'🎵'
 if(!a.name)return alert('Enter a task name.')

 if(!a.songs.length&&!a.voice&&!a.voiceClip)return alert('Add a song or voice instruction.')
 items[i]=a;save()
 }
 if($('#delete'))$('#delete').onclick=()=>{if(confirm('Delete this task?')){items.splice(i,1);save()}}
}
function settings(){
 openSheet('Settings','<strong>VERSION 9</strong><button class=wide onclick="refreshApp()">Check for updates</button><p>Included songs and Hope voice instructions are available in every task. You can also import music or record your own instructions. Imported songs, recordings and routines are stored in this browser.</p><small>MP3 encoding by <a href="https://lame.sourceforge.net/">LAME</a> via <a href="https://github.com/zhuker/lamejs">lamejs</a> · <a href="music/LICENSE.txt">LGPL</a></small>')
}
function fmt(seconds){
 const t=Math.round(seconds)
 return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}
function lengthLabel(songs){
 if(songs.some(missing))return 'Pending'
 const seconds=songs.reduce((n,s)=>n+(s.seconds||0),0)
 return songs.some(s=>!s.seconds)?(seconds?fmt(seconds)+'+':'Pending'):fmt(seconds)
}
function voiceInstruction(a){
 if(a.voice)return {source:'voice',file:a.voice,title:'Voice instruction',seconds:a.voiceSeconds}
 const clip=findInstruction(a.voiceClip)
 return clip?{source:'instruction',id:clip.id,url:clip.url,title:clip.title,seconds:clip.seconds}:null
}
function sequence(a){
 const voice=voiceInstruction(a)
 return voice?[voice,...a.songs]:a.songs
}
function summary(a){
 if(a.songs.some(missing))return 'Needs local audio · '+a.songs.filter(missing).length
 const count=a.songs.length,voice=voiceInstruction(a)
 return (voice?'Voice'+(count?' + ':''):'')+(count>1?count+' songs':a.songs[0]?.title||'')
}
function videoSong(id){
 return {...(catalog.flat().find(s=>s.id===id)||{id,title:'YouTube · '+id,source:'yt'}),...meta[id]}
}
const meta=JSON.parse(localStorage.getItem('rrLengths')||'{}')
const collection=new Map()
const instructionCollection=new Map(instructionClips.map(clip=>[clip.id,clip]))
const findInstruction=id=>instructionCollection.get(id)
const catalogTitles=new Map(catalog.flat().map(song=>[song.id,song.title]))
const bundledCollection=new Map(bundledSongs.map(([fileName,seconds,bytes])=>{
 const videoId=fileName.match(/\[([\w-]{11})\]\.mp3$/i)?.[1]
 const fallback=fileName.replace(/\.mp3$/i,'').replace(/\s*\[[\w-]{11}\]$/,'')
 const record={source:'bundled',id:'bundled:'+fileName,fileName,title:catalogTitles.get(videoId)||fallback,seconds,bytes,url:'songs/'+encodeURIComponent(fileName)}
 return [record.id,record]
}))
const availableSongs=()=>[...bundledCollection.values(),...collection.values()]
const findSong=id=>bundledCollection.get(id)||collection.get(id)
function songRef(record){
 const {id,title,seconds}=record
 return {source:record.source||'library',id,title,seconds}
}
function listOptions(select,query='',label='＋ Choose a song'){
 select.replaceChildren(new Option(label,''))
 for(const r of availableSongs().sort((a,b)=>a.title.localeCompare(b.title))){
  if(r.title.toLowerCase().includes(query.toLowerCase()))select.append(new Option(r.title+' · '+fmt(r.seconds),r.id))
 }
 if(select.options.length===1)select.options[0].text=query?'No matching songs':'No songs available'
}
function missing(s){
 return s.source==='yt'||s.source==='apple'||(s.source==='library'&&!collection.has(s.id))||(s.source==='bundled'&&!bundledCollection.has(s.id))
}
function saveRecord(record){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('data','readwrite')
  tx.objectStore('data').put(record,'audio:'+record.id)
  tx.oncomplete=resolve
  tx.onabort=()=>reject(tx.error)
 })
}
async function compress(file){
 const decoder=new OfflineAudioContext(1,1,32000)
 const audio=await decoder.decodeAudioData(await file.arrayBuffer())
 const mix=new OfflineAudioContext(1,audio.length,audio.sampleRate)
 const source=mix.createBufferSource()
 source.buffer=audio;source.connect(mix.destination);source.start()
 const data=(await mix.startRendering()).getChannelData(0)
 const blob=await new Promise((ok,fail)=>{
  const worker=new Worker('./music/encode.js')
  worker.onmessage=e=>{worker.terminate();if(e.data?.size)ok(e.data);else fail(Error('Encoding failed'))}
  worker.onerror=()=>{worker.terminate();fail(Error('Encoder unavailable'))}
  worker.postMessage(data,[data.buffer])
 })
 return {file:file.type==='audio/mpeg'&&file.size<blob.size?file:blob,seconds:audio.duration}
}
function importControls(){
 return '<label>Import songs from Files<input id=files type=file multiple accept="audio/*,.mp3,.m4a,.wav,.flac"></label><small>Compressed on this device to 64 kbps mono MP3. Keep the app open until complete.</small><small id=importStatus role=status></small>'
}
function connectImport(refresh){
 const input=$('#files'),status=$('#importStatus')
 input.onchange=async()=>{
  const files=Array.from(input.files),failed=[]
  let added=0
  input.disabled=true
  const buttons=Array.from(sheet.querySelectorAll('button')).filter(b=>!b.disabled)
  buttons.forEach(b=>b.disabled=true)
  sheet.oncancel=e=>e.preventDefault()
  for(const [i,file] of files.entries()){
   status.textContent='Preparing '+(i+1)+' of '+files.length+' · '+file.name
   try{
    const id=file.name+'|'+file.size+'|'+file.lastModified
    if(collection.has(id))continue
    const title=file.name.replace(/\.[^.]+$/,'').replace(/\s*\[[\w-]{11}\]$/,'')
    const record={id,title,...await compress(file)}
    await saveRecord(record)
    collection.set(id,record);added++
   }catch(e){failed.push(file.name+' · '+(e.message||'Check format or storage'))}
  }
  input.disabled=false;input.value=''
  buttons.forEach(b=>b.disabled=false)
  sheet.oncancel=null
  status.textContent=added+' added · '+(files.length-added-failed.length)+' already saved'+(failed.length?'\nCould not import\n'+failed.join('\n'):'')
  refresh()
 }
}
function library(){
 if(!db)return
 openSheet('Songs',importControls()+'<p id=stats></p><input type=search id=search placeholder="Search songs"><audio controls hidden id=sample></audio><div id=libraryList></div>')
 const sample=$('#sample')
 let url
 sheet.onclose=()=>{sample.pause();sample.removeAttribute('src');URL.revokeObjectURL(url);sheet.onclose=null}
 function draw(){
  const songs=availableSongs().sort((a,b)=>a.title.localeCompare(b.title))
  const imported=[...collection.values()]
  $('#stats').textContent=bundledCollection.size+' included · '+imported.length+' imported'+(imported.length?' · '+(imported.reduce((n,r)=>n+r.file.size,0)/1e6).toFixed(1)+' MB on this device':'')
  const box=$('#libraryList')
  box.replaceChildren()
  for(const r of songs){
   if(!r.title.toLowerCase().includes($('#search').value.toLowerCase()))continue
   const row=document.createElement('div')
   row.className='row'
   const included=r.source==='bundled'
   row.innerHTML='<button class=grow>▶ '+esc(r.title)+'<small>'+fmt(r.seconds)+' · '+(included?'Included':(r.file.size/1e6).toFixed(1)+' MB')+'</small></button>'+(included?'':'<button aria-label="Remove file">✕</button>')
   row.firstChild.onclick=()=>{
    sample.pause();URL.revokeObjectURL(url);url=undefined;sample.hidden=false
    sample.src=included?r.url:(url=URL.createObjectURL(r.file));sample.play().catch(()=>{})
   }
   if(!included)row.lastChild.onclick=()=>{
    if(lists.some(l=>l.items.some(a=>a.songs.some(s=>s.source==='library'&&s.id===r.id))))return alert('Remove this song from your tasks first.')
    if(!confirm('Remove '+r.title+' from this device?'))return
    const tx=db.transaction('data','readwrite')
    tx.objectStore('data').delete('audio:'+r.id)
    tx.oncomplete=()=>{sample.pause();sample.hidden=true;collection.delete(r.id);draw()}
   }
   box.append(row)
  }
 }
 connectImport(draw);$('#search').oninput=draw;draw()
}
function measure(file,target,key,refresh){
 const m=new Audio(),url=URL.createObjectURL(file)
 let finished=false
 function release(){
 if(finished)return
 finished=true;URL.revokeObjectURL(url);m.removeAttribute('src')
 }
 m.onloadedmetadata=m.ondurationchange=()=>{
 if(finished||!isFinite(m.duration)||!m.duration)return
 target[key]=m.duration;release();refresh()
 }
 m.onerror=release;m.preload='metadata';m.src=url
 setTimeout(release,12000)
}
function upgrade(){
 for(const a of lists.flatMap(l=>l.items)){
 if(!a.songs){
 const {source,min,file,link}=a
  a.songs=[source==='file'?{source,file,title:file.name}:source==='yt'?videoSong(youtube(link)):source==='silent'?{source,title:'Quiet time',seconds:min*60}:source==='apple'?{source,title:a.apple.title+' · unavailable'}:exampleForTask(a.name,source)]
 delete a.file
 }
 a.songs=a.songs.map(s=>s.source==='rise'||s.source==='drift'?exampleForTask(a.name,s.source):s)
 if(a.voice&&!a.voiceSeconds)measure(a.voice,a,'voiceSeconds',render)
 for(const s of a.songs){
 if(s.source==='file'&&!s.seconds)measure(s.file,s,'seconds',render)
 if(s.source==='yt')Object.assign(s,meta[s.id])
 if(s.source==='file'&&s.file){
  const id=s.file.name+'|'+s.file.size+'|'+s.file.lastModified
  if(!collection.has(id)){
   const record={id,title:s.title,file:s.file,seconds:s.seconds||0}
   collection.set(id,record)
   if(!record.seconds)measure(record.file,record,'seconds',()=>saveRecord(record).catch(()=>{}))
   saveRecord(record).catch(()=>{})
  }
 }
 }
 }
}
const audio=new Audio(),toggle=$('#toggle'),notice=$('#notice')
let pos,task,queue=[],index,song,yt,wake,url,version=0,quiet=0,since=0
function clearTrack(){
 version++
 audio.onended=audio.onerror=audio.onplaying=audio.onpause=null
 audio.pause();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url)

 quiet=since=0;song=null
}
function finish(){
 clearTrack();player.close();wake?.release();wake=null;render()
}
player.oncancel=finish
async function keepAwake(){
 try{const lock=await navigator.wakeLock.request('screen');if(player.open)wake=lock;else lock.release()}catch{}
}
document.addEventListener('visibilitychange',()=>{
 if(!player.open)return
 if(!document.hidden)keepAwake()

})
function start(){
 const items=current().items
 const i=items.findIndex(a=>a.songs.some(missing))
 if(i>=0){
  openSheet('Local songs needed','<p>Import audio in Songs, then match or remove the missing tracks in <b>'+esc(items[i].name)+'</b>.</p><button id=resolve class="dark wide">Edit task</button>')
  $('#resolve').onclick=()=>{sheet.onclose=()=>{sheet.onclose=null;edit(i)};sheet.close()}
  return
 }
 pos=-1;player.showModal();keepAwake();advance()
}
function advance(){
 task=current().items[++pos]
 if(!task){finish();openSheet('Routine complete!','<p>You finished '+esc(current().name)+'.</p><button class="dark wide" onclick="sheet.close()">Done</button>');return}
 $('#task').textContent=task.icon+' '+task.name
 queue=sequence(task);index=-1;nextSong()
}
function elapsed(){
 if(song.source==='silent')return quiet+(since?(Date.now()-since)/1000:0)

 return audio.currentTime||0
}
function clock(){
 if(!song)return
 const t=elapsed()
 if(song.source==='silent'&&t>=song.seconds)return nextSong()
 const future=queue.slice(index)
 const total=queue.reduce((sum,s)=>sum+(s.seconds||0),0)
 const left=Math.max(0,future.reduce((sum,s)=>sum+(s.seconds||0),0)-t)
 $('#timer').textContent=future.some(s=>!s.seconds)?fmt(t)+' elapsed':fmt(Math.ceil(left))
 if(total&&queue.every(s=>s.seconds))$('progress').value=1-left/total
 else $('progress').removeAttribute('value')
}
setInterval(clock,250)
function state(playing,message){
 toggle.disabled=false;toggle.textContent=playing?'Pause':'Play'
 notice.textContent=message||song.title
}
function nextSong(){
 clearTrack()
 if(++index>=queue.length)return advance()
 song=queue[index]
 const key=version,s=song
 const isInstruction=s.source==='voice'||s.source==='instruction'
 $('#step').textContent='TASK '+(pos+1)+' OF '+current().items.length+' · '+(isInstruction?'VOICE':'TRACK '+(index+1-(voiceInstruction(task)?1:0))+' OF '+task.songs.length)
 $('#up').textContent=queue[index+1]?'Next · '+queue[index+1].title:current().items[pos+1]?'Next task · '+current().items[pos+1].name:'Last track'
 $('#skipTrack').hidden=index===queue.length-1
 state(false);clock()
 if(s.source==='silent'){
 toggle.onclick=()=>{if(since){quiet=elapsed();since=0}else since=Date.now();state(!!since)}
 toggle.onclick();return
 }
 const failed=()=>{if(key===version)state(false,'Tap Play to continue or skip unavailable audio.')}
 const play=()=>audio.play().catch(failed)
 audio.onended=()=>{if(key===version)nextSong()}
 audio.onplaying=()=>{if(key!==version)return
 if(isFinite(audio.duration)&&audio.duration>0){
 s.seconds=audio.duration
 if(s.source==='voice')task.voiceSeconds=s.seconds
 }
 state(true)}
 audio.onpause=()=>{if(key===version)state(false)}
 audio.onerror=failed
 toggle.onclick=()=>audio.paused?play():audio.pause()
 const record=s.source==='library'||s.source==='bundled'?findSong(s.id):null
 const file=record?.file||s.file
 audio.src=file?(url=URL.createObjectURL(file)):(s.url||record?.url||s.source+'.mp3')
 play()
}
function refreshApp(){
 location.replace('./index.html?refresh='+Date.now())
}
if('serviceWorker' in navigator){
 const sw=navigator.serviceWorker
 const controlled=!!sw.controller
 sw.addEventListener('controllerchange',()=>{
  if(controlled)$('#refresh').hidden=false
 })
 sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  document.addEventListener('visibilitychange',()=>{
   if(!document.hidden)reg.update().catch(()=>{})
  })
 }).catch(()=>{})
}
