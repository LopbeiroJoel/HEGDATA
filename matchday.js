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
export function fixtureHero(data,href=''){
 const date=new Date(data.date+'T12:00:00')
 const dateText=Number.isFinite(date.getTime())?date.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'Date à confirmer'
 const team=i=>`<div class="hd-team">${crest(i)}<strong>${esc(clubName(data.teams[i].name))}</strong></div>`
 const score=data.teams.every(t=>Number.isInteger(t.score))?data.teams.map(t=>t.score).join(' – '):''
 return `<section class="hd-hero" aria-label="Fiche du match">
 <div class="hd-competition"><span>${trophy}${esc(data.competition?.split(' · ')[0]||'Compétition à confirmer')}</span><span>${dateText}</span></div>
 <div class="hd-face">${team(0)}<div class="hd-center"><strong>${score||'1re mi-temps'}</strong>
 <span>${score?'1re mi-temps · ':''}${minutes(data.duration)}</span></div>${team(1)}</div>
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
 return `<section class="hd-box hd-compare"><h2>Statistiques du match${idx?` <small>${esc(d.periods[idx].label)}</small>`:''}</h2>${sideLabels(d)}${rows}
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
 const labels=which===-1?['Camp d’Hégenheim','Camp de Sierentz']:which?['Camp adverse','Son camp']:['Son camp','Camp adverse']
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
function mapHeader(global){
 return `<div class="hd-map-header"><h2>Zones de présence</h2>
 <div class="hd-switch hd-map-switch" role="group" aria-label="Vue de la carte">
 <button type="button" data-map="player" aria-pressed="${!global}">Par joueur</button>
 <button type="button" data-map="global" aria-pressed="${global}">Globale</button></div></div>`
}
// Les deux grilles sont en coordonnées terrain. Un relevé avec dossard est déjà inclus.
function collectiveReport(period,scope){
 const sides=scope===-1?period.sides:[period.sides[scope]]
 const spots=[],halves=[0,0]
 if(!sides.every(s=>s.grid?.length===640))return {count:0,spots,halves,collective:true}
 for(let k=0;k<640;k++){
   const seconds=sides.reduce((sum,s)=>sum+s.grid[k],0)
   if(!(seconds>0))continue
   const x=k%32,y=Math.floor(k/32)
   halves[x<16?0:1]+=seconds
   spots.push([(x+.5)*100/32,(y+.5)*100/20,seconds])
 }
 const count=spots.length?sides.reduce((sum,s)=>sum+(s.count||0),0):0
 return {collective:true,count,spots,halves}
}
function collectivePitch(d,idx,scope,r){
 const names=['Les deux équipes',...d.teams.map(t=>t.name)]
 const controls=names.map((name,i)=>`<button type="button" data-map-team="${i-1}" aria-pressed="${scope===i-1}" aria-label="${esc(clubName(name))}">${i?crest(i-1):''}${i?esc(name.replace(/^FC /,'')):'Les deux'}</button>`).join('')
 const note=r.count?`${fr(r.count)} positions observées, avec ou sans dossard identifié.`:'Aucune position disponible sur cette période.'
 const label=esc(names[scope+1])+', '+esc(d.periods[idx].label)+'. '+note
 const direction=scope===-1?'Les deux équipes':scope===0?'Hégenheim attaque →':'← Sierentz attaque'
 return `<section class="hd-box hd-pitch hd-collective">${mapHeader(true)}
 <div class="hd-map-teams" role="group" aria-label="Équipes sur la carte">${controls}</div>
 ${playingField(label,r.count?'':'Aucune position disponible')}
 ${territory(r,scope)}
 <div class="hd-key"><span>${direction}</span>${r.count?'<span>Faible <i></i> Forte</span>':''}</div>
 <div class="hd-coverage"><p class="hd-note" aria-live="polite">${note} ${r.count?'La couleur indique la concentration des joueurs sur le terrain.':''}</p></div></section>`
}
function passGlyph(row,index,side,chosen){
 const [,ok,x,y,xx,yy]=row
 const sx=2.5+x*1.05,sy=1.5+y*.67,dx=(xx-x)*1.05,dy=(yy-y)*.67
 const length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx)*180/Math.PI
 const tip=Math.min(2.05,length*.32),radius=Math.min(.71,length*.14)
 const shaft=length-tip*.78-radius
 const unit=shaft/(3*Math.max(1,Math.round(shaft/3.15))+2)
 const dash=ok?'':` stroke-dasharray="${2*unit} ${unit}"`
 const cls=ok?'complete':'miss'
 return `<g class="hd-vector ${cls}${chosen!==null&&chosen!==index?' faded':''}" transform="translate(${sx} ${sy}) rotate(${angle})" data-vector="${index}">
 <title>${index+1} · ${passDescription(row,side)}</title>
 <path d="M${radius} 0H${length-tip*.78}" stroke="currentColor" stroke-width=".5" stroke-linecap="round"${dash}/>
 <path d="M0 0H${length}" class="hd-vector-hit" stroke="transparent" stroke-width="3.6" stroke-linecap="round"/>
 <circle r="${radius}" fill="currentColor" stroke="#0a2b27" stroke-width=".22"/>
 <path d="M${length} 0l${-tip} ${-tip*.62}v${tip*1.24}Z" fill="currentColor"/></g>`
}
function passDescription(row,side){
 const [,ok,x,y,xx,yy,target]=row
 const dx=(xx-x)*1.05*(side?-1:1),dy=(yy-y)*.68
 const course=Math.abs(dx)<Math.abs(dy)*.38?'latérale':dx>0?'vers l’avant':'en retrait'
 const width=Math.abs(dy)<Math.abs(dx)*.38?'':(dy<0)!==!!side?' à gauche':' à droite'
 return (ok?'Réussie':'Manquée')+' · '+course+width+(target?' · vers le n° '+target:'')+(row[7]?' · direction à vérifier':'')
}
function passBoard(d,idx,which,r,result,chosen){
 const all=d.passArrows[idx][which].filter(a=>a[0]===r.number)
 const counts=[all.length,all.filter(a=>a[1]).length,all.filter(a=>!a[1]).length]
 const visible=all.map((a,i)=>[a,i]).filter(([a])=>!result||result===(a[1]?1:2))
 const name=playerLabel(d,which,r.number)
 const attack=which?'← Sierentz attaque':'Hégenheim attaque →'
 const filters=['Toutes','Réussies','Manquées'].map((l,i)=>`<button type="button" data-result="${i}" aria-pressed="${i===result}" ${i&&!counts[i]?'disabled':''}>${i?`<svg aria-hidden="true" viewBox="0 0 28 12"><path d="M1 6h21" stroke="currentColor" stroke-width="2.2" ${i===2?'stroke-dasharray="4 3"':''}/><path d="M19 1l8 5-8 5Z" fill="currentColor"/></svg>`:''}${l} <b>${counts[i]}</b></button>`).join('')
 const paths=visible.slice().sort((a,b)=>Number(a[1]===chosen)-Number(b[1]===chosen)).map(([a,i])=>passGlyph(a,i,which,chosen)).join('')
 const label=`${name}, ${esc(d.periods[idx].label)}. ${visible.length} ${visible.length===1?'passe représentée':'passes représentées'}. Traits pleins pour les réussites, tirets pour les échecs.`
 const msg=!r.passes?'Aucune passe attribuée sur cette période':'Aucune passe avec une issue et un trajet connus'
 const count=all.length===1?'1 passe tracée':all.length+' passes tracées'
 const missing=(r.passes||0)-all.length
 const note=all.length||missing?`${count} sur ${r.passes} ${r.passes===1?'passe attribuée':'passes attribuées'}.${r.unknown?' Issue inconnue pour '+r.unknown+' passe'+(r.unknown>1?'s':'')+'.':''}`:''
 return `<div class="hd-actions" role="group" aria-label="Résultat des passes">${filters}</div>
 ${playingField(label,visible.length?'':msg,paths)}
 <div class="hd-key"><span>${attack}</span>${visible.length?`<label class="hd-isolate"><span class="hd-reader">Isoler une passe</span><select data-isolate aria-label="Isoler une passe"><option value="">${visible.length===1?'Un tracé':'Tous les tracés ('+visible.length+')'}</option>${visible.map(([a,i])=>`<option value="${i}" ${chosen===i?'selected':''}>${i+1} · ${passDescription(a,which)}</option>`).join('')}</select></label>`:''}</div>
 <div class="hd-coverage"><p class="hd-note" aria-live="polite">${chosen!==null?passDescription(all[chosen],which)+'. ':''}${note}${visible.some(([a])=>a[7])?' Une diagonale vers la touche reste à vérifier.':''}${all.length?' Le point marque le départ. Sélectionnez une flèche pour l’isoler. Positions approximatives.':''}</p></div>`
}

