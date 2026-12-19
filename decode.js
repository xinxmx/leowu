const fs=require('fs'),path=require('path');
fs.mkdirSync('assets',{recursive:true});
for(const f of fs.readdirSync('assets-b64')){
  const out=path.join('assets',f.replace(/\.b64$/,''));
  fs.writeFileSync(out,Buffer.from(fs.readFileSync(path.join('assets-b64',f),'utf8').trim(),'base64'));
}
console.log('decoded',fs.readdirSync('assets').length,'files');
