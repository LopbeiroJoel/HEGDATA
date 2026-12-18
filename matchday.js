// Présentation commune au site public et à la bibliothèque privée.
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fr = n => n == null ? '—' : n.toLocaleString('fr-FR',{maximumFractionDigits:1})
const clubColor = i => i ? 'sie' : 'heg'
const minutes = sec => Math.floor(Math.round(sec)/60)+' min '+String(Math.round(sec)%60).padStart(2,'0')+' s'
export function logo(href) {
 return `<a class="hd-logo" aria-label="HEGDATA, accueil" href="${href}"><img width="35" height="32" src="./hd.svg" alt="">HEGDATA</a>`
}
function shirt(i){
 const kit=clubColor(i)
 return `<svg class="hd-shirt ${kit}" width="80" height="82" aria-hidden="true" viewBox="0 0 106 108">
 <path fill="currentColor" d="M36 5q17 8 34 0l19 8q5 3 7 9l9 23-19 8-5-11v59q-28 4-56 0V42l-5 11-19-8 9-23q2-6 7-9z"/>
 <path fill="#fff" opacity=".12" d="M36 5 17 13q-5 3-7 9L1 45l8 3 9-26 20-12zM42 20l5 3-3 72-9-3z"/>
 <path fill="#000" opacity=".14" d="m25 42-3-18 10 15-2 43 7 19H25zM81 42l2-20-10 15 1 43-6 14 4 8 9-1zM25 97q33 3 56 0v4q-28 4-56 0zM36 5q17 8 34 0l-6 9H42z"/>
 <path stroke="#fff" stroke-width="4" fill="none" d="M35 6q18 26 36 0M3 42l18 7m64 0 18-7"/>
 <path d="M40 8q13 4 26 0-13 18-26 0" fill="#101620" opacity=".55"/>
 <path d="M61 29h10v7l-5 4-5-4Z" fill="#fff"/><path d="M64 31v5m4-5v5m-4-3h4" stroke="currentColor" stroke-width="1.5"/>
 </svg>`
}
export function fixtureHero(data,href=''){
 const date=new Date(data.date+'T12:00:00')
 const dateText=Number.isFinite(date.getTime())?date.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'Date à confirmer'
 const team=i=>`<div class="hd-team">${shirt(i)}<strong>${esc(data.teams[i].name)}</strong></div>`
 const score=data.teams.every(t=>Number.isInteger(t.score))?data.teams.map(t=>t.score).join(' – '):''
 return `<section class="hd-hero hd-box" aria-label="Fiche du match">
 <div class="hd-competition"><span>${esc(data.competition?.split(' · ')[0]||'Compétition à confirmer')}</span><span>${dateText}</span></div>
 <div class="hd-face">${team(0)}<div class="hd-center"><strong>${score||'1re mi-temps'}</strong>
 <span>${score?'1re mi-temps · ':''}${minutes(data.duration)}</span>${score?'':'<small>Score à confirmer</small>'}</div>${team(1)}</div>
 ${href?`<a class="fixture hd-access" href="${esc(href)}">Ouvrir la fiche du match</a>`:''}</section>`
}
function sideLabels(d){
 return `<div class="hd-labels">${d.teams.map((t,i)=>`<span><i class="${clubColor(i)}"></i>${esc(t.name)}</span>`).join('')}</div>`
}
const metrics=[['passes','Passes comptées'],['completed','Passes réussies'],['failed','Passes manquées'],['unknown','Passes sans issue connue'],['shots','Tirs relevés'],['onTarget','Tirs cadrés']]
function comparison(d,idx,full){
 const rows=metrics.filter(([k])=>full||k!=='unknown'||d.periods[idx].sides.some(s=>s.unknown>0)).map(([key,title])=>{
   const [a,b]=d.periods[idx].sides.map(s=>s[key])
   const measurable=a!=null&&b!=null&&a+b>0
   const bars=measurable?`<div class="hd-track" aria-hidden="true"><i class="heg" style="flex:${a}"></i><i class="sie" style="flex:${b}"></i></div>`:''
   return `<div class="hd-stat"><div><b>${fr(a)}</b><span>${title}</span><b>${fr(b)}</b></div>${bars}</div>`
 }).join('')
 return `<section class="hd-box hd-compare"><h2>${idx?esc(d.periods[idx].label):'Statistiques du match'}</h2>${sideLabels(d)}${rows}
 <p class="hd-note">Relevé partiel. Un tiret indique une donnée manquante.</p></section>`
}
function picker(d,idx,which,r){
 return `<label class="hd-pick"><span class="hd-reader">Joueur sur le terrain</span><select data-pick aria-label="Joueur sur le terrain">
 ${d.individual[idx].map((team,i)=>`<optgroup label="${esc(d.teams[i].name)}">${team.map(p=>`<option value="${i}-${p.number}" ${i===which&&p.number===r.number?'selected':''}>${esc(d.teams[i].name.replace(/^FC /,''))} · n° ${p.number}</option>`).join('')}</optgroup>`).join('')}</select>
 <svg viewBox="0 0 16 16" aria-hidden="true" width="16" height="16"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg></label>`
}
function pitch(d,idx,which,r,href){
 const name=esc(d.teams[which].name)
 const interval=d.periods[idx]
 const pct=100*(r.seconds||0)/(interval.to-interval.from)
 const note=r.count?`${fr(r.count)} ${r.count===1?'relevé':'relevés'} · ${r.seconds<60?Math.round(r.seconds)+' s':minutes(r.seconds)} ${Math.round(r.seconds)===1?'observée':'observées'} (${fr(pct)} % de la période)`:'Aucun relevé individuel sur cette période.'
 const legend=r.count>=10?'<span>0 s <i></i> 10 s et +</span>':'<span>Points relevés</span>'
 return `<section class="hd-box hd-pitch"><div class="hd-pitch-title"><h2>Présence individuelle</h2>${picker(d,idx,which,r)}</div>
 <div class="hd-field" role="img" aria-label="${name}, numéro ${r.number}. ${note} Hégenheim défend à gauche.">
 <canvas width="880" height="560" aria-hidden="true"></canvas>
 <svg viewBox="0 0 110 70" fill="none" stroke="white" stroke-width=".27" aria-hidden="true">
 <rect x="2.5" y="1.5" width="105" height="67"/><path d="M55 1.5v67M2.5 15h16.5v40H2.5M2.5 26H8v18H2.5M2.5 31.3H.8v7.4h1.7M19 27.69a9.15 9.15 0 0 1 0 14.62M107.5 15H91v40h16.5M107.5 26H102v18h5.5M107.5 31.3h1.7v7.4h-1.7M91 27.69a9.15 9.15 0 0 0 0 14.62"/>
 <circle cx="55" cy="35" r="9.15"/><g fill="white"><circle cx="55" cy="35" r=".32"/><circle cx="13.5" cy="35" r=".35"/><circle cx="96.5" cy="35" r=".35"/></g></svg>
 ${r.count?'':`<strong>Aucune position attribuée au n° ${r.number}</strong>`}</div>
 <div class="hd-key"><span>${which?'← Sierentz attaque':'Hégenheim attaque →'}</span>${r.count?legend:''}</div>
 <div class="hd-coverage"><p class="hd-note" aria-live="polite">${note}</p>${href?`<a href="${esc(href)}">Fiche du n° ${r.number}</a>`:''}</div></section>`
}
const fields=[
 ['passes','Comptées','Passes comptées'],['estimate','Estimées','Passes estimées'],['completed','Réussies','Passes réussies'],
 ['accuracy','Réussite','Taux de réussite'],['failed','Manquées','Passes manquées'],['unknown','Inconnues','Issue inconnue'],
 ['received','Reçues','Passes reçues'],['beforeShot','Avant tir','Passes avant tir'],['shots','Tirs','Tirs relevés'],
 ['onTarget','Cadrés','Tirs cadrés'],['goals','Buts','Buts relevés'],['count','Positions','Positions relevées']
]
function metric(r,k,detail=false){
 if(k==='estimate'){
   const v=r.estimate
   return v?`≈ ${fr(v.total)}${v.indirect?' *':''}${detail?` <small>(${fr(v.low)} – ${fr(v.high)})</small>`:''}`:'—'
 }
 return r[k]==null?'—':fr(r[k])+(k==='accuracy'?' %':'')
}
function individualStats(d,which,r){
 return `<section class="hd-box hd-details"><h2><span class="hd-number ${clubColor(which)}">${r.number}</span>${esc(d.teams[which].name)} · n° ${r.number}</h2>
 <dl>${fields.map(([key,,label])=>`<div><dt>${label}</dt><dd>${metric(r,key,true)}</dd></div>`).join('')}</dl>
 <p class="hd-note">${r.estimate?.indirect?'* Estimation indirecte fondée sur les réceptions et la part moyenne de passes non attribuées. ':''}Un tiret indique une valeur non documentée. Le taux de réussite porte sur les passes dont l’issue est connue.</p></section>`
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
 const sorted=[...items].sort((a,b)=>b[1][0]+b[1][1]-a[1][0]-a[1][1]||a[0]-b[0])
 return `<section class="hd-box hd-connections"><h2>Passes réussies avec le n° ${r.number}</h2>
 ${sorted.length?`<table><thead><tr><th>Partenaire</th><th>Envoyées</th><th>Reçues</th></tr></thead><tbody>
 ${sorted.map(([other,[sent,got]])=>`<tr><th scope="row"><a href="#joueur/${which}/${other}">N° ${other}</a></th><td>${sent||'—'}</td><td>${got||'—'}</td></tr>`).join('')}</tbody></table>
 <p class="hd-note">Seules les passes dont les deux dossards sont identifiés figurent ici.</p>`:'<p class="hd-note">Aucun échange avec deux dossards identifiés sur cette période.</p>'}
 </section>`
}
function squad(d,idx,which,group){
 const team=d.individual[idx][which],total=d.periods[idx].sides[which]
 const attributed=team.reduce((v,r)=>v+(r.passes||0),0)
 return `<section class="hd-box hd-squad" data-group="${group}">
 <div class="hd-squad-title"><div class="hd-switch" role="group" aria-label="Équipe">${d.teams.map((t,i)=>`<button class="${clubColor(i)}" data-side="${i}" aria-pressed="${i===which}">${esc(t.name)}</button>`).join('')}</div>
 <p>${total.passes?`${attributed} passes attribuées sur ${total.passes} comptées`:'Aucune passe documentée'}</p></div>
 <div class="hd-groups" role="group" aria-label="Statistiques affichées">${[['volume','Passes'],['accuracy','Précision'],['links','Échanges'],['shots','Tirs'],['tracking','Suivi']].map(([k,label])=>`<button data-group-key="${k}" aria-pressed="${group===k}">${label}</button>`).join('')}</div>
 <table><caption class="hd-reader">Statistiques individuelles de ${esc(d.teams[which].name)}</caption><thead><tr><th scope="col">Dossard</th>${fields.map(([k,label,desc])=>`<th class="k-${k}" scope="col" title="${desc}">${label}</th>`).join('')}</tr></thead>
 <tbody>${team.map(r=>`<tr><th scope="row"><a href="#joueur/${which}/${r.number}" aria-label="Fiche du numéro ${r.number}"><span class="hd-number ${clubColor(which)}">${r.number}</span><span>N° ${r.number}</span></a></th>${fields.map(([k])=>`<td class="k-${k}">${metric(r,k)}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <p class="hd-note">Sélectionnez un dossard pour consulter sa fiche. Un tiret indique une donnée manquante.${team.some(p=>p.estimate?.indirect)?' * Estimation indirecte, sans passe attribuée au départ.':''}</p>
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
 let {idx=0,which=0,number=4,group='volume'}=state
 const draw=()=>{
   const p=data.periods[idx],team=data.individual[idx][which]
   const r=team.find(v=>v.number===number)||team.find(v=>v.count)||team[0]
   const url=state.profileUrl?state.profileUrl(which,r.number,idx):`#joueur/${which}/${r.number}`
   const heading={match:'Analyse du match',stats:'Comparatif des équipes',joueurs:'Statistiques par joueur',joueur:'Fiche du joueur'}[page]
   let content
   if(page==='stats')content=comparison(data,idx,true)+'<div class="hd-stack">'+intervals(data,idx)+(idx===0?projection(data):'')+'</div>'
   else if(page==='joueurs')content=squad(data,idx,which,group)
   else if(page==='joueur')content=pitch(data,idx,which,r,'')+individualStats(data,which,r)+connections(data,idx,which,r)
   else content=pitch(data,idx,which,r,url)+comparison(data,idx,false)
   host.innerHTML=`${page==='joueur'?'<a class="hd-back" href="#joueurs">Tous les joueurs</a>':''}<div class="hd-filters"><h2>${heading}</h2><div class="hd-periods" role="group" aria-label="Période analysée">${data.periods.map((v,i)=>`<button data-period="${i}" ${i===0?'aria-label="Mi-temps entière"':''} aria-pressed="${idx===i}">${i===0?'Mi-temps':esc(v.label)}</button>`).join('')}</div></div>
   <div class="hd-columns">${content}</div>`
   state.onPeriod?.(idx)
   const canvas=host.querySelector('canvas')
   if(canvas)paint(canvas,r)
 }
 host.onchange=e=>{
   if(!e.target.matches('[data-pick]'))return
   ;[which,number]=e.target.value.split('-').map(Number)
   Object.assign(state,{which,number})
   if(page==='joueur'){history.replaceState(null,'',`#joueur/${which}/${number}`);document.title='HEGDATA · N° '+number+' · FC Hégenheim – Sierentz'}
   draw()
   host.querySelector('[data-pick]').focus({preventScroll:true})
 }
 host.onclick=e=>{
   const b=e.target.closest('button[data-side],button[data-period],button[data-group-key]')
   if(!b)return
   if(b.hasAttribute('data-side'))which=Number(b.dataset.side)
   else if(b.hasAttribute('data-period'))idx=Number(b.dataset.period)
   else group=b.dataset.groupKey
   const attr=b.hasAttribute('data-side')?'data-side':b.hasAttribute('data-period')?'data-period':'data-group-key'
   Object.assign(state,{idx,which,group})
   draw()
   host.querySelector('['+attr+'="'+b.getAttribute(attr)+'"]').focus({preventScroll:true})
 }
 draw()
}
// Durées voisines pondérées, échelle fixe entre dossards. Les points restent visibles.
function paint(canvas,r){
 const ctx=canvas.getContext('2d')
 const W=440,H=280,layer=document.createElement('canvas')
 layer.width=W;layer.height=H
 const c=layer.getContext('2d'),image=c.createImageData(W,H),field=new Float32Array(W*H)
 const xFor=x=>10+4.2*x,yFor=y=>6+2.68*y
 if(r.count>=10)for(const [x,y,t] of r.spots){
   const u=xFor(x),v=yFor(y)
   for(let j=Math.max(6,Math.floor(v-24));j<Math.min(274,v+25);j++)
    for(let i=Math.max(10,Math.floor(u-24));i<Math.min(430,u+25);i++)
      field[j*W+i]+=t*Math.exp(-((i-u)**2+(j-v)**2)/128)
 }
 const ramp=[[13,91,67],[15,153,95],[60,203,111],[158,219,77],[251,218,74],[255,144,36],[234,48,29]]
 for(let n=0;n<field.length;n++){
   const level=Math.min(5.999,.6*field[n]),i=Math.floor(level)
   for(let k=0;k<3;k++)image.data[4*n+k]=ramp[i][k]+(level-i)*(ramp[i+1][k]-ramp[i][k])
   image.data[4*n+3]=255
 }
 c.putImageData(image,0,0)
 ctx.drawImage(layer,0,0,canvas.width,canvas.height)
 ctx.fillStyle='white';ctx.lineWidth=1.65;ctx.strokeStyle='#143932'
 for(const [x,y] of r.spots){
   ctx.beginPath();ctx.arc(xFor(x)*2,yFor(y)*2,r.count<10?5:3.1,0,2*Math.PI);ctx.fill();ctx.stroke()
 }
}
