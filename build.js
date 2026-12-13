import {build} from 'esbuild'
import {readFileSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=path=>readFileSync(path,'utf8')
const font=(name,weight)=>'data:font/woff2;base64,'+readFileSync(`node_modules/@fontsource/${name}/files/${name}-latin-${weight}-normal.woff2`).toString('base64')
const template=read('index.html').replace('VOYAGE_STYLE',read('voyage.css')).replace('POP',font('lilita-one',400)).replace('ROUND',font('nunito',800))
const licenses=['three','@fontsource/lilita-one','@fontsource/nunito'].map(name=>read(`node_modules/${name}/LICENSE`)).join('\n')
mkdirSync('dist',{recursive:true})
for(const [mode,name] of Object.entries({reef:'Reef Runner',rally:'Pocket Rally',sky:'Sky Post',tide:'Tide Club',arcade:'Islet Arcade'})){
  const {outputFiles}=await build({entryPoints:['launcher.js'],bundle:true,write:false,minify:true,target:'es2020',define:{EDITION:JSON.stringify(mode)}})
  const html=template.replace('NAME',name).replace('GAME',()=>outputFiles[0].text)+`\n<!-- ${licenses} -->`
  writeFileSync(`dist/${name.replace(' ','')}.html`,html)
}
for(const file of ['icon-192.png','icon-512.png','manifest.webmanifest'])copyFileSync(file,`dist/${file}`)
const hash=createHash('sha256').update(read('dist/IsletArcade.html')).digest('hex').slice(0,16)
writeFileSync('dist/sw.js',read('sw.js').replace('ARCADE_HASH',hash))
