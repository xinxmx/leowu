const fs=require('fs'),path=require('path');
fs.mkdirSync('dist/assets',{recursive:true});
fs.copyFileSync('index.html','dist/index.html');
for(const f of fs.readdirSync('assets-b64')){
  const out=path.join('dist/assets',f.replace(/\.b64$/,''));
  fs.writeFileSync(out,Buffer.from(fs.readFileSync(path.join('assets-b64',f),'utf8').trim(),'base64'));
}
console.log('decoded',fs.readdirSync('dist/assets').length,'files');
