// Das Spiel und der Vorraum verwenden unterschiedliche Browserziele.
// Der Vorraum hält die vier großen Nachladewege getrennt.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs'
import {resolve,dirname,join,relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {constants,copyFileSync,lstatSync} from 'node:fs'
import {web} from './website.mjs'
import {einmischen} from './werkzeuge/einlegen.mjs'
import {anpassen2619 as anpassen,hilfe2619 as hilfe} from './teil2619.mjs'

function vorlagen(wurzel) {
  const texte=new Map()
  function besuche(ordner) {
    for(const eintrag of readdirSync(ordner,{withFileTypes:true})){
      const pfad=join(ordner,eintrag.name)
      if(eintrag.isDirectory())besuche(pfad)
      else{
        assert(eintrag.isFile()&&/\.(?:m?js|html|css)$/.test(pfad),'Keep media outside the source directory')
        texte.set(relative(wurzel,pfad).replaceAll('\\','/'),readFileSync(pfad))
      }
    }
  }
  besuche(wurzel)
  return texte
}

export async function bauen(root,esbuild,nodePaths=[]) {
  assert.equal(esbuild.version,'0.28.2')
  const browser=join(root,'web')
  const output=vorlagen(browser)
  const vorraum='anfang/vorraum.js'
  const menue=await esbuild.build({
    absWorkingDir:browser,entryPoints:[vorraum],bundle:true,format:'esm',
    target:['chrome104','firefox110','safari16.4'],minify:true,charset:'utf8',
    treeShaking:true,legalComments:'inline',write:false,metafile:true,
    plugins:[{name:'nachladen',setup(api) {
      api.onResolve({filter:/.*/},a=>{
        if(a.kind!=='dynamic-import')return
        assert.equal(dirname(a.importer),join(browser,'anfang'))
        assert(/^(\.\/[\w-]+\.js|\/dist\/spiel\.js|\.\.\/musik\/[\w-]+\.js)$/.test(a.path))
        return {path:a.path,external:true}
      })
    }}]
  })
  assert.equal(menue.outputFiles.length,1)
  output.set(vorraum,menue.outputFiles[0].contents)
  const dist=join(root,'dist')
  const spiel=await esbuild.build({
    absWorkingDir:join(root,'src'),entryPoints:['spiel/spiel.js'],bundle:true,
    splitting:true,format:'esm',target:'chrome140',minify:true,sourcemap:false,
    outdir:dist,write:false,metafile:true,nodePaths
  })
  for(const f of spiel.outputFiles){
    assert.equal(dirname(f.path),dist)
    output.set('dist/'+relative(dist,f.path),f.contents)
  }
  const graph=spiel.metafile.inputs
  return {output,menue:menue.metafile.inputs,graph}
}

function dateipfad(n) {
  return n==='.nojekyll'||/^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/u.test(n)&&
    !n.endsWith('.')&&!n.includes('..')&&!n.includes('/node_modules/')&&
    !/(?:^|\/)mode-two(?:_t1300)?(?:\.|\/|$)/i.test(n)
}

const sha=b=>createHash('sha256').update(b).digest('hex')

function medienliste(wurzel) {
  assert(lstatSync(wurzel).isDirectory(),'Missing media directory.')
  const bestand=Object.create(null)
  function besuche(ordner) {
    for(const eintrag of readdirSync(ordner,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)){
      const pfad=join(ordner,eintrag.name)
      const n=relative(wurzel,pfad).replaceAll('\\','/')
      assert(dateipfad(n)&&n!=='.nojekyll',n)
      if(eintrag.isDirectory()){besuche(pfad);continue}
      assert(eintrag.isFile(),'Expected a regular media file at '+n)
      if(n==='package.json')continue
      assert(/^(?:raeume|ton|musik|anfang|licht|texte|personen|bild|mottos|quellen|daten|schrift|kern)\//.test(n),n)
      assert(/\.(?:json|bin|txt|pcm|ogg|webp|wav|webm|bc7|bc6h|rg8|png|mp3|svg|ttf|rgba|woff2)$/.test(n),n)
      assert(!/roman\/stimmen(?:\.json|\/)/.test(n),n)
      const inhalt=readFileSync(pfad)
      bestand[n]=[inhalt.length,sha(inhalt)]
    }
  }
  besuche(wurzel)
  assert(Object.hasOwn(bestand,'musik/katalog.json'))
  return bestand
}

export function seiten(output,medien) {
  const code=Object.fromEntries([...output].map(([n,b])=>[n,Buffer.from(b).toString('utf8')]))
  const ergebnis=web({code,medien},{anpassen,hilfe})
  assert(ergebnis.texte instanceof Map)
  for(const name of ['alle.html','gast2590.js','gaesteliste/index.html','package.json'])
    assert(!ergebnis.texte.has(name)&&!Object.hasOwn(ergebnis.medien,name),name)
  assert(ergebnis.texte.has('index.html')&&ergebnis.texte.has('teil2619.js'))
  const namen=new Set()
  for(const n of [...ergebnis.texte.keys(),...Object.keys(ergebnis.medien)]){
    assert(dateipfad(n)&&!namen.has(n.toLowerCase()),n)
    namen.add(n.toLowerCase())
  }
  return ergebnis
}

function checkSize(texts,media) {
  let total=0
  for(const text of texts.values())total+=Buffer.byteLength(text,'utf8')
  for(const [size] of Object.values(media))total+=size
  assert(Number.isSafeInteger(total)&&total<950000000,'The site must stay below 950,000,000 bytes.')
}

export function vorbereiten(root,output,beitrag=null) {
  const eingang=join(root,'media')
  const {original,programme,ersatz}=einmischen(root,medienliste(eingang),output,beitrag)
  const {texte,medien}=seiten(programme,original)
  checkSize(texte,medien)
  for(const [n,paar] of Object.entries(medien))assert.deepEqual(paar,original[n],n)
  return {eingang,texte,medien,ersatz}
}

export function schreibe(root,ziel,output,beitrag=null) {
  assert(!existsSync(ziel),'Choose a new output directory')
  const {eingang,texte,medien,ersatz}=vorbereiten(root,output,beitrag)
  mkdirSync(ziel)
  for(const [name,text] of texte){
    const p=join(ziel,name)
    mkdirSync(dirname(p),{recursive:true})
    writeFileSync(p,text,{flag:'wx'})
  }
  for(const [n,[laenge,h]] of Object.entries(medien)){
    const p=join(ziel,n)
    mkdirSync(dirname(p),{recursive:true})
    if(ersatz.has(n))writeFileSync(p,ersatz.get(n),{flag:'wx'})
    else copyFileSync(join(eingang,n),p,constants.COPYFILE_EXCL)
    assert.equal(lstatSync(p).size,laenge,n)
    assert.equal(sha(readFileSync(p)),h,n)
  }
  return {programm:texte.size,medien:Object.keys(medien).length}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const root=import.meta.dirname
  const require=createRequire(import.meta.url)
  assert.equal(JSON.parse(readFileSync(join(root,'node_modules/three/package.json'))).version,'0.187.0')
  const name=process.argv[2]||'ausgabe'
  assert(process.argv.length<=3&&/^[\w-]+$/.test(name),'Specify a single directory name')
  const {output}=await bauen(root,require('esbuild'))
  const erfolg=schreibe(root,resolve(root,name),output)
  console.log(erfolg.programm+' program files and '+erfolg.medien+' media files')
}
