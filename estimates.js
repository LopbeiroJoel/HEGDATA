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
       if(i===0&&(r.count||0)!==sources[0])return source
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
 return `<div class="hd-basis"><div role="group" aria-label="Source des calculs" class="hd-periods"><button type="button" data-basis="1" aria-pressed="${on}">Avec estimations</button><button type="button" data-basis="0" aria-pressed="${!on}">Relevé initial</button></div><span>${on?'Dossards probables inclus dans les cartes. Les taux de réussite restent inchangés.':'Cartes et statistiques avant le recalage des dossards.'}</span></div>`
}
export function bindComparison(root,redraw){
 const box=root.querySelector('.hd-basis')
 if(!box)return
 box.onclick=e=>{
   const button=e.target.closest('button[data-basis]')
   if(!button||button.getAttribute('aria-pressed')==='true')return
   const url=new URL(location.href)
   if(button.dataset.basis==='0')url.searchParams.set('mode','releve')
   else url.searchParams.delete('mode')
   history.replaceState(null,'',url)
   redraw()
   root.querySelector('.hd-basis [aria-pressed="true"]')?.focus({preventScroll:true})
 }
}
