// Les tableaux publiés restent intacts. Chaque vue repart du même relevé.
export function estimatedView(source,adjustments=source.recalage) {
 if(!adjustments||adjustments.length!==2)return source
 const out={...source}
 for(const [half,cal] of adjustments.entries()){
   const raw=half?source.afterBreak:source
   const part=half?(out.afterBreak={...raw}):out
   if(!raw?.departures||!raw.individual||!raw.matchStats)return source
   const events=raw.departures.map((row,i)=>({row:row.slice(),xy:raw.origins?.[i]}))
   // Une correction manuelle locale invalide les indices, jamais la correction.
   if(!cal.keys||cal.keys.length!==events.length||events.some(({row},i)=>cal.keys[i]!==row[0]*10000+row[1]*1000+row[2]*10+row[3]*3+row[4]))return source
   for(const [j,n,...path] of cal.authors){
     const {row}=events[j]
     if(row[2]||row[4])return source
     row[2]=n
     row[4]=1
     if(!half&&path.length===4)row.splice(5,4,...path)
   }
   for(const [i,n] of cal.clues)events[i].hint=n
   for(const [t,c,...xy] of cal.extras)events.push({row:[t,c,0,2,2,0,0,null],xy})
   if(half){
     events.sort((a,b)=>a.row[0]-b.row[0])
     part.origins=events.map(e=>e.xy)
     part.passArrows=raw.periods.map(({from,to})=>[0,1].map(side=>events
       .filter(({row:[t,c],xy})=>side===c&&from<=t&&t<to&&xy.length===4)
       .map(({row:[t,,n,ok,kind,receiver],xy})=>[n,ok,...xy,receiver,0,t,kind])))
   }
   part.departures=events.map(e=>e.row)
   part.hints=events.map(e=>e.hint||0)
   part.profiles=cal.profiles
   part.lineup=cal.lineup
   part.assisted=true
   part.inferredPairs=[]
   part.individual=structuredClone(raw.individual)
   part.matchStats=structuredClone(raw.matchStats)
   for(const [i,{from,to}] of raw.periods.entries())for(const c of [0,1]){
     const side=part.matchStats.periods[i][c]
     const rows=part.departures.filter(([t,club])=>club===c&&from<=t&&t<to)
     const pairs=new Map()
     for(const row of rows){
       if(row[4]!==1||row[3]!==1)continue
       const dest=half?row[5]:part.receivers?.[part.departures.indexOf(row)]
       if(!dest||dest===row[2])continue
       const k=row[2]*100+dest
       pairs.set(k,(pairs.get(k)||0)+1)
     }
     ;(part.inferredPairs[i]??=[])[c]=[...pairs].map(([k,n])=>[Math.floor(k/100),k%100,n])
     const count=kind=>rows.filter(r=>r[4]===kind).length
     side.probable=count(1)
     side.open=side.passes-side.namedPasses-side.probable
     side.candidates=count(2)
     side.withNumber=side.namedPasses+side.probable
     for(const r of part.individual[i][c]){
       const [num,series,sampleMinutes,sources,halves,spots]=cal.profiles[i][c].find(p=>p[0]===r.number)
       const [,,total,us]=cal.lineup[i][c].find(p=>p[0]===num)
       if(i===0&&(r.count||0)!==sources[0]+(cal.removedOriginal?.['AB'[c]+num]||0))return source
       const actions=rows.filter(q=>q[2]===num)
       const probable=actions.filter(q=>q[4]===1).length
       const possible=actions.filter(q=>q[4]===2).length
       Object.assign(r,{sources,series,sampleMinutes,halves,spots,seconds:us/1e6,count:total||null,
         probable,possible,withNumber:(r.passes||0)+probable||null,extra:possible+probable})
     }
   }
 }
 return out
}
export function useEstimates(){
 return new URLSearchParams(location.search).get('mode')!=='releve'
}
export function comparisonSwitch(on){
 const current=!on?0:new URLSearchParams(location.search).get('mode')==='relecture'?1:2
 const labels=['Initial','Relecture','Estimation large']
 return `<div class="hd-basis"><div role="group" aria-label="Source des calculs" class="hd-periods">${[2,1,0].map(i=>`<button type="button" data-basis="${i}" aria-pressed="${current===i}">${labels[i]}</button>`).join('')}</div><span>${['Passes du relevé initial, avant réattribution.','Dossards probables sur les passes relues. Gestes supplémentaires hors total.','Les totaux incluent les gestes possibles et les passeurs estimés par leur placement.'][current]}</span></div>`
}
function renewHandler(root){
 root._basisController?.abort()
 root._basisController=new AbortController()
 return root._basisController.signal
}
export function bindComparison(root,redraw){
 root.addEventListener('change',e=>{
   const select=e.target.closest('select[data-author-key]')
   if(!select)return
   const key=select.dataset.authorKey
   const n=Number(select.value)
   edits.set(key,n)
   try{localStorage.setItem('hegdata.choix.'+key,String(n))}catch{}
   const open=[...root.querySelectorAll('details')].map(e=>e.open)
   const top=window.scrollY
   redraw()
   root.querySelectorAll('details').forEach((el,i)=>{el.open=!!open[i]})
   root.querySelector('[data-author-key="'+key+'"]')?.focus({preventScroll:true})
   window.scrollTo(0,top)
 },{signal:renewHandler(root)})
 const box=root.querySelector('.hd-basis')
 if(!box)return
 box.onclick=e=>{
   const button=e.target.closest('button[data-basis]')
   if(!button||button.getAttribute('aria-pressed')==='true')return
   const url=new URL(location.href)
   if(button.dataset.basis==='0')url.searchParams.set('mode','releve')
   else if(button.dataset.basis==='1')url.searchParams.set('mode','relecture')
   else url.searchParams.delete('mode')
   history.replaceState(null,'',url)
   redraw()
   root.querySelector('.hd-basis [aria-pressed="true"]')?.focus({preventScroll:true})
 }
}