function pitch(d,idx,which,r,href,points,passing=false,result=0,chosen=null){
 const name=[givenName(d,which,r.number),esc(d.teams[which].name)].filter(Boolean).join(', ')
 const interval=d.periods[idx]
 const pct=100*(r.seconds||0)/(interval.to-interval.from)
 const note=r.count?`${fr(r.count)} ${r.count===1?'relevé':'relevés'} · ${r.seconds<60?Math.round(r.seconds)+' s':minutes(r.seconds)} ${Math.round(r.seconds)===1?'observée':'observées'} (${pct>0&&pct<.1?'&lt; 0,1':fr(pct)} % de la période)${r.sampleMinutes?` · Présence documentée sur ${r.sampleMinutes} des ${Math.ceil((interval.to-interval.from)/60)} minutes`:''}`:'Aucun relevé individuel sur cette période.'
 const legend=r.count>=10&&!points?'<span>0 s <i></i> 10 s et +</span>':'<span>Points relevés</span>'
 const step=(dir,text)=>`<button data-step="${dir}" type="button" aria-label="${text}" title="${text}"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="${dir===1?'M6 3l5 5-5 5':'M10 3L5 8l5 5'}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`
 const options=d.passArrows?`<div class="hd-switch hd-player-switch" role="group" aria-label="Carte du joueur"><button type="button" data-view="heat" aria-pressed="${!passing}">Présence</button><button type="button" data-view="passes" aria-pressed="${passing}">Passes</button></div>`:'<h2>Présence individuelle</h2>'
 const top=`<section class="hd-box hd-pitch${passing?' hd-passing':''}">${href?mapHeader(false):'<div class="hd-pitch-title">'+options}
 <div class="hd-player-nav">${step(-1,'Joueur précédent')}${picker(d,idx,which,r)}${step(1,'Joueur suivant')}</div>${href?'':'</div>'}`
 if(passing)return top+passBoard(d,idx,which,r,result,chosen)+'</section>'
 return `${top}
 ${playingField(`${name}, numéro ${r.number}. ${note}`,r.count?'':'Aucune position attribuée à ce joueur')}
 ${territory(r,which)}
 <div class="hd-key"><span>${which?'← Sierentz attaque':'Hégenheim attaque →'}</span>${r.count?legend:''}${r.count>=10?`<button type="button" class="hd-map-mode" data-density aria-label="${points?'Voir la densité sur le terrain':'Points seuls sur le terrain'}">${points?'Voir la densité':'Points seuls'}</button>`:''}</div>
 <div class="hd-coverage"><p class="hd-note" aria-live="polite">${note}${r.count&&r.sampleMinutes<=3?' · Échantillon trop court pour dégager une zone habituelle.':''}</p>${href?`<a href="${esc(href)}">Fiche du n° ${r.number}</a>`:'<a href="#global">Carte globale du match</a>'}</div></section>`
}
const fields=[
 ['passes','Comptées','Passes comptées'],['estimate','Estimées','Passes estimées'],['completed','Réussies','Passes réussies'],
 ['accuracy','Réussite','Réussies / issues connues'],['failed','Manquées','Passes manquées'],['unknown','Inconnues','Issue inconnue'],
 ['received','Reçues','Passes reçues'],['beforeShot','Avant tir','Passes avant tir'],['shots','Tirs','Tirs relevés'],
 ['onTarget','Cadrés','Tirs cadrés'],['goals','Buts','Buts relevés'],['count','Positions','Positions relevées']
]
function metric(r,k,detail=false){
 if(k==='estimate'){
   const v=r.estimate
   return v?`≈ ${fr(v.total)}${v.indirect?' *':''}${detail?` <small>(${fr(v.low)} – ${fr(v.high)})</small>`:''}`:'—'
 }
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
 <p class="hd-note">${r.estimate?.indirect?'* Estimation indirecte fondée sur les réceptions et la part moyenne de passes non attribuées. ':''}Un tiret indique une valeur non documentée. La réussite indique les passes réussies sur celles dont l’issue est connue. Le pourcentage apparaît à partir de 10 issues connues.</p></section>`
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
 <p class="hd-note">Sélectionnez une fraction pour voir les passes sur le terrain. La réussite indique les passes réussies sur celles dont l’issue est connue. Le pourcentage apparaît à partir de 10 issues connues. Un tiret indique une donnée manquante.${team.some(p=>p.estimate?.indirect)?' * Estimation indirecte, sans passe attribuée au départ.':''}</p>
 </section>`
}
function intervals(d,idx){
 return `<section class="hd-box hd-intervals"><h2>Passes par période</h2>${sideLabels(d)}<table><thead><tr><th>Période</th><th>Comptées</th><th>Réussies</th></tr></thead><tbody>${d.periods.slice(1).map((p,i)=>`<tr ${idx===i+1?'aria-current="true"':''}><th scope="row">${esc(p.label)}</th>${['passes','completed'].map(k=>`<td>${p.sides.map((s,i)=>`<span class="${clubColor(i)}" aria-label="${esc(d.teams[i].name)} ${fr(s[k])}">${fr(s[k])}</span>`).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="hd-note">Sur toute la première mi-temps, dans l’ordre des équipes.</p></section>`
}
function projection(d){
 const sides=d.periods[0].sides
 if(sides.some(s=>!Number.isFinite(s.estimate?.total)))return ''
 return `<section class="hd-box hd-estimate"><h2>Estimation des passes</h2>
 <p>Pour la première mi-temps entière</p>
 ${d.teams.map((t,i)=>`<div><span>${esc(t.name)}</span><b>≈ ${fr(sides[i].estimate.total)} <small>(${fr(sides[i].estimate.low)} – ${fr(sides[i].estimate.high)})</small></b></div>`).join('')}
 <p class="hd-note">L’estimation utilise un échantillon de séquences vidéo. Elle inclut des passes absentes du relevé.</p></section>`
}
export function summary(){
 return '<div class="hd-report"></div>'
}
export function attachReport(host,data,page='match',state={}){
 let {idx=0,which=0,number=4,group='volume',points=false,global=false,mapTeam=-1,passing=false}=state
 let result=0,chosen=null
 const setRoute=()=>history.replaceState(null,'',`#joueur/${which}/${number}${passing?'/passes':''}`)
 const draw=()=>{
   const p=data.periods[idx],team=data.individual[idx][which]
   const r=team.find(v=>v.number===number)||team.find(v=>v.count)||team[0]
   const map=page==='match'&&global?collectiveReport(p,mapTeam):null
   const url=state.profileUrl?state.profileUrl(which,r.number,idx):`#joueur/${which}/${r.number}`
   const heading={match:'Vue d’ensemble',stats:'Comparatif des équipes',joueurs:'Statistiques par joueur',joueur:'Fiche du joueur'}[page]
   let content
   if(page==='stats')content=comparison(data,idx,true)+'<div class="hd-stack">'+intervals(data,idx)+(idx===0?projection(data):'')+'</div>'
   else if(page==='joueurs')content=squad(data,idx,which,group)
   else if(page==='joueur')content=pitch(data,idx,which,r,'',points,passing,result,chosen)+individualStats(data,which,r)+connections(data,idx,which,r)
   else content=(map?collectivePitch(data,idx,mapTeam,map):pitch(data,idx,which,r,url,points))+comparison(data,idx,false)
   host.innerHTML=`${page==='joueur'?'<a class="hd-back" href="#joueurs">Tous les joueurs</a>':''}<div class="hd-filters"><h2>${heading}</h2><div class="hd-periods" role="group" aria-label="Période analysée">${data.periods.map((v,i)=>`<button data-period="${i}" ${i===0?'aria-label="Mi-temps entière"':''} aria-pressed="${idx===i}">${i===0?'Mi-temps':esc(v.label)}</button>`).join('')}</div></div>
   <div class="hd-columns">${content}</div>`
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
       passing=value==='passes';state.passing=passing;result=0;setRoute()
     }else result=Number(value)
     draw()
     host.querySelector('['+key+'="'+value+'"]').focus({preventScroll:true})
     return
   }
   const mode=e.target.closest('button[data-map],button[data-map-team]')
   if(mode){
     const key=mode.hasAttribute('data-map')?'data-map':'data-map-team'
     const value=mode.getAttribute(key)
     if(key==='data-map')global=value==='global'
     else mapTeam=Number(value)
     Object.assign(state,{global,mapTeam})
     state.onMap?.(global,mapTeam)
     draw()
     host.querySelector('['+key+'="'+value+'"]').focus({preventScroll:true})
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
   if(b.hasAttribute('data-side'))which=Number(b.dataset.side)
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
 // Sur les cartes collectives, même échelle de densité relative pour les deux clubs et les quatre périodes.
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
