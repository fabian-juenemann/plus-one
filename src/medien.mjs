// From the source folder: node src/medien.mjs "../Website" [--copy]
// Node.js 24. No package setup or network access. No site code is executed.
// This checks the base media set only. Rights and user contributions are separate.
import {createHash} from 'node:crypto'
import {constants,openSync,closeSync,readFileSync,writeFileSync,fstatSync,lstatSync,
  mkdirSync,realpathSync,statfsSync} from 'node:fs'
import {isAbsolute,join,relative,resolve,sep,parse} from 'node:path'

import {pathToFileURL} from 'node:url'

const spec=Object.freeze({
  records:60,files:804,bytes:716892446,
  names:'356a87d9a931b256ee7a06b37405ed5a53fb0d9bc466d3ea399148eb409c0262',
  list:'511d6670a29214b7b2616085ea06896c7a2615cf99263d151532410f9cbea4ac',
  catalog:'9b0694354d4eb48de444230122a0cd1bc0cd25617d831f1d3dd9176c8ee63fa6'
})
const hash=data=>createHash('sha256').update(data).digest('hex')
function requireTrue(pass,reason){if(!pass)throw Error(reason)}
const stat=file=>lstatSync(file,{throwIfNoEntry:false})
function folder(path){
  const s=stat(path)
  requireTrue(s?.isDirectory()&&!s.isSymbolicLink(),'Expected a real directory ('+path+')')
}
function root(path){
  requireTrue(typeof path==='string'&&path.trim().length,'Missing directory')
  const full=resolve(path)
  if(process.platform==='win32')requireTrue(/^[a-z]:\\/i.test(full),'Use a local drive')
  let part=parse(full).root
  requireTrue(full!==part,'Choose a project folder')
  for(const name of full.slice(part.length).split(sep)){
    part=join(part,name)
    folder(part)
  }
  return realpathSync.native(full)
}
const separate=(a,b)=>{
  const p=relative(a,b)
  return isAbsolute(p)||p==='..'||p.startsWith('..'+sep)
}
// Only explicitly listed files are opened. No directory enumeration or globbing.
function read(base,key,max,expected){
  folder(base)
  let parent=base
  const parts=key.split('/'),leaf=parts.pop()
  for(const name of parts){parent=join(parent,name);folder(parent)}
  const filename=join(parent,leaf),s=stat(filename)
  requireTrue(s?.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size>0&&s.size<=max&&(!expected||s.size===max),
    'Missing file, link or wrong size ('+key+')')
  const fd=openSync(filename,constants.O_RDONLY|(constants.O_NOFOLLOW??0))
  try{
    const f=fstatSync(fd)
    requireTrue(f.isFile()&&f.nlink===1&&f.dev===s.dev&&f.ino===s.ino&&f.size===s.size,'File changed ('+key+')')
    const data=readFileSync(fd)
    requireTrue(data.length===s.size&&(!expected||hash(data)===expected),'Checksum mismatch ('+key+')')
    return data
  }finally{closeSync(fd)}
}

// Pin the paths before using any of them. The file names and contents must
// match independently of the website's programme files and language copies.
export function mediaNames(text) {
  const lines=[...text.matchAll(/^\s*einrichten\((\[[^\r\n]*\])\)\s*$/gm)]
  requireTrue(lines.length===1,'Missing or ambiguous site file list')
  const files=JSON.parse(lines[0][1])
  requireTrue(Array.isArray(files)&&files.every(k=>typeof k==='string')&&
    !files.includes('alle.html')&&!files.includes('gast2590.js')&&
    ['index.html','projektpfad.js','anfang/vorraum.js','dist/spiel.js'].every(k=>files.includes(k)),
    'Expected the regular website, without a guest page')
  const names=files.filter(n=>!/\.(?:js|css|html)$/.test(n)&&
    !/^(?:LICENSE$|NOTICE\.txt$|licenses\/|docs\/)/.test(n)).sort()
  requireTrue(names.length===spec.files&&hash(JSON.stringify(names))===spec.names,
    'Wrong set of media paths. Use the original site for this edition.')
  return names
}
function checkProject(source,site){
  requireTrue(separate(source,site)&&separate(site,source),'Unpack into two separate folders')
  const p=JSON.parse(read(source,'package.json',65536))
  requireTrue(p.name==='plus-one'&&p.scripts?.build==='node build.mjs','Expected the Plus One source folder')
  read(source,'build.mjs',1024*1024)
  for(const key of ['web/anfang/platte.js','src/spiel/spiel.js']){
    const lines=[...read(source,key,8*1024*1024).toString().matchAll(/^const bestand2629 = (\[.*\])\r?$/gm)]
    requireTrue(lines.length===1,'Unknown source catalog ('+key+')')
    const rows=JSON.parse(lines[0][1])
    requireTrue(Array.isArray(rows)&&rows.length===spec.records&&hash(JSON.stringify(rows))===spec.catalog,
      'Source catalog does not match the edition ('+key+')')
  }
  const html=read(site,'index.html',1024*1024).toString()
  requireTrue(html.includes('src="./projektpfad.js"'),'Expected the matching static website')
  return mediaNames(read(site,'projektpfad.js',4*1024*1024).toString('utf8'))
}
function fresh(source){
  folder(source)
  requireTrue(!stat(join(source,'media')),'Existing media path. Use a fresh source copy without media')
}
export function run(args) {
  const [website,option]=args
  requireTrue((args.length===1||args.length===2&&option==='--copy')&&website&&!website.startsWith('--'),
    'Usage from the source folder: node src/medien.mjs "../Website" [--copy]')
  const source=root(process.cwd()),site=root(website)
  const names=checkProject(source,site)
  const destination=join(source,'media'),copy=option==='--copy'
  if(copy)fresh(source)
  const existing=!!stat(destination)
  if(existing)folder(destination)
  let bytes=0
  const files=[]
  for(const key of names){
    const data=read(site,key,100*1024*1024-1)
    bytes+=data.length
    requireTrue(bytes<=spec.bytes,'Unexpected media size')
    const digest=hash(data)
    files.push([key,[data.length,digest]])
    if(existing)read(destination,key,data.length,digest)
  }
  requireTrue(bytes===spec.bytes&&hash(JSON.stringify(files.sort()))===spec.list,
    'Media checksum mismatch. Use the original site for this edition.')
  const report={files:files.length,bytes,sha256:spec.list,existing,copied:false}
  if(!copy)return report
  const fs=statfsSync(source,{bigint:true})
  requireTrue(fs.bavail*fs.bsize>=BigInt(bytes)+BigInt(files.length)*fs.bsize,
    'Insufficient free space on the source drive')
  fresh(source)
  mkdirSync(destination)
  try{
    const created=new Set()
    for(const [key,[length,sha]] of files){
      const data=read(site,key,length,sha)
      folder(destination)
      let dir=destination
      const parts=key.split('/'),leaf=parts.pop()
      for(const name of parts){
        dir=join(dir,name)
        if(!created.has(dir)){mkdirSync(dir);created.add(dir)}
        folder(dir)
      }
      writeFileSync(join(dir,leaf),data,{flag:'wx'})
      read(destination,key,length,sha)
    }
  }catch(error){
    throw Error('Copy interrupted. Keep the incomplete folder separate. Use a fresh source copy. '+error.message)
  }
  return {...report,copied:true}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{console.log(JSON.stringify(run(process.argv.slice(2))))}
  catch(error){console.error(error.message);process.exitCode=1}
}
