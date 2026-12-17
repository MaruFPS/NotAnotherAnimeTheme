// Preserve current CSS and theme-loading state before USER-APPROVED activation.
// Reads active files only; writes a new private backup, never Vencord files.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {assertSafeOutput,ROOT}=require('./build.cjs');
if(process.argv.length!==2)throw Error('This preservation command accepts no arguments.');
if(!process.env.APPDATA)throw Error('APPDATA is required.');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const directory='.local/runtime-backups/'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(4).toString('hex');
const vencord=path.join(process.env.APPDATA,'Vencord');
const settingsPath=path.join(vencord,'settings/settings.json');
const settings=JSON.parse(fs.readFileSync(settingsPath,'utf8'));
const state={useQuickCss:settings.useQuickCss,enabledThemes:settings.enabledThemes,themeLinks:settings.themeLinks};
const sources=[['quickCss.css',path.join(vencord,'settings/quickCss.css')],
  ...fs.readdirSync(path.join(vencord,'themes'),{withFileTypes:true}).filter(e=>e.isFile()&&e.name.endsWith('.css')).map(e=>['themes/'+e.name,path.join(vencord,'themes',e.name)])];
const manifest=[];
for(const [name,source] of sources){
  const bytes=fs.readFileSync(source),relative=directory+'/'+name,destination=assertSafeOutput(relative);
  fs.mkdirSync(path.dirname(destination),{recursive:true});
  fs.writeFileSync(destination,bytes,{flag:'wx'});
  if(sha(fs.readFileSync(destination))!==sha(bytes))throw Error('Backup verification failed.');
  manifest.push({file:name,bytes:bytes.length,sha256:sha(bytes)});
}
const receipt={format:1,activationPerformed:false,settingsFileSha256:sha(fs.readFileSync(settingsPath)),themeState:state,files:manifest};
fs.writeFileSync(assertSafeOutput(directory+'/manifest.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({pass:true,backup:path.join(ROOT,directory),files:manifest.length,activationPerformed:false},null,2));
