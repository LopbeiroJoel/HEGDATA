// Une réception n'est comptée que sur une passe réussie. Le partenaire
// envisagé sur un ballon perdu ou masqué reste une hypothèse séparée.
export function attachCirculation(host,data,field,glyph){
 const args=location.hash.slice(1).split('/').slice(1).map(Number)
 const halves=[data,data.afterBreak]
 const labels=['Match','1re mi-temps','2e mi-temps']
 const sources=['Dossard associé','Lecture probable','Appui ou relais','Zone habituelle','Contexte du départ','N° 9 incertain','Équipe incertaine','Gardien']
 const paths=['','Relais temporel','Appui proche','Zone habituelle','Contexte du départ','N° 9 incertain','N° 3 ou 5','N° 9 lu · arrêt de jeu possible']
 const issues=['Manquée','Réussie','Inconnue']
 const teamName=['Hégenheim','Sierentz']
 let team=+!!(args[0]===1),period=[1,2].includes(args[1])?args[1]:0
 let from=args[2]||0,to=args[3]||0,outcome=[0,1,2].includes(args[4])?args[4]:-1
 let status=[1,2,3,4,5,6,7,8].includes(args[5])?args[5]:0
 let active=null,page=0,expanded=!!(from||to||status||outcome!==-1)
 const pageSize=10
 const all=halves.flatMap((part,h)=>part.info.map(e=>({...e,h})))
 const name=(n,c=team)=>data.firstNames[c]?.[n]||'N° '+n
 const number=n=>n===-1?'Gardien':n===-2?'N° 9 incertain':name(n)
 const passer=e=>e.row[2]||(e.basis===7?-1:-2)
 const target=e=>e.intended||(e.toBasis===7?-1:0)
 const levels=['','Dossard lu','Par continuité','D’après le rôle','Estimation','N° incertain']
 const origin=(grade,link)=>grade===2&&link?['','Relais de passe','Trajectoire suivie','Suivi vidéo'][link]:levels[grade]
 const statusName=e=>e.verdict===4?'Relais retrouvé':e.verdict===1?'Passe reclassée':e.verdict===2?'À confirmer':e.kind?'Geste possible':'Geste relu'
 const source=e=>e.manual?'Choix personnel':e.senderProof?origin(e.senderProof,e.senderLink):e.basis===7?(e.h?'Gardien · n° estimé par continuité':'Gardien · n° 1 lu en 1re MT'):sources[e.basis]
 const probable=e=>e.row[3]===1&&e.targetProof?origin(e.targetProof,e.targetLink):e.targetLink&&e.intended?'Supposée par continuité':e.method?paths[e.method]:e.toBasis===7?'Gardien':e.toBasis?'Destinataire estimé':target(e)?'Dossard associé':'Sans cible'
 const time=e=>{const s=e.row[0]+2700*e.h;return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
 const length=e=>e.xy.length===4?Math.hypot((e.xy[2]-e.xy[0])*1.05,(e.xy[3]-e.xy[1])*.68):null
 const targetLabel=e=>target(e)?number(target(e)):e.method===7?'N° 9':e.method>=5?paths[e.method]:'—'
 const earlier=e=>{
   if(!e.previous)return ''
   if(!e.previous.length)return 'Relais absent du relevé précédent'
   const [stamp,n,dest,issue,p,q]=e.previous
   const sp=levels[p]||'Attribution antérieure'
   const sq=issue===1?levels[q]||'Estimation':'Cible supposée'
   return 'Avant · '+time({row:[stamp],h:e.h})+' · '+number(n)+' ('+sp+') → '+(dest?number(dest)+' ('+sq+')':'—')+' · '+issues[issue]
 }
 const quality=e=>e.method===7?'Contact observé':e.row[3]===1?e.targetProof===1?'Dossard lu':e.targetProof===2?'Par continuité':e.toBasis?'Réception estimée':'Réception':target(e)?'Cible supposée':'Sans cible'
 const options=(xs,current)=>xs.map(([n,s])=>`<option value="${n}" ${current===n?'selected':''}>${s}</option>`).join('')
 const group=(list,key)=>[...new Set(list.map(key))].filter(Boolean).sort((a,b)=>a-b).map(n=>[n,number(n)])
 const filter=(id,title,html)=>`<label>${title}<select data-flow="${id}">${html}</select></label>`
 function draw(focus){
  const scope=all.filter(e=>e.row[1]===team&&(!period||e.h===period-1))
  const pool=scope.filter(e=>!status||[false,!e.kind,!!e.kind,e.verdict===1,e.senderProof===1&&!e.manual,e.targetProof===1&&e.row[3]===1,
     (!e.manual&&e.senderProof===2)||(e.targetProof===2&&e.row[3]===1),
     !e.manual&&e.senderProof===1&&e.targetProof===1&&e.row[3]===1,!!e.previous][status])
  const removed=halves.reduce((s,part,i)=>s+(!period||i+1===period?part.excluded[team]:0),0)
  const relays=scope.filter(e=>e.verdict===4).length
  const added=scope.filter(e=>e.verdict===1).length
  const senders=group(scope,passer)
  if(!senders.some(a=>a[0]===from))from=0
  const actions=pool.filter(e=>!from||passer(e)===from)
  const partners=group(scope.filter(e=>!from||passer(e)===from),target)
  if(!partners.some(a=>a[0]===to))to=0
  const list=actions.filter(e=>(!to||target(e)===to)&&(outcome<0||outcome===e.row[3]))
  const total=list.length
  const known=list.filter(e=>e.row[3]!==2)
  const assumed=list.filter(e=>e.row[3]!==1&&target(e)).length
  const received=list.filter(e=>e.row[3]===1&&target(e)).length
  const possible=list.filter(e=>e.kind).length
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
  const csv=[['Période','Horloge','Équipe','Statut du geste','Contrôle','Passeur','Source passeur','Issue','Réception si réussie','Cible supposée sans réception établie','Source destination','Départ X','Départ Y','Fin X','Fin Y','Longueur approx. (m)','Relevé précédent'],...list.map(e=>[e.h+1,time(e),teamName[team],statusName(e),['Relevé précédent','Relecture visuelle','Analyse des images','Contrôle séparé'][e.support],number(passer(e)),source(e),issues[e.row[3]],e.row[3]===1?targetLabel(e):'',e.row[3]!==1?targetLabel(e):'',probable(e),...e.xy,...Array(4-e.xy.length).fill(''),length(e)===null?'':length(e).toFixed(1),earlier(e)])]
  const download='data:text/csv;charset=utf-8,%EF%BB%BF'+encodeURIComponent(csv.map(r=>r.join(';')).join('\r\n'))
  const row=e=>`<button data-flow-row="${e.frame}" aria-pressed="${sel===e}"><span><time>${time(e)}</time><small>${e.h?'2e':'1re'} MT</small></span><span>${number(passer(e))}<small>${source(e)}${e.verdict?' · '+statusName(e):''}</small></span><span>${targetLabel(e)}<small>${target(e)?quality(e):e.method===7?'Arrêt de jeu possible':e.method>=5?'À confirmer':'Sans cible'}</small></span><span class="flow-result r${e.row[3]}">${issues[e.row[3]]}<small>${length(e)===null?'—':'≈ '+Math.round(length(e))+' m'}</small></span></button>`
  const count=(label,n)=>`<div><b>${n}</b><span>${label}</span></div>`
  host.innerHTML=`<section class="flow" data-side="${team}">
    <div class="hd-filters ft-head"><h2>Passes</h2><div class="hd-periods" role="group" aria-label="Période">${labels.map((s,i)=>`<button data-flow-half="${i}" aria-pressed="${period===i}">${s}</button>`).join('')}</div></div>
    <div class="hd-box flow-tools" data-expanded="${expanded}"><div class="xi-clubs" role="group" aria-label="Équipe">${teamName.map((s,i)=>`<button data-flow-team="${i}" aria-pressed="${team===i}"><img width="23" height="23" src="${i?'./fcsk.png':'./fch.png'}" alt="">${s}</button>`).join('')}</div>
    <button class="flow-toggle" aria-expanded="${expanded}" aria-controls="flow-options" data-flow-toggle>${expanded?'Replier':'Filtres'}${from||to||status||outcome!==-1?' · '+[from,to,status,outcome!==-1].filter(Boolean).length:''}</button>
    <div id="flow-options">
    ${filter('from','Passeur',options([[0,'Tous les passeurs'],...senders],from))}
    ${filter('to','Joueur visé',options([[0,'Toutes les cibles'],...partners],to))}
    ${filter('outcome','Issue',options([[-1,'Toutes les issues'],[1,'Réussie'],[0,'Manquée'],[2,'Inconnue']],outcome))}
    ${filter('status','Relecture',options([[0,'Tous les gestes'],[1,'Relus seuls'],[2,'À confirmer'],[3,'Reclassées'],[4,'Passeur lu'],[5,'Receveur lu'],[6,'Par continuité'],[7,'Deux numéros lus'],[8,'Dernière revue']],status))}
    <button class="flow-reset" data-flow-reset>Réinitialiser</button></div></div>
    <div class="flow-stats" aria-live="polite">${count('Départs',total)}${count('Réussies',completes)}${count('Manquées',known.length-completes)}${count('Issue inconnue',total-known.length)}${count('Réceptions attribuées',received)}${count('Cibles supposées',assumed)}<small>Gestes relus · ${total-possible} &nbsp; / &nbsp; Gestes possibles · ${possible}</small></div>
    <div class="hd-box flow-map">
     <div class="flow-legend"><span>Réussie</span><span>Manquée</span><span>Issue inconnue</span><span>Départ seul</span></div>
     <div class="flow-pitches">${period?map(period-1):map(0)+map(1)}</div>
     ${sel?`<div class="flow-focus" aria-live="polite"><strong>${time(sel)} · ${number(passer(sel))} → ${targetLabel(sel)}</strong><span>Passeur · ${source(sel)}<br>${sel.row[3]===1?'Receveur':'Cible'} · ${probable(sel)}<br>${statusName(sel)} · ${issues[sel.row[3]]}${sel.support===1?' · Relecture visuelle':sel.support===2?' · Analyse des images':sel.support===3?' · Contrôle séparé':''}</span><button data-flow-close>Fermer le détail</button>${sel.previous?`<span data-flow-before>${earlier(sel)}</span>`:''}</div>`:''}
    </div>
    <div class="hd-box flow-log">
     <div class="flow-title"><h3>Détail des passes</h3><a class="hd-download" download="HEGDATA-passes-${team?'SIE':'HEG'}-${period}.csv" href="${download}">Télécharger le CSV</a></div>
     <p class="flow-audit"><strong>Nouvelle vérification · ${teamName[team]} · ${labels[period]}</strong><br>${added} passes retenues parmi les gestes possibles et ${removed} départs retirés du décompte. ${relays?`Un relais supplémentaire a été retrouvé entre deux gestes.`:``} Ce bilan porte sur toute la période choisie.</p>
     <p>Les noms proposés s’appuient sur les dossards, les appuis et les zones de jeu. Une cible supposée ne compte jamais comme une réception. Sélectionnez une ligne pour isoler son trajet.</p>
     <div class="flow-grid"><div><span>Temps</span><span>Départ</span><span>Joueur visé</span><span>Issue</span></div>${list.slice(page*pageSize,page*pageSize+pageSize).map(row).join('')||'<p>Aucune passe avec ces filtres.</p>'}</div>
     <div class="flow-page"><button data-flow-step="-1" ${page===0?'disabled':''}>← Précédent</button><span>${page+1} / ${pages}</span><button data-flow-step="1" ${page+1>=pages?'disabled':''}>Suivant →</button></div>
    </div></section>`
  history.replaceState(null,'','#passes/'+[team,period,from,to,outcome,status].join('/'))
  if(focus)host.querySelector(focus)?.focus({preventScroll:true})
  host.onchange=e=>{
   const k=e.target.dataset.flow,v=Number(e.target.value)
   if(k==='from'){from=v;to=0}
   else if(k==='to')to=v
   else if(k==='outcome')outcome=v
   else if(k==='status')status=v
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
   else if(a.flowReset!==undefined){from=to=period=status=0;outcome=-1}
   else return
   active=null;page=0;draw(a.flowTeam!==undefined?'[data-flow-team="'+team+'"]':a.flowHalf!==undefined?'[data-flow-half="'+period+'"]':'[data-flow-reset]')
  }
 }
 draw()
}
