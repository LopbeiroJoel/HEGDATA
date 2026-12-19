import {fixtureHero,summary,attachReport,attachBalance} from './matchday.js?v=xi19a'
import {attachLineup} from './lineup.js?v=xi19a'
const root=document.querySelector('#main')
const about=document.querySelector('#hd-about')
document.querySelector('#about').onclick=()=>about.showModal()
document.querySelector('.skip').onclick=event=>{
 event.preventDefault()
 root.focus()
}
const filters={onMap(byTeam,team){
 const hash=byTeam?'#equipe/'+team:'#match'
 if(location.hash!==hash)history.replaceState(null,'',hash)
}}
let data
function render(){
 if(location.hash==='#main'){root.focus();return}
 const [page,team,number,view]=location.hash.slice(1).split('/')
 const detail=page==='joueur'&&/^[01]$/.test(team)&&data.individual[0][team].some(r=>r.number===Number(number))
 filters.byTeam=(page==='equipe'||page==='global')&&/^[01]$/.test(team)
 if(filters.byTeam)filters.mapTeam=+team
 if(page==='global')filters.onMap(filters.byTeam,+team)
 if(detail){
   filters.which=+team;filters.number=+number
   const period=location.hash.split('/')[4]
   if(/^[0-3]$/.test(period))filters.idx=+period
 }
 filters.passing=!!data.passArrows&&(!detail||view!=='presence')
 if(page==='joueurs')filters.compare=false
 const recap=page==='stats'&&team!=='premiere'&&data.afterBreak
 const tab=detail?'joueur':['stats','joueurs','xi'].includes(page)?page:'match'
 for(const a of document.querySelectorAll('nav a')){
   if(a.hash==='#'+(detail?'joueurs':tab))a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 }
 document.title='HEGDATA · '+({xi:'XI dynamique · ',stats:'Statistiques · ',joueurs:'Joueurs · ',joueur:'N° '+filters.number+' · '}[tab]||'')+'FC Hégenheim – FC Sierentz Kappelen'
 root.innerHTML='<h1 class="hd-reader">FC Hégenheim – FC Sierentz Kappelen</h1>'+fixtureHero(data)+summary()+
  '<footer class="hd-footer"><span>FC Hégenheim · '+(recap?'Match · 48:21 et 49:08':'1re mi-temps · 00:00 – 48:21')+'</span><button>Lire la méthode</button></footer>'
 root.querySelector('footer button').onclick=()=>about.showModal()
 if(tab==='xi')attachLineup(root.querySelector('.hd-report'),data,{
   side:team,index:number,number:view,
   link:(t,n,i)=>'#joueur/'+t+'/'+n+'/passes/'+(i>0&&i<4?i:0),
   route:(t,i,n)=>history.replaceState(null,'','#xi/'+t+'/'+i+(n?'/'+n:''))})
 else if(recap)attachBalance(root.querySelector('.hd-report'),data,team)
 else attachReport(root.querySelector('.hd-report'),data,tab,filters)
 window.scrollTo(0,0)
}
async function load(){
 try{
   const r=await fetch('./match.json?v=xi19a')
   if(!r.ok)throw Error('match')
   data=await r.json()
   if(!data.individual?.length||!data.periods?.length)throw Error('empty')
   const skip=location.hash==='#main'
   if(skip)history.replaceState(null,'','#match')
   render()
   if(skip)root.focus()
   window.addEventListener('hashchange',render)
 }catch{
   root.innerHTML='<h1>Match indisponible</h1><p role="alert">Impossible de charger les données du match.</p><button class="hd-info">Réessayer</button>'
   root.querySelector('button').onclick=load
 }
}
load()
