const fs=require('fs'),path=require('path')
fs.mkdirSync('dist',{recursive:true})
for(const lib of ['react','react-dom']){
 const dir=path.dirname(require.resolve(lib+'/package.json'))
 fs.copyFileSync(dir+'/umd/'+lib+'.production.min.js','dist/'+lib+'.js')
 fs.copyFileSync(dir+'/LICENSE','dist/'+lib+'-LICENSE.txt')
}
for(const name of ['index.html','style.css'])fs.copyFileSync('src/'+name,'dist/'+name)
fs.writeFileSync('dist/app.js',require('@babel/core').transformFileSync('src/app.jsx',{presets:[[require.resolve('@babel/preset-react'),{runtime:'classic'}]]}).code)
