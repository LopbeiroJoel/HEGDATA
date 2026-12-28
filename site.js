import {attachCirculation,passScope} from './circulation.js?v=reception33a'
import {playingField,fixtureHero,summary,attachReport,attachBalance,attachSecondSquad,passGlyph} from './matchday.js?v=reception33a'
import {attachLineup,attachPlacement} from './lineup.js?v=reception33a'
import {projectedView,volumeView,useEstimates,comparisonSwitch,bindComparison} from './estimates.js?v=reception33a'
const root=document.querySelector('#main')
const about=document.querySelector('#hd-about')
document.querySelector('#about').onclick=()=>about.showModal()
document.querySelector('.skip').onclick=event=>{
 event.preventDefault()
 root.focus()
}
const filters={onDirectory(path){
 document.querySelector('nav a[href^="#joueurs"]').href=path
},onMap(byTeam,team){
 const hash=byTeam?'#equipe/'+team:'#match'
 if(location.hash!==hash)history.replaceState(null,'',hash)
}}
let data,initial
function render(){
 const wide=/^#(?:joueurs?|placement|stats\/joueurs)(?:\/|$)/.test(location.hash)
 data=wide?volumeView(initial):useEstimates()?projectedView(initial):initial
 if(location.hash==='#main'){root.focus();return}
 const [page,team,number,view,selection]=location.hash.slice(1).split('/')
 const xiSecond=page==='xi'&&team==='seconde'
 const homeSecond=page==='match'&&team==='seconde'
 const second=page==='joueur'&&view==='seconde'||page==='joueurs'&&team==='seconde'
 const roster=second?data.afterBreak.individual:data.individual
 const detail=page==='joueur'&&/^[01]$/.test(team)&&roster[0][team].some(r=>r.number===Number(number))
 filters.byTeam=(page==='equipe'||page==='global')&&/^[01]$/.test(team)
 if(filters.byTeam)filters.mapTeam=+team
 if(page==='global')filters.onMap(filters.byTeam,+team)
 if(detail&&!second){
   filters.which=+team;filters.number=+number
   filters.idx=/^[0-3]$/.test(selection)?+selection:0
 }
 filters.passing=!!data.passArrows&&(!detail||view!=='presence')
 if(page==='joueurs'){
   filters.comparisonGroup=selection
   if(!second){
     filters.which=team==='premiere'&&number==='1'?1:0
     filters.idx=team==='premiere'&&/^[0-3]$/.test(view)?+view:0
   }
 }
 const recap=page==='stats'&&data.afterBreak
 const foot=page==='placement'||recap&&(!team||team==='joueurs')?'Match · 48:21 et 49:08':homeSecond||xiSecond||second||recap&&team==='seconde'?'2e mi-temps · 45:00 – 94:08':'1re mi-temps · 00:00 – 48:21'
 const tab=detail?'joueur':['stats','joueurs','xi','placement','passes'].includes(page)?page:'match'
 for(const a of document.querySelectorAll('nav a')){
   if(a.hash.split('/')[0]==='#joueurs')a.href=homeSecond||xiSecond||recap&&team==='seconde'?'#joueurs/seconde/0/0':'#joueurs'
   if(a.hash.split('/')[0]==='#placement')a.href=detail?'#placement/'+team+'/'+number+'/'+(second?2:1):homeSecond||xiSecond||second||recap&&team==='seconde'?'#placement/0/0/2':'#placement'
   if(a.hash.split('/')[0]==='#xi')a.href=homeSecond||xiSecond||second||recap&&team==='seconde'?'#xi/seconde':'#xi'
   if(a.hash.split('/')[0]==='#'+(detail?'joueurs':tab))a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 }
 document.title='HEGDATA · '+({passes:'Passes · ',placement:'Placement pendant le match · ',xi:'XI dynamique · ',stats:'Statistiques · ',joueurs:'Joueurs · ',joueur:'N° '+number+' · '}[tab]||'')+'FC Hégenheim – FC Sierentz Kappelen'
 root.innerHTML='<h1 class="hd-reader">FC Hégenheim – FC Sierentz Kappelen</h1>'+fixtureHero(data)+(page==='passes'?passScope(data):wide?'<div class="pl-basis">Estimation large</div>':comparisonSwitch(!!data.assisted))+summary()+
  '<footer class="hd-footer"><span>FC Hégenheim · '+foot+'</span><button>Lire la méthode</button></footer>'
 bindComparison(root,render)
 root.querySelector('footer button').onclick=()=>about.showModal()
 if(tab==='passes')attachCirculation(root.querySelector('.hd-report'),data,playingField,passGlyph)
 else if(tab==='placement')attachPlacement(root.querySelector('.hd-report'),data,{side:team,number,range:view})
 else if(tab==='xi')attachLineup(root.querySelector('.hd-report'),data,{
   glyph:passGlyph,showPasses:location.hash.endsWith('/passes'),side:xiSecond?number:team,index:xiSecond?view:number,number:xiSecond?location.hash.split('/')[4]:view,second:xiSecond,
   link:(t,n,i)=>'#joueur/'+t+'/'+n+(xiSecond?'/seconde/':'/passes/')+(i>0&&i<4?i:0),
   route:(t,i,n,passes)=>history.replaceState(null,'',(xiSecond?'#xi/seconde/':'#xi/')+t+'/'+i+(n||passes?'/'+n:'')+(passes?'/passes':''))})
 else if(recap||homeSecond)attachBalance(root.querySelector('.hd-report'),data,homeSecond?'reprise':team,filters)
 else if(second&&(detail||page==='joueurs'))attachSecondSquad(root.querySelector('.hd-report'),data,detail?team:number,detail?number:null,detail?selection:view,filters)
 else attachReport(root.querySelector('.hd-report'),data,tab,filters)
 if(recap&&team==='joueurs')root.querySelector('.hd-all-players').scrollIntoView()
 else window.scrollTo(0,0)
}
async function load(){
 try{
   const r=await fetch('./match.json?v=reception33a')
   if(!r.ok)throw Error('match')
   data=await r.json()
   initial=data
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
