// Une réception n'est comptée que sur une passe réussie. Le partenaire
// envisagé sur un ballon perdu ou masqué reste une hypothèse séparée.
export function passScope(data,local=false){
 const label=data.volume?'Estimation large':data.assisted?'Passes du relevé · attributions affinées':'Passes du relevé initial'
 return '<div class="pl-basis">'+(local?'<a href="#stats">Statistiques</a> · ':'')+label+(data.volume?'':' · <a href="#passes" data-flow-wide>Toutes les passes</a>')+'</div>'
}
// En première période les passes déjà tracées sont séparées des départs.
// Refuser tout raccord ambigu et garder les coordonnées écrites dans le registre.
function historicalArrows(part){
 const traces=new Map()
 for(const [side,arrows] of (part.passArrows?.[0]||[]).entries())for(const arrow of arrows){
   const [sender,out,x,y,x2,y2,receiver,,time,flag=0]=arrow
   if(!Number.isInteger(sender)||sender<1||!Number.isInteger(receiver)||receiver<0)continue
   if(![0,1].includes(flag)||![0,1].includes(out)||receiver&&(!out||sender===receiver))continue
   if(![x,y,x2,y2].every(v=>Number.isFinite(v)&&v>=0&&v<=100)||Math.hypot(x2-x,y2-y)<=.1)continue
   const matches=part.departures.filter(([t,c,n,ok,kind],i)=>
     c===side&&t===time&&n===sender&&ok===out&&kind===flag&&part.receivers?.[i]===receiver)
   if(matches.length!==1||matches[0].length!==5)continue
   const row=matches[0]
   traces.set(row,traces.has(row)?null:arrow)
 }
 return traces
}
// Les deux relevés historiques suivent exactement le périmètre des statistiques.
// Aucun auteur, résultat ou tracé du registre élargi ne leur est substitué.
function scopedPasses(part,h,cal){
 if(part.info)return part.info
 const traces=h?null:historicalArrows(part)
 const ref=new Map(cal?.full.map((r,j)=>[r[6],j]))
 let raw=0
 return part.departures.flatMap((src,i)=>{
   const [t,c,n,ok,kind]=src
   if(h&&kind===2)return []
   const j=ref.get(raw++)
   if(kind===2)return []
   const arrow=traces?.get(src)
   const xy=h?part.origins[i]:arrow?arrow.slice(2,6):src.slice(5)
   const receiver=ok===1?(h?src[5]:part.receivers?.[i])||0:0
   const frame=cal?.review[j]?.[3]??-(h*10000+i+1)
   const sameEnd=cal?.full[j]?.[3]===ok&&cal.full[j][5]===receiver
   return [{row:[t,c,n,ok,kind,receiver],frame,xy,relayed:arrow?.[7],kind:0,basis:n?kind:8,intended:receiver,
     endFrame:sameEnd?cal.receptions?.[j]:null,support:0,method:0,toBasis:0}]
 })
}
export function attachCirculation(host,data,field,glyph,adjustments=data.recalage){
 const wide=host.parentElement.querySelector('[data-flow-wide]')||document.querySelector('[data-flow-wide]')
 if(wide)wide.onclick=event=>{
   event.preventDefault()
   const url=new URL(location.href)
   url.searchParams.delete('mode')
   location.assign(url)
 }
 const args=location.hash.slice(1).split('/').slice(1).map(Number)
 const halves=[data,data.afterBreak]
 const labels=['Match','1re mi-temps','2e mi-temps']
 const sources=['Dossard associé','Lecture probable','Appui ou relais','Zone habituelle','Contexte du départ','N° 9 incertain','Équipe incertaine','Gardien','Dossard inconnu']
 const paths=['','Relais temporel','Appui proche','Zone habituelle','Contexte du départ','N° 9 incertain','N° 3 ou 5','N° 9 lu · arrêt de jeu possible']
 const results=['Manquée','Réussie','Incertaine']
 const teamName=['Hégenheim','Sierentz']
 let team=+!!(args[0]===1),period=[1,2].includes(args[1])?args[1]:0
 let from=args[2]||0,to=args[3]||0
 let active=null,page=0,expanded=!!(from||to)
 const pageSize=10
 const all=halves.flatMap((part,h)=>scopedPasses(part,h,adjustments?.[h]).map(e=>({...e,h})))
 const name=(n,c=team)=>data.firstNames[c]?.[n]||'N° '+n
 const number=n=>n===-3?'Non identifié':n===-1?'Gardien':n===-2?'N° 9 incertain':name(n)
 const passer=e=>e.row[2]||(e.basis===7?-1:e.basis===5?-2:-3)
 const target=e=>e.intended||(e.toBasis===7?-1:0)
 const levels=['','Dossard lu','Par continuité','D’après le rôle','Estimation','N° incertain']
 const origin=(grade,link)=>grade===2&&link?['','Relais de passe','Trajectoire suivie','Suivi vidéo'][link]:levels[grade]
 const statusName=e=>e.verdict===4?'Relais retrouvé':e.verdict===1?'Passe reclassée':e.verdict===2?'À confirmer':e.kind?'Geste possible':'Geste relu'
 const source=e=>e.manual?'Choix personnel':e.senderProof?origin(e.senderProof,e.senderLink):e.basis===7?(e.h?'Gardien · n° estimé par continuité':'Gardien · n° 1 lu en 1re MT'):sources[e.basis]
 const probable=e=>e.row[3]===1&&!target(e)?'Receveur inconnu':e.row[3]===1&&e.targetProof?origin(e.targetProof,e.targetLink):e.targetLink&&e.intended?'Supposée par continuité':e.method?paths[e.method]:e.toBasis===7?'Gardien':e.toBasis?'Destinataire estimé':target(e)?'Dossard associé':'Sans cible'
 const time=e=>{const s=e.row[0]+2700*e.h;return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
 const arrival=e=>e.row[3]!==1?'':e.endFrame?'Réception vers l’image '+e.endFrame:'Arrivée estimée · sans horodatage'
 const length=e=>e.xy.length===4?Math.hypot((e.xy[2]-e.xy[0])*1.05,(e.xy[3]-e.xy[1])*.68):null
 const targetLabel=e=>target(e)?number(target(e)):e.method===7?'N° 9':e.method>=5?paths[e.method]:'—'
 const quality=e=>e.method===7?'Contact observé':e.row[3]===1?e.targetProof===1?'Dossard lu':e.targetProof===2?'Par continuité':e.toBasis?'Réception estimée':'Réception':target(e)?'Cible supposée':'Sans cible'
 const options=(xs,current)=>xs.map(([n,s])=>`<option value="${n}" ${current===n?'selected':''}>${s}</option>`).join('')
 const group=(list,key)=>[...new Set(list.map(key))].filter(Boolean).sort((a,b)=>a-b).map(n=>[n,number(n)])
 const filter=(id,title,html)=>`<label>${title}<select data-flow="${id}">${html}</select></label>`
 function draw(focus){
  const scope=all.filter(e=>e.row[1]===team&&(!period||e.h===period-1))
  const senders=group(scope,passer)
  if(!senders.some(a=>a[0]===from))from=0
  const actions=scope.filter(e=>!from||passer(e)===from)
  const partners=group(scope.filter(e=>!from||passer(e)===from),target)
  if(!partners.some(a=>a[0]===to))to=0
  const list=actions.filter(e=>!to||target(e)===to)
  const total=list.length
  const known=list.filter(e=>e.row[3]!==2)
  const completes=known.filter(e=>e.row[3]===1).length
  const sel=list.find(e=>e.frame===active)
  const pages=Math.max(1,Math.ceil(total/pageSize))
  if(sel)page=Math.floor(list.indexOf(sel)/pageSize)
  if(page>=pages)page=0
  const map=h=>{
   const right=h===team
   const subset=list.filter(e=>e.h===h)
   const lines=subset.filter(e=>e.xy.length===4)
   const vectors=lines.map(e=>glyph([e.row[2],e.row[3],...e.xy,e.row[5],e.relayed,2700*h+e.row[0],e.row[4]],list.indexOf(e),+!right,sel?list.indexOf(sel):null)).join('')
   const starts=subset.filter(e=>e.xy.length===2).map(e=>`<g data-vector="${list.indexOf(e)}" class="hd-vector ${sel&&sel!==e?'faded':''}"><circle cx="${2.5+e.xy[0]*1.05}" cy="${1.5+e.xy[1]*.67}" r="1.15" fill="#144634" stroke="white" stroke-width=".34"/></g>`).join('')
   const direction=teamName[team]+(right?' attaque →':' attaque ←')
   return `<div class="flow-field hd-passing"><div><strong>${labels[h+1]}</strong><span>${direction}</span></div>${field(direction+' · '+labels[h+1],vectors||starts?'':'Aucun trajet situé',vectors+starts,!!h)}<small>${lines.length} tracés · ${subset.filter(e=>e.xy.length===2).length} départs seuls · ${subset.filter(e=>!e.xy.length).length} sans position</small></div>`
  }
  const csv=[['Période','Horloge','Équipe','Statut du geste','Contrôle','Passeur','Source passeur','Résultat','Réception si réussie','Cible supposée sans réception établie','Source destination','Départ X','Départ Y','Fin X','Fin Y','Longueur approx. (m)','Image de départ','Image de réception','Repère d’arrivée'],...list.map(e=>[e.h+1,time(e),teamName[team],statusName(e),['Relevé précédent','Vidéo','Analyse des images','Contrôle séparé'][e.support],number(passer(e)),source(e),results[e.row[3]],e.row[3]===1?targetLabel(e):'',e.row[3]!==1?targetLabel(e):'',probable(e),...e.xy,...Array(4-e.xy.length).fill(''),length(e)===null?'':length(e).toFixed(1),e.frame>0?(e.contact||e.frame):'',e.endFrame||'',arrival(e)])]
  const download='data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(csv.map(r=>r.join(';')).join('\r\n'))
  const row=e=>`<button data-flow-row="${e.frame}" aria-pressed="${sel===e}"><span><time>${time(e)}</time><small>${e.h?'2e':'1re'} MT</small></span><span>${number(passer(e))}<small>${e.manual?'Mon choix':e.kind?'Passe possible':e.senderProof===1||!e.basis?'':'Joueur estimé'}</small></span><span>${targetLabel(e)}<small>${e.row[3]===1&&!e.endFrame?'Arrivée estimée':e.row[3]===1&&!target(e)?'Réception sans numéro':target(e)?quality(e):e.method===7?'Arrêt de jeu possible':e.method>=5?'À confirmer':'Sans cible'}</small></span><span class="flow-result r${e.row[3]}">${results[e.row[3]]}<small>${length(e)===null?'—':'≈ '+Math.round(length(e))+' m'}</small></span></button>`
  const count=(label,n)=>`<div><b>${n}</b><span>${label}</span></div>`
  host.innerHTML=`<section class="flow" data-side="${team}">
    <div class="hd-filters ft-head"><h2>Passes</h2><div class="hd-periods" role="group" aria-label="Période">${labels.map((s,i)=>`<button data-flow-half="${i}" aria-pressed="${period===i}">${s}</button>`).join('')}</div></div>
    <div class="hd-box flow-tools" data-expanded="${expanded}"><div class="xi-clubs" role="group" aria-label="Équipe">${teamName.map((s,i)=>`<button data-flow-team="${i}" aria-pressed="${team===i}"><img width="23" height="23" src="${i?'./fcsk.png':'./fch.png'}" alt="">${s}</button>`).join('')}</div>
    <button class="flow-toggle" aria-expanded="${expanded}" aria-controls="flow-options" data-flow-toggle>${expanded?'Replier':'Filtres'}${from||to?' · '+[from,to].filter(Boolean).length:''}</button>
    <div id="flow-options">
    ${filter('from','Passeur',options([[0,'Tous les passeurs'],...senders],from))}
    ${filter('to','Joueur visé',options([[0,'Toutes les cibles'],...partners],to))}
    <button class="flow-reset" data-flow-reset>Réinitialiser</button></div></div>
    <div class="flow-stats" aria-live="polite">${count('Départs',total)}${count('Réussies',completes)}${count('Manquées',known.length-completes)}${count('Incertaines',total-known.length)}</div>
    <div class="hd-box flow-map">
     <div class="flow-legend"><span>Réussie</span><span>Manquée</span><span>Incertaine</span><span>Départ seul</span></div>
     <div class="flow-pitches">${period?map(period-1):map(0)+map(1)}</div>
     ${sel?`<div class="flow-focus" aria-live="polite"><strong>${time(sel)} · ${number(passer(sel))} → ${targetLabel(sel)}</strong><span>${results[sel.row[3]]}${arrival(sel)?' · '+arrival(sel):''}${sel.kind?' · Passe possible':''}${target(sel)&&sel.row[3]!==1?' · Joueur visé estimé':''}</span><button data-flow-close>Fermer le détail</button></div>`:''}
    </div>
    <div class="hd-box flow-log">
     <div class="flow-title"><h3>Détail des passes</h3><a class="hd-download" download="HEGDATA-passes-${team?'SIE':'HEG'}-${period}.csv" href="${download}">Télécharger le CSV</a></div>
     <p>Sélectionnez une passe pour voir son trajet. Un joueur visé n’a pas forcément reçu le ballon. Les repères de réception sont approximatifs.</p>
     <div class="flow-grid"><div><span>Temps</span><span>Départ</span><span>Joueur visé</span><span>Résultat</span></div>${list.slice(page*pageSize,page*pageSize+pageSize).map(row).join('')||'<p>Aucune passe avec ces filtres.</p>'}</div>
     <div class="flow-page"><button data-flow-step="-1" ${page===0?'disabled':''}>← Précédent</button><span>${page+1} / ${pages}</span><button data-flow-step="1" ${page+1>=pages?'disabled':''}>Suivant →</button></div>
    </div></section>`
  history.replaceState(null,'','#passes/'+[team,period,from,to].join('/'))
  if(focus)host.querySelector(focus)?.focus({preventScroll:true})
  host.onchange=e=>{
   const k=e.target.dataset.flow,v=Number(e.target.value)
   if(k==='from'){from=v;to=0}
   else if(k==='to')to=v
   else return
   active=null;page=0;draw('[data-flow="'+k+'"]')
  }
  host.onclick=e=>{
   const b=e.target.closest('button,[data-vector]')
   if(!b)return
   const a=b.dataset
   if(a.flowToggle!==undefined){expanded=!expanded;draw('[data-flow-toggle]');return}
   if(a.vector!==undefined||a.flowRow!==undefined){
    const f=a.vector!==undefined?list[+a.vector].frame:+a.flowRow
    active=f===active?null:f;draw(a.flowRow?'[data-flow-row="'+f+'"]':null)
    if(a.flowRow!==undefined&&active)host.querySelector('.flow-map').scrollIntoView({block:'center'})
    return
   }
   if(a.flowClose!==undefined){active=null;draw();return}
   if(a.flowStep){page+=+a.flowStep;active=null;draw();host.querySelector('.flow-log').scrollIntoView({block:'start'});return}
   if(a.flowHalf!==undefined)period=+a.flowHalf
   else if(a.flowTeam!==undefined){team=+a.flowTeam;from=to=0}
   else if(a.flowReset!==undefined){from=to=period=0}
   else return
   active=null;page=0;draw(a.flowTeam!==undefined?'[data-flow-team="'+team+'"]':a.flowHalf!==undefined?'[data-flow-half="'+period+'"]':'[data-flow-reset]')
  }
 }
 draw()
}
