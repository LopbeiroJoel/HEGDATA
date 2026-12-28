// Présentation commune au site public et à la bibliothèque privée.
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fr = n => n == null ? '—' : n.toLocaleString('fr-FR',{maximumFractionDigits:1})
const clubColor = i => i ? 'sie' : 'heg'
// Le club visiteur reste identifié par ses numéros, même dans le sélecteur commun.
const givenName=(data,side,n)=>side===0?esc(data.firstNames?.[0]?.[n]):''
const playerLabel=(data,side,n)=>[givenName(data,side,n),'N° '+n].filter(Boolean).join(' · ')
const minutes = sec => Math.floor(Math.round(sec)/60)+' min '+String(Math.round(sec)%60).padStart(2,'0')+' s'
export function logo(href) {
 return `<a class="hd-logo" aria-label="HEGDATA, accueil" href="${href}"><img width="35" height="32" src="./hd.svg" alt="">HEGDATA</a>`
}
const clubName=name=>name==='Sierentz'?'FC Sierentz Kappelen':name
function crest(i){
 return `<img class="hd-crest ${clubColor(i)}" src="${i?'./fcsk.png':'./fch.png'}" width="96" height="96" alt="">`
}
const trophy='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v5c0 4-2.6 7-6 7s-6-3-6-7zM6 5H2v1c0 4 2 6 6 6m10-7h4v1c0 4-2 6-6 6m-4 3v3m-4 3h8m-7 0 1-3h4l1 3"/></svg>'
function gameClock(sec){
 const n=Math.floor(sec)
 return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
// Une barre par minute, groupée par cinq. Les minutes vides restent vides.
function momentum(d,mode,scope=1){
 const shots=mode==='shots'
 const events=shots?d.shotLog:scope===2&&!d.volume?d.departures.filter(q=>q[4]!==2):d.departures
 const bins=d.matchStats.bins.map(b=>{
   const minutes=Array.from({length:Math.ceil((b.to-b.from)/60)},()=>[0,0])
   for(const [second,side] of events){
     if(second>=b.from&&second<b.to)minutes[Math.floor((second-b.from)/60)][side]++
   }
   return minutes
 })
 const ceiling=Math.max(1,...bins.flat(2))
 const bars=bins.map((group,i)=>`<div class="mom-group${!scope&&i===10?' ft-split':''}" style="flex:${group.length}">${group.map(([a,b])=>
   `<div class="mom-minute"><i class="heg" style="--level:${100*a/ceiling}%"></i><i class="sie" style="--level:${100*b/ceiling}%"></i></div>`).join('')}</div>`).join('')
 const team=i=>`<div class="${clubColor(i)}">${crest(i)}<span>${i?'Sierentz':'Hégenheim'}</span></div>`
 const period=['Match','Avant la pause','Après la pause'][scope]+(!shots&&scope!==1?' · relevé partiel':'')
 return `<section class="mom" aria-label="Momentum · ${period}">
 <div class="mom-title"><h2>Momentum <small>${period}</small></h2><div role="group" aria-label="Indicateur du momentum">
 <button type="button" data-momentum="passes" aria-pressed="${!shots}">Passes</button><button type="button" data-momentum="shots" aria-pressed="${shots}">Tirs</button></div></div>
 <div class="mom-scope"><div class="mom-teams">${team(0)}${team(1)}</div>
 <div class="mom-chart${shots?' mom-shots':''}" role="img" aria-label="${shots?'Tirs relevés':d.volume||scope===1?'Départs de passe, gestes probables inclus':'Départs de passe vérifiés, relevé partiel'}. Hégenheim en haut, Sierentz en bas. ${period}.">${bars}</div></div></section>`
}

export function fixtureHero(data,href=''){
 const date=new Date(data.date+'T12:00:00')
 const dateText=Number.isFinite(date.getTime())?date.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'Date à confirmer'
 const team=i=>`<div class="hd-team">${crest(i)}<strong>${esc(clubName(data.teams[i].name))}</strong></div>`
 const score=data.score
 return `<section class="hd-hero" aria-label="Fiche du match">
 <div class="hd-competition"><span>${trophy}${esc(data.competition?.split(' · ')[0]||'Compétition à confirmer')}</span><span>${dateText}</span></div>
 <div class="hd-face">${team(0)}<div class="hd-center">${score?`<small>Terminé</small><strong class="hd-final">${score.final.join(' – ')}</strong><span>Mi-temps ${score.halfTime.join('–')}</span><span class="hd-goal"><svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M10 6l4 3-1.6 4.5H7.6L6 9Z" fill="currentColor"/><path d="M10 6V1M6 9L1 7m13 2 5-2m-6 6 3 4m-9-4-3 4"/></svg>${givenName(data,0,score.scorer)||'Alexis'} ${score.goalMinute||''}</span>`:`<strong>1re mi-temps</strong><span>${minutes(data.duration)}</span>`}</div>${team(1)}</div>
 ${href?`<a class="fixture hd-access" href="${esc(href)}">Ouvrir la fiche du match</a>`:''}</section>`
}
function sideLabels(d){
 return `<div class="hd-labels">${d.teams.map((t,i)=>`<span>${crest(i)}${esc(clubName(t.name))}</span>`).join('')}</div>`
}
const metrics=[['passes','Passes comptées'],['completed','Passes réussies'],['failed','Passes manquées'],['unknown','Passes sans issue connue'],['shots','Tirs relevés'],['onTarget','Tirs cadrés']]
function comparison(d,idx,full){
 const rows=metrics.filter(([k])=>full||k!=='unknown'||d.periods[idx].sides.some(s=>s.unknown>0)).map(([key,title])=>{
   const [a,b]=d.periods[idx].sides.map(s=>s[key])
   const measurable=a!=null&&b!=null&&a+b>0
   const bars=measurable?`<div class="hd-track" aria-hidden="true">${[a,b].map((n,i)=>`<i class="${clubColor(i)}" style="--share:${100*n/Math.max(a,b)}%"></i>`).join('')}</div>`:''
   return `<div class="hd-stat"><div><b>${fr(a)}</b><span>${d.volume&&key==='passes'?'Passes estimées':title}</span><b>${fr(b)}</b></div>${bars}</div>`
 }).join('')
 return `<section class="hd-box hd-compare"><h2>Première mi-temps${idx?` <small>${esc(d.periods[idx].label)}</small>`:''}</h2>${sideLabels(d)}${rows}
 ${d.afterBreak&&!d.privateView?'<a class="ft-return" href="#stats">Bilan des deux mi-temps →</a> <a class="ft-return" href="#stats/seconde">Détail de la 2e mi-temps →</a>':''}
 <p class="hd-note">Relevé partiel. ${fr(d.individual[idx].flat().reduce((s,r)=>s+(r.count||0),0))} positions sur ${fr(d.periods[idx].sides.reduce((s,t)=>s+t.count,0))} ont un dossard. Un tiret indique une donnée manquante.</p></section>`
}
function picker(d,idx,which,r){
 return `<label class="hd-pick"><span class="hd-reader">Joueur sur le terrain</span>${crest(which)}<select data-pick aria-label="Joueur sur le terrain">
 ${d.individual[idx].map((team,i)=>`<optgroup label="${esc(clubName(d.teams[i].name))}">${team.map(p=>`<option value="${i}-${p.number}" ${i===which&&p.number===r.number?'selected':''}>${givenName(d,i,p.number)||esc(d.teams[i].name.replace(/^FC /,''))} · n° ${p.number}</option>`).join('')}</optgroup>`).join('')}</select>
 <svg viewBox="0 0 16 16" aria-hidden="true" width="16" height="16"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></label>`
}
function territory(r,which){
 if(r.count<10||!r.halves)return ''
 const [left,right]=r.halves
 if(!(left+right>0))return ''
 const pct=Math.round(1000*left/(left+right))/10
 const labels=which?['Camp adverse','Son camp']:['Son camp','Camp adverse']
 return `<div class="hd-territory" role="group" aria-label="Répartition du temps observé">
   <div><span>${labels[0]} <b>${fr(pct)} %</b></span><span>${labels[1]} <b>${fr(100-pct)} %</b></span></div>
   <div class="hd-territory-track" aria-hidden="true"><i style="width:${pct}%"></i></div></div>`
}
export function playingField(label,empty='',arrows=null,second=false){
 return `<div class="hd-field" role="img" aria-label="${label} Hégenheim défend à ${second?'droite':'gauche'}.">
 ${arrows===null?'<canvas width="880" height="560" aria-hidden="true"></canvas>':''}
 <svg viewBox="0 0 110 70" fill="none" stroke="white" stroke-width=".27" aria-hidden="true">
 <rect x="2.5" y="1.5" width="105" height="67"/><path d="M55 1.5v67M2.5 15h16.5v40H2.5M2.5 26H8v18H2.5M2.5 31.3H.8v7.4h1.7M19 27.69a9.15 9.15 0 0 1 0 14.62M107.5 15H91v40h16.5M107.5 26H102v18h5.5M107.5 31.3h1.7v7.4h-1.7M91 27.69a9.15 9.15 0 0 0 0 14.62"/>
 <circle cx="55" cy="35" r="9.15"/><g fill="white"><circle cx="55" cy="35" r=".32"/><circle cx="13.5" cy="35" r=".35"/><circle cx="96.5" cy="35" r=".35"/></g></svg>
 ${arrows===null?'':`<svg class="hd-arrows" aria-hidden="true" viewBox="0 0 110 70">${arrows}</svg>`}
 ${empty?`<strong>${empty}</strong>`:''}</div>`
}
function mapChoices(view,teams){
 const options=[['passes','Passes'],['heat','Présence'],...(teams?[['team','Par équipe']]:[])]
 return `<div class="hd-switch hd-player-switch" role="group" aria-label="Carte du terrain">${options.map(([id,label])=>`<button type="button" data-view="${id}" aria-pressed="${view===id}">${label}</button>`).join('')}</div>`
}
function collectiveReport(period,scope){
 const side=period.sides[scope],spots=[],halves=[0,0]
 if(side.grid?.length!==640)return {count:0,spots,halves,collective:true}
 for(const [k,seconds] of side.grid.entries()){
   if(!(seconds>0))continue
   const x=k%32,y=Math.floor(k/32)
   halves[x<16?0:1]+=seconds
   spots.push([(x+.5)*100/32,(y+.5)*100/20,seconds])
 }
 return {collective:true,count:spots.length?side.count:0,spots,halves}
}
function teamTabs(d,which,attr){
 return `<div class="hd-map-teams" role="group" aria-label="Équipe">${d.teams.map((team,i)=>`<button type="button" ${attr}="${i}" aria-pressed="${which===i}" aria-label="${esc(clubName(team.name))}">${crest(i)}${i?'Sierentz':'Hégenheim'}</button>`).join('')}</div>`
}
function collectivePitch(d,idx,scope,r){
 const note=r.count?`${fr(r.count)} positions observées, avec ou sans dossard identifié.`:'Aucune position disponible sur cette période.'
 const label=esc(clubName(d.teams[scope].name))+', '+esc(d.periods[idx].label)+'. '+note
 return `<section class="hd-box hd-pitch hd-collective"><div class="hd-pitch-title">${mapChoices('team',true)}${teamTabs(d,scope,'data-map-team')}</div>
 ${playingField(label,r.count?'':'Aucune position disponible')}
 ${territory(r,scope)}
 <div class="hd-key"><span>${scope?'← Sierentz attaque':'Hégenheim attaque →'}</span>${r.count?'<span>Faible <i></i> Forte</span>':''}</div>
 <div class="hd-coverage"><p class="hd-note" aria-live="polite">${note}</p></div></section>`
}
export function passGlyph(row,index,side,chosen){
 const [,ok,x,y,xx,yy]=row
 const sx=2.5+x*1.05,sy=1.5+y*.67,dx=(xx-x)*1.05,dy=(yy-y)*.67
 const length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI
 const tip=Math.min(2.05,length*.32),radius=Math.min(.71,length*.14)
 const shaft=length-tip*.78-radius
 const unit=shaft/(3*Math.max(1,Math.round(shaft/3.15))+2)
 const dash=ok===2?` stroke-dasharray=".22 1.05"`:ok?'':` stroke-dasharray="${2*unit} ${unit}"`
 const cls=ok===2?'pending':ok?'complete':'miss'
 return `<g class="hd-vector ${cls}${chosen!==null&&chosen!==index?' faded':''}" transform="translate(${sx} ${sy}) rotate(${angle})" data-vector="${index}">
 <title>${index+1} · ${passDescription(row,side)}</title>
 <path d="M${radius} 0H${length-tip*.78}" stroke="currentColor" stroke-width=".5" stroke-linecap="round"${dash}/>
 <path d="M0 0H${length}" class="hd-vector-hit" stroke="transparent" stroke-width="3.6" stroke-linecap="round"/>
 <circle r="${radius}" fill="${row[9]?'#0a2b27':'currentColor'}" stroke="${row[9]?'currentColor':'#0a2b27'}" stroke-width="${row[9] ? .4:.22}"/>
 <path d="M${length} 0l${-tip} ${-tip*.62}v${tip*1.24}Z" fill="currentColor"/></g>`
}
function passDescription(row,side){
 const [,ok,x,y,xx,yy,target]=row
 const dx=(xx-x)*1.05*(side?-1:1),dy=(yy-y)*.68
 const course=Math.abs(dx)<Math.abs(dy)*.38?'latérale':dx>0?'vers l’avant':'en retrait'
 const width=Math.abs(dy)<Math.abs(dx)*.38?'':(dy<0)!==!!side?' à gauche':' à droite'
 return gameClock(row[8])+' · '+(row[9]===1?'Dossard probable · ':row[9]===2?'Geste probable · ':'')+(ok===2?'Issue inconnue':ok?'Réussie':'Manquée')+' · '+course+width+(target?' · vers le n° '+target:'')+(row[7]?' · direction à vérifier':'')
}
function passBoard(d,idx,which,r,result,chosen,broad){
 const {from,to}=d.periods[idx]
 const strict=d.passArrows[idx][which].filter(a=>a[0]===r.number&&(!d.volume||!a[9]))
 const added=d.volume?d.passArrows[idx][which].filter(a=>a[0]===r.number&&a[9]):(d.departures||[]).filter(([time,club,n,,,x])=>club===which&&n===r.number&&time>=from&&time<to&&x!=null)
   .map(([time,,n,ok,kind,...xy])=>[n,ok,...xy,0,0,time,kind])
 const all=[...strict,...(broad?added:[])].sort((a,b)=>a[8]-b[8])
 const group=a=>a[1]===2?3:a[1]===1?1:2
 const counts=[all.length,...[1,2,3].map(v=>all.filter(a=>group(a)===v).length)]
 const visible=all.map((a,i)=>[a,i]).filter(([a])=>!result||result===group(a))
 const name=playerLabel(d,which,r.number)
 const attack=which?'← Sierentz attaque':'Hégenheim attaque →'
 const filters=['Toutes','Réussies','Manquées','Inconnues'].map((l,i)=>`<button type="button" data-result="${i}" aria-pressed="${i===result}" ${i&&!counts[i]?'disabled':''}>${i?`<svg aria-hidden="true" viewBox="0 0 28 12"><path d="M1 6h21" stroke="currentColor" stroke-width="2.2" stroke-dasharray="${['','none','4 3','1.5 2'][i]}"/><path d="M19 1l8 5-8 5Z" fill="currentColor"/></svg>`:''}${l} <b>${counts[i]}</b></button>`).join('')
 const paths=visible.slice().sort((a,b)=>Number(a[1]===chosen)-Number(b[1]===chosen)).map(([a,i])=>passGlyph(a,i,which,chosen)).join('')
 const label=`${name}, ${esc(d.periods[idx].label)}. ${visible.length} ${visible.length===1?'passe représentée':'passes représentées'}. Traits pleins pour les réussites, tirets pour les échecs et pointillés pour les issues inconnues.`
 const msg=!r.passes?'Aucune passe attribuée sur cette période':'Aucune passe avec une issue et un trajet connus'
 const uncertain=added.length
 const count=all.length===1?'1 passe tracée':all.length+' passes tracées'
 const unresolved=d.matchStats?.periods[idx][which]
 const open=(unresolved?.passes||0)-(unresolved?.namedPasses||0)
 const caution=!d.volume&&open&&(!r.passes||r.passes<4)?` ${open} passes de l’équipe restent sans auteur sur cette période.`:''
 const note=d.volume?`${count} sur ${r.passes||0} départs. Le cercle creux indique une estimation. `:broad?`${count}${uncertain?', dont '+uncertain+' à vérifier. L’astérisque et le cercle creux signalent un départ probable.':'.'}`:`${count} sur ${r.passes||0} ${r.passes===1?'passe attribuée':'passes attribuées'}.${r.unknown?' Issue inconnue pour '+r.unknown+' passe'+(r.unknown>1?'s':'')+'.':''}`
 const toggle=`<div class="hd-breadth" role="group" aria-label="Niveau de vérification"><button data-broad="1" aria-pressed="${broad}">Vue élargie · ${strict.length+added.length}</button><button data-broad="0" aria-pressed="${!broad}">Issue et auteur connus · ${strict.length}</button></div>`
 const timeline=visible.map(([a,i])=>`<button type="button" data-time-index="${i}" aria-label="${passDescription(a,which)}" title="${passDescription(a,which)}" aria-pressed="${i===chosen}"><i class="outcome-${a[1]}${a[9]?' maybe':''}"></i>${gameClock(a[8])}${a[9]?' *':''}</button>`).join('')
 return toggle+`<div class="hd-actions" role="group" aria-label="Résultat des passes">${filters}</div>
 ${playingField(label,visible.length?'':msg,paths)}
 <div class="hd-key"><span>${attack}</span>${visible.length?`<label class="hd-isolate"><span class="hd-reader">Isoler une passe</span><select data-isolate aria-label="Isoler une passe"><option value="">${visible.length===1?'Un tracé':'Tous les tracés ('+visible.length+')'}</option>${visible.map(([a,i])=>`<option value="${i}" ${chosen===i?'selected':''}>${passDescription(a,which)}</option>`).join('')}</select></label>`:''}</div>
 ${timeline?`<div class="hd-clock-list" role="group" aria-label="Heures de départ">${timeline}</div>`:''}
 <div class="hd-coverage"><p class="hd-note" aria-live="polite">${chosen!==null?passDescription(all[chosen],which)+'. ':''}${note}${caution}${visible.some(([a])=>a[7])?' Une diagonale vers la touche reste à vérifier.':''}${all.length?' Sélectionnez un horaire ou une flèche pour isoler le geste. Positions approximatives.':''}</p></div>`
}

function pitch(d,idx,which,r,href,points,passing=false,result=0,chosen=null,broad=true,directory=false){
 const name=[givenName(d,which,r.number),esc(d.teams[which].name)].filter(Boolean).join(', ')
 const interval=d.periods[idx]
 const pct=100*(r.seconds||0)/(interval.to-interval.from)
 const note=r.count?`${fr(r.count)} ${r.count===1?'relevé':'relevés'} · ${r.seconds<60?Math.round(r.seconds)+' s':minutes(r.seconds)} ${Math.round(r.seconds)===1?'observée':'observées'} (${pct>0&&pct<.1?'&lt; 0,1':fr(pct)} % de la période)${r.sampleMinutes?` · Présence documentée sur ${r.sampleMinutes} des ${Math.ceil((interval.to-interval.from)/60)} minutes`:''}`:'Aucun relevé individuel sur cette période.'
 const legend=r.count>=10&&!points?'<span>0 s <i></i> 10 s et +</span>':'<span>Points relevés</span>'
 const step=(dir,text)=>`<button data-step="${dir}" type="button" aria-label="${text}" title="${text}"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="${dir===1?'M6 3l5 5-5 5':'M10 3L5 8l5 5'}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`
 const options=d.passArrows?mapChoices(passing?'passes':'heat',!!href&&!directory):'<h2>Présence individuelle</h2>'
 const link=href?`<a class="hd-profile-link" href="${esc(href)}">Voir la fiche <span aria-hidden="true">↗</span></a>`:''
 const top=`<section class="hd-box hd-pitch${passing?' hd-passing':''}">
 ${directory?`<div class="hd-player-title"><h2><span class="hd-number ${clubColor(which)}">${r.number}</span>${givenName(d,which,r.number)||'Sierentz · n° '+r.number}</h2>${link}</div>`:''}
 ${directory?'<div class="ft-scope">Première mi-temps</div>':''}<div class="hd-pitch-title">${options}
 <div class="hd-player-nav">${step(-1,'Joueur précédent')}${picker(d,idx,which,r)}${step(1,'Joueur suivant')}</div></div>`
 const footer=directory?'':link
 if(passing)return top+passBoard(d,idx,which,r,result,chosen,broad)+footer+'</section>'
 return `${top}
 ${playingField(`${name}, numéro ${r.number}. ${note}`,r.count?'':'Aucune position attribuée à ce joueur')}
 ${territory(r,which)}
 <div class="hd-key"><span>${which?'← Sierentz attaque':'Hégenheim attaque →'}</span>${r.count?legend:''}${r.count>=10?`<button type="button" class="hd-map-mode" data-density aria-label="${points?'Voir la densité sur le terrain':'Points seuls sur le terrain'}">${points?'Voir la densité':'Points seuls'}</button>`:''}</div>
 <div class="hd-coverage"><p class="hd-note" aria-live="polite">${note}${sourceNote(r)}${r.count&&r.sampleMinutes<=3?' · Échantillon trop court pour dégager une zone habituelle.':''}</p>${footer}</div></section>`
}
const fields=[
 ['passes','Comptées','Passes attribuées'],['extra','À vérifier','Départs à vérifier'],['completed','Réussies','Passes réussies'],
 ['accuracy','Réussite','Réussies / issues connues'],['failed','Manquées','Passes manquées'],['unknown','Inconnues','Issue inconnue'],
 ['received','Reçues','Passes reçues'],['beforeShot','Avant tir','Passes avant tir'],['shots','Tirs','Tirs relevés'],
 ['onTarget','Cadrés','Tirs cadrés'],['goals','Buts','Buts en 1re mi-temps'],['count','Positions','Positions relevées']
]
function sourceNote(r){
 if(!r.sources||!r.count)return ''
 const [base,motion,ocr,keeper,isolated,video=0]=r.sources
 const detail=[[motion,'par continuité'],[ocr,'par lecture du maillot'],[keeper+isolated,'sur une action']].filter(([n])=>n).map(([n,s])=>n+' '+s).join(', ')
 return `<span class="hd-source">${r.series} séquence${r.series===1?'':'s'} · ${fr(base+video)} relevés identifiés${detail?' · Estimations '+detail:''}</span>`
}
// Mesures spatiales calculées depuis les seuls segments localisés. Aucune
// issue ne dépend de la présence d'un nom ou d'une cible estimée.
function ballProgress(entries){
 const v={locatedPaths:0,metres:0,progress:0,progressOK:0,
   turn:0,turnOK:0,attackIn:0,attackOK:0,boxIn:0,boxOK:0,
   gain:0,originsForward:0,offers:0,guessOnly:0,fromOwn:0,arrivals:0,localised:0}
 const inside=(x,y)=>x>=100-16.5/1.05&&Math.abs(y-50)<=20.16/.68
 for(const e of entries){
  const success=e.row[3]===1
  if(e.intended||e.toBasis===7){
   v.offers++
   if(!success)v.guessOnly++
  }
  if(!e.xy.length)continue
  const [x,y,a,b]=e.xy.map(p=>e.flip?100-p:p)
  v.localised++
  if(x>=50)v.originsForward++
  if(e.xy.length!==4)continue
  v.locatedPaths++
  const dx=(a-x)*1.05
  v.metres+=Math.hypot(dx,(b-y)*.68)
  if(success){v.gain+=Math.max(dx,0);v.arrivals++}
  if(x<50&&a>=50&&success)v.fromOwn++
  if(dx>=10){v.progress++;if(success)v.progressOK++}
  if(x<200/3&&a>=200/3){v.attackIn++;if(success)v.attackOK++}
  if(!inside(x,y)&&inside(a,b)){v.boxIn++;if(success)v.boxOK++}
  if(Math.min(y,b)<100/3&&Math.max(y,b)>=200/3){v.turn++;if(success)v.turnOK++}
 }
 v.meanLength=v.locatedPaths?v.metres/v.locatedPaths:null
 v.avgGain=v.arrivals?v.gain/v.arrivals:null
 return v
}
function progressPanel(d,groups,scope){
 if(!d.volume)return ''
 const sides=groups.map(ballProgress)
 const stat=(s,key)=>statLine(sides,s,key)
 const block=(title,rows,note)=>`<section class="hd-box hd-breakdown"><h2>${title}</h2>${sideLabels(d)}${rows.map(([s,k])=>stat(s,k)).join('')}<p class="hd-note">${note}</p></section>`
 return `<div class="hd-columns ball-progress">${block('Progression du ballon',[
  ['Trajets localisés','locatedPaths'],['Longueur moyenne (m)','meanLength'],['Gain vers l’avant ≥ 10 m','progress'],['Dont réussies','progressOK'],['Changements d’aile','turn'],['Dont réussis','turnOK']
 ],'Trajets estimés sur un terrain de 105 × 68 m. Un changement d’aile relie les deux couloirs extérieurs.')}
 ${block('Accès au but',[
  ['Départs dans le camp adverse','originsForward'],['Passages réussis de la médiane','fromOwn'],['Entrées tentées dans le dernier tiers','attackIn'],['Dont réussies','attackOK'],['Entrées tentées dans la surface','boxIn'],['Dont réussies','boxOK']
 ],'Une entrée part de l’extérieur de la zone. Seules les passes dont l’issue est établie peuvent compter comme réussies.')}</div>
 <div class="flow-links"><span>Réceptions attribuées · ${sides.reduce((n,s)=>n+s.offers-s.guessOnly,0)} &nbsp; / &nbsp; Cibles supposées sans réception établie · ${sides[0].guessOnly+sides[1].guessOnly}</span>
 ${['Hégenheim','Sierentz'].map((team,c)=>`<a href="#passes/${c}/${scope}">Passes · ${team} →</a>`).join('')}</div>`
}
function playerProgress(r){
 const info=ballProgress(r.attempts)
 const first=r.attempts[0]
 const half=first.second?2:1,team=first.row[1]
 const item=(s,v)=>`<div><dt>${s}</dt><dd>${fr(v)}</dd></div>`
 return `<h3 class="flow-subtitle">Progression et cibles</h3><dl>
 ${item('Longueur moyenne (m)',info.meanLength)}
 ${item('Avancées de 10 m ou plus',info.progress)}
 ${item('Changements d’aile',info.turn)}
 ${item('Entrées réussies dans le dernier tiers',info.attackOK)}
 ${item('Entrées réussies dans la surface',info.boxOK)}
 ${item('Réceptions attribuées',info.offers-info.guessOnly)}
 ${item('Cibles supposées sans réception',info.guessOnly)}</dl>
 <a class="ft-return" href="#passes/${team}/${half}/${r.number}">Voir les passes et les cibles de la mi-temps →</a>`
}
function passingBreakdown(r){
 if(!r.volume||!r.attempts.length)return ''
 const distances=[0,0,0],directions=[0,0,0],lanes=[0,0,0]
 let located=0,drawn=0
 for(const entry of r.attempts){
   const {xy,flip}=entry
   if(!xy.length)continue
   const [x,y,u,v]=xy.map(n=>flip?100-n:n)
   located++
   lanes[y<100/3?0:y<200/3?1:2]++
   if(xy.length!==4)continue
   drawn++
   const dx=1.05*(u-x),dy=.68*(v-y),length=Math.hypot(dx,dy)
   distances[length<10?0:length<30?1:2]++
   directions[Math.abs(dx)<Math.abs(dy)*.38?1:dx>0?0:2]++
 }
 const row=(heading,labels,values,total)=>total?`<div><h4>${heading}<small>${total} localisé${total===1?'':'s'}</small></h4>
 <div class="hd-pass-band">${values.map((n,j)=>`<i style="width:${100*n/total}%"></i>`).join('')}</div>
 <div class="hd-pass-legend">${labels.map((l,j)=>`<span>${l} <b>${values[j]}</b></span>`).join('')}</div></div>`:''
 const none=r.attempts.filter(e=>e.xy.length<4)
 return `${playerProgress(r)}<section class="hd-distribution"><h3>Profil des passes</h3>
 ${row('Couloir de départ',['Gauche','Axe','Droite'],lanes,located)}
 ${row('Direction',['Devant','Latéral','Retrait'],directions,drawn)}
 ${row('Longueur',['< 10 m','10 à 30 m','> 30 m'],distances,drawn)}
 ${none.length?`<p class="hd-note">Départs sans trajet complet · ${none.map(e=>gameClock(e.row[0]+(e.second?2700:0))).join(' · ')}</p>`:''}
 <p class="hd-note">Longueurs approximatives sur un terrain de 105 × 68 m. Le sens d’attaque de l’équipe détermine les couloirs.</p></section>`
}
function playerBalance(r){
 if(r.volume){
   const s=r.distribution
   return `<div class="hd-balance">${r.passes?`<b>${r.passes} départ${r.passes===1?'':'s'} de passe</b> · ${r.direct} avec numéro identifié, ${r.assigned} avec attribution estimée.<br>${s.drawn} trajets, ${s.starts-s.drawn} origines seules, ${r.passes-s.starts} sans position.`:'Aucun départ attribué sur cet intervalle.'}
   ${r.possible?`<span class="hd-source">${r.possible} gestes à vérifier inclus dans ce total.</span>`:''}${sourceNote(r)}</div>`
 }
 if(!r.sources)return ''
 const label=r.withNumber?`<b>${r.withNumber} passe${r.withNumber===1?'':'s'} avec les estimations</b> · ${r.passes||0} avec auteur identifié, ${r.probable} avec dossard probable.`:'Aucune passe attribuée sur cette période.'
 return `<div class="hd-balance">${label}${r.possible?' Autres gestes à vérifier · '+r.possible+'.':''}${sourceNote(r)}</div>`
}
function metric(r,k,detail=false){
 if(!detail&&k==='passes'&&r.probable)return `${r.passes||0} <span class="hd-probable" title="Dossard probable">+${r.probable}*</span>`
 if(r.volume&&k==='extra')return fr(r.possible)
 if(k==='accuracy'){
   const known=(r.completed||0)+(r.failed||0)
   if(!known)return '—'
   const pct=known>=10&&r.accuracy!=null?'<small>'+fr(r.accuracy)+' %</small>':''
   return '<span class="hd-ratio">'+r.completed+'/'+known+pct+'</span>'
 }
 return r[k]==null?'—':fr(r[k])
}
function individualStats(d,which,r,idx){
 const team=d.matchStats.periods[idx][which]
 const missing=(team.passes||0)-(team.namedPasses||0)
 const evidence=missing?`<p class="hd-note hd-attribution">${missing} des ${team.passes} passes relevées pour ${which?'Sierentz':'Hégenheim'} n’ont pas de passeur identifié. La fiche du joueur reste partielle.</p>`:''
 return `<section class="hd-box hd-details"><h2><span class="hd-number ${clubColor(which)}">${r.number}</span>${givenName(d,which,r.number)||'N° '+r.number} · ${esc(clubName(d.teams[which].name))}</h2>
 ${d.volume?'':evidence}${playerBalance(r)}<dl>${fields.map(([key,,label])=>`<div><dt>${d.volume&&key==='passes'?'Passes estimées':d.volume&&key==='extra'?'Gestes à vérifier':label}</dt><dd>${metric(r,key,true)}</dd></div>`).join('')}</dl>
 ${passingBreakdown(r)}<p class="hd-note">${d.volume?'Les gestes possibles sont inclus.':'Les départs à vérifier restent hors du total compté.'} Un tiret indique une valeur non documentée. La réussite indique les passes réussies sur celles dont l’issue est connue. Le pourcentage apparaît à partir de 10 issues connues.</p></section>`
}
function connections(d,idx,which,r){
 const probable=(d.inferredPairs?.[idx]?.[which]||[]).filter(([a,b])=>a===r.number||b===r.number)
 const pairs=d.connections[idx][which]
 const items=new Map()
 for(const [a,b,n] of pairs){
   if(a!==r.number&&b!==r.number)continue
   const other=a===r.number?b:a
   if(!items.has(other))items.set(other,[0,0])
   items.get(other)[a===r.number?0:1]+=n
 }
 const missing=[(r.completed||0)-pairs.reduce((s,[a,,n])=>s+(a===r.number?n:0),0),
   (r.received||0)-pairs.reduce((s,[,b,n])=>s+(b===r.number?n:0),0)]
 const sorted=[...items].sort((a,b)=>b[1][0]+b[1][1]-a[1][0]-a[1][1]||a[0]-b[0])
 return `<section class="hd-box hd-connections"><h2>Passes réussies avec ${givenName(d,which,r.number)||'le n° '+r.number}</h2>
 ${sorted.length||missing.some(n=>n>0)?`<table><thead><tr><th>Partenaire</th><th>Envoyées</th><th>Reçues</th></tr></thead><tbody>
 ${sorted.map(([other,[sent,got]])=>`<tr><th scope="row"><a href="${playerPath(d,which,other,idx,'')}">${playerLabel(d,which,other)}</a></th><td>${sent||'—'}</td><td>${got||'—'}</td></tr>`).join('')}
 ${missing.some(n=>n>0)?`<tr class="hd-partial"><th scope="row">Partenaire non identifié</th><td>${missing[0]||'—'}</td><td>${missing[1]||'—'}</td></tr>`:''}</tbody></table>
 <p class="hd-note">${d.volume?'Les partenaires peuvent être estimés par leur placement. ':''}Les passes sans partenaire identifié restent dans les totaux du joueur.</p>`:'<p class="hd-note">Aucun échange avec deux dossards identifiés sur cette période.</p>'}
 ${probable.length?`<p class="hd-note hd-inferred-pairs">Échanges probables, hors bilan des réussites</p><ul class="hd-candidates">${probable.map(([a,b,n])=>`<li>${playerLabel(d,which,a)} → ${playerLabel(d,which,b)} <b>× ${n}</b></li>`).join('')}</ul>`:''}
 </section>`
}
function roster(d,idx,which,r,sort){
 const team=d.individual[idx][which]
 const val=p=>sort==='shots'?p.shots||0:sort==='traces'?(p.passes||0)+p.extra:p.number
 const rows=[...team].sort((a,b)=>(sort==='number'?1:-1)*(val(a)-val(b))||a.number-b.number)
 const head=(key,label)=>`<button type="button" data-sort="${key}" aria-pressed="${sort===key}">${label}${sort===key?key==='number'?' ↑':' ↓':''}</button>`
 const max=Math.max(1,...team.map(p=>(p.passes||0)+p.extra))
 const row=p=>{
   const name=givenName(d,which,p.number)||'N° '+p.number
   const total=(p.passes||0)+p.extra
   return `<button type="button" class="hd-roster-row ${clubColor(which)}" data-kit="${p.number}" aria-pressed="${p.number===r.number}" aria-label="${playerLabel(d,which,p.number)} · ${total} départs">
   <span><span class="hd-number">${p.number}</span>${name}</span>
   <span class="hd-meter"><i aria-hidden="true"><i style="width:${100*(p.volume?p.direct:(p.passes||0))/max}%"></i><i style="width:${100*(p.volume?p.assigned:p.extra)/max}%"></i></i>${total||'—'}</span>
   <span>${p.shots??'—'}</span></button>`
 }
 return `<section class="hd-box hd-roster" aria-label="Joueurs de ${esc(clubName(d.teams[which].name))}">
 ${teamTabs(d,which,'data-side')}
 <div class="hd-roster-head" role="group" aria-label="Trier les joueurs">${head('number','Joueur')}${head('traces',d.assisted?'Départs':'Tracés')}${head('shots','Tirs')}</div>
 ${rows.map(row).join('')}
 <div class="hd-roster-key"><span>Numéro identifié</span><span>${d.volume?'Attribution estimée':'À vérifier'}</span></div>
 </section>`
}
function playerBoard(d,idx,which,r,points,passing,result,chosen,broad,sort){
 const profile=playerPath(d,which,r.number,idx,passing?'passes':'presence')
 const list=roster(d,idx,which,r,sort)
 const field=pitch(d,idx,which,r,profile,points,passing,result,chosen,broad,true)
 return matchMedia('(max-width: 800px)').matches?field+list:list+field
}
const statGroups=[['volume','Passes'],['accuracy','Précision'],['links','Échanges'],['shots','Tirs'],['tracking','Suivi']]
const secondFields=fields.flatMap(field=>{
 if(field[0]==='goals')return [['goals','Buts','Buts en 2e mi-temps']]
 if(field[0]==='beforeShot')return [field,['helpers','P. décisives','Passes décisives']]
 return [field]
})
const summaryFields=secondFields.filter(([key])=>key!=='extra'&&key!=='accuracy')
const comparisonGroup=key=>statGroups.some(([id])=>id===key)?key:null
function squadPath(second,side,idx,group){
 if(!second&&!side&&!idx&&!group)return '#joueurs'
 return `#joueurs/${second?'seconde':'premiere'}/${side}/${idx}`+(group?'/'+group:'')
}
function compareToggle(active,back){
 return `<button type="button" class="hd-compare-toggle" data-compare aria-pressed="${active}">${active?back:'Comparer les joueurs'}</button>`
}
function squad(d,idx,which,group){
 const columns=d.second?secondFields:fields
 const team=d.individual[idx][which],total=d.periods[idx].sides[which]
 const attributed=team.reduce((v,r)=>v+(r.passes||0),0)
 const unattributed=(total.failed||0)-team.reduce((v,r)=>v+(r.failed||0),0)
 const tracked=team.reduce((v,r)=>v+(r.count||0),0)
 return `<section class="hd-box hd-squad" data-group="${group}">
 <div class="hd-squad-title"><div class="hd-switch" role="group" aria-label="Équipe">${d.teams.map((t,i)=>`<button class="${clubColor(i)}" data-side="${i}" aria-pressed="${i===which}">${esc(clubName(t.name))}</button>`).join('')}</div>
 <p>${d.volume?'Gestes possibles et passeurs estimés inclus<br>':d.assisted?'* Dossards probables en supplément<br>':''}${total.passes?`${attributed} passes attribuées sur ${total.passes} comptées`:'Aucune passe documentée'}${unattributed>0?`<br><strong>Passes manquées sans passeur identifié · ${unattributed} sur ${total.failed}</strong>`:''}<br>${fr(tracked)} positions avec dossard sur ${fr(total.count)}</p></div>
 <div class="hd-groups" role="group" aria-label="Statistiques affichées">${statGroups.map(([k,label])=>`<button data-group-key="${k}" aria-pressed="${group===k}">${label}</button>`).join('')}</div>
 <table><caption class="hd-reader">Statistiques individuelles de ${esc(d.teams[which].name)}</caption><thead><tr><th scope="col">Joueur</th>${columns.map(([k,label,desc])=>`<th class="k-${k}" scope="col" title="${desc}">${label}</th>`).join('')}</tr></thead>
 <tbody>${team.map(r=>`<tr><th scope="row"><a href="${playerPath(d,which,r.number,idx,'')}" aria-label="Fiche · ${playerLabel(d,which,r.number)}"><span class="hd-number ${clubColor(which)}">${r.number}</span><span>${givenName(d,which,r.number)||'N° '+r.number}</span></a></th>${columns.map(([k])=>`<td class="k-${k}">${k==='accuracy'&&d.passArrows&&r.completed+r.failed>0?`<a class="hd-vector-link" href="${playerPath(d,which,r.number,idx,'passes')}" aria-label="Voir les passes de ${playerLabel(d,which,r.number)} · ${r.completed} sur ${r.completed+r.failed}">${metric(r,k)}</a>`:metric(r,k)}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <p class="hd-note">Sélectionnez une fraction pour voir les passes sur le terrain. La réussite indique les passes réussies sur celles dont l’issue est connue. Le pourcentage apparaît à partir de 10 issues connues. Un tiret indique une donnée manquante. Les départs à vérifier sont visibles sur les cartes des joueurs.</p>
 </section>`
}
function intervals(d,idx){
 return `<section class="hd-box hd-intervals"><h2>Passes par période</h2>${sideLabels(d)}<table><thead><tr><th>Période</th><th>Comptées</th><th>Réussies</th></tr></thead><tbody>${d.periods.slice(1).map((p,i)=>`<tr ${idx===i+1?'aria-current="true"':''}><th scope="row">${esc(p.label)}</th>${['passes','completed'].map(k=>`<td>${p.sides.map((s,i)=>`<span class="${clubColor(i)}" aria-label="${esc(d.teams[i].name)} ${fr(s[k])}">${fr(s[k])}</span>`).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="hd-note">Sur toute la ${d.second?'deuxième':'première'} mi-temps, dans l’ordre des équipes.</p></section>`
}
function statLine(sides,heading,key,denominator){
 const vs=sides.map(s=>s[key])
 const show=(v,i)=>{
   if(v==null)return '—'
   const n=sides[i][denominator]
   if(denominator)return n?`${fr(v)}/${fr(n)} <small>${fr(100*v/n)} %</small>`:'—'
   return fr(v)+(['accuracy','passShare','shotAccuracy'].includes(key)?' %':'')
 }
 const values=vs.map((v,i)=>denominator?(sides[i][denominator]?v/sides[i][denominator]:null):v)
 const total=values[0]+values[1]
 const track=values.every(v=>v!=null)&&total>0?`<div class="hd-track" aria-hidden="true">${values.map((n,i)=>`<i class="${clubColor(i)}" style="--share:${100*n/Math.max(...values)}%"></i>`).join('')}</div>`:''
 return `<div class="hd-stat" data-stat="${key}"><div><b>${show(vs[0],0)}</b><span>${heading}</span><b>${show(vs[1],1)}</b></div>${track}</div>`
}
function laneBoard(sides){
 return `<div class="hd-lanes">${sides.map((s,i)=>`<div class="hd-corridor ${clubColor(i)}" aria-label="${i?'Sierentz':'Hégenheim'}, départs dans le sens de l’attaque">
 <svg viewBox="0 0 180 104" aria-hidden="true" fill="none" stroke="white" opacity=".58"><path d="M4 99V4H176V99M45 4v30h90V4M69 4v10h42V4M4 98h172M70 98a20 20 0 0 1 40 0M73 34a20 20 0 0 0 34 0"/><circle cx="90" cy="24" r="1.5" fill="white"/></svg>
 ${['left','centre','right'].map((k,j)=>`<div style="--fill:${(s.starts??s.mapped) ? .12+.75*s[k]/(s.starts??s.mapped):0}"><b>${(s.starts??s.mapped)?Math.round(100*s[k]/(s.starts??s.mapped))+' %':'—'}</b><small>${['Gauche','Axe','Droite'][j]}</small></div>`).join('')}</div>`).join('')}</div>`
}
function periodClock(d,second){return gameClock(second+(d.second?2700:0))}
function playerPath(d,side,n,idx,view){
 if(d.second)return '#joueur/'+side+'/'+n+'/seconde/'+idx
 if(d.profileUrl)return d.profileUrl(side,n,idx)
 const base='#joueur/'+side+'/'+n
 return idx||view===undefined?base+'/'+(view||'passes')+'/'+idx:base+(view?'/'+view:'')
}
function shotTable(d,idx){
 const {from,to}=d.periods[idx]
 const shots=d.shotLog.filter(([s])=>s>=from&&s<to)
 const row=entry=>{
   const [s,side,n]=entry
   const [out,helper,inside]=d.second?[entry[3],entry[4],d.zones[d.shotLog.indexOf(entry)]]:['saved',entry[3],entry[4]]
   const link=kit=>`<a href="${playerPath(d,side,kit,idx)}">${playerLabel(d,side,kit)}</a>`
   const place=inside==null?'Zone inconnue':inside?'Dans la surface':'Hors de la surface'
   return `<li class="${out==='goal'?'ft-goal':''}"><time>${periodClock(d,s)}</time>${crest(side)}<div>${n?link(n):(side?'Sierentz':'Hégenheim')+' · n° inconnu'}<small>${place}${helper?' · '+(out==='goal'?'centre de ':'passe de ')+link(helper):''}</small></div><b>${out==='saved'?'Arrêté':finishes[out]}</b></li>`
 }
 return `<section class="hd-box hd-attempts"><h2>Chronologie des tirs</h2>${shots.length?`<ol>${shots.map(row).join('')}</ol>`:'<p class="hd-note">Aucun tir relevé sur cette tranche.</p>'}
 ${d.second&&from===0?uncertainShots():''}</section>`
}
function uncertainShots(){
 return '<details class="ft-check"><summary>Deux actions exclues des totaux</summary><p>50:04 · Ballon sur le poteau dans un duel. Le dernier contact est masqué.</p><p>50:42 · Tête possible d’Elias devant un défenseur. Le gardien capte le ballon.</p></details>'
}
function logbook(d,idx,canPlot=false){
 const {from,to}=d.periods[idx]
 const rows=d.departures.filter(([s])=>s>=from&&s<to)
 const receiver=r=>d.second?r[5]:d.receivers?.[d.departures.indexOf(r)]||0
 const identity=(club,n)=>givenName(d,club,n)||'N° '+n
 const base=rows.filter(v=>v[4]!==2).length
 const chart=rows.length-base
 const unattributed=(s,side)=>side===0&&d.second&&s===d.keeperAt?'Gardien d’Hégenheim':side===0&&!d.second&&s===2010?'N° 9 · identité à confirmer':'Passeur à confirmer'
 const evidence=r=>d.volume?d.info[d.departures.indexOf(r)]:null
 const fmt=r=>{
   const [s,side,n,outcome,status]=r,v=evidence(r)
   const source=v?(v.manual?'Choix personnel':v.senderProof?['','Dossard lu','Par continuité','D’après le rôle','Estimation','N° incertain'][v.senderProof]:['Dossard identifié','Lecture probable','Indice proche','Zone habituelle','Contexte de jeu','N° 9 · identité incertaine','Équipe incertaine','Gardien de Sierentz · n° 1 lu avant la pause, estimé après','Dossard inconnu'][v.basis])+(v.kind===2?' · signal vidéo':v.kind===1?' · geste possible':''):['Relevée','Dossard probable','Passe probable'][status]
   return [periodClock(d,s),side?'Sierentz':'Hégenheim',n?(givenName(d,side,n)||'N° '+n):v?.basis===7?'Gardien de Sierentz':v?.basis===6?'Équipe à confirmer':unattributed(s,side),['Manquée','Réussie','Inconnue'][outcome],source]
 }
 const csv=['Temps;Équipe;Passeur;Issue;Statut;Destinataire',...rows.map(r=>[...fmt(r),receiver(r)?identity(r[1],receiver(r))+(evidence(r)?.targetProof===1?' (dossard lu)':evidence(r)?.targetProof===2?' (continuité)':evidence(r)?.toBasis?' (estimé)':''):evidence(r)?.method===7?'N° 9 lu, arrêt de jeu possible':evidence(r)?.toBasis===7?'Gardien de Sierentz':evidence(r)?.intended?identity(r[1],evidence(r).intended)+' (cible supposée)':''].join(';'))].join('\r\n')
 const list=d.matchStats.bins.filter(b=>b.from>=from&&b.from<to).map(b=>{
  const group=rows.filter(([s])=>s>=b.from&&s<b.to)
  const items=group.map(r=>{
    const [time,club,player,issue,status]=fmt(r)
    const dest=receiver(r)
    const link=n=>`<a href="${playerPath(d,r[1],n,idx)}">${identity(r[1],n)}</a>`
    const info=evidence(r)
    const correction=info?.basis&&info.basis<5?`<select class="hd-author" aria-label="Passeur à ${time}, ${club}" data-author-key="${info.key}"><option value="0">Auto · ${identity(r[1],info.guess)}</option>${info.allowed.filter(n=>n!==info.guess).map(n=>`<option value="${n}" ${info.manual&&n===r[2]?'selected':''}>${identity(r[1],n)}</option>`).join('')}</select>`:''
    const hint=d.hints?.[d.departures.indexOf(r)]
     const stamp=canPlot&&d.origins[d.departures.indexOf(r)].length?`<button type="button" class="mt-jump" data-origin="${d.departures.indexOf(r)}" aria-label="Voir sur le terrain à ${time}, ${club}"><time>${time}</time></button>`:`<time>${time}</time>`
    return `<li>${stamp}${crest(r[1])}<span class="hd-reader">${club}</span><div>${r[2]?link(r[2]):player}${hint?`<small>Piste fragile · ${identity(r[1],hint)} · hors calcul</small>`:''}${r[4]&&(!info||info.basis<5)?`<small>${status}</small>`:''}${dest?`<small>Vers ${link(dest)}${info?.targetProof===1?' · dossard lu':info?.targetProof===2?' · par continuité':info?.toBasis?' · estimé':''}</small>`:info?.method===7?'<small>N° 9 lu · arrêt de jeu possible</small>':info?.toBasis===7?'<small>Vers le gardien de Sierentz</small>':info?.intended?`<small>Cible supposée · ${link(info.intended)}</small>`:info?.method===5?'<small>Vers le n° 9 · identité incertaine</small>':info?.method===6?'<small>Vers le n° 3 ou 5 · à confirmer</small>':''}${correction}</div><span>${issue}</span></li>`
  }).join('')
  return `<details><summary>${periodClock(d,b.from)} – ${periodClock(d,Math.round(b.to))} <small>${group.length?group.length+' départ'+(group.length>1?'s':''):'Non renseigné'}</small></summary>${items?'<ol>'+items+'</ol>':'<p class="hd-note">Aucun départ documenté sur cet intervalle.</p>'}</details>`
 }).join('')
 return `<section class="hd-box hd-register"><h2>Départs de passe</h2><p class="hd-note">${d.volume?`${rows.length} départs, dont ${chart} gestes possibles. Vous pouvez corriger un passeur estimé sur ce navigateur. Choisissez « Auto » pour annuler.`:`${base} passes relevées${chart?' et '+chart+' départs probables':''}. Les gestes sans numéro restent dans la liste.`} ${canPlot?'Sélectionnez un horaire pour situer la passe sur le terrain.':'Ouvrez une tranche pour voir les horaires.'}</p>${list}<a class="hd-download" download="HEGDATA-passes-MT${d.second?2:1}-${idx}.csv" href="data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csv)}">Télécharger le relevé CSV ↓</a></section>`
}
// Les cartes de reprise gardent les coordonnées caméra. Seul le sens du jeu est inversé.
function spatialPanel(d,idx,side=0,number=0){
 const target=(d.second?'#xi/seconde/':'#xi/')+side+'/'+idx+(number?'/'+number:'')
 return `<section class="hd-box hd-pitch mt-terrain" data-spatial data-club="${side}" data-number="${number}">
   <div class="hd-pitch-title"><h2>${number?'Carte du joueur':'Carte des équipes'}</h2><a class="ft-return" href="${target}" data-go-xi>XI dynamique →</a></div>
   <div data-plot></div></section>`
}
function drawSpatial(host,d,idx){
 const box=host.querySelector('[data-spatial]')
 if(!box)return
 let side=+box.dataset.club,num=+box.dataset.number,filter=0,index=null,points=false,origin=null
 let mode=num&&!d.passArrows[idx][side].some(r=>r[0]===num)&&d.individual[idx][side].some(p=>p.number===num&&p.count)?'heat':'passes'
 const plot=box.querySelector('[data-plot]')
 const render=()=>{
   const p=d.periods[idx],m=p.sides[side],club=side?'Sierentz':'Hégenheim'
   const metric=num?d.individual[idx][side].find(r=>r.number===num):collectiveReport(p,side)
   const head=`<div class="mt-pickers">${num?'':teamTabs(d,side,'data-map-team')}${mapChoices(mode,false)}</div>`
   const flip=d.second?1-side:side
   const dir=flip?'← '+club+' attaque':club+' attaque →'
   const xi=box.querySelector('[data-go-xi]')
   xi.href=(d.second?d.xiSecondPath||'#xi/seconde':d.xiFirstPath||'#xi')+'/'+side+'/'+idx+(mode==='passes'?'/'+num+'/passes':num&&metric.count?'/'+num:'')
   if(mode==='heat'){
     const key=metric.count===1?'Une seule position observée.':metric.count?fr(metric.count)+' positions'+(num?' attribuées à ce joueur.':' observées, y compris les joueurs sans numéro lisible.'):'Aucune position attribuée sur cet intervalle.'
     plot.innerHTML=head+playingField(club+' · '+key,metric.count?'':'Aucun appui identifié',null,true)+territory(metric,flip)+
       `<div class="hd-key"><span>${dir}</span>${metric.count>=10?num?'<button type="button" class="hd-map-mode" data-density>'+(points?'Voir la densité':'Points seuls')+'</button>':'<span>Faible <i></i> Forte</span>':''}</div>
       <div class="hd-coverage"><p class="hd-note">${key}${sourceNote(metric)} ${num?'Ces séquences courtes ne décrivent pas le poste habituel.':'La caméra suit le jeu. Les zones hors champ ne sont pas mesurées.'}</p></div>`
     if(metric.count)paint(plot.querySelector('canvas'),metric,points)
     return
   }
   const all=d.passArrows[idx][side].filter(a=>!num||a[0]===num)
   const entries=all.map((a,i)=>[a,i]).filter(([a])=>!filter||a[1]===[null,1,0,2][filter])
   const filters=['Toutes','Réussies','Manquées','Inconnues'].map((l,k)=>{
     const n=k?all.filter(a=>a[1]===[null,1,0,2][k]).length:all.length
     return `<button type="button" data-result="${k}" aria-pressed="${filter===k}" ${k&&!n?'disabled':''}>${l} <b>${n}</b></button>`
   }).join('')
   const missing=d.departures.filter(([s,c,n],j)=>p.from<=s&&s<p.to&&c===side&&(!num||n===num)&&d.origins[j].length===2)
   const starts=missing.filter(r=>!origin||r===origin).map(r=>{const [x,y]=d.origins[d.departures.indexOf(r)];return `<circle fill="none" stroke="#fff" stroke-width=".34" r=".86" cx="${2.5+x*1.05}" cy="${1.5+y*.67}"><title>${periodClock(d,r[0])} · Départ seul${r[4]?' · geste probable':''}</title></circle>`}).join('')
   const name=a=>a[0]?playerLabel(d,side,a[0]):!side&&a[8]===d.keeperAt?'Gardien d’Hégenheim':club
   const desc=a=>name(a)+' · '+passDescription([...a.slice(0,8),(d.second?2700:0)+a[8],a[9]||0],flip)
   const arrows=entries.slice().sort((x,y)=>Number(x[1]===index)-Number(y[1]===index)).map(([a,i])=>passGlyph([...a.slice(0,8),(d.second?2700:0)+a[8],a[9]||0],i,flip,index)).join('')
   const dates=entries.map(([a,i])=>`<button type="button" data-time-index="${i}" aria-label="${desc(a)}" title="${desc(a)}" aria-pressed="${i===index}"><i class="outcome-${a[1]}"></i>${periodClock(d,a[8])}${a[9]?' *':''}</button>`).join('')
   const msg=entries.length||!filter&&missing.length?'':'Aucun trajet attribué sur cet intervalle'
   const total=all.length+missing.length
   const uncertain=all.filter(a=>a[9]).length+missing.filter(r=>r[4]).length
   const caption=origin?periodClock(d,origin[0])+' · '+(origin[2]?playerLabel(d,side,origin[2]):club)+(origin[4]?' · Geste probable':'')+' · Arrivée non localisée.':
     index!==null?desc(all[index])+'.':total?all.length+(all.length===1?' trajet sur ':' trajets sur ')+total+(total===1?' départ sur la carte.':' départs sur la carte.'):'Aucun départ attribué sur cet intervalle.'
   plot.innerHTML=head+`<div class="hd-actions" role="group" aria-label="Résultat des passes">${filters}</div>`+
      playingField(club+', '+entries.length+' trajectoires',msg,origin?starts:arrows+(!filter&&index===null?starts:''),true)+
      `<div class="hd-key"><span>${dir}</span>${index===null&&!origin?'':'<button type="button" data-clear>Tout voir</button>'}</div>
      <p class="hd-note mt-key">Trait plein · réussie &nbsp; / &nbsp; Tirets · manquée &nbsp; / &nbsp; Points · issue inconnue</p>
      <div class="hd-clock-list" role="group" aria-label="Heures de départ">${dates}</div>
      <div class="hd-coverage"><p class="hd-note" aria-live="polite">${caption} ${uncertain?'* Dossard ou geste probable. ':''}${!filter&&missing.length&&index===null?'Cercle blanc · départ seul, arrivée masquée. ':''}Positions estimées sur la vidéo.</p></div>`
 }
 const register=host.querySelector('.hd-register')
 if(register&&!num)register.onclick=e=>{
   const hit=e.target.closest('button[data-origin]')
   if(!hit)return
   const j=+hit.dataset.origin,r=d.departures[j],period=d.periods[idx]
   side=r[1];mode='passes';filter=0
   origin=d.origins[j].length===2?r:null
   index=origin?null:d.departures.slice(0,j).filter(([t,c],i)=>c===side&&t>=period.from&&t<period.to&&d.origins[i].length===4).length
   render()
   const field=plot.querySelector('.hd-field')
   field.tabIndex=-1
   field.focus({preventScroll:true})
   field.scrollIntoView({block:'center'})
 }
 box.onclick=e=>{
   const hit=e.target.closest('button,[data-vector]')
   if(!hit)return
   const a=hit.dataset
   origin=null
   if(a.vector!=null||a.timeIndex!=null){const i=+(a.vector??a.timeIndex);index=index===i?null:i}
   else if(a.density!=null)points=!points
   else{
     index=null
     if(a.mapTeam!=null){side=+a.mapTeam;filter=0}
     if(a.view)mode=a.view
     if(a.result!=null)filter=+a.result
   }
   const focus=hit.getAttributeNames().find(k=>k.startsWith('data-'))
   render()
   if(focus)plot.querySelector('['+focus+'="'+hit.getAttribute(focus)+'"]')?.focus?.({preventScroll:true})
 }
 render()
}
function pairTable(d,idx){
 const list=d.connections[idx].flatMap((pairs,side)=>pairs.map(([a,b,n])=>[side,a,b,n])).sort((a,b)=>b[3]-a[3])
 const probable=(d.inferredPairs?.[idx]||[]).flatMap((t,c)=>t.map(([a,b,n])=>[c,a,b,n]))
 const person=(s,n)=>`<a href="${playerPath(d,s,n,idx)}">${playerLabel(d,s,n)}</a>`
 const renderRows=rows=>rows.map(([s,a,b,n])=>`<li>${crest(s)}${person(s,a)}<span aria-label="vers">→</span>${person(s,b)}<b>${n}</b></li>`).join('')
 return list.length||probable.length?`<section class="hd-box mt-links"><h2>Passes réussies entre joueurs</h2>${d.volume?'<p class="hd-note">Passeurs et receveurs estimés inclus. Seules les passes à l’issue connue sont reliées.</p>':''}${list.length?`<ul>${renderRows(list)}</ul>`:''}${probable.length?`<p class="hd-note hd-inferred-pairs">Dossard du passeur probable · hors liaisons confirmées</p><ul>${renderRows(probable)}</ul>`:''}</section>`:''
}
const volumeRowsUI=[['Passeur estimé','probable'],['Sans nom attribué','open'],['Dont gestes à vérifier','candidates']]
const identityRows=[['Dossard probable','probable'],['Passeur encore inconnu','open'],['Autres gestes à vérifier','candidates']]
function detailed(d,idx){
 const s=d.matchStats.periods[idx]
 const block=(title,rows,note='',art='',first=false)=>`<section class="hd-box hd-breakdown${first?' hd-compare':''}"><h2>${title}${first?`<small>${esc(d.periods[idx].label)}</small>`:''}</h2>${sideLabels(d)}${art}${rows.map(a=>statLine(s,...a)).join('')}${note?`<p class="hd-note">${note}</p>`:''}</section>`
 const coverage=`${fr(s[0].mapped)} passes d’Hégenheim et ${fr(s[1].mapped)} de Sierentz ont un trajet et une issue connus. Les ratios donnent les réussites sur les tentatives de chaque catégorie.`
 const overall=block(d.second?'Après la pause':'Aperçu du match',[
   [d.volume?'Passes estimées':'Passes relevées','passes'],...(d.volume?[['Départs relus','checked'],['Gestes possibles inclus','candidates'],['Réussite sur issues connues','completed','known']]:d.second?[['Réussite sur issues connues','completed','known']]:[['Autres départs probables','possible'],['Réussite des passes','accuracy']]),['Tirs','shots'],['Tirs cadrés','onTarget'],['Arrêts du gardien','saves'],['Centres relevés','crosses'],['Passes avant un tir','beforeShot']
 ],d.volume?'La réussite porte sur les issues connues. Les cibles supposées ne valident pas les réceptions.':d.second?'La réussite porte sur les issues connues. Une passe avant un tir est suivie d’une frappe directe. Un tiret indique une donnée non documentée.':'Les départs probables sont en plus du relevé. La réussite exclut les issues inconnues. Un tiret indique une donnée non documentée.','',true)
 const shots=block('Tirs',[
   ['Tirs cadrés','onTarget'],['Tirs hors cadre','offTarget'],...(d.second?[['Cadrage incertain','shotUnknown'],['Buts','goal']]:[['Tirs bloqués','blocked']]),['Dans la surface','insideBox'],['Hors de la surface','outsideBox']
 ])
 const attack=block('Attaque',[
   ...([['Passes dans le camp adverse','oppositionHalfCompleted','oppositionHalf'],['Passes dans le dernier tiers','finalThirdCompleted','finalThird'],['Entrées dans le dernier tiers','finalThirdEntries'],['Entrées dans la surface','boxEntries']]),['Centres réussis','accurateCrosses','knownCrosses'],['Centres sans issue connue','unknownCrosses']
 ],d.second?'Les centres en jeu sont comptés parmi les passes. Les coups de pied arrêtés sont exclus des centres.':'Une entrée correspond à une passe réussie depuis l’extérieur de la zone. Les centres sont décomptés séparément sur les actions reconnues.')
 const passing=block('Passes',[
   ['Part des passes','passShare'],['Passes réussies','completed'],['Passes manquées','failed'],['Issue inconnue','unknown'],...([['Issues connues','known'],['Dans son camp','ownHalfCompleted','ownHalf'],['Passes courtes','shortCompleted','short'],['Passes moyennes','mediumCompleted','medium'],['Passes longues','completedLong','long']])
 ],d.second?'Les parts comparent uniquement les départs documentés. Les deux clubs ne sont pas observés avec la même fréquence.':'La part des passes ne mesure pas la possession. Les longueurs sont approximatives, avec des seuils de 10 et 30 m sur un terrain de référence de 105 × 68 m.')
 const spaces=block('Départs par couloir',[
   ['Vers l’avant','forwardCompleted','forward'],['Latérales','sidewaysCompleted','sideways'],['En retrait','backwardCompleted','backward']
 ],'Chaque équipe attaque vers le haut. '+(d.second?'Les couloirs incluent les départs sans arrivée visible. Les distances et directions portent sur les trajets d’issue connue. ':'')+coverage,laneBoard(s))
 const defence=block('Défense et gardiens',[
   ['Interventions de champ','fieldStops'],...(d.second?[['Sauvetages sur la ligne','lineSaves']]:[['Ballons repris par le gardien','keeperRecoveries']]),['Arrêts sur tir','saves']
 ],d.second?'Les interventions recensent les reprises visibles sur une passe adverse manquée. Les sauvetages sur la ligne sont séparés des arrêts du gardien.':'Les deux premières lignes concernent la première intervention sur une passe adverse manquée, hors arrêts de jeu.')
 const actors=block('Échanges entre joueurs',[
   ['Passeurs différents','passers'],['Passes avec auteur connu','namedPasses'],...(d.volume?volumeRowsUI:d.assisted?identityRows:[]),['Réceptions attribuées','namedReceivers'],[d.volume?'Deux joueurs attribués':'Deux joueurs identifiés','linked'],['Liaisons distinctes','pairs']
 ],'Une liaison est comptée une fois par sens de passe. Un dossard non identifié reste au collectif.')
 return `<div class="hd-stack">${overall}${shots}${shotTable(d,idx)}${attack}${defence}${logbook(d,idx,!!d.second||d.volume)}</div><div class="hd-stack">${d.second||d.volume?spatialPanel(d,idx):''}${passing}${spaces}${actors}${pairTable(d,idx)}${intervals(d,idx)}${d.second?secondLeaders(d,idx):''}
 <details class="hd-box hd-missing"><summary>Données non mesurées</summary><p class="hd-note">${d.second?'Les cartes incluent uniquement les relevés situables. ':''}Possession, xG, grosses occasions, duels, tacles, fautes, cartons, hors-jeu, corners, courses et distances n’ont pas de relevé fiable pour cette période.</p></details></div>`
}

// Horloges des périodes séparées pour que les arrêts de jeu restent du bon côté de la pause.
function recordedShots(d){
 return [d.shotLog.map(([t,c,n,a])=>[t,c,n,'target',a]),d.afterBreak.shots]
}
const finishes={target:'Cadré',unclear:'Cadrage incertain',line:'Sauvé sur la ligne',wide:'Non cadré',saved:'Arrêt du gardien',goal:'But'}
const clockHalf=(half,s)=>gameClock(s+(half===2?2700:0))
function highlights(d,side,r){
 if(!d.afterBreak)return ''
 const rows=d.afterBreak.shots.filter(([,c,n,out,pass])=>c===side&&(r.number===n||out==='goal'&&pass===r.number))
 if(!rows.length)return ''
 return `<aside class="ft-highlight"><strong>${playerLabel(d,side,r.number)} · Après la pause</strong>${rows.map(([t,c,n,out,a])=>`<a href="#stats/seconde"><time>${clockHalf(2,t)}</time> ${n!==r.number?'Passe décisive':out==='goal'?'But au second poteau':finishes[out]} <span aria-hidden="true">↗</span></a>`).join('')}</aside>`
}
// Cumuler les effectifs documentés avant de calculer les rapports. Les horloges restent distinctes.
function matchPlayers(parts,side){
 const assisted=!!parts[0].assisted
 const attemptsInHalf=r=>assisted?r?.withNumber:r?.passes
 const shirts=[...new Set(parts.flatMap(p=>p.individual[0][side].map(r=>r.number)))].sort((a,b)=>a-b)
 const totals=shirts.map(n=>{
   const halves=parts.map(p=>p.individual[0][side].find(r=>r.number===n))
   const sum=k=>halves.reduce((v,r)=>v+(r?.[k]||0),0)||null
   const identified=sum(parts[0].volume?'direct':'passes'),probable=sum(parts[0].volume?'assigned':'probable')
   const known=(sum('completed')||0)+(sum('failed')||0)
   const attempts=(identified||0)+(probable||0)||null
   return {n,halves,attempts,values:[identified,...(assisted?[probable,attempts]:[]),known?(sum('completed')||0)+' / '+known:null,
     sum('received'),sum('shots'),sum('goals'),sum('count')]}
 }).sort((a,b)=>b.attempts-a.attempts||a.n-b.n)
 const displayOrder=values=>parts[0].volume?[values[4],...values.slice(0,4),...values.slice(5)]:values
 const headings=['Joueur',...displayOrder(['1re MT','2e MT',parts[0].volume?'Identifiées':'Attribuées',...(assisted?[parts[0].volume?'Estimées':'Probables',parts[0].volume?'Total':'Ensemble']:[]),'Réussies / connues','Reçues','Tirs','Buts','Positions'])]
 const csv=[['Numéro',...headings],...totals.map(({n,halves,values})=>[n,givenName(parts[0],side,n),...displayOrder([...halves.map(attemptsInHalf),...values])])]
 const rows=totals.map(({n,halves,values})=>{
    const links=halves.map((r,h)=>r?`<a href="${playerPath(parts[h],side,n,0)}" aria-label="${playerLabel(parts[0],side,n)} · ${h?'deuxième':'première'} mi-temps">${fr(attemptsInHalf(r))} ↗</a>`:'—')
    return `<tr><th scope="row"><span class="hd-number ${clubColor(side)}">${n}</span>${givenName(parts[0],side,n)||'N° '+n}</th>${displayOrder([...links,...values.map(frValue=>frValue??'—')]).map((v,j)=>`<td${j===(parts[0].volume?0:assisted?4:2)?' class="hd-combined"':''}>${v}</td>`).join('')}</tr>`
 }).join('')
 const others=parts[0].volume?parts.map(p=>p.info.filter(e=>e.row[1]===side&&!e.row[2]).length):[]
 const caption=side&&!others.length?'<p class="hd-note hd-unlisted">Gardien de Sierentz · n° 1 lu en première période, estimé par continuité après la pause.</p>':others.some(Boolean)?`<p class="hd-note hd-unlisted">Passeur non identifié · ${others[0]+others[1]} départ${others[0]+others[1]>1?'s':''} hors des fiches nominatives (${others[0]} + ${others[1]}).</p>`:''
 return `<div class="hd-register-table" role="region" aria-label="Bilan individuel des deux périodes" tabindex="0"><table><thead><tr>${headings.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>${caption}
 <p class="hd-note">${parts[0].volume?'Les colonnes par mi-temps incluent les gestes possibles et les attributions par zone.':assisted?'Les colonnes par mi-temps additionnent les passes attribuées et les dossards probables.':'Seules les passes avec auteur identifié sont comptées dans ce tableau.'} Sélectionnez une valeur pour ouvrir la fiche. La réussite ne concerne que les passes dont l’issue est connue. Le tiret signale une donnée manquante.</p>
 <a class="hd-download" download="HEGDATA-bilan-${side?'Sierentz':'Hegenheim'}.csv" href="data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csv.map(r=>r.join(';')).join('\r\n'))}">Télécharger le bilan CSV ↓</a>`
}
function matchOverview(d){
 const combined=recordedShots(d).flatMap((a,i)=>a.map(row=>[i+1,...row]))
 const parts=[d,halfData(d)]
 const sides=[0,1].map(side=>{
   const halves=parts.map(p=>p.matchStats.periods[0][side])
   const counts={}
   for(const k of ['passes','completed','failed','unknown','known','goal','shots','onTarget','offTarget','shotUnknown','insideBox','outsideBox','saves','beforeShot','crosses','knownCrosses','accurateCrosses','unknownCrosses','namedPasses','namedReceivers','linked','probable','open','candidates','checked','automatic']){
     const ns=halves.map(x=>x[k])
     counts[k]=ns.every(Number.isFinite)?ns[0]+ns[1]:null
   }
   counts.passers=new Set(parts.flatMap(p=>p.individual[0][side].filter(r=>r.passes).map(r=>r.number))).size
   counts.pairs=new Set(parts.flatMap(p=>p.connections[0][side].map(([a,b])=>a+'>'+b))).size
   counts.shooters=new Set(combined.filter(r=>r[2]===side&&r[3]).map(r=>r[3])).size
   counts.anonymous=counts.passes-counts.namedPasses
   return counts
 })
 const block=(title,rows,note='',more='',extra='')=>`<section class="hd-box hd-breakdown ${extra}"><h2>${title}</h2>${sideLabels(d)}
   ${rows.map(a=>statLine(sides,...a)).join('')}${note?`<p class="hd-note">${note}</p>`:''}${more}</section>`
 const overview=block('Aperçu du match',[
   ['Buts','goal'],[d.volume?'Passes estimées':'Passes relevées','passes'],['Réussite sur issues connues','completed','known'],['Tirs','shots'],['Tirs cadrés','onTarget'],['Arrêts du gardien','saves'],['Centres relevés','crosses'],['Passes avant un tir','beforeShot']
 ],d.volume?'Le total inclut les gestes possibles. La réussite est calculée uniquement sur les issues connues.': 'La réussite est calculée sur les gestes dont l’issue est connue. Les passes probables sont exclues.')
 const passing=block('Passes',[
   ['Passes réussies','completed'],['Passes manquées','failed'],['Issue inconnue','unknown'],['Avec passeur identifié','namedPasses'],...(d.volume?volumeRowsUI:d.assisted?identityRows:[['Sans passeur identifié','anonymous']]),['Réceptions attribuées','namedReceivers']
 ],d.volume?'Les numéros estimés utilisent la position du joueur et la suite de l’action. Une réception peut aussi être estimée.':'Une passe sans numéro reste comptée pour son équipe. Les joueurs hors champ ne sont pas identifiés par déduction.')
 const shots=block('Tirs',[
   ['Buts','goal'],['Tirs relevés','shots'],['Cadrés confirmés','onTarget'],['Non cadrés','offTarget'],['Cadrage incertain','shotUnknown'],['Tireurs identifiés','shooters'],['Dans la surface','insideBox'],['Hors de la surface','outsideBox']
 ],'Un sauvetage sur la ligne compte comme un tir cadré.',uncertainShots(),'ft-numbers')
 const combinations=block('Jeu collectif',[
   ['Passeurs différents','passers'],[d.volume?'Deux joueurs attribués':'Deux joueurs identifiés','linked'],['Liaisons distinctes','pairs'],['Centres réussis','accurateCrosses','knownCrosses'],['Centres sans issue connue','unknownCrosses']
 ],'Chaque liaison est comptée une fois par sens de passe sur les deux mi-temps.')
 const rows=parts.flatMap(part=>part.periods.slice(1).map(p=>`<tr><th scope="row">${esc(p.label)}</th>${['passes','completed'].map(k=>`<td>${p.sides.map((s,i)=>`<span class="${clubColor(i)}">${fr(s[k])}</span>`).join('')}</td>`).join('')}</tr>`))
 const times=`<section class="hd-box hd-intervals"><h2>Passes par période</h2>${sideLabels(d)}<table><thead><tr><th>Période</th><th>${d.volume?'Estimées':'Relevées'}</th><th>Réussies</th></tr></thead><tbody>${rows.join('')}</tbody></table>
 <p class="hd-note">Le dernier intervalle de chaque mi-temps inclut le temps additionnel.</p></section>`
 const row=([half,t,c,n,out,a])=>{
   const player=n?`<a href="${half===2?'#joueur/'+c+'/'+n+'/seconde/0':playerPath(d,c,n,0)}">${playerLabel(d,c,n)}</a>`:(c?'Sierentz':'Hégenheim')
   const helper=out==='goal'&&a?`<small>Centre de <a href="#joueur/0/${a}/seconde/0">${givenName(d,c,a)}</a></small>`:''
   return `<li class="${out==='goal'?'ft-goal':''}"><time>${clockHalf(half,t)}</time>${crest(c)}<div>${player}${helper}</div><span>${finishes[out]}</span></li>`
 }
 const group=half=>`<li class="ft-break">${half===1?'Première':'Deuxième'} mi-temps</li>`+combined.filter(v=>v[0]===half).map(row).join('')
 const sum=key=>sides.reduce((n,r)=>n+r[key],0)
 const records=parts.map((p,i)=>{
    if(p.volume)return `<details><summary>${i?'Deuxième':'Première'} mi-temps <small>${p.departures.length} départs</small></summary>${logbook(p,0)}</details>`
    const entries=p.departures.filter(r=>r[4]!==2)
    return `<details><summary>${i?'Deuxième':'Première'} mi-temps <small>${entries.length} passes</small></summary>${logbook({...p,departures:entries,hints:p.hints?.filter((_,j)=>p.departures[j][4]!==2),receivers:p.receivers?.filter((_,j)=>p.departures[j]?.[4]!==2)},0)}</details>`
 })
 return `<p class="second-note">${d.volume?`<b>${sum('passes')} départs estimés</b> · ${sum('checked')} passes relues et ${sum('candidates')} gestes possibles. Les gestes possibles incluent les actions dont la trajectoire est incomplète. <a class="ft-return" href="#passes">Explorer les passes →</a>`:`<b>Relevé partiel</b> · ${sum('passes')} passes documentées, dont ${sum('namedPasses')} avec un passeur identifié.${d.assisted?` Pour ${sum('probable')} autres, le numéro est probable. Il reste ${sum('open')} passes sans auteur.`:''} La seconde période est moins couverte.`} <a class="ft-return" href="#stats/joueurs">Bilan de chaque joueur ↓</a></p>
 <div class="hd-columns hd-full-stats">
 <div class="hd-stack">${overview}${shots}
 <section class="hd-box ft-timeline"><h2>Chronologie des tirs</h2><ol>${group(1)+group(2)}</ol></section></div>
 <div class="hd-stack">${passing}${times}${combinations}
 <section class="hd-box match-book"><h2>Départs de passe</h2>${records.join('')}</section></div>
 </div>${d.volume?progressPanel(d,[0,1].map(c=>parts.flatMap(p=>p.info.filter(e=>e.row[1]===c))),0):''}<section class="hd-box hd-all-players" tabindex="-1"><h2>Joueurs sur les deux mi-temps</h2>${teamTabs(d,0,'data-whole-team')}<div data-whole-table>${matchPlayers(parts,0)}</div></section>`
}
function halfData(d){
 return {...d,...d.afterBreak,second:true,shotLog:d.afterBreak.shots}
}
function halfNav(scope){
 return `<div class="hd-periods hd-halves" role="group" aria-label="Période du bilan">
 ${['Match','1re mi-temps','2e mi-temps'].map((s,k)=>`<a data-half="${k}" class="${!k?'ft-return':''}" href="${['#stats','#stats/premiere','#stats/seconde'][k]}" ${scope===k?'aria-current="page"':''}>${s}</a>`).join('')}</div>`
}
function quarterNav(d,idx){
 return `<div class="hd-periods" role="group" aria-label="Intervalle de jeu">${d.periods.map((v,i)=>`<button data-period="${i}" aria-pressed="${idx===i}">${i?esc(v.label):'Mi-temps'}</button>`).join('')}</div>`
}
function secondLeaders(d,idx){
 const rows=d.individual[idx].flatMap((team,side)=>team.filter(p=>p.passes||p.probable||p.shots||p.received)
   .map(p=>`<li><a href="${playerPath(d,side,p.number,idx)}">${crest(side)}<strong>${playerLabel(d,side,p.number)}</strong>
   <span>${metric(p,'passes')}</span><span>${fr(p.shots)}</span></a></li>`)).join('')
 return `<section class="hd-box second-names"><h2>${d.volume?'Joueurs et estimations':'Joueurs identifiés'}</h2>
 ${rows?`<div><span>Joueur</span><span>Passes</span><span>Tirs</span></div><ul>${rows}</ul>`:'<p class="hd-note">Aucune action attribuée sur cet intervalle.</p>'}
 <a class="ft-return" href="${squadPath(true,0,idx,'volume')}">Comparer les joueurs →</a></section>`
}
function completeChart(d,mode){
 const gap=Math.ceil(d.duration/60)*60
 const joined=(first,last)=>[...first,...last.map(([t,...rest])=>[t+gap,...rest])]
 const bins=[...d.matchStats.bins,...d.afterBreak.matchStats.bins.map(({from,to})=>({from:gap+from,to:gap+to}))]
 const confirmed=d.departures.filter(r=>d.volume||r[4]!==2)
 return momentum({volume:d.volume,matchStats:{bins},shotLog:joined(d.shotLog,d.afterBreak.shots),departures:joined(confirmed,d.afterBreak.departures.filter(r=>d.volume||r[4]!==2))},mode,0)
}
export function attachBalance(host,d,view,state={}){
 const home=view==='reprise'
 const scope=home||view==='seconde'?2:['premiere','avant'].includes(view)?1:0
 const part=scope===2?halfData(d):d
 let idx=scope===2?state.secondIdx||0:state.idx||0
 let mode=scope===1?'passes':'shots'
 const render=()=>{
   const chart=scope?momentum(part,mode,scope):completeChart(d,mode)
   const heading=home?'':`<div class="hd-filters ft-head"><h2>Statistiques détaillées</h2>${halfNav(scope)}</div>`
   if(!scope){
     const details=(title,href,sides,txt)=>`<div><h3>${title}</h3><span>${sides[0].passes} passes d’Hégenheim · ${sides[1].passes} de Sierentz</span><p>${txt}</p><a href="#stats/${href}">Détail de la ${title.toLowerCase()} →</a></div>`
     host.innerHTML=chart+heading+matchOverview(d)+`<section class="hd-box ft-period-cards">
     ${details('Première mi-temps','premiere',d.periods[0].sides,'Tirs, passes, couloirs et positions individuelles.')}
     ${details('Deuxième mi-temps','seconde',d.afterBreak.periods[0].sides,'Tirs, passes, couloirs, cartes et échanges. Relevé partiel.')}</section>`
     if(view==='joueurs'){
       host.querySelector('.hd-all-players').focus({preventScroll:true})
       host.querySelector('.hd-all-players').scrollIntoView()
     }
     return
   }
   const sides=part.matchStats.periods[idx]
   const count=k=>sides.reduce((n,r)=>n+(r[k]||0),0)
   const note=d.volume?`<p class="second-note"><b>${count('passes')} départs estimés</b> · ${count('checked')} relus et ${count('candidates')} possibles. Les flèches ne couvrent que les trajets localisés.</p>`:scope===2?`<p class="second-note"><b>Relevé partiel</b> · ${count('passes')} passes retrouvées, dont ${count('namedPasses')} avec un passeur identifié.${part.assisted?` Pour ${count('probable')} autres, le dossard est probable.`:''} Les séquences sans observation restent inconnues.</p>`:''
   if(home){
     const rows=[[d.volume?'Passes estimées':'Passes relevées','passes'],['Réussies','completed'],['Manquées','failed'],['Issues inconnues','unknown'],['Tirs','shots'],['Cadrés confirmés','onTarget']]
     host.innerHTML=chart+`<div class="hd-filters ft-head"><h2>Le match</h2>${squadHalves('#match','#match/seconde',true)}</div>
       <div class="hd-filters ft-subfilter"><strong>Deuxième mi-temps</strong>${quarterNav(part,idx)}</div>${note}
       <div class="hd-columns hd-full-stats"><div class="hd-stack"><section class="hd-box hd-breakdown"><h2>Comparaison des équipes</h2>${sideLabels(d)}${rows.map(a=>statLine(sides,...a)).join('')}
       <a class="ft-return" href="#stats/seconde">Statistiques détaillées →</a></section>${shotTable(part,idx)}</div>
       <div class="hd-stack">${spatialPanel(part,idx)}${secondLeaders(part,idx)}${intervals(part,idx)}</div></div>`
     drawSpatial(host,part,idx)
     return
   }
   host.innerHTML=chart+heading+`<div class="hd-filters ft-subfilter"><strong>Détail · ${scope===2?'2e':'1re'} mi-temps</strong>${quarterNav(part,idx)}</div>${note}
   <div class="hd-columns hd-full-stats">${detailed(part,idx)}</div>
   ${part.volume?progressPanel(part,[0,1].map(c=>part.info.filter(e=>e.row[1]===c&&e.row[0]>=part.periods[idx].from&&e.row[0]<part.periods[idx].to)),scope):''}`
   if(scope===2||part.volume)drawSpatial(host,part,idx)
 }
 host.onclick=e=>{
   const change=e.target.closest('[data-whole-team]')
   if(change){
     host.querySelectorAll('[data-whole-team]').forEach(b=>b.setAttribute('aria-pressed',String(change===b)))
     host.querySelector('[data-whole-table]').innerHTML=matchPlayers([d,halfData(d)],+change.dataset.wholeTeam)
     return
   }
   const period=e.target.closest('button[data-period]'),metric=e.target.closest('button[data-momentum]')
   if(!metric&&!period)return
   if(period){
     idx=+period.dataset.period
     if(scope===2)state.secondIdx=idx
     else state.idx=idx
     render()
     host.querySelector('[data-period="'+idx+'"]').focus({preventScroll:true})
   }else{
     mode=metric.dataset.momentum
     host.querySelector('.mom').outerHTML=scope?momentum(part,mode,scope):completeChart(d,mode)
     host.querySelector('[data-momentum="'+mode+'"]').focus({preventScroll:true})
   }
 }
 render()
}
function squadHalves(first,last,second){
 return `<div class="hd-periods hd-halves" role="group" aria-label="Mi-temps des joueurs"><a href="${first}" ${second?'':'aria-current="page"'}>1re mi-temps</a><a href="${last}" ${second?'aria-current="page"':''}>2e mi-temps</a></div>`
}
export function attachSecondSquad(host,d,side,number,interval,state={}){
 const data=halfData(d)
 let which=+side===1?1:0,idx=/^[0-3]$/.test(interval)?+interval:0
 const kit=+number||null
 let group=kit?null:comparisonGroup(state.comparisonGroup)
 const directory=()=>squadPath(true,which,idx,group)
 const render=()=>{
   const team=data.individual[idx][which]
   const player=team.find(r=>r.number===kit)
   const first=player&&d.individual[0][which].some(p=>p.number===kit)?playerPath(d,which,kit,0,''):d.directoryUrl||squadPath(false,which,0,group)
   const firstLabel=player?'Fiche du joueur':'Joueurs'
   const list=directory()
   state.onDirectory?.(list)
   const target=player?playerPath(data,which,kit,idx):list
   const back=player?`<a class="hd-back" href="${list}">Tous les joueurs</a>`:''
   const header=`${back}<div class="hd-filters ft-head"><div class="hd-filter-heading"><h2>${firstLabel}</h2>${player?'':compareToggle(!!group,'Voir la liste')}</div>${squadHalves(first,target,true)}</div>
   <div class="hd-filters ft-subfilter"><strong>Deuxième mi-temps</strong>${quarterNav(data,idx)}</div>`
   const total=data.periods[idx].sides[which]
   const info=data.volume?`<p class="second-note"><b>${total.passes} départs estimés</b> pour ${which?'Sierentz':'Hégenheim'}, dont ${total.candidates} gestes possibles. Les attributions par position restent approximatives.</p>`:`<p class="second-note"><b>Relevé partiel</b> · ${total.namedPasses||0} passes attribuées sur ${total.passes||0} relevées pour ${which?'Sierentz':'Hégenheim'}.${data.assisted?' Les ajouts marqués d’un astérisque correspondent aux dossards probables.':''} Un tiret indique une donnée non documentée.</p>`
   const profile=r=>playerPath(data,which,r.number,idx)
   if(!player){
     if(group){
       host.innerHTML=header+info+`<div class="hd-columns">${squad(data,idx,which,group)}</div>`
       return
     }
     const row=r=>`<tr><th scope="row"><a href="${profile(r)}"><span class="hd-number ${clubColor(which)}">${r.number}</span>${givenName(d,which,r.number)||'N° '+r.number}</a></th>${summaryFields.map(([k])=>`<td class="k-${k}">${metric(r,k)}</td>`).join('')}</tr>`
     host.innerHTML=header+info+`<section class="hd-box second-table">${teamTabs(data,which,'data-side')}<div tabindex="0" role="region" aria-label="Statistiques par joueur"><table>
     <thead><tr><th scope="col">Joueur</th>${summaryFields.map(([key,label])=>`<th scope="col" class="k-${key}">${key==='passes'?'Passes':label}</th>`).join('')}</tr></thead><tbody>${team.map(row).join('')}</tbody></table></div>
     <a class="ft-return" href="#stats/seconde">Détail de la deuxième mi-temps →</a></section>`
     return
   }
   const timeline=[]
   const {from,to}=data.periods[idx]
   for(const [t,c,n,out,status,dest,cross,shot]of data.departures){
     if(t<from||t>=to||c!==which)continue
     if(n===kit)timeline.push([t,cross?'Centre':'Passe',(status===2?'Geste possible · ':status?data.volume?'Passeur estimé · ':'Dossard probable · ':'')+['Manquée','Réussie','Issue inconnue'][out]+(shot!==null?' · avant tir':'')])
     if(dest===kit)timeline.push([t,'Passe reçue',n?'De '+playerLabel(d,c,n)+(status?' · probable':''):'Passeur inconnu'])
   }
   for(const [t,c,n,out]of data.shots)if(t>=from&&t<to&&c===which&&n===kit)timeline.push([t,'Tir',finishes[out]])
   const actions=timeline.sort((a,b)=>a[0]-b[0]).map(([t,type,what])=>`<li><time>${periodClock(data,t)}</time><strong>${type}</strong><span>${what}</span></li>`).join('')
   const stakes=data.shots.filter(([t,c,n,out,a])=>t>=from&&t<to&&c===which&&out==='goal'&&(n===kit||a===kit))
   const highlight=stakes.map(([t,c,n])=>`<aside class="ft-highlight"><strong>${n===kit?'But':'Passe décisive'} · ${periodClock(data,t)}</strong><span>${n===kit?'Sur le centre de Tevairoa':'Pour Alexis au second poteau'}</span></aside>`).join('')
   const stats=[['passes',data.volume?'Passes estimées':'Passes relevées'],['completed','Réussies'],['failed','Manquées'],['unknown','Issue inconnue'],['accuracy','Réussies / issues connues'],['received','Passes reçues'],['beforeShot','Avant un tir'],['helpers','Passes décisives'],['shots','Tirs'],['onTarget','Tirs cadrés'],['goals','Buts'],['count','Positions relevées']]
   host.innerHTML=header+highlight+info+`<div class="hd-columns hd-full-stats">
   <section class="hd-box hd-details"><h2><span class="hd-number ${clubColor(which)}">${kit}</span>${givenName(d,which,kit)||'N° '+kit} · ${esc(clubName(d.teams[which].name))}</h2>
   <a class="ft-return" href="#placement/${which}/${kit}/${idx?idx+5:2}">Placement en deuxième mi-temps →</a>${playerBalance(player)}<dl>${stats.map(([k,label])=>`<div><dt>${label}</dt><dd>${metric(player,k,true)}</dd></div>`).join('')}</dl>${passingBreakdown(player)}</section>
   <div class="hd-stack">${spatialPanel(data,idx,which,kit)}<section class="hd-box second-actions"><h2>${data.volume?'Actions et estimations':player.probable?'Actions et dossards probables':'Actions identifiées'}</h2>
   ${actions?'<ol>'+actions+'</ol>':'<p class="hd-note">Aucune action attribuée au joueur dans ce relevé.</p>'}
   <p class="hd-note">Les passes sont datées au départ du ballon. ${data.volume?'Les réceptions peuvent être déduites de la passe suivante.':'Les gestes sans numéro fiable restent sur la carte de l’équipe.'}</p>
   <a class="ft-return" href="#stats/seconde">Statistiques de la deuxième mi-temps →</a></section>
   ${connections(data,idx,which,player)}</div></div>`
   drawSpatial(host,data,idx)
 }
 host.onclick=e=>{
   const target=e.target.closest('button[data-period],button[data-side],button[data-compare],button[data-group-key]')
   if(!target)return
   const {period,side,groupKey}=target.dataset
   let focus='[data-compare]'
   if(period!==undefined){idx=+period;focus='[data-period="'+idx+'"]'}
   else if(side!==undefined){which=+side;focus='[data-side="'+which+'"]'}
   else if(groupKey){group=groupKey;focus='[data-group-key="'+group+'"]'}
   else group=group?null:'volume'
   history.replaceState(null,'',kit?playerPath(data,which,kit,idx):directory())
   render()
   host.querySelector(focus).focus({preventScroll:true})
 }
 render()
}

export function summary(){
 return '<div class="hd-report"></div>'
}
export function attachReport(host,data,page='match',state={}){
 let {idx=0,which=0,number=4,points=false,byTeam=false,mapTeam=0,sort='number'}=state
 let compare=page==='joueurs'&&!!comparisonGroup(state.comparisonGroup)
 let group=compare?state.comparisonGroup:'volume'
 let passing=!!data.passArrows&&state.passing!==false
 let result=0,chosen=null,mode='passes',broad=true
 const showMomentum=data.matchStats&&data.departures&&(page==='match'||page==='stats')
 const setRoute=()=>{
   if(page==='joueur')history.replaceState(null,'',playerPath(data,which,number,idx,passing?'passes':'presence'))
   if(page==='joueurs')history.replaceState(null,'',squadPath(false,which,idx,compare&&group))
   if(page==='match')state.onMap?.(byTeam,mapTeam)
 }
 const resetSelection=()=>{result=0;chosen=null}
 const draw=()=>{
   const p=data.periods[idx],team=data.individual[idx][which]
   const r=team.find(v=>v.number===number)||team.find(v=>v.passes)||team[0]
   number=r.number
   const map=page==='match'&&byTeam?collectiveReport(p,mapTeam):null
   const url=state.profileUrl?state.profileUrl(which,r.number,idx):playerPath(data,which,number,idx,passing?'passes':'presence')
   const list=squadPath(false,which,idx,compare&&group)
   if(page==='joueur'||page==='joueurs')state.onDirectory?.(list)
   const heading={match:'Première mi-temps',stats:'Détail · 1re mi-temps',joueurs:'Joueurs',joueur:'Fiche · 1re mi-temps'}[page]
   let content
   if(page==='stats')content=detailed(data,idx)
   else if(page==='joueurs')content=compare?squad(data,idx,which,group):playerBoard(data,idx,which,r,points,passing,result,chosen,broad,sort)
   else if(page==='joueur')content=pitch(data,idx,which,r,'',points,passing,result,chosen,broad)+individualStats(data,which,r,idx)+connections(data,idx,which,r)
   else content=(map?collectivePitch(data,idx,mapTeam,map):pitch(data,idx,which,r,url,points,passing,result,chosen,broad))+comparison(data,idx,false)
   const halves=page==='match'&&!data.privateView&&data.afterBreak?.departures?squadHalves('#match','#match/seconde',false):
     !data.privateView&&data.afterBreak?.departures&&['joueurs','joueur'].includes(page)?
     squadHalves(page==='joueur'?url:list,page==='joueur'?'#joueur/'+which+'/'+r.number+'/seconde/0':squadPath(true,which,0,compare&&group),false):''
   const switcher=page==='joueurs'?compareToggle(compare,'Voir les cartes'):''
   host.innerHTML=`${showMomentum?momentum(data,mode):''}${page==='joueur'?`<a class="hd-back" href="${list}">Tous les joueurs</a>`:''}${page==='joueur'?highlights(data,which,r):''}${halves?'<div class="second-switch">'+(page==='match'?'<h2>Le match</h2>':'')+halves+'</div>':''}<div class="hd-filters"><div class="hd-filter-heading"><h2>${heading}</h2>${page==='stats'?'<a class="ft-return" href="#stats">Bilan du match ↗</a>':''}${page==='joueurs'&&!compare?'<button type="button" class="hd-to-list" data-to-list>Liste des joueurs <span aria-hidden="true">↓</span></button>':''}${switcher}</div><div class="hd-periods" role="group" aria-label="Période analysée">${data.periods.map((v,i)=>`<button data-period="${i}" ${i===0?'aria-label="Mi-temps entière"':''} aria-pressed="${idx===i}">${i===0?'Mi-temps':esc(v.label)}</button>`).join('')}</div></div>
   <div class="hd-columns${page==='stats'?' hd-full-stats':page==='joueurs'&&!compare?' hd-directory':''}">${content}</div>`
   state.onPeriod?.(idx)
   const canvas=host.querySelector('canvas')
   if(canvas)paint(canvas,map||r,map?false:points)
 }
 host.onchange=e=>{
   if(e.target.matches('[data-isolate]')){
     chosen=e.target.value===''?null:Number(e.target.value)
     draw()
     host.querySelector('[data-isolate]').focus({preventScroll:true})
     return
   }
   if(!e.target.matches('[data-pick]'))return
   result=0;chosen=null
   ;[which,number]=e.target.value.split('-').map(Number)
   Object.assign(state,{which,number})
   if(page==='joueur'||page==='joueurs')setRoute()
   if(page==='joueur')document.title='HEGDATA · N° '+number+' · FC Hégenheim – FC Sierentz Kappelen'
   draw()
   host.querySelector('[data-pick]').focus({preventScroll:true})
 }
 host.onclick=e=>{
   const metricButton=e.target.closest('[data-momentum]')
   if(metricButton){
     mode=metricButton.dataset.momentum
     host.querySelector('.mom').outerHTML=momentum(data,mode)
     host.querySelector('[data-momentum="'+mode+'"]').focus({preventScroll:true})
     return
   }
   if(e.target.closest('[data-to-list]')){
     host.querySelector('.hd-roster').scrollIntoView({block:'start'})
     host.querySelector('[data-side][aria-pressed=true]').focus({preventScroll:true})
     return
   }
   if(e.target.closest('[data-compare]')){
     compare=!compare;resetSelection();setRoute()
     draw()
     host.querySelector('[data-compare]').focus({preventScroll:true})
     return
   }
   const sortBy=e.target.closest('[data-sort]')
   if(sortBy){
     sort=sortBy.dataset.sort;state.sort=sort;draw()
     host.querySelector('[data-sort="'+sort+'"]').focus({preventScroll:true})
     return
   }
   const kit=e.target.closest('[data-kit]')
   if(kit){
     number=Number(kit.dataset.kit);resetSelection()
     passing=true;Object.assign(state,{number,which,passing})
     draw()
     if(matchMedia('(max-width: 800px)').matches){
       host.querySelector('.hd-pitch').scrollIntoView({block:'start'})
       host.querySelector('[data-view="passes"]').focus({preventScroll:true})
     }else host.querySelector('[data-kit="'+number+'"]').focus({preventScroll:true})
     return
   }
   const level=e.target.closest('[data-broad]')
   if(level){
     broad=level.dataset.broad==='1';result=0;chosen=null
     draw()
     host.querySelector('[data-broad="'+Number(broad)+'"]').focus({preventScroll:true})
     return
   }
   const time=e.target.closest('[data-time-index]')
   if(time){
     const n=Number(time.dataset.timeIndex)
     chosen=chosen===n?null:n
     draw()
     host.querySelector('[data-time-index="'+n+'"]').focus({preventScroll:true})
     return
   }
   const arrow=e.target.closest('[data-vector]')
   if(arrow){
     const key=Number(arrow.dataset.vector)
     chosen=chosen===key?null:key
     draw()
     return
   }
   const selection=e.target.closest('button[data-view],button[data-result]')
   if(selection){
     const key=selection.hasAttribute('data-view')?'data-view':'data-result'
     const value=selection.getAttribute(key)
     chosen=null
     if(key==='data-view'){
       byTeam=value==='team'
       if(!byTeam)passing=value==='passes'
       else if(!host.querySelector('.hd-collective'))mapTeam=which
       Object.assign(state,{passing,byTeam,mapTeam})
       result=0;setRoute()
     }else result=Number(value)
     draw()
     host.querySelector('['+key+'="'+value+'"]').focus({preventScroll:true})
     return
   }
   const mapButton=e.target.closest('button[data-map-team]')
   if(mapButton){
     mapTeam=Number(mapButton.dataset.mapTeam)
     state.mapTeam=mapTeam
     setRoute();draw()
     host.querySelector('[data-map-team="'+mapTeam+'"]').focus({preventScroll:true})
     return
   }
   if(e.target.closest('[data-density]')){
     points=!points
     state.points=points
     draw()
     host.querySelector('[data-density]').focus({preventScroll:true})
     return
   }
   const step=e.target.closest('button[data-step]')
   if(step){
     const select=host.querySelector('[data-pick]')
     const roster=[...select.selectedOptions[0].parentElement.children]
     const target=(roster.indexOf(select.selectedOptions[0])+Number(step.dataset.step)+roster.length)%roster.length
     select.value=roster[target].value
     select.dispatchEvent(new Event('change',{bubbles:true}))
     host.querySelector('[data-step="'+step.dataset.step+'"]').focus({preventScroll:true})
     return
   }
   const b=e.target.closest('button[data-side],button[data-period],button[data-group-key]')
   if(!b)return
   if(b.hasAttribute('data-side')){
     const next=Number(b.dataset.side)
     if(next!==which){
       which=next;resetSelection()
       number=data.individual[idx][which].reduce((best,p)=>((p.passes||0)+p.extra>(best.passes||0)+best.extra?p:best)).number
       passing=!!data.passArrows;Object.assign(state,{number,passing})
     }
   }
   else if(b.hasAttribute('data-period')){idx=Number(b.dataset.period);result=0;chosen=null}
   else group=b.dataset.groupKey
   const attr=b.hasAttribute('data-side')?'data-side':b.hasAttribute('data-period')?'data-period':'data-group-key'
   Object.assign(state,{idx,which})
   if(page==='joueur'||page==='joueurs')setRoute()
   draw()
   host.querySelector('['+attr+'="'+b.getAttribute(attr)+'"]').focus({preventScroll:true})
 }
 draw()
}
// Durées voisines pondérées, échelle fixe entre dossards. Les points restent visibles.
function paint(canvas,r,points){
 const ctx=canvas.getContext('2d')
 const W=440,H=280,layer=document.createElement('canvas')
 layer.width=W;layer.height=H
 const c=layer.getContext('2d'),image=c.createImageData(W,H),field=new Float32Array(W*H)
 const xFor=x=>10+4.2*x,yFor=y=>6+2.68*y
 // Sur les cartes d’équipe, même échelle de densité relative pour chaque club et période.
 const sigma=r.collective?11.2:8,radius=Math.ceil(3*sigma)
 const intensity=r.collective?6/(.025*(r.halves[0]+r.halves[1]||1)):.6
 if(!points&&r.count>=10)for(const [x,y,t] of r.spots){
   const u=xFor(x),v=yFor(y)
   for(let j=Math.max(6,Math.floor(v-radius));j<Math.min(274,v+radius+1);j++)
    for(let i=Math.max(10,Math.floor(u-radius));i<Math.min(430,u+radius+1);i++)
      field[j*W+i]+=t*Math.exp(-((i-u)**2+(j-v)**2)/(2*sigma*sigma))
 }
 const ramp=[[15,100,72],[15,153,95],[60,203,111],[158,219,77],[251,218,74],[255,144,36],[234,48,29]]
 for(let n=0;n<field.length;n++){
   const level=Math.min(5.999,intensity*field[n]),i=Math.floor(level)
   const stripe=Math.floor(((n%W)-10)/35)%2===0 ? 1 : .92
   for(let k=0;k<3;k++)image.data[4*n+k]=(ramp[i][k]+(level-i)*(ramp[i+1][k]-ramp[i][k]))*(level<1?stripe+(1-stripe)*level:1)
   image.data[4*n+3]=255
 }
 c.putImageData(image,0,0)
 ctx.drawImage(layer,0,0,canvas.width,canvas.height)
 if(r.collective)return
 ctx.fillStyle='white';ctx.lineWidth=1.65;ctx.strokeStyle='#143932'
 for(const [x,y] of r.spots){
   ctx.beginPath();ctx.arc(xFor(x)*2,yFor(y)*2,points||r.count<10?5:3.1,0,2*Math.PI);ctx.fill();ctx.stroke()
 }
}
