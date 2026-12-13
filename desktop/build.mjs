import {packager} from '@electron/packager'
import {mkdirSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const [platform,arch]=process.argv.slice(2)
const dir='work/desktop'
mkdirSync(dir,{recursive:true});mkdirSync('release',{recursive:true})
for(const file of ['main.cjs','package.json'])copyFileSync(`desktop/${file}`,`${dir}/${file}`)
copyFileSync('dist/IsletArcade.html',`${dir}/IsletArcade.html`)
const [path]=await packager({dir,name:'Islet Arcade',platform,arch,electronVersion:'45.7.0',appBundleId:'games.islet.arcade',overwrite:true,out:'work/apps',prune:false,asar:true})
const name=`IsletArcade-${{win32:'Windows',linux:'Linux',darwin:'macOS'}[platform]}-${arch}`
if(platform==='darwin'&&process.platform==='darwin'){
  execFileSync('codesign',['--force','--deep','--sign','-',`${path}/Islet Arcade.app`])
  execFileSync('ditto',['-c','-k','--sequesterRsrc','--keepParent',`${path}/Islet Arcade.app`,`release/${name}.zip`])
}else execFileSync('zip',['-qry',`${process.cwd()}/release/${name}.zip`,'.'],{cwd:path})