// Les lignes de la vue large sont horodatées. Une affectation ne crée jamais de départ.
const edits=new Map()
// L'ancien identifiant se terminait par le rang de la passe dans le registre.
// Une reprise ajoutée avant celle-ci ne doit pas faire disparaître une correction.
function savedChoices(){
 const saved=new Map()
 try{
   for(const name of Object.keys(localStorage)){
     if(!name.startsWith('hegdata.choix.'))continue
     const key=name.slice('hegdata.choix.'.length)
     const prefix=key.replace(/^(\d+-\d+-\d+--?\d+-\d+)-\d+$/,'$1')
     if(prefix===key||!saved.has(prefix))saved.set(prefix,Number(localStorage.getItem(name))||0)
   }
 }catch{}
 return saved
}
function shapeStats(events,flip){
 const fields='mapped mappedCompleted mappedFailed mappedUncertain forward sideways backward forwardCompleted sidewaysCompleted backwardCompleted short medium long shortCompleted mediumCompleted completedLong ownHalf oppositionHalf ownHalfCompleted oppositionHalfCompleted finalThird finalThirdCompleted finalThirdEntries boxEntries left centre right starts drawn'.split(' ')
 const s=Object.fromEntries(fields.map(k=>[k,0]))
 const box=(x,y)=>x>=100-16.5/1.05&&Math.abs(y-50)<=20.16/.68
 for(const {xy,row} of events){
   if(!xy.length)continue
   const [x,y,u,v]=xy.map(n=>flip?100-n:n)
   s.starts++
   s[y<100/3?'left':y<200/3?'centre':'right']++
   if(xy.length!==4)continue
   s.drawn++
   if(row[3]===2)continue
   s.mapped++
   const dx=(u-x)*1.05,dy=(v-y)*.68,len=Math.hypot(dx,dy)
   const way=Math.abs(dx)<.38*Math.abs(dy)?'sideways':dx>0?'forward':'backward'
   const length=len<10?'short':len<30?'medium':'long'
   const half=x<50?'ownHalf':'oppositionHalf'
   s[way]++;s[length]++;s[half]++
   if(x>=200/3)s.finalThird++
   if(row[3]===1){
     s.mappedCompleted++;s[way+'Completed']++;s[half+'Completed']++
     s[length==='long'?'completedLong':length+'Completed']++
     if(x>=200/3)s.finalThirdCompleted++
     else if(u>=200/3)s.finalThirdEntries++
     if(!box(x,y)&&box(u,v))s.boxEntries++
   }else s.mappedFailed++
 }
 return s
}
function countIssues(list){
 const passes=list.length,completed=list.filter(e=>e.row[3]===1).length,failed=list.filter(e=>e.row[3]===0).length
 const known=completed+failed
 return {passes,completed,failed,known,unknown:passes-known,accuracy:known?completed*100/known:null}
}
function volumeRows(raw,records,h,review,previous={}){
 const saved=savedChoices()
 const jerseys=raw.individual[0].map(t=>t.map(r=>r.number))
 return records.map(([t,c,guess,ok,kind,receiver,i,basis,toBasis,relayed,runner,...xy],index)=>{
   const [intended,method,changed,frame,verdict=0,support=0,senderProof=0,targetProof=0,originalFrame=frame,senderLink=0,targetLink=0]=review?.[index]||[receiver,0,0,null]
   const key=[h,t,c,i,guess].join('-')
   const allowed=jerseys[c].filter(n=>n!==receiver&&n!==intended&&(c||n!==9||h||t<1920)&&(c||n!==12||h||t>=1920)&&(c||h||n<=12))
   const choice=basis&&basis<5?(edits.get(key)??saved.get(key)??0):0
   const manual=!!choice&&allowed.includes(choice)
   const n=manual?choice:guess
   const flag=kind?2:basis?1:0
   const original=i<0?null:raw.departures[i]
   const row=[t,c,n,ok,flag,receiver,h?original?.[6]||0:0,h?original?.[7]??null:null]
   return {row,xy,key,kind,basis,guess,toBasis,relayed,runner,manual,allowed,intended,method,changed,frame,verdict,support,senderProof,targetProof,originalFrame,senderLink,targetLink,previous:previous[frame],flip:c!==h,second:!!h}
 })
}
export function volumeView(source,adjustments=source.recalage){
 const result=estimatedView(source,adjustments)
 if(!result.assisted||!adjustments.every(a=>a.full?.length))return result
 for(const [h,part] of [result,result.afterBreak].entries()){
   const raw=h?source.afterBreak:source
   const list=volumeRows(raw,adjustments[h].full,h,adjustments[h].review,adjustments[h].previous)
   list.forEach((entry,i)=>{entry.contact=adjustments[h].contacts?.[i]??entry.frame;entry.endFrame=adjustments[h].receptions?.[i]??null})
   // Conserver les appuis du registre enrichi, y compris les dossards absents des anciennes fiches.
   const introduced=new Set()
   for(const e of list){
     if(e.row[1]!==1)continue
     if(e.basis===7||e.toBasis===7)introduced.add(1)
     if(e.row[2]===13&&[1,2].includes(e.senderProof)||e.row[5]===13&&[1,2].includes(e.targetProof))introduced.add(13)
   }
   for(const number of introduced){
     if(part.individual[0][1].some(p=>p.number===number))continue
     const insert=(squad,r)=>number===1?[r,...squad]:[...squad,r]
     const addProfile=(groups,entry)=>groups.map(([a,b])=>[a,insert(b,structuredClone(entry))])
     if(!part.lineup[0][1].some(r=>r[0]===number)){
       part.lineup=addProfile(part.lineup,[number,0,0,0,null,null])
       part.profiles=addProfile(part.profiles,[number,0,0,[0,0,0,0,0,0],[0,0],[],[]])
     }
     for(const [i,pair] of part.individual.entries()){
       const [,series,sampleMinutes,sources,halves,spots]=part.profiles[i][1].find(p=>p[0]===number)
       const [,,count,us]=part.lineup[i][1].find(p=>p[0]===number)
       pair[1]=insert(pair[1],{
         number,keeper:number===1,shots:null,onTarget:null,goals:null,beforeShot:null,helpers:null,
         spots,halves,count,sampleMinutes,seconds:us/1e6,extra:0,sources,series
       })
     }
   }
   part.excluded=adjustments[h].excluded||[0,0]
   part.volume=true
   part.info=list
   part.hints=[]
   part.departures=list.map(e=>e.row)
   part.origins=list.map(e=>e.xy)
   part.receivers=list.map(e=>e.row[5])
   part.periods=structuredClone(raw.periods)
   part.connections=[]
   part.passArrows=[]
   for(const [i,p] of part.periods.entries()){
     const events=list.filter(({row:[t]})=>p.from<=t&&t<p.to)
     part.connections.push([[],[]]);part.inferredPairs[i]=[[],[]]
     part.passArrows.push([[],[]])
     for(const c of [0,1]){
       const own=events.filter(e=>e.row[1]===c)
       const s=part.matchStats.periods[i][c]
       const pairs=new Map()
       const namedPasses=own.filter(e=>!e.basis||!e.manual&&e.senderProof===1).length
       const open=own.filter(e=>!e.row[2]).length
       const receivers=own.filter(e=>e.row[5])
       for(const entry of own){
         const {row:[t,,n,ok,flag,dest],xy,basis,relayed}=entry
         if(xy.length===4)part.passArrows[i][c].push([n,ok,...xy,dest,relayed,t,flag])
         if(!dest||!n||ok!==1)continue
         const key=n*100+dest
         pairs.set(key,1+(pairs.get(key)||0))
       }
       part.connections[i][c]=[...pairs].map(([key,n])=>[Math.floor(key/100),key%100,n])
       const stats={...countIssues(own),...shapeStats(own,c!==h),passShare:events.length?100*own.length/events.length:null,
         namedPasses,open,probable:own.length-namedPasses-open,withNumber:own.length-open,passers:new Set(own.map(e=>e.row[2]).filter(Boolean)).size,
         namedReceivers:receivers.length,linked:receivers.filter(e=>e.row[2]).length,pairs:pairs.size,
         candidates:own.filter(e=>e.kind).length,checked:own.filter(e=>!e.kind).length,
         automatic:own.filter(e=>e.kind===2).length,located:own.filter(e=>e.xy.length).length,
         spatial:own.filter(e=>[2,3,4].includes(e.basis)).length,manual:own.filter(e=>e.manual).length}
       Object.assign(s,stats)
       Object.assign(p.sides[c],stats)
       for(const r of part.individual[i][c]){
         const attempts=own.filter(e=>e.row[2]===r.number)
         const received=receivers.filter(e=>e.row[5]===r.number)
         const counts=countIssues(attempts)
         const direct=attempts.filter(e=>!e.basis||!e.manual&&e.senderProof===1).length
         Object.assign(r,counts,{volume:true,direct,extra:0,probable:0,possible:attempts.filter(e=>e.kind).length,
           withNumber:attempts.length||null,assigned:attempts.length-direct,received:received.length||null,
           probableReceived:received.filter(e=>e.toBasis).length,distribution:shapeStats(attempts,c!==h),attempts})
         if(!attempts.length)for(const k of ['passes','known','unknown','completed','failed'])r[k]=null
       }
     }
   }
 }
 return result
}
export function projectedView(source,adjustments=source.recalage){
 return new URLSearchParams(location.search).get('mode')==='relecture'?estimatedView(source,adjustments):volumeView(source,adjustments)
}
