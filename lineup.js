// Coordonnées continues sur le terrain fixe. Ne jamais arrondir en zones avant la moyenne.
export function lineupData(m) {
 if(!m.firstHalfOnly || !m.clubReview || !(m.duration>2700 && m.duration<3000)) throw Error('Période inattendue')
 const end=Math.round(m.duration*1e6)
 const ranges=[[0,end],[0,900e6],[900e6,1800e6],[1800e6,end],
   ...Array.from({length:10},(_,i)=>[i*300e6,Math.min(end,(i+1)*300e6)])]
 const roster=['A','B'].map(team=>m.players.filter(p=>p.team===team).sort((a,b)=>a.number-b.number))
 const byId=new Map(m.players.map(p=>[p.id,{...p,obs:[]}]))
 if(byId.size!==m.players.length)throw Error('Dossard en double')
 for(const [t,team,id,x,y,duration] of m.positions){
   if(id==null) continue
   const player=byId.get(id)
   if(!player||player.team!==team||![t,x,y,duration].every(Number.isFinite)||x<0||y<0||x>100||y>100||t<0||t>=m.duration||duration<=0)
     throw Error('Position individuelle à vérifier')
   player.obs.push([Math.round(t*1e6),Math.min(end,Math.round((t+duration)*1e6)),x,y])
 }
 for(const {obs} of byId.values()){
   obs.sort(([a],[b])=>a-b)
   for(let i=1;i<obs.length;i++){
     if(obs[i-1][0]===obs[i][0]) throw Error('Deux positions simultanées pour le même joueur')
     obs[i-1][1]=Math.min(obs[i-1][1],obs[i][0])
   }
 }
 // Calcul exact aux frontières. La même microseconde ne compte jamais deux fois.
 return ranges.map(([a,b])=>roster.map(team=>team.map(p=>{
   let x=0,y=0,us=0,n=0
   for(const [lo,hi,u,v] of byId.get(p.id).obs){
     const dt=Math.min(hi,b)-Math.max(lo,a)
     if(dt<=0)continue
     x+=u*dt;y+=v*dt;us+=dt;n++
   }
   const role=p.position==='Titulaire'?1:p.position==='Remplaçant'?2:0
   return [p.number,role,n,us,us?Number((x/us).toFixed(6)):null,us?Number((y/us).toFixed(6)):null]
 })))
}

// Un repère en mètres sert seulement au dessin des lignes réglementaires.
const xiGrass=`<defs><pattern id="xi-mow" x="20" width="175" height="720" patternUnits="userSpaceOnUse"><rect width="87.5" height="720" fill="#fff" opacity=".042"/></pattern></defs>
 <rect width="1090" height="720" fill="url(#xi-mow)"/>
 <g stroke="currentColor" stroke-width="2.4" fill="none">
 <path d="M20 20H1070V700H20Z M545 20V700"/><circle cx="545" cy="360" r="91.5"/><circle cx="545" cy="360" r="3.1" fill="currentColor"/>
 ${['','translate(1090 0) scale(-1 1)'].map(t=>`<g transform="${t}"><path d="M20 158.4H185V561.6H20 M20 268.4H75V451.6H20 M20 323.4H5V396.6H20 M185 286.9A91.5 91.5 0 0 1 185 433.1 M30 20A10 10 0 0 1 20 30 M20 690A10 10 0 0 1 30 700"/><circle cx="130" cy="360" r="3.1" fill="currentColor"/></g>`).join('')}</g>`
const xiClock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
const xiTime=us=>{
 const s=Math.round(us/1e6)
 return s>=60?Math.floor(s/60)+' min '+String(s%60).padStart(2,'0')+' s':s?s+' s':'moins de 1 s'
}
const xiSpan=i=>i===0?'1re mi-temps':i===1?'0–15 min':i===2?'15–30 min':i===3?'30 min à la pause':
  (i-4)*5+' – '+(i===13?'48:21':(i-3)*5+' min')
