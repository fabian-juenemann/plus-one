export const suchstand213=(function parameter213(suche,werte){
 const opt=new URLSearchParams(suche)
 if(opt.get('basis213')==='1')return suche||''
 for(const [name,wert] of Object.entries(werte))if(!opt.has(name))opt.set(name,wert)
 return '?'+opt
})(globalThis.location?.search,{"vorderlicht207":"1","anschlag207":"1","kontrast207":"1","nebel207":"1","traverse208":"1","mittig210":"1","vorn208":"1","lichtnah208":"1","harmonie208":"1","erstereihe208":"1","ziel208":"fokus","front212":"1","club212":"1","sonne212":"1","bogen212":"1","welle212":"1","wand207":"1","haut213":"1","streifen213":"1","koenner207":"1","stoff207":"1","silber212":"1","fuelle207":"1","fuelle209":"1","kontakt208":"1","pan214":"1","reflex214":"1","schatten216":"1","riss216":"1","zug218":"1"})