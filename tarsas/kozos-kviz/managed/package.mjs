import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import path from 'node:path';
const [site,archive]=process.argv.slice(2);
if(!site||!archive||!path.isAbsolute(site)||!path.isAbsolute(archive))throw Error('Abszolút Sites-forrás és tar célútvonal kell.');
const manifest=JSON.parse(readFileSync(path.join(site,'.openai/hosting.json')));
if(manifest.project_id!=='appgprj_6b0c142de9588191abe81a532f5c2af1')throw Error('Eltérő projekt.');
// Keep dist/server/index.js: flattening to server/index.js is not a supported Sites entrypoint.
execFileSync('tar',['-cf',archive,'-C',site,'.openai/hosting.json','dist/server/index.js','-C',path.join(site,'dist'),'drizzle']);
console.log('Built Worker and additive migrations packaged for the existing Site.');