const xiEscape=s=>String(s??'').replace(/[<>&"']/g,t=>'&#'+t.charCodeAt(0)+';')

// La carte du XI utilise les mêmes actions que les fiches. Les bornes sont
// relatives à chaque période, y compris les cinq dernières minutes et le temps ajouté.
const xiInterval=(period,idx)=>idx<4?period.periods[idx]:{from:300*(idx-4),to:Math.min(300*(idx-3),period.periods[0].to)}
function xiCoverage(period,idx,us){
 const {from,to}=xiInterval(period,idx)
 const pct=us/1e4/(to-from)
 return (pct>0&&pct<.01?'< 0,01':pct.toLocaleString('fr-FR',{maximumFractionDigits:2}))+' % de l’intervalle'
}
function xiPasses(period,team,idx,second) {
 const range=xiInterval(period,idx)
 const inside=t=>t>=range.from&&t<range.to
 // Dans le relevé initial et la relecture, les gestes possibles restent
 // hors bilan. L’estimation large les inclut aussi bien sur la carte que dans les totaux.
 const included=flag=>period.volume||flag!==2
 const arrows=period.passArrows[0][team].filter(a=>inside(a[8])&&included(a[9]))
 const starts=[],counts=new Map()
 let total=0
 for(const [i,row] of period.departures.entries()){
   const [time,c,n,ok,kind]=row
   if(c!==team||!inside(time)||!included(kind))continue
   total++
   counts.set(n,(counts.get(n)||0)+1)
   const xy=period.origins?.[i]??(second?[]:row.slice(5))
   if(xy.length===2)starts.push([n,time,...xy])
   // La première période sans projection stocke ses gestes additionnels dans le registre.
   if(!period.origins&&!second&&xy.length===4&&!arrows.some(a=>a[8]===time&&a[0]===n))
     arrows.push([n,ok,...xy,0,0,time,kind])
 }
 return {total,counts,starts,arrows:arrows.sort((a,b)=>a[8]-b[8])}
}
function xiLayer(arrows,starts,chosen,team,second,glyph){
 const offset=second?2700:0
 const flip=second?1-team:team
 // Les fiches ont un cadre 110 × 70. Son rectangle de jeu est ramené aux lignes du XI.
 const paths=arrows.map((row,i)=>glyph([...row.slice(0,8),row[8]+offset,row[9]||0],i,flip,chosen))
 if(chosen!==null)paths.push(...paths.splice(chosen,1))
 const points=chosen===null?starts.map(([n,t,x,y])=>`<circle class="xi-origin" cx="${20+x*10.5}" cy="${20+y*6.8}" r="8" fill="none" stroke="white" stroke-width="3"><title>${xiClock(offset+t)} · Départ seul</title></circle>`).join(''):''
 return `<g class="xi-paths" transform="translate(20 20) scale(10 ${6.8/.67}) translate(-2.5 -1.5)">${paths.join('')}</g>${points}`
}

// Seules les pastilles de dossard peuvent être décalées. Le point d'attache reste à sa vraie coordonnée.
function placeNumbers(pitch,rows,label,pick,profiles,layer,coverage) {
 const W=pitch.clientWidth,H=pitch.clientHeight
 if(!W||!H)return
 const vertical=H>W
 const radius=W<380?14:W<600?16:18
 const spots=rows.filter(r=>r[2]).map(([n,,count,us,x,y])=>{
   const u=(20+10.5*x)/1090,v=(20+6.8*y)/720
   return {n,count,x:(vertical?v:u)*W,y:(vertical?1-u:v)*H,us}
 })
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const badges=[]
 for(const pt of spots) {
   let best
   for(let d=0;d<=radius*8;d+=radius/2){
     if(d>0&&d<radius*1.5)continue
     for(let k=0;k<(d?36:1);k++){
       const angle=Math.PI*k/18
       const q={x:pt.x+d*Math.cos(angle),y:pt.y+d*Math.sin(angle)}
       if(Math.min(q.x,W-q.x,q.y,H-q.y)<radius+2||badges.some(j=>dist(j,q)<radius*2+4))continue
       if(spots.some(other=>other!==pt&&dist(other,q)<radius+5))continue
       // Le numéro sort du côté le moins encombré du regroupement.
       const cost=d+spots.reduce((sum,z)=>sum+(z===pt?0:Math.max(0,3*radius-dist(q,z))*.33),0)
       if(!best||cost<best.cost)best={...q,cost}
     }
     if(best&&best.cost<d+radius/2)break
   }
   badges.push({...(best??pt),pt})
 }
 const tracers=badges.filter(b=>dist(b,b.pt)>1).map(({x,y,pt})=>`<path d="M${pt.x} ${pt.y}L${x} ${y}" stroke="#fff" stroke-width="1.5"/><circle cx="${pt.x}" cy="${pt.y}" r="${pt.n===pick?5:3.8}" fill="${pt.n===pick?'#ffe57d':'#fff'}" stroke="#154937" stroke-width="1.5"/>`).join('')
 const ground=vertical?'0 0 720 1090':'0 0 1090 720'
 const transform=vertical?'translate(0 1090) rotate(-90)':''
 const details=n=>profiles?.find(q=>q[0]===n)
 const cloud=(details(pick)?.[5]||[]).map(([x,y,duration])=>`<circle cx="${20+10.5*x}" cy="${20+6.8*y}" r="${4+Math.min(7,Math.sqrt(duration)*2)}" fill="#ffdf72" fill-opacity=".72" stroke="#573e15" stroke-width="1"/>`).join('')
 const focused=pitch.contains(document.activeElement)?document.activeElement.dataset.xiNumber:null
 pitch.innerHTML=`<svg viewBox="${ground}" preserveAspectRatio="none" aria-hidden="true"><g transform="${transform}">${xiGrass}${layer||`<g class="xi-cloud">${cloud}</g>`}</g></svg>
 <svg aria-hidden="true">${tracers}</svg>
 ${badges.map(({x,y,pt})=>`<button type="button" class="xi-badge" data-readings="${pt.count}" data-limited="${details(pt.n)?.[1]===1}" data-inferred="${details(pt.n)?.[3][0]===0&&!details(pt.n)?.[3][5]}" data-xi-number="${pt.n}" aria-label="${label(pt.n)}, temps observé ${xiTime(pt.us)}, ${coverage(pt.us)}" title="${label(pt.n)} · ${coverage(pt.us)}" aria-pressed="${pick===pt.n}" style="left:${x}px;top:${y}px;--size:${radius*2}px">${pt.n}</button>`).join('')}
 ${spots.length||layer?'':'<p>Aucun joueur identifié dans cet intervalle</p>'}`
 if(focused)pitch.querySelector('[data-xi-number="'+focused+'"]')?.focus({preventScroll:true})
}
export function attachLineup(host,d,{side=0,index=0,number=0,link,route,second=false,glyph,showPasses=false,firstPath='#xi',secondPath='#xi/seconde'} ={}) {
 const period=second?d.afterBreak:d
 const available=!!(glyph&&period.passArrows&&period.departures)
 let passing=available&&showPasses,auto=!showPasses,chosen=null,hideBadges=false
 const span=i=>second?(i===0?'2e mi-temps':i===1?'45–60 min':i===2?'60–75 min':i===3?'75 min à la fin':(45+(i-4)*5)+' – '+(i===13?'94:08':45+(i-3)*5+' min')):xiSpan(i)
 let team=+side===1?1:0,idx=Number.isInteger(+index)&&period.lineup[+index]?+index:0,pick=+number,bench=false,regular=false
 const name=n=>xiEscape(d.firstNames[team]?.[n]||'')
 const label=n=>[name(n),'N° '+n].filter(Boolean).join(' · ')
 const url=n=>link?link(team,n,idx):'#joueur/'+team+'/'+n
 const observed=r=>r[3]<1000000?'< 1 s':xiClock(Math.round(r[3]/1e6))
 const badge=r=>`<b class="xi-small">${r[0]}</b>`
 const club=i=>i?'Sierentz':'Hégenheim'
 const title=r=>name(r[0])||'N° '+r[0]
 let watcher
 function draw(focus) {
   watcher?.disconnect()
   const rows=period.lineup[idx][team]
   const starters=rows.filter(r=>r[1]!==2),subs=rows.filter(r=>r[1]===2)
   const eligible=r=>passing||!regular||period.profiles?.[idx]?.[team].find(p=>p[0]===r[0])?.[1]>=2
   const visible=rows.filter(r=>r[2]>0&&eligible(r))
   const map=available?xiPasses(period,team,idx,second):null
   const selected=(passing?rows:visible).find(r=>r[0]===pick)
   if(!selected)pick=0
   const byNumber=a=>!pick||a[0]===pick
   const arrows=map?.arrows.filter(byNumber)||[]
   const starts=map?.starts.filter(byNumber)||[]
   const count=pick?map?.counts.get(pick)||0:map?.total||0
   const offset=second?2700:0
   const layer=passing?xiLayer(arrows,starts,chosen,team,second,glyph):''
   function row(r){
     const n=r[0]
     const attrs=passing||r[2]&&eligible(r)?`data-xi-number="${n}" aria-pressed="${n===pick}"`:'disabled'
     const cells=passing?`<span>${map.counts.get(n)||0}</span><span>${map.arrows.filter(a=>a[0]===n).length}</span>`:`<span>${r[2]||'—'}</span><span>${r[2]?observed(r):'—'}</span>`
     return `<li><button type="button" ${attrs}>${badge(r)}<strong>${title(r)}</strong>${cells}</button><a aria-label="Fiche · ${label(n)}" href="${url(n)}"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m8 5 5 5-5 5"/></svg></a></li>`
   }
   const fine=idx>=4
   const total=visible.reduce((sum,r)=>sum+r[2],0)
   const profiles=period.profiles?.[idx]?.[team]
   const summary=profiles?.find(q=>q[0]===pick)
   const extra=profiles?visible.reduce((sum,[n,,count])=>sum+count-profiles.find(p=>p[0]===n)[3][0]-(profiles.find(p=>p[0]===n)[3][5]||0),0):0
   const detail=summary?`${summary[1]===1?'Position ponctuelle':summary[1]+' séquences'} · ${summary[3][0]+(summary[3][5]||0)} relevés identifiés + ${selected[2]-summary[3][0]-(summary[3][5]||0)} estimés · ${xiTime(selected[3])}`:''
   const cta=selected?`${badge(selected)}<span><b>${title(selected)}</b><small>${detail||`${selected[2]} relevé${selected[2]>1?'s':''} · ${xiTime(selected[3])}`} · ${xiCoverage(period,idx,selected[3])}</small></span><a href="${url(pick)}">Fiche du joueur →</a>`:
     `<span><b>${visible.length} joueur${visible.length===1?'':'s'} placé${visible.length===1?'':'s'} · ${total.toLocaleString('fr-FR')} relevé${total===1?'':'s'}</b><small>${profiles?`${extra.toLocaleString('fr-FR')} positions estimées · Tirets pour une seule séquence.`:second?'Courtes observations · les cercles en tirets indiquent un seul appui.':'Choisissez un numéro pour voir le détail.'}</small></span>`
   const modes=available?`<div class="xi-tools"><div class="hd-switch" role="group" aria-label="Carte du XI"><button type="button" data-xi-view="positions" aria-pressed="${!passing}">Positions</button><button type="button" data-xi-view="passes" aria-pressed="${passing}"><svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true"><path d="M3 13 15 3M7 3h8v8" stroke="currentColor" stroke-width="1.7" fill="none"/><circle cx="3" cy="13" r="2" fill="currentColor"/></svg>Passes <b>${count}</b></button></div>
     ${passing?`<select data-xi-player aria-label="Filtrer les passes par joueur"><option value="0">Toute l’équipe</option>${rows.map(r=>`<option value="${r[0]}" ${pick===r[0]?'selected':''}>${label(r[0])} (${map.counts.get(r[0])||0})</option>`).join('')}</select>`:auto?'<small>Sélectionnez un dossard pour voir ses passes.</small>':'<small>Choisissez un joueur, puis « Passes » pour voir ses tracés.</small>'}</div>`:''
   const describe=a=>xiClock(offset+a[8])+' · '+(a[0]?label(a[0]):club(team))+' · '+['Manquée','Réussie','Issue inconnue'][a[1]]+(a[9]?' *':'')
   const legend=passing?`<div class="xi-pass-key"><span>Réussie</span><span>Manquée</span><span>Issue inconnue</span>${starts.length?'<span>Départ seul</span>':''}</div>
    ${arrows.length?`<select class="xi-trace" data-xi-trace aria-label="Isoler une passe par heure de départ"><option value="">Tous les tracés (${arrows.length})</option>${arrows.map((a,i)=>`<option value="${i}" ${chosen===i?'selected':''}>${describe(a)}</option>`).join('')}</select>`:''}`:''
   const recap=`${arrows.length} flèche${arrows.length===1?'':'s'} sur ${count} passe${count===1?'':'s'}${starts.length?' · '+starts.length+' départ'+(starts.length>1?'s':'')+' sans arrivée':''}${count>arrows.length+starts.length?' · '+(count-arrows.length-starts.length)+' sans position':''}`
   const passInfo=passing?`${selected?badge(selected):''}<span><b>${selected?title(selected):club(team)}</b><small>${count?recap:'Aucune passe attribuée sur cet intervalle.'}${selected?' · Suivi sur '+xiCoverage(period,idx,selected[3]):''}</small></span>${selected?`<a href="${url(pick)}">Fiche du joueur →</a>`:''}`:''
   const tabsuffix=passing?'/'+pick+'/passes':''
   host.innerHTML=`<div class="hd-filters xi-head"><div><h2>XI dynamique</h2><p>${passing?'Passes':'Positions moyennes'} · ${second?'Deuxième':'Première'} mi-temps</p></div>
     <div class="hd-periods hd-halves" role="group" aria-label="Mi-temps du XI"><a href="${firstPath}/${team}/0${tabsuffix}" ${second?'':'aria-current="page"'}>1re mi-temps</a><a href="${secondPath}/${team}/0${tabsuffix}" ${second?'aria-current="page"':''}>2e mi-temps</a></div>
     <div role="group" aria-label="Intervalle de jeu" class="hd-periods">${(second?['Mi-temps','45–60 min','60–75 min','75 min à la fin']:['Mi-temps','0–15 min','15–30 min','30 à mi-temps']).map((t,i)=>`<button type="button" data-xi-period="${i}" aria-pressed="${i===idx}">${t}</button>`).join('')}</div></div>
   <div class="hd-columns xi-body" data-after="${second}" data-xi-team="${team}">
    <section class="hd-box xi-map" data-passing="${passing}" aria-label="${passing?'Passes':'Positions moyennes'}">
    <div class="xi-top"><div role="group" aria-label="Équipe" class="xi-clubs">${[0,1].map(i=>`<button type="button" data-xi-side="${i}" aria-pressed="${team===i}"><img width="24" height="24" src="${i?'./fcsk.png':'./fch.png'}" alt="">${club(i)}</button>`).join('')}</div>
    <span class="xi-sense">Attaque <b aria-hidden="true">${team!==Number(second)?'←':'→'}</b><span class="hd-reader">${team?'de Sierentz':'d’Hégenheim'}</span></span></div>
    ${modes}
    <div class="xi-pitch" data-hide-numbers="${passing&&hideBadges}" role="group" aria-label="${club(team)} · ${span(idx)}"></div>
    ${legend}
    <div class="xi-focus" aria-live="polite">${passInfo||cta}</div>
    ${profiles?`<a class="pl-open" href="#placement/${team}/${pick}/${idx>0&&idx<4?idx+(second?5:2):second?2:1}">Placement pendant le match →</a>`:''}
    ${passing?'<label class="xi-isolated"><input type="checkbox" data-xi-hide '+(hideBadges?'checked':'')+'> Masquer les dossards</label>':''}
    ${!passing&&profiles&&(regular||profiles.some(p=>p[1]===1))?`<label class="xi-isolated"><input type="checkbox" data-regular ${regular?'checked':''}> Au moins deux séquences par joueur</label>`:''}
    <div class="xi-time"><div><strong>Par 5 minutes</strong><span aria-live="polite">${span(idx)}</span></div>
    <div class="xi-slots" role="group" aria-label="Choisir cinq minutes">${Array.from({length:10},(_,i)=>`<button data-xi-period="${4+i}" type="button" title="${span(i+4)}" aria-label="${span(i+4)}" aria-pressed="${fine&&idx===i+4}">${(second?45:0)+i*5}′</button>`).join('')}</div></div>
    </section>
    <section class="hd-box xi-list"><h3>${passing?'Passes par joueur':second?'Effectif et relevés':team?'Dossards identifiés':'Onze de départ'}</h3>
    <div class="xi-key"><span>Joueur</span>${passing?'<span>Passes</span><span>Flèches</span>':'<span>Relevés</span><span>Temps observé</span>'}</div>
    <ul>${starters.map(row).join('')}</ul>
    ${subs.length?`<button class="xi-toggle" type="button" data-xi-bench aria-expanded="${bench}"><span>Remplaçants (${subs.length})</span><b aria-hidden="true">${bench?'−':'+'}</b></button>${bench?`<ul>${subs.map(row).join('')}</ul><p class="hd-note">Sans position attribuée avant la pause. L’heure des changements reste incertaine.</p>`:''}`:
    passing?'<p class="hd-note">Les passes sans arrivée localisée n’ont pas de flèche.</p>':second?'<p class="hd-note">Un tiret indique qu’aucun appui n’a pu être rattaché à ce numéro pendant cet intervalle.</p>':'<p class="hd-note">Neuf dossards identifiés avant la pause. La composition de départ reste à confirmer.</p>'}
    </section></div>
    <p class="hd-note xi-method">${passing?'Sélectionnez une flèche ou une heure pour isoler une passe. Les dossards indiquent les positions moyennes. Un astérisque signale un geste ou un dossard estimé.':`${profiles?'Les cercles clairs indiquent une identité entièrement estimée. '+(fine||auto?'':'Sélectionnez un dossard pour voir ses positions en jaune. '):''}La couverture mesure la durée des positions enregistrées, estimations comprises. Elle ne donne pas le temps de jeu. Les moyennes peuvent réunir des joueurs présents à des moments différents. Quand les numéros sont décalés, les points indiquent les moyennes exactes. ${second?'Le point indique la moyenne des appuis identifiés. Avec un seul relevé, il montre uniquement l’emplacement de cette action. Ce relevé partiel ne donne ni les temps de jeu, ni une composition certaine.':'Seuls les joueurs identifiés avant la pause sont placés.'} Une courte observation peut donner une image trompeuse du placement habituel.`}</p>`
   const field=host.querySelector('.xi-pitch')
   const plot=()=>placeNumbers(field,visible,label,pick,profiles,layer,us=>xiCoverage(period,idx,us))
   plot()
   let w=field.clientWidth,h=field.clientHeight
   watcher=new ResizeObserver(()=>{
     if(!field.isConnected)return watcher.disconnect()
     if(w!==field.clientWidth||h!==field.clientHeight){w=field.clientWidth;h=field.clientHeight;plot()}
   })
   watcher.observe(field)
   if(focus)host.querySelector(focus)?.focus({preventScroll:true})
 }
 function sync(){route?.(team,idx,pick,passing)}
 host.onchange=e=>{
   if(e.target.matches('[data-xi-player]')){
     pick=+e.target.value;chosen=null
     draw('[data-xi-player]');sync()
   }else if(e.target.matches('[data-xi-trace]')){
     chosen=e.target.value===''?null:+e.target.value
     draw('[data-xi-trace]')
   }else if(e.target.matches('[data-xi-hide]')){
     hideBadges=e.target.checked
     host.querySelector('.xi-pitch').dataset.hideNumbers=String(hideBadges)
   }
 }
 host.onclick=e=>{
   const vector=e.target.closest('.xi-paths [data-vector]')
   if(vector){
     const n=+vector.dataset.vector
     chosen=chosen===n?null:n
     draw()
     return
   }
   if(e.target.matches('[data-regular]')){
     regular=e.target.checked
     draw('[data-regular]')
     sync()
     return
   }
   const b=e.target.closest('button')
   if(!b)return
   const a=b.dataset
   let f
   if(a.xiView!==undefined){
     passing=a.xiView==='passes';auto=false
     f='[data-xi-view="'+a.xiView+'"]'
   }
   else if(a.xiSide!==undefined){team=+a.xiSide;pick=0;bench=false;f='[data-xi-side="'+team+'"]'}
   else if(a.xiPeriod!==undefined){idx=+a.xiPeriod;f='[data-xi-period="'+idx+'"]'}
   else if(a.xiNumber!==undefined){
     pick=pick===+a.xiNumber?0:+a.xiNumber
     if(auto&&available)passing=!!pick&&!!xiPasses(period,team,idx,second).counts.get(pick)
     f=(b.closest('.xi-list')?'.xi-list ':'.xi-pitch ')+'[data-xi-number="'+a.xiNumber+'"]'
   }
   else if(a.xiBench!==undefined){bench=!bench;f='[data-xi-bench]'}
   else return
   chosen=null
   draw(f)
   sync()
 }
 draw()
}

// Comparer les périodes en conservant le repère du terrain.
export function attachPlacement(host,d,{side,number,range}={}){
 const halves=[d,d.afterBreak]
 let team=+side===1?1:0,player=Number(number),view=/^[0-8]$/.test(range)?+range:0
 const periods=['Match','1re mi-temps','2e mi-temps','0–15′','15–30′','30′–pause','45–60′','60–75′','75′–fin']
 const name=n=>xiEscape(d.firstNames[team]?.[n]||'N° '+n)
 const club=c=>c?'Sierentz':'Hégenheim'
 function minuteStrip(h,slot,profile){
   if(!profile?.[6]?.length)return ''
   const part=halves[h].periods[slot]
   const start=Math.floor(part.from/60),end=Math.ceil(part.to/60)
   const offset=45*h,seen=new Set(profile[6])
   const list=Array.from({length:end-start},(_,i)=>i+start)
   const minute=t=>String(offset+t).padStart(2,'0')+':00'
   const last=xiClock(Math.round(part.to)+offset*60)
   const caption=[...seen].map(minute).join(', ')
   const bars=list.map(t=>`<i class="${seen.has(t)?'pl-seen':''}" title="${minute(t)} · ${seen.has(t)?'Position relevée':'Sans relevé'}"></i>`).join('')
   return `<div class="pl-timeline"><div><strong>Minutes avec repère</strong><span>${seen.size} sur ${list.length}</span></div><div class="pl-minutes" role="img" aria-label="Début des minutes avec repère · ${caption}">${bars}</div><div><span>${minute(start)}</span><span>${last}</span></div></div>`
 }
 function draw(focus){
  const numbers=[...new Set(halves.flatMap(h=>h.lineup[0][team].map(r=>r[0])))].sort((a,b)=>a-b)
  const row=(h,n,i=0)=>halves[h].lineup[i][team].find(r=>r[0]===n)
  const readings=(h,n,i=0)=>row(h,n,i)?.[2]||0
  if(!numbers.includes(player))player=numbers.reduce((best,n)=>readings(0,n)+readings(1,n)>readings(0,best)+readings(1,best)?n:best)
  const selected=view===0?[0,1]:[view<3?view-1:+(view>=6)]
  const slot=view<3?0:1+(view-3)%3
  let count=0,estimates=0,us=0
  const boards=selected.map(h=>{
    const r=row(h,player,slot)
    const profile=halves[h].profiles[slot][team].find(p=>p[0]===player)
    const n=r?.[2]||0, duration=r?.[3]||0
    count+=n;us+=duration
    if(n)estimates+=n-profile[3][0]-(profile[3][5]||0)
    // Repère fixe de la caméra, identique au XI. Seuls les rôles des deux buts changent.
    const right=team===h
    const labels=right?['Défense','Milieu','Attaque']:['Attaque','Milieu','Défense']
    const thirds=[0,0,0]
    const dots=(n?profile[5]:[]).map(([x,y,s])=>{
      thirds[Math.min(2,Math.floor(x*.03))]+=s
      return `<circle class="pl-dot pl-h${h}" cx="${20+x*10.5}" cy="${20+y*6.8}" r="${7+Math.min(7,Math.sqrt(s)*2.5)}"><title>${periods[h+1]} · ${xiTime(s*1e6)}</title></circle>`
    }).join('')
    const mean=n?`<g class="pl-mean" transform="translate(${20+r[4]*10.5} ${20+r[5]*6.8})"><circle r="21" fill="#132632" stroke="#fff" stroke-width="4"/><circle r="6" fill="#fff"/></g>`:''
    const total=thirds.reduce((a,b)=>a+b,0)
    const shares=total?thirds.map(v=>v*100/total):[]
    const pct=shares.map(Math.floor)
    const order=[0,1,2].sort((a,b)=>(shares[b]-pct[b])-(shares[a]-pct[a]))
    if(total)for(let k=0,left=100-pct.reduce((a,b)=>a+b,0);k<left;k++)pct[order[k]]++
    const direction=right?'vers la droite':'vers la gauche'
    return `<section class="pl-board pl-h${h}" data-pl-half="${h}">
      <div class="pl-caption"><strong>${periods[h+1]}</strong><span aria-label="Attaque ${direction}">${right?'Attaque →':'← Attaque'}</span></div>
      <div class="xi-pitch pl-pitch" role="img" aria-label="${name(player)}, ${periods[h+1]}, ${n} relevés. ${club(team)} attaque ${direction}.">
       <svg viewBox="0 0 1090 720" aria-hidden="true">${xiGrass.replaceAll('xi-mow','pl-mow-'+h)}<g stroke="white" opacity=".34" stroke-width="2" stroke-dasharray="7 8"><path d="M370 20V700M720 20V700"/></g>${dots}${mean}</svg>
       ${n?'':'<p>Aucune position relevée sur cet intervalle.</p>'}
      </div>
      ${total?`<div class="pl-zones">${labels.map((label,i)=>`<div>${label}<b>${pct[i]} %</b><i style="width:${shares[i]}%"></i></div>`).join('')}</div>`:''}
      <div class="pl-detail">${n} position${n===1?'':'s'}${n?' · '+profile[1]+' séquence'+(profile[1]===1?'':'s'):''}</div>
      <div class="pl-coverage">Suivi sur ${xiCoverage(halves[h],slot,duration)}</div>
      ${minuteStrip(h,slot,profile)}
    </section>`
  }).join('')
  const controls=(items,cls)=>`<div class="${cls}" role="group" aria-label="${items[0]?'Tranche de jeu':'Période'}">${items.map(i=>`<button type="button" data-pl-time="${i}" aria-pressed="${view===i}">${periods[i]}</button>`).join('')}</div>`
  const roster=n=>`<button type="button" data-pl-number="${n}" aria-pressed="${n===player}"><b class="xi-small">${n}</b><strong>${name(n)}</strong>${[0,1].map(h=>`<span>${readings(h,n)||'—'}</span>`).join('')}</button>`
  host.innerHTML=`<div class="hd-filters xi-head"><div><h2>Placement pendant le match</h2><p>Positions individuelles · ${periods[view]}</p></div>${controls([0,1,2],'hd-periods pl-halves')}</div>
  <div class="hd-columns xi-body pl-layout" data-xi-team="${team}">
   <section class="hd-box xi-map pl-map">
    <div class="xi-top"><div class="xi-clubs" role="group" aria-label="Équipe">${[0,1].map(c=>`<button type="button" data-pl-club="${c}" aria-pressed="${team===c}"><img width="24" height="24" alt="" src="${c?'./fcsk.png':'./fch.png'}">${club(c)}</button>`).join('')}</div></div>
    <div class="pl-title"><select aria-label="Joueur" data-pl-select>${numbers.map(n=>`<option value="${n}" ${n===player?'selected':''}>${team?name(n):name(n)+' · N° '+n}</option>`).join('')}</select>
    <span aria-live="polite">${count.toLocaleString('fr-FR')} relevé${count===1?'':'s'}${count?' · '+xiTime(us)+' de suivi cumulé':''}</span></div>
    <div class="pl-boards">${boards}</div>
    <div class="pl-key"><span>Position moyenne par période</span></div>
    ${controls([3,4,5,6,7,8],'pl-slots')}
    <p class="hd-note">La couverture compare la durée des positions enregistrées, estimations comprises, à celle de la tranche choisie. Un joueur hors champ ou remplacé peut avoir peu de relevés. Son temps de jeu reste inconnu.</p>
    <p class="hd-note">${count?estimates+' relevés avec dossard estimé. ':''}Les points incluent les joueurs remplacés. Chaque barre colorée indique une minute avec au moins une position. Le gris indique une absence de données, même si le joueur était sur le terrain.</p>
   </section>
   <section class="hd-box pl-list"><h3>Relevés par joueur</h3><div class="pl-keyrow"><span>Joueur</span><span>1re MT</span><span>2e MT</span></div>${numbers.map(roster).join('')}</section>
  </div>`
  if(focus)host.querySelector(focus)?.focus({preventScroll:true})
 }
 function update(focus){
   draw(focus)
   history.replaceState(null,'','#placement/'+team+'/'+player+'/'+view)
 }
 host.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.hasAttribute('data-pl-club')){team=+b.dataset.plClub;player=0;update('[data-pl-club="'+team+'"]')}
   else if(b.hasAttribute('data-pl-time')){view=+b.dataset.plTime;update('[data-pl-time="'+view+'"]')}
   else if(b.hasAttribute('data-pl-number')){
     player=+b.dataset.plNumber;update('[data-pl-number="'+player+'"]')
     const pitch=host.querySelector('.pl-map')
     if(pitch.getBoundingClientRect().bottom<0)pitch.scrollIntoView({block:'start'})
   }
 }
 host.onchange=e=>{if(e.target.matches('[data-pl-select]')){player=+e.target.value;update('[data-pl-select]')}}
 draw()
}
