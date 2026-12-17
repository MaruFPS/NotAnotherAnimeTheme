// Temporary diagnostic on generated DEVELOPMENT backend only. No active-file writes.
// Lets approved runtime tests demonstrate inheritance without replacing QuickCSS.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {ROOT,assertSafeOutput}=require('./build.cjs');
const mode=process.argv[2];
if(process.argv.length!==3||!['--enable','--restore'].includes(mode))throw Error('Usage: node scripts/shared-update-probe.cjs --enable|--restore');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const relative='.local/nagt-dev/backend/naat.v3.css',backend=assertSafeOutput(relative);
const statePath=assertSafeOutput('.local/nagt-probes/active.json');
const quick=process.env.APPDATA&&path.join(process.env.APPDATA,'Vencord/settings/quickCss.css');
const quickHash=()=>quick&&fs.existsSync(quick)?sha(fs.readFileSync(quick)):null;
if(mode==='--enable'){
  if(fs.existsSync(statePath)&&!JSON.parse(fs.readFileSync(statePath,'utf8')).restored)throw Error('A previous probe is active. Restore it first.');
  const bytes=fs.readFileSync(backend);
  const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'.local/nagt-dev/manifest.json'),'utf8'));
  if(sha(bytes)!==manifest.outputs[relative].sha256)throw Error('Development backend differs from its manifest; preserve/rebuild before probing.');
  const backupRelative='.local/nagt-probes/backend-'+sha(bytes)+'.css';
  const backup=assertSafeOutput(backupRelative);
  fs.mkdirSync(path.dirname(backup),{recursive:true});
  if(fs.existsSync(backup)){if(!fs.readFileSync(backup).equals(bytes))throw Error('Probe backup conflict.');}
  else fs.writeFileSync(backup,bytes,{flag:'wx'});
  const probed=Buffer.concat([bytes,Buffer.from('\n:root{--nagt-internal-runtime-probe:phase1-shared-update}\n')]);
  const receipt={format:1,backup:backupRelative,originalSha256:sha(bytes),probedSha256:sha(probed),quickCssSha256:quickHash(),restored:false};
  fs.writeFileSync(statePath,JSON.stringify(receipt,null,2)+'\n');
  fs.writeFileSync(backend,probed);
  console.log(JSON.stringify({pass:true,scope:'generated development backend only',probe:'phase1-shared-update',next:'Reload approved test client; do not replace QuickCSS. Restore probe before build checks.'}));
}else{
  const receipt=JSON.parse(fs.readFileSync(statePath,'utf8'));
  if(receipt.format!==1||!/^\.local\/nagt-probes\/backend-[a-f0-9]{64}\.css$/.test(receipt.backup))throw Error('Invalid fixed probe backup record.');
  if(receipt.restored)throw Error('Probe already restored.');
  const bytes=fs.readFileSync(assertSafeOutput(receipt.backup));
  if(sha(bytes)!==receipt.originalSha256||sha(fs.readFileSync(backend))!==receipt.probedSha256)throw Error('Probe/backend changed. Preserve it and investigate; no restoration performed.');
  fs.writeFileSync(backend,bytes);
  receipt.restored=true;receipt.quickCssUnchanged=receipt.quickCssSha256===quickHash();
  fs.writeFileSync(statePath,JSON.stringify(receipt,null,2)+'\n');
  console.log(JSON.stringify({pass:true,backendRestoredExactly:true,quickCssUnchanged:receipt.quickCssUnchanged,next:'Reload the test client; diagnostic probe should be empty.'}));
}
