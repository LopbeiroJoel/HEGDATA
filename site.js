import {fixtureHero,summary,attachReport} from './matchday.js'
const root=document.querySelector('#main')
const about=document.querySelector('#hd-about')
document.querySelector('#about').onclick=()=>about.showModal()
const filters={}
let data
function render(){
 if(location.hash==='#main'){root.focus();return}
 const tab=location.hash==='#stats'?'stats':'match'
 for(const a of document.querySelectorAll('nav a')){
   if(a.hash==='#'+tab)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 }
 document.title='HEGDATA · '+(tab==='stats'?'Statistiques · ':'')+'FC Hégenheim – Sierentz'
 root.innerHTML='<h1 class="hd-reader">FC Hégenheim – Sierentz</h1>'+fixtureHero(data)+summary()+
  '<footer class="hd-footer"><span>FC Hégenheim · Analyse partielle de la première mi-temps</span><button>Lire la méthode</button></footer>'
 root.querySelector('footer button').onclick=()=>about.showModal()
 attachReport(root.querySelector('.hd-report'),data,tab,filters)
 window.scrollTo(0,0)
}
async function load(){
 try{
   const r=await fetch('./match.json')
   if(!r.ok)throw Error('match')
   data=await r.json()
   if(!data.periods?.length)throw Error('empty')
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
