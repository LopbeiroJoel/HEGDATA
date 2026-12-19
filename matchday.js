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
 const events=shots?d.shotLog:d.departures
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
 const period=['Match','Avant la pause','Après la pause'][scope]
 return `<section class="mom" aria-label="Momentum · ${period}">
 <div class="mom-title"><h2>Momentum <small>${period}</small></h2><div role="group" aria-label="Indicateur du momentum">
 <button type="button" data-momentum="passes" aria-pressed="${!shots}">Passes</button><button type="button" data-momentum="shots" aria-pressed="${shots}">Tirs</button></div></div>
 <div class="mom-scope"><div class="mom-teams">${team(0)}${team(1)}</div>
 <div class="mom-chart${shots?' mom-shots':''}" role="img" aria-label="${shots?'Tirs relevés':'Départs de passe, gestes probables inclus'}. Hégenheim en haut, Sierentz en bas. ${period}.">${bars}</div></div></section>`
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
   return `<div class="hd-stat"><div><b>${fr(a)}</b><span>${title}</span><b>${fr(b)}</b></div>${bars}</div>`
 }).join('')
 return `<section class="hd-box hd-compare"><h2>Première mi-temps${idx?` <small>${esc(d.periods[idx].label)}</small>`:''}</h2>${sideLabels(d)}${rows}
 ${d.afterBreak&&!d.privateView?'<a class="ft-return" href="#stats">Bilan des deux mi-temps →</a>':''}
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
function playingField(label,empty='',arrows=null){
 return `<div class="hd-field" role="img" aria-label="${label} Hégenheim défend à gauche.">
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
function passGlyph(row,index,side,chosen){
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
 const strict=d.passArrows[idx][which].filter(a=>a[0]===r.number)
 const added=(d.departures||[]).filter(([time,club,n,,,x])=>club===which&&n===r.number&&time>=from&&time<to&&x!=null)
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
 const count=all.length===1?'1 passe tracée':all.length+' passes tracées'
 const note=broad?`${count}${r.extra?', dont '+r.extra+' à vérifier. L’astérisque et le cercle creux signalent un départ probable.':'.'}`:`${count} sur ${r.passes||0} ${r.passes===1?'passe attribuée':'passes attribuées'}.${r.unknown?' Issue inconnue pour '+r.unknown+' passe'+(r.unknown>1?'s':'')+'.':''}`
 const toggle=`<div class="hd-breadth" role="group" aria-label="Niveau de vérification"><button data-broad="1" aria-pressed="${broad}">Vue élargie · ${strict.length+added.length}</button><button data-broad="0" aria-pressed="${!broad}">Issue et auteur connus · ${strict.length}</button></div>`
 const timeline=visible.map(([a,i])=>`<button type="button" data-time-index="${i}" aria-label="${passDescription(a,which)}" title="${passDescription(a,which)}" aria-pressed="${i===chosen}"><i class="outcome-${a[1]}${a[9]?' maybe':''}"></i>${gameClock(a[8])}${a[9]?' *':''}</button>`).join('')
 return toggle+`<div class="hd-actions" role="group" aria-label="Résultat des passes">${filters}</div>
 ${playingField(label,visible.length?'':msg,paths)}
 <div class="hd-key"><span>${attack}</span>${visible.length?`<label class="hd-isolate"><span class="hd-reader">Isoler une passe</span><select data-isolate aria-label="Isoler une passe"><option value="">${visible.length===1?'Un tracé':'Tous les tracés ('+visible.length+')'}</option>${visible.map(([a,i])=>`<option value="${i}" ${chosen===i?'selected':''}>${passDescription(a,which)}</option>`).join('')}</select></label>`:''}</div>
 ${timeline?`<div class="hd-clock-list" role="group" aria-label="Heures de départ">${timeline}</div>`:''}
 <div class="hd-coverage"><p class="hd-note" aria-live="polite">${chosen!==null?passDescription(all[chosen],which)+'. ':''}${note}${visible.some(([a])=>a[7])?' Une diagonale vers la touche reste à vérifier.':''}${all.length?' Sélectionnez un horaire ou une flèche pour isoler le geste. Positions approximatives.':''}</p></div>`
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
 <div class="hd-coverage"><p class="hd-note" aria-live="polite">${note}${r.count&&r.sampleMinutes<=3?' · Échantillon trop court pour dégager une zone habituelle.':''}</p>${footer}</div></section>`
}
const fields=[
 ['passes','Comptées','Passes comptées'],['extra','À vérifier','Départs à vérifier'],['completed','Réussies','Passes réussies'],
 ['accuracy','Réussite','Réussies / issues connues'],['failed','Manquées','Passes manquées'],['unknown','Inconnues','Issue inconnue'],
 ['received','Reçues','Passes reçues'],['beforeShot','Avant tir','Passes avant tir'],['shots','Tirs','Tirs relevés'],
 ['onTarget','Cadrés','Tirs cadrés'],['goals','Buts','Buts en 1re mi-temps'],['count','Positions','Positions relevées']
]
function metric(r,k,detail=false){
 if(k==='accuracy'){
   const known=(r.completed||0)+(r.failed||0)
   if(!known)return '—'
   const pct=known>=10&&r.accuracy!=null?'<small>'+fr(r.accuracy)+' %</small>':''
   return '<span class="hd-ratio">'+r.completed+'/'+known+pct+'</span>'
 }
 return r[k]==null?'—':fr(r[k])
}
function individualStats(d,which,r){
 return `<section class="hd-box hd-details"><h2><span class="hd-number ${clubColor(which)}">${r.number}</span>${givenName(d,which,r.number)||'N° '+r.number} · ${esc(clubName(d.teams[which].name))}</h2>
 <dl>${fields.map(([key,,label])=>`<div><dt>${label}</dt><dd>${metric(r,key,true)}</dd></div>`).join('')}</dl>
 <p class="hd-note">Les départs à vérifier restent hors du total compté. Un tiret indique une valeur non documentée. La réussite indique les passes réussies sur celles dont l’issue est connue. Le pourcentage apparaît à partir de 10 issues connues.</p></section>`
}
function connections(d,idx,which,r){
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
 ${sorted.map(([other,[sent,got]])=>`<tr><th scope="row"><a href="#joueur/${which}/${other}">${playerLabel(d,which,other)}</a></th><td>${sent||'—'}</td><td>${got||'—'}</td></tr>`).join('')}
 ${missing.some(n=>n>0)?`<tr class="hd-partial"><th scope="row">Partenaire non identifié</th><td>${missing[0]||'—'}</td><td>${missing[1]||'—'}</td></tr>`:''}</tbody></table>
 <p class="hd-note">Les passes sans partenaire identifié restent dans les totaux du joueur.</p>`:'<p class="hd-note">Aucun échange avec deux dossards identifiés sur cette période.</p>'}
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
   return `<button type="button" class="hd-roster-row ${clubColor(which)}" data-kit="${p.number}" aria-pressed="${p.number===r.number}" aria-label="${playerLabel(d,which,p.number)} · ${total} tracés">
   <span><span class="hd-number">${p.number}</span>${name}</span>
   <span class="hd-meter"><i aria-hidden="true"><i style="width:${100*(p.passes||0)/max}%"></i><i style="width:${100*p.extra/max}%"></i></i>${total||'—'}</span>
   <span>${p.shots??'—'}</span></button>`
 }
 return `<section class="hd-box hd-roster" aria-label="Joueurs de ${esc(clubName(d.teams[which].name))}">
 ${teamTabs(d,which,'data-side')}
 <div class="hd-roster-head" role="group" aria-label="Trier les joueurs">${head('number','Joueur')}${head('traces','Tracés')}${head('shots','Tirs')}</div>
 ${rows.map(row).join('')}
 <div class="hd-roster-key"><span>Départs attribués</span><span>À vérifier</span></div>
 </section>`
}
function playerBoard(d,idx,which,r,points,passing,result,chosen,broad,sort){
 const profile=`#joueur/${which}/${r.number}/${passing?'passes':'presence'}`
 const list=roster(d,idx,which,r,sort)
 const field=pitch(d,idx,which,r,profile,points,passing,result,chosen,broad,true)
 return matchMedia('(max-width: 800px)').matches?field+list:list+field
}
function squad(d,idx,which,group){
 const team=d.individual[idx][which],total=d.periods[idx].sides[which]
 const attributed=team.reduce((v,r)=>v+(r.passes||0),0)
 const unattributed=(total.failed||0)-team.reduce((v,r)=>v+(r.failed||0),0)
 const tracked=team.reduce((v,r)=>v+(r.count||0),0)
 return `<section class="hd-box hd-squad" data-group="${group}">
 <div class="hd-squad-title"><div class="hd-switch" role="group" aria-label="Équipe">${d.teams.map((t,i)=>`<button class="${clubColor(i)}" data-side="${i}" aria-pressed="${i===which}">${esc(clubName(t.name))}</button>`).join('')}</div>
 <p>${total.passes?`${attributed} passes attribuées sur ${total.passes} comptées`:'Aucune passe documentée'}${unattributed>0?`<br><strong>Passes manquées sans passeur identifié · ${unattributed} sur ${total.failed}</strong>`:''}<br>${fr(tracked)} positions avec dossard sur ${fr(total.count)}</p></div>
 <div class="hd-groups" role="group" aria-label="Statistiques affichées">${[['volume','Passes'],['accuracy','Précision'],['links','Échanges'],['shots','Tirs'],['tracking','Suivi']].map(([k,label])=>`<button data-group-key="${k}" aria-pressed="${group===k}">${label}</button>`).join('')}</div>
 <table><caption class="hd-reader">Statistiques individuelles de ${esc(d.teams[which].name)}</caption><thead><tr><th scope="col">Joueur</th>${fields.map(([k,label,desc])=>`<th class="k-${k}" scope="col" title="${desc}">${label}</th>`).join('')}</tr></thead>
 <tbody>${team.map(r=>`<tr><th scope="row"><a href="#joueur/${which}/${r.number}" aria-label="Fiche · ${playerLabel(d,which,r.number)}"><span class="hd-number ${clubColor(which)}">${r.number}</span><span>${givenName(d,which,r.number)||'N° '+r.number}</span></a></th>${fields.map(([k])=>`<td class="k-${k}">${k==='accuracy'&&d.passArrows&&r.completed+r.failed>0?`<a class="hd-vector-link" href="#joueur/${which}/${r.number}/passes" aria-label="Voir les passes de ${playerLabel(d,which,r.number)} · ${r.completed} sur ${r.completed+r.failed}">${metric(r,k)}</a>`:metric(r,k)}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <p class="hd-note">Sélectionnez une fraction pour voir les passes sur le terrain. La réussite indique les passes réussies sur celles dont l’issue est connue. Le pourcentage apparaît à partir de 10 issues connues. Un tiret indique une donnée manquante. Les départs à vérifier sont visibles sur les cartes des joueurs.</p>
 </section>`
}
function intervals(d,idx){
 return `<section class="hd-box hd-intervals"><h2>Passes par période</h2>${sideLabels(d)}<table><thead><tr><th>Période</th><th>Comptées</th><th>Réussies</th></tr></thead><tbody>${d.periods.slice(1).map((p,i)=>`<tr ${idx===i+1?'aria-current="true"':''}><th scope="row">${esc(p.label)}</th>${['passes','completed'].map(k=>`<td>${p.sides.map((s,i)=>`<span class="${clubColor(i)}" aria-label="${esc(d.teams[i].name)} ${fr(s[k])}">${fr(s[k])}</span>`).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="hd-note">Sur toute la première mi-temps, dans l’ordre des équipes.</p></section>`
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
 ${['left','centre','right'].map((k,j)=>`<div style="--fill:${s.mapped ? .12+.75*s[k]/s.mapped:0}"><b>${s.mapped?Math.round(100*s[k]/s.mapped)+' %':'—'}</b><small>${['Gauche','Axe','Droite'][j]}</small></div>`).join('')}</div>`).join('')}</div>`
}
function shotTable(d,idx){
 const {from,to}=d.periods[idx]
 const shots=d.shotLog.filter(([s])=>s>=from&&s<to)
 const row=([s,side,n,helper,inside])=>`<li><time>${gameClock(s)}</time>${crest(side)}<div>${n?`<a href="#joueur/${side}/${n}">${playerLabel(d,side,n)}</a>`:'Sierentz · n° inconnu'}<small>${inside?'Dans la surface':'Hors de la surface'}${helper?' · passe de '+givenName(d,side,helper):''}</small></div><b>Arrêté</b></li>`
 return `<section class="hd-box hd-attempts"><h2>Chronologie des tirs</h2>${shots.length?`<ol>${shots.map(row).join('')}</ol>`:'<p class="hd-note">Aucun tir relevé sur cette tranche.</p>'}</section>`
}
function logbook(d,idx){
 const {from,to}=d.periods[idx]
 const rows=d.departures.filter(([s])=>s>=from&&s<to)
 const base=rows.filter(v=>v[4]!==2).length
 const chart=rows.filter(v=>v[4]===2).length
 const fmt=([s,side,n,outcome,status])=>[gameClock(s),side?'Sierentz':'Hégenheim',n?(givenName(d,side,n)||'N° '+n):'Non identifié',['Manquée','Réussie','Inconnue'][outcome],['Relevée','Dossard probable','Passe probable'][status]]
 const csv=['Temps;Équipe;Passeur;Issue;Statut',...rows.map(r=>fmt(r).join(';'))].join('\r\n')
 const list=d.matchStats.bins.filter(b=>b.from>=from&&b.from<to).map(b=>{
  const group=rows.filter(([s])=>s>=b.from&&s<b.to)
  const items=group.map(r=>{
    const [time,club,player,issue,status]=fmt(r)
    return `<li><time>${time}</time>${crest(r[1])}<span class="hd-reader">${club}</span><div>${r[2]?`<a href="#joueur/${r[1]}/${r[2]}/passes">${player}</a>`:player}${r[4]?`<small>${status}</small>`:''}</div><span>${issue}</span></li>`
  }).join('')
  return `<details><summary>${gameClock(b.from)} – ${gameClock(Math.round(b.to))} <small>${group.length} départs</small></summary><ol>${items}</ol></details>`
 }).join('')
 return `<section class="hd-box hd-register"><h2>Départs de passe</h2><p class="hd-note">${base} passes relevées et ${chart} départs probables. Les gestes sans numéro restent dans la liste. Ouvrez une tranche pour voir les horaires.</p>${list}<a class="hd-download" download="HEGDATA-passes-${idx}.csv" href="data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csv)}">Télécharger le relevé CSV ↓</a></section>`
}
function detailed(d,idx){
 const s=d.matchStats.periods[idx]
 const block=(title,rows,note='',art='',first=false)=>`<section class="hd-box hd-breakdown${first?' hd-compare':''}"><h2>${title}${first?`<small>${esc(d.periods[idx].label)}</small>`:''}</h2>${sideLabels(d)}${art}${rows.map(a=>statLine(s,...a)).join('')}${note?`<p class="hd-note">${note}</p>`:''}</section>`
 const coverage=`${fr(s[0].mapped)} passes d’Hégenheim et ${fr(s[1].mapped)} de Sierentz ont un trajet et une issue connus. Les ratios donnent les réussites sur les tentatives de chaque catégorie.`
 const overall=block('Aperçu du match',[
   ['Passes relevées','passes'],['Autres départs probables','possible'],['Réussite des passes','accuracy'],['Tirs','shots'],['Tirs cadrés','onTarget'],['Arrêts du gardien','saves'],['Centres relevés','crosses'],['Passes avant un tir','beforeShot']
 ],'Les départs probables sont en plus du relevé. La réussite exclut les issues inconnues. Un tiret indique une donnée non documentée.','',true)
 const shots=block('Tirs',[
   ['Tirs cadrés','onTarget'],['Tirs hors cadre','offTarget'],['Tirs bloqués','blocked'],['Dans la surface','insideBox'],['Hors de la surface','outsideBox']
 ])
 const attack=block('Attaque',[
   ['Passes dans le camp adverse','oppositionHalfCompleted','oppositionHalf'],['Passes dans le dernier tiers','finalThirdCompleted','finalThird'],['Entrées dans le dernier tiers','finalThirdEntries'],['Entrées dans la surface','boxEntries'],['Centres réussis','accurateCrosses','knownCrosses'],['Centres sans issue connue','unknownCrosses']
 ],'Une entrée correspond à une passe réussie depuis l’extérieur de la zone. Les centres sont décomptés séparément sur les actions reconnues.')
 const passing=block('Passes',[
   ['Part des passes relevées','passShare'],['Passes réussies','completed'],['Passes manquées','failed'],['Issue inconnue','unknown'],['Dans son camp','ownHalfCompleted','ownHalf'],['Passes courtes','shortCompleted','short'],['Passes moyennes','mediumCompleted','medium'],['Passes longues','completedLong','long']
 ],'La part des passes ne mesure pas la possession. Les longueurs sont approximatives, avec des seuils de 10 et 30 m sur un terrain de référence de 105 × 68 m.')
 const spaces=block('Départs par couloir',[
   ['Vers l’avant','forwardCompleted','forward'],['Latérales','sidewaysCompleted','sideways'],['En retrait','backwardCompleted','backward']
 ],'Chaque équipe attaque vers le haut. '+coverage,laneBoard(s))
 const defence=block('Défense et gardiens',[
   ['Interventions de champ','fieldStops'],['Ballons repris par le gardien','keeperRecoveries'],['Arrêts sur tir','saves']
 ],'Les deux premières lignes concernent la première intervention sur une passe adverse manquée, hors arrêts de jeu.')
 const actors=block('Échanges entre joueurs',[
   ['Passeurs différents','passers'],['Passes avec auteur connu','namedPasses'],['Réceptions attribuées','namedReceivers'],['Deux joueurs identifiés','linked'],['Liaisons distinctes','pairs']
 ],'Une liaison est comptée une fois par sens de passe. Les gestes probables sont séparés du bilan confirmé.')
 return `<div class="hd-stack">${overall}${shots}${shotTable(d,idx)}${attack}${defence}${logbook(d,idx)}</div><div class="hd-stack">${passing}${spaces}${actors}${intervals(d,idx)}
 <details class="hd-box hd-missing"><summary>Données non mesurées</summary><p class="hd-note">Possession, xG, grosses occasions, duels, tacles, fautes, cartons, hors-jeu, corners, courses et distances n’ont pas de relevé fiable pour cette période.</p></details></div>`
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
function matchOverview(d,scope){
 const combined=recordedShots(d).flatMap((a,i)=>a.map(row=>[i+1,...row])).filter(row=>!scope||row[0]===scope)
 const tally=fn=>[0,1].map(side=>combined.filter(([half,t,c,n,kind,pass])=>c===side&&fn(kind,n,pass)).length)
 const item=(label,pair)=>{
   const max=Math.max(...pair,1)
   return `<div class="hd-stat"><div><b>${fr(pair[0])}</b><span>${label}</span><b>${fr(pair[1])}</b></div><div class="hd-track" aria-hidden="true">${pair.map((v,k)=>`<i class="${clubColor(k)}" style="--share:${100*v/max}%"></i>`).join('')}</div></div>`
 }
 const row=([half,t,c,n,out,a])=>{
   const player=n?`<a href="#joueur/${c}/${n}">${playerLabel(d,c,n)}</a>`:(c?'Sierentz':'Hégenheim')
   const helper=out==='goal'&&a?`<small>Centre de <a href="#joueur/0/${a}">${givenName(d,c,a)}</a></small>`:''
   return `<li class="${out==='goal'?'ft-goal':''}"><time>${clockHalf(half,t)}</time>${crest(c)}<div>${player}${helper}</div><span>${finishes[out]}</span></li>`
 }
 const group=half=>`<li class="ft-break">${half===1?'Première':'Deuxième'} mi-temps</li>`+combined.filter(v=>v[0]===half).map(row).join('')
 return `<div class="hd-columns ft-columns">
 <section class="hd-box ft-numbers"><h2>Comparaison des équipes</h2>${sideLabels(d)}
 ${item('Buts',tally(k=>k==='goal'))}
 ${item('Tirs relevés',tally(()=>true))}
 ${item('Cadrés confirmés',tally(k=>['goal','saved','line','target'].includes(k)))}
 ${item('Non cadrés',tally(k=>k==='wide'))}
 ${item('Cadrage incertain',tally(k=>k==='unclear'))}
 ${item('Tireurs identifiés',[0,1].map(side=>new Set(combined.filter(r=>r[2]===side&&r[3]).map(r=>r[3])).size))}
 <p class="hd-note">Les tirs sont ceux retrouvés sur la vidéo. Un sauvetage sur la ligne compte comme un tir cadré.${scope===1?'':' Deux gestes restent à vérifier.'}</p>
 ${scope===1?'':`<details class="ft-check"><summary>Actions à vérifier</summary><p>50:04 · Ballon sur le poteau dans un duel. Le dernier contact est masqué.</p><p>50:42 · Tête possible d’Elias devant un défenseur. Le gardien capte le ballon.</p><p>Ces deux actions sont exclues des totaux.</p></details>`}
 </section>
 <section class="hd-box ft-timeline"><h2>Chronologie des tirs</h2><ol>${scope?group(scope):group(1)+group(2)}</ol></section>
 </div>`
}
export function attachBalance(host,d,view){
 let scope=view==='seconde'?2:view==='avant'?1:0
 let mode='shots'
 const render=()=>{
   const selection=mode==='passes'?1:scope
   const first=recordedShots(d)[0],last=d.afterBreak.shots
   const gap=Math.ceil(d.duration/60)*60
   const groups=(duration,offset)=>Array.from({length:Math.ceil(duration/300)},(_,j)=>({from:offset+j*300,to:offset+Math.min(duration,j*300+300)}))
   const bins=selection===1?groups(d.duration,0):selection===2?groups(d.afterBreak.duration,0):[...groups(d.duration,0),...groups(d.afterBreak.duration,gap)]
   const shots=selection===1?first:selection===2?last:[...first,...last.map(([t,...rest])=>[t+gap,...rest])]
   const chart=momentum({...d,shotLog:shots,matchStats:{bins}},mode,selection)
   const nav=['Match','1re mi-temps','2e mi-temps'].map((s,k)=>`<button type="button" data-half="${k}" aria-pressed="${scope===k}">${s}</button>`).join('')
   const passInfo=scope===1?`<p>Avant la pause, ${fr(d.periods[0].sides[0].passes)} passes ont été relevées pour Hégenheim et ${fr(d.periods[0].sides[1].passes)} pour Sierentz.</p>`:`<p>Le contrôle des passes après la pause ne permet pas de publier un total fiable sur le match. Les cartes et les taux de réussite couvrent la première mi-temps.</p>`
   host.innerHTML=`${chart}<div class="hd-filters ft-head"><h2>Statistiques</h2><div class="hd-periods" role="group" aria-label="Période du bilan">${nav}</div></div>${matchOverview(d,scope)}
   <section class="hd-box ft-passes"><div><h2>Passes et positions</h2>${passInfo}</div><a href="#stats/premiere">Détail de la première mi-temps <span aria-hidden="true">→</span></a></section>`
 }
 host.onclick=e=>{
   const half=e.target.closest('[data-half]'),metric=e.target.closest('[data-momentum]')
   if(!half&&!metric)return
   if(half){
     scope=Number(half.dataset.half)
     if(scope!==1)mode='shots'
     history.replaceState(null,'',['#stats','#stats/avant','#stats/seconde'][scope])
   }else mode=metric.dataset.momentum
   render()
   host.querySelector(half?'[data-half][aria-pressed=true]':'[data-momentum][aria-pressed=true]').focus({preventScroll:true})
 }
 render()
}

export function summary(){
 return '<div class="hd-report"></div>'
}
export function attachReport(host,data,page='match',state={}){
 let {idx=0,which=0,number=4,group='volume',points=false,byTeam=false,mapTeam=0,sort='number',compare=false}=state
 let passing=!!data.passArrows&&state.passing!==false
 let result=0,chosen=null,mode='passes',broad=true
 const showMomentum=data.matchStats&&data.departures&&(page==='match'||page==='stats')
 const setRoute=()=>{
   if(page==='joueur')history.replaceState(null,'',`#joueur/${which}/${number}/${passing?'passes':'presence'}`)
   if(page==='match')state.onMap?.(byTeam,mapTeam)
 }
 const resetSelection=()=>{result=0;chosen=null}
 const draw=()=>{
   const p=data.periods[idx],team=data.individual[idx][which]
   const r=team.find(v=>v.number===number)||team.find(v=>v.passes)||team[0]
   number=r.number
   const map=page==='match'&&byTeam?collectiveReport(p,mapTeam):null
   const url=state.profileUrl?state.profileUrl(which,r.number,idx):`#joueur/${which}/${r.number}/${passing?'passes':'presence'}`
   const heading={match:'Première mi-temps',stats:'Détail · 1re mi-temps',joueurs:'Joueurs',joueur:'Fiche · 1re mi-temps'}[page]
   let content
   if(page==='stats')content=detailed(data,idx)
   else if(page==='joueurs')content=compare?squad(data,idx,which,group):playerBoard(data,idx,which,r,points,passing,result,chosen,broad,sort)
   else if(page==='joueur')content=pitch(data,idx,which,r,'',points,passing,result,chosen,broad)+individualStats(data,which,r)+connections(data,idx,which,r)
   else content=(map?collectivePitch(data,idx,mapTeam,map):pitch(data,idx,which,r,url,points,passing,result,chosen,broad))+comparison(data,idx,false)
   const switcher=page==='joueurs'?`<button type="button" class="hd-compare-toggle" data-compare aria-pressed="${compare}">${compare?'Voir les cartes':'Comparer les joueurs'}</button>`:''
   host.innerHTML=`${showMomentum?momentum(data,mode):''}${page==='joueur'?'<a class="hd-back" href="#joueurs">Tous les joueurs</a>':''}${page==='joueur'?highlights(data,which,r):''}<div class="hd-filters"><div class="hd-filter-heading"><h2>${heading}</h2>${page==='stats'?'<a class="ft-return" href="#stats">Bilan du match ↗</a>':''}${page==='joueurs'&&!compare?'<button type="button" class="hd-to-list" data-to-list>Liste des joueurs <span aria-hidden="true">↓</span></button>':''}${switcher}</div><div class="hd-periods" role="group" aria-label="Période analysée">${data.periods.map((v,i)=>`<button data-period="${i}" ${i===0?'aria-label="Mi-temps entière"':''} aria-pressed="${idx===i}">${i===0?'Mi-temps':esc(v.label)}</button>`).join('')}</div></div>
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
   if(page==='joueur'){setRoute();document.title='HEGDATA · N° '+number+' · FC Hégenheim – FC Sierentz Kappelen'}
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
     compare=!compare;state.compare=compare;resetSelection()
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
   Object.assign(state,{idx,which,group})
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
