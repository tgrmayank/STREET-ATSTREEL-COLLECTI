const fs=require('fs'),path=require('path');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(f=>f.isDirectory()?walk(path.join(d,f.name)):[path.join(d,f.name)]);
const files=['./',...walk('dist').map(f=>path.relative('dist',f).split(path.sep).join('/')).filter(f=>f!=='sw.js')];
const s=fs.readFileSync('dist/sw.js','utf8').replace('__VER__',Date.now()).replace('__FILES__',JSON.stringify(files));
fs.writeFileSync('dist/sw.js',s);
