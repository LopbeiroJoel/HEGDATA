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
function pitch(d,idx,which){
 const s=d.periods[idx].sides[which]
 const name=esc(d.teams[which].name)
 return `<section class="hd-box hd-pitch"><div class="hd-pitch-title"><h2>Zones de présence</h2>
 <div class="hd-switch" role="group" aria-label="Équipe sur le terrain">${d.teams.map((t,i)=>`<button class="${clubColor(i)}" aria-pressed="${which===i}" data-side="${i}">${esc(t.name.replace(/^FC /,''))}</button>`).join('')}</div></div>
 <div class="hd-field" role="img" aria-label="Densité des positions de ${name}. ${fr(s.count)} relevés. Hégenheim défend à gauche.">
 <canvas width="640" height="400" aria-hidden="true"></canvas>
 <svg viewBox="0 0 110 70" fill="none" stroke="white" stroke-width=".27" aria-hidden="true">
 <rect x="2.5" y="1.5" width="105" height="67"/><path d="M55 1.5v67M2.5 15h16.5v40H2.5M2.5 26H8v18H2.5M2.5 31.3H.8v7.4h1.7M19 27.69a9.15 9.15 0 0 1 0 14.62M107.5 15H91v40h16.5M107.5 26H102v18h5.5M107.5 31.3h1.7v7.4h-1.7M91 27.69a9.15 9.15 0 0 0 0 14.62"/>
 <circle cx="55" cy="35" r="9.15"/><g fill="white"><circle cx="55" cy="35" r=".32"/><circle cx="13.5" cy="35" r=".35"/><circle cx="96.5" cy="35" r=".35"/></g></svg>
 ${s.count?'':'<strong>Aucune position relevée sur cet intervalle</strong>'}</div>
 <div class="hd-key"><span>${which?'← Sierentz attaque':'Hégenheim attaque →'}</span><span>Faible <i></i> Forte</span></div>
 <p class="hd-note" aria-live="polite">${fr(s.count)} positions · Relevé partiel du temps de présence</p></section>`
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
 let {idx=0,which=0}=state
 const draw=()=>{
   const p=data.periods[idx]
   const grid=page==='stats'?comparison(data,idx,true)+'<div class="hd-stack">'+intervals(data,idx)+(idx===0?projection(data):'')+'</div>':pitch(data,idx,which)+comparison(data,idx,false)
   host.innerHTML=`<div class="hd-filters"><h2>${page==='stats'?'Comparatif des équipes':'Analyse du match'}</h2><div class="hd-periods" role="group" aria-label="Période analysée">${data.periods.map((v,i)=>`<button data-period="${i}" ${i===0?'aria-label="Mi-temps entière"':''} aria-pressed="${idx===i}">${i===0?'Mi-temps':esc(v.label)}</button>`).join('')}</div></div>
   <div class="hd-columns">${grid}</div>`
   state.onPeriod?.(idx)
   const canvas=host.querySelector('canvas')
   if(canvas)paint(canvas,p.sides[which].grid,p.sides)
 }
 host.onclick=e=>{
   const b=e.target.closest('button[data-side],button[data-period]')
   if(!b)return
   const k=b.hasAttribute('data-side')?'side':'period',v=Number(b.dataset[k])
   if(k==='side')which=v
   else idx=v
   Object.assign(state,{idx,which})
   draw()
   host.querySelector('[data-'+k+'="'+v+'"]').focus({preventScroll:true})
 }
 draw()
}
// La même intensité indique la même durée pour les deux équipes d’un intervalle.
function paint(canvas,values,sides){
 const ctx=canvas.getContext('2d')
 const cols=32,rows=20
 const ramp=[[12,77,64],[16,121,88],[45,174,103],[145,205,81],[251,218,74],[253,146,52],[235,61,31]]
 const smooth=grid=>grid.map((_,n)=>{
   let sum=0
   for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){
     const a=n%cols+x,b=Math.floor(n/cols)+y
     if(a>=0&&a<cols&&b>=0&&b<rows)sum+=grid[b*cols+a]*Math.exp(-(x*x+y*y)/2.3)
   }
   return sum
 })
 const grid=smooth(values),peak=Math.max(1,...sides.flatMap(s=>smooth(s.grid)))
 const w=canvas.width,h=canvas.height,pixels=ctx.createImageData(w,h)
 const at=(x,y)=>grid[Math.min(rows-1,Math.max(0,y))*cols+Math.min(cols-1,Math.max(x,0))]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=(x/w*110-2.5)/105*cols-.5,v=(y/h*70-1.5)/67*rows-.5
   const i=Math.floor(u),j=Math.floor(v),dx=u-i,dy=v-j
   const value=(at(i,j)*(1-dx)+at(i+1,j)*dx)*(1-dy)+(at(i,j+1)*(1-dx)+at(i+1,j+1)*dx)*dy
   const level=Math.min(5.999,6*Math.pow(value/peak,.73)),k=Math.floor(level),offset=(x+y*w)*4
   for(let c=0;c<3;c++)pixels.data[offset+c]=ramp[k][c]+(level-k)*(ramp[k+1][c]-ramp[k][c])
   pixels.data[offset+3]=255
 }
 ctx.putImageData(pixels,0,0)
}
