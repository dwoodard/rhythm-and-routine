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
 r.onsuccess=()=>{lists=r.result||lists;upgrade();render()}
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
 if(player.className==="running")return
 const {name,items}=current(),night=idx===1
 $('nav').innerHTML=lists.map((l,i)=>'<button class="'+(i===idx?'selected':'')+'" onclick="idx='+i+';render()">'+esc(l.name)+'</button>').join('')+'<button onclick="playlist(true)">＋ New</button>'
 $('nav .selected').scrollIntoView({block:'nearest',inline:'nearest'})
 $('main').innerHTML='<article class="'+(night?'night':'')+'"><strong>YOUR PLAYLIST</strong><h1>'+esc(name)+'</h1>'+items.length+' tasks · '+lengthLabel(items.flatMap(tracks))+
 '<svg viewBox="0 0 360 145" preserveAspectRatio="none"><circle cx="267" cy="65" r="43" fill="#fff6cf"/>'+(night?'<circle cx="250" cy="49" r="37" fill="#655592"/>':'')+
 '<path fill="'+(night?'#554f92':'#ee9069')+'" d="M0 117Q75 57 165 91T360 59V145H0"/><path fill="'+(night?'#343867':'#527c72')+'" d="M0 125Q120 170 217 105T360 96V145H0"/><path fill="#293b50" d="M0 125Q96 96 206 128T360 110V145H0"/><text x="303" y="38" font-size="26" fill="#25304c">♫</text></svg>'+
 '<button id=play class=dark onclick="start()" '+(!items.length?'disabled':'')+'>▶　Play routine</button></article><div class="line spread"><h2>Up next</h2><button class=plain onclick="playlist(false)">Edit playlist</button></div>'+
 items.map((a,i)=>'<div class=row><span class=badge>'+esc(a.icon)+'</span><button class=grow onclick="edit('+i+')">'+esc(a.name)+'<small>'+esc(summary(a))+'</small></button><small>'+lengthLabel(tracks(a))+'</small><button aria-label="Move up" onclick="move('+i+')" '+(!i?'disabled':'')+'>↑</button></div>').join('')+
 '<button class=wide onclick="edit()">＋ Add task</button>'
 prepare()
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
 '<label>Voice instruction</label><button class=wide id=record>● Record instruction</button><div id=clip></div>'+
 '<h2>Songs <span id=count></span></h2><div id=queue></div><small>Each song plays once, in order. Total includes your voice.</small>'+
 '<label>Find a YouTube song<input type=search id=filter placeholder="Search by song title"></label><select id=suggest aria-label="YouTube suggestions"></select>'+
 '<div class=line><input id=link type=url placeholder="Paste a YouTube link"><button id=add>Add</button></div><div id=extra></div>'+
 '<select id=builtin aria-label="Add built-in music"><option value="">＋ Built-in music</option><option value=rise>Sunny steps · 0:32</option><option value=drift>Moonlight · 0:48</option></select>'+
 '<details><summary>＋ Add audio from Files</summary><input id=files type=file multiple accept="audio/*"></details>'+
 '<button class="wide dark" id=save>Save task</button>'+(items[i]?'<button class="wide red" id=delete>Delete task</button>':''))
 const rec=$('#record'),done=$('#save'),extra=$('#extra')
 let probe,recorder,url,closed=false
 sheet.onclose=()=>{closed=true;sheet.querySelector('audio')?.pause();probe?.destroy?.();sheet.onclose=null;recorder?.stream.getTracks().forEach(t=>t.stop());URL.revokeObjectURL(url)}
 function preview(){
 URL.revokeObjectURL(url)
 $('#clip').innerHTML=a.voice?'<audio controls></audio><button id=remove class=plain>Remove recording</button>':''
 if(a.voice){
 $('#clip audio').src=url=URL.createObjectURL(a.voice)
 $('#remove').onclick=()=>{delete a.voice;delete a.voiceSeconds;preview();draw()}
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
 if(blob.size){a.voice=blob;a.voiceSeconds=(performance.now()-started)/1000;preview();draw();measure(blob,a,'voiceSeconds',draw)}else alert('Empty recording. Try again.')
 rec.disabled=done.disabled=false;rec.textContent='● Record again'
 }
 const started=performance.now();recorder.start();rec.textContent='■ Stop recording';rec.disabled=false
 }catch{stream?.getTracks().forEach(t=>t.stop());alert('Allow microphone access on HTTPS to record.');rec.disabled=done.disabled=false}
 }
 function draw(){
 if(closed)return
 $('#total').textContent=lengthLabel(sequence(a))
 $('#count').textContent='· '+a.songs.length
 $('#queue').innerHTML=a.songs.map((s,n)=>'<div class=row><div class=grow>'+esc(s.title)+'<small>'+lengthLabel([s])+'</small></div><button aria-label="Move song up" '+(!n?'disabled':'')+'>↑</button><button aria-label="Remove song">✕</button></div>').join('')
 Array.from($('#queue').children).forEach((row,n)=>{
 row.children[1].onclick=()=>{a.songs.splice(n-1,0,a.songs.splice(n,1)[0]);draw()}
 row.lastChild.onclick=()=>{a.songs.splice(n,1);draw()}
 })
 }
 const pick=$('#suggest')
 function options(){
 const query=$('#filter').value.trim().toLowerCase()
 pick.replaceChildren(new Option('＋ Choose a YouTube video',''))
 catalog.forEach((group,n)=>{
 const g=document.createElement('optgroup')
 g.label=['Boogie Down','Christmas'][n]
 for(const s of group)if(s.title.toLowerCase().includes(query))g.append(new Option(s.title+' · '+fmt(s.seconds),s.id))
 if(g.children.length)pick.append(g)
 })
 if(pick.options.length===1)pick.options[0].text='No matching songs'
 }
 options();draw()
 $('#filter').oninput=options
 pick.onchange=()=>{if(pick.value){a.songs.push(videoSong(pick.value));pick.value='';draw()}}
 $('#builtin').onchange=e=>{if(e.target.value){a.songs.push(builtin(e.target.value));e.target.value='';draw()}}
 $('#files').onchange=e=>{
 for(const file of e.target.files){
 const s={source:'file',file,title:file.name}
 a.songs.push(s);measure(file,s,'seconds',draw)
 }
 e.target.value='';draw()
 }
 function addLink(){
 const id=youtube($('#link').value.trim())
 if(!id){alert('Paste a YouTube video link.');return false}
 const s=videoSong(id)
 a.songs.push(s);$('#link').value='';draw()
 if(!s.seconds)inspect(s)
 return true
 }
 async function inspect(s){
 probe?.destroy?.()
 const host=document.createElement('div')
 extra.replaceChildren(host)
 try{
 await youtubeAPI()
 if(closed||!host.isConnected)return
 probe=new YT.Player(host,{videoId:s.id,width:'100%',height:210,playerVars:{playsinline:1},events:{
 onReady:e=>{const check=()=>{if(closed||probe!==e.target)return;learn(s,e.target);draw();if(s.seconds){probe.destroy();probe=null;extra.replaceChildren()}}
 check();for(const ms of [500,1500,3500])setTimeout(check,ms)},
 onError:e=>{if(!closed&&probe===e.target)extra.textContent='YouTube could not load this video. Try another link.'}
 }})
 }catch{if(host.isConnected)extra.textContent='Length will be checked during playback.'}
 }
 $('#add').onclick=addLink
 done.onclick=()=>{
 a.name=$('#name').value.trim();a.icon=$('#icon').value.trim()||'🎵'
 if(!a.name)return alert('Enter a task name.')
 if($('#link').value.trim()&&!addLink())return
 if(!a.songs.length&&!a.voice)return alert('Add a song or record an instruction.')
 items[i]=a;save()
 }
 if($('#delete'))$('#delete').onclick=()=>{if(confirm('Delete this task?')){items.splice(i,1);save()}}
}
function script(src){
 return new Promise((ok,fail)=>{
 const s=document.createElement('script')
 s.src=src;s.onload=ok;s.onerror=()=>fail(Error('Cannot load music service. Check your connection.'));document.head.append(s)
 })
}
function settings(){
 openSheet('Settings','<strong>VERSION 4</strong><button class=wide onclick="refreshApp()">Check for updates</button><p>Install from Safari using Share → Add to Home Screen. Routines, recordings and audio files stay on this device. Clearing site data removes them.</p><p>Keep the app open for YouTube playback. A + indicates a partial total until all track lengths are available.</p>')
}
function fmt(seconds){
 const t=Math.round(seconds)
 return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
}
function lengthLabel(songs){
 const seconds=songs.reduce((n,s)=>n+(s.seconds||0),0)
 return songs.some(s=>!s.seconds)?(seconds?fmt(seconds)+'+':'Pending'):fmt(seconds)
}
function sequence(a){
 return a.voice?[{source:'voice',file:a.voice,title:'Voice instruction',seconds:a.voiceSeconds},...a.songs]:a.songs
}
function summary(a){
 const count=a.songs.length
 return (a.voice?'Voice'+(count?' + ':''):'')+(count>1?count+' songs':a.songs[0]?.title||'')
}
function builtin(source){
 return source==='rise'?{source,title:'Sunny steps',seconds:32}:{source,title:'Moonlight',seconds:48}
}
function videoSong(id){
 return {...(catalog.flat().find(s=>s.id===id)||{id,title:'YouTube · '+id,source:'yt'}),...meta[id]}
}
const meta=JSON.parse(localStorage.getItem('rrLengths')||'{}')
function learn(s,p){
 const seconds=p.getDuration?.()
 if(!(seconds>0&&isFinite(seconds)))return
 s.seconds=Math.round(seconds)
 s.title=p.getVideoData?.().title||s.title
 meta[s.id]={seconds:s.seconds,title:s.title}
 try{localStorage.setItem('rrLengths',JSON.stringify(meta))}catch{}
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
 a.songs=[source==='file'?{source,file,title:file.name}:source==='yt'?videoSong(youtube(link)):source==='silent'?{source,title:'Quiet time',seconds:min*60}:source==='apple'?{source,title:a.apple.title+' · unavailable'}:builtin(source)]
 delete a.file
 }
 if(a.voice&&!a.voiceSeconds)measure(a.voice,a,'voiceSeconds',render)
 for(const s of a.songs){
 if(s.source==='file'&&!s.seconds)measure(s.file,s,'seconds',render)
 if(s.source==='yt')Object.assign(s,meta[s.id])
 }
 }
}
let ytReady
function youtubeAPI(){
 if(window.YT?.Player)return Promise.resolve()
 return ytReady??=new Promise((ok,fail)=>{
 window.onYouTubeIframeAPIReady=ok
 script('https://www.youtube.com/iframe_api').catch(fail)
 setTimeout(()=>fail(Error('YouTube timeout')),15000)
 }).catch(e=>{ytReady=null;throw e})
}
const audio=new Audio(),toggle=$('#toggle'),notice=$('#notice')
let pos,task,queue=[],index,song,yt,wake,url,version=0,quiet=0,since=0
function clearTrack(){
 version++
 audio.onended=audio.onerror=audio.onplaying=audio.onpause=null
 audio.pause();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url)
 if(song?.source==='yt'&&ready&&yt.getPlayerState()!==0)yt.pauseVideo()
 activeVideo=false;audio.loop=false;loops=0;lastTime=0
 quiet=since=0;song=null
}
function finish(){
 clearTrack();discardPlayer();player.close();player.className="";$("#video").hidden=false;inertHome(false);wake?.release();wake=null;render()
}
player.oncancel=finish
async function keepAwake(){
 try{const lock=await navigator.wakeLock.request('screen');if(player.className==="running")wake=lock;else lock.release()}catch{}
}
document.addEventListener('visibilitychange',()=>{
 if(player.className!=="running")return
 if(!document.hidden)keepAwake()
 else yt?.pauseVideo?.()
})
function inertHome(value){
 for(const node of document.querySelectorAll('header,nav,main,#mode,#refresh'))node.inert=value
}
let loops=0,lastTime=0
function start(fromVideo=false){
 if(player.className==='running')return
 started=fromVideo
 pos=-1;player.className='running'
 if(!player.open)player.show()
 inertHome(true);keepAwake();advance()
}
function advance(){
 task=current().items[++pos]
 if(!task){finish();openSheet('Routine complete!','<p>You finished '+esc(current().name)+'.</p><button class="dark wide" onclick="sheet.close()">Done</button>');return}
 $('#task').textContent=task.icon+' '+task.name
 queue=tracks(task);index=-1;nextSong()
}
function elapsed(){
 if(song.source==='silent')return quiet+(since?(Date.now()-since)/1000:0)
 if(song.source==='yt')return activeVideo?yt?.getCurrentTime?.()||0:0
 if(song.substitute){
  if(audio.currentTime+0.5<lastTime)loops++
  lastTime=audio.currentTime
  return loops*(Number.isFinite(audio.duration)?audio.duration:0)+lastTime
 }
 return audio.currentTime||0
}
function clock(){
 if(!song)return
 const t=elapsed()
 if((song.substitute||song.source==='silent')&&t>=song.seconds)return nextSong()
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
 $('#step').textContent='TASK '+(pos+1)+' OF '+current().items.length+' · '+(s.source==='voice'?'VOICE':'TRACK '+(index+1-(task.voice?1:0))+' OF '+task.songs.length)
 $('#up').textContent=queue[index+1]?'Next · '+queue[index+1].title:current().items[pos+1]?'Next task · '+current().items[pos+1].name:'Last track'
 $('#skipTrack').hidden=index===queue.length-1
 $('#video').hidden=s.source!=='yt'
 state(false);clock()
 if(s.source==='silent'){
 toggle.onclick=()=>{if(since){quiet=elapsed();since=0}else since=Date.now();state(!!since)}
 toggle.onclick();return
 }
 if(s.source==='apple'){state(false,'This track is unavailable. Skip or replace it.');toggle.disabled=true;return}
 if(s.source==='yt'){playVideo(s,key);return}
 const failed=()=>{if(key===version)state(false,'Tap Play to continue or skip unavailable audio.')}
 const play=()=>audio.play().catch(failed)
 audio.onended=()=>{if(key===version)nextSong()}
 audio.onplaying=()=>{if(key!==version)return
 if(!s.substitute&&isFinite(audio.duration)&&audio.duration>0){
 s.seconds=audio.duration
 if(s.source==='voice')task.voiceSeconds=s.seconds
 }
 state(true)}
 audio.onpause=()=>{if(key===version)state(false)}
 audio.onerror=failed
 toggle.onclick=()=>audio.paused?play():audio.pause()
 audio.loop=!!s.substitute
 audio.src=s.file?(url=URL.createObjectURL(s.file)):s.source+'.mp3'
 play()
}
const localOnly=$('#localOnly')
localOnly.checked=localStorage.getItem('rrLocal')==='yes'
localOnly.onchange=()=>{
 localStorage.setItem('rrLocal',localOnly.checked?'yes':'no')
 render()
}
let ready=false,cued='',generation=0,started=false,activeVideo=false
function tracks(a){
 return sequence(a).map(s=>{
  if(!localOnly.checked||s.source!=='yt')return s
  const music=builtin(idx===1?'drift':'rise')
  return {...music,seconds:s.seconds||music.seconds,substitute:true}
 })
}
function discardPlayer(){
 generation++;ready=false;cued='';activeVideo=false
 const old=yt;yt=null;old?.destroy?.()
 $('#video').replaceChildren()
}
function prepare(){
 const items=current().items
 const first=items.flatMap(sequence).find(s=>s.source==='yt')
 $('#mode').hidden=!first
 const preview=first&&!localOnly.checked&&sequence(items[0])[0]===first
 if(player.className==='preview'){player.close();player.className=''}
 if(!first||localOnly.checked){discardPlayer();return}
 if(preview){
  player.className='preview'
  $('#step').textContent='Tap video to start · '+items[0].name
  player.show()
  $('#play').textContent='▶ Start routine'
 }
 if(yt&&cued===first.id)return
 discardPlayer()
 mountVideo(first.id)
}
function mountVideo(id){
 const token=++generation
 cued=id
 youtubeAPI().then(()=>{
  if(token!==generation)return
  $('#video').innerHTML='<div id=embed></div>'
  yt=new YT.Player('embed',{width:'100%',height:215,videoId:id,playerVars:{playsinline:1,origin:location.origin},events:{
   onReady:()=>{
    if(token!==generation)return
    ready=true
    if(song?.source==='yt')playVideo(song)
   },
   onStateChange:e=>{
    if(token!==generation)return
    if(player.className==='preview'&&[1,3].includes(e.data))start(true)
    if(song?.source!=='yt')return
    const actual=e.target.getVideoData?.()?.video_id
    if(actual&&actual!==song.id)return
    if(e.data===1){
     activeVideo=true
     learn(song,e.target);state(true)
    }
    if(e.data===0&&activeVideo){activeVideo=false;nextSong();return}
    if(e.data===2&&activeVideo)state(false)
   },
   onAutoplayBlocked:()=>{
    if(token===generation&&song?.source==='yt'&&!activeVideo)state(false,'Safari paused playback. Tap the video to continue.')
   },
   onError:()=>{
    if(token===generation&&song?.source==='yt')state(false,'YouTube could not play this video. Skip it or choose another song.')
   }
  }})
 }).catch(()=>{
  if(token!==generation)return
  cued=''
  if(song?.source==='yt'){state(false,'YouTube unavailable. Tap Play to retry.');toggle.onclick=()=>playVideo(song)}
  else if(player.className==='preview')$('#step').textContent='YouTube unavailable · Try ad-free mode'
 })
}
function playVideo(s){
 $('#video').hidden=false
 toggle.disabled=true
 if(!ready){
  if(!cued)mountVideo(s.id)
  return
 }
 toggle.onclick=()=>yt.getPlayerState()===1?yt.pauseVideo():yt.playVideo()
 state(false,'Starting '+s.title+'…')
 if(started){
  started=false
  if(yt.getPlayerState()===1){activeVideo=true;state(true)}
 }else if(cued!==s.id||yt.getPlayerState()===0){
  cued=s.id
  yt.loadVideoById(s.id)
 }else{
  yt.seekTo(0,true)
  yt.playVideo()
 }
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
