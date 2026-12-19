import {fixtureHero,summary,attachReport} from './matchday.js?v=terrain19'
const root=document.querySelector('#main')
const about=document.querySelector('#hd-about')
document.querySelector('#about').onclick=()=>about.showModal()
document.querySelector('.skip').onclick=event=>{
 event.preventDefault()
 root.focus()
}
const filters={}
let data
function render(){
 if(location.hash==='#main'){root.focus();return}
 const [page,team,number]=location.hash.slice(1).split('/')
 const detail=page==='joueur'&&/^[01]$/.test(team)&&data.individual[0][team].some(r=>r.number===Number(number))
 if(detail){filters.which=+team;filters.number=+number}
 const tab=detail?'joueur':['stats','joueurs'].includes(page)?page:'match'
 for(const a of document.querySelectorAll('nav a')){
   if(a.hash==='#'+(detail?'joueurs':tab))a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 }
 document.title='HEGDATA · '+({stats:'Statistiques · ',joueurs:'Joueurs · ',joueur:'N° '+filters.number+' · '}[tab]||'')+'FC Hégenheim – Sierentz'
 root.innerHTML='<h1 class="hd-reader">FC Hégenheim – Sierentz</h1>'+fixtureHero(data)+summary()+
  '<footer class="hd-footer"><span>FC Hégenheim · Analyse partielle de la première mi-temps</span><button>Lire la méthode</button></footer>'
 root.querySelector('footer button').onclick=()=>about.showModal()
 attachReport(root.querySelector('.hd-report'),data,tab,filters)
 window.scrollTo(0,0)
}
async function load(){
 try{
   const r=await fetch('./match.json?v=terrain19')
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
