// KLEAN: offline evidence inventory, not a deployment or legal approval.
import {readFileSync} from 'node:fs';
const origins=['https://c4sino.ca','https://www.c4sino.ca'];
const routes=['/','/fr/','/es/','/en/','/affiliate-disclosure.html','/css/overlay.css','/css/safety.css','/en/affiliate-disclosure.html','/en/index.html','/en/privacy.html','/en/responsible-gambling.html','/en/terms.html','/es/index.html','/es/privacy.html','/fr/index.html','/index.html','/leads.html','/privacy.html','/responsible-gambling.html','/terms.html','/signup.html','/welcome.html'];
const assets=['apple-touch-icon.png','favicon-32.png','favicon-64.png','favicon.ico','logo-mark.png'].map(x=>'/assets/'+x);
function verify(rows, paths) {
 const expected=new Set(origins.flatMap(o=>paths.map(p=>o+p)));
 if(!Array.isArray(rows)||rows.length!==expected.size) throw Error('count');
 for(const r of rows) if(!expected.delete(r.url)||r.status!==200||!(/^[a-f0-9]{64}$/.test(r.expectedSha256))||r.actualSha256!==r.expectedSha256) throw Error('identity or digest');
 if(expected.size) throw Error('missing');
}
try {
 const r=JSON.parse(readFileSync(process.argv[2],'utf8'));
 verify(r.routes,routes); verify(r.assets,assets);
 for(const d of ['D1','D2','D3','D4','D5']) if(typeof r.decisions?.[d]!=='string'||!r.decisions[d].trim()) throw Error('missing decision reference '+d);
 console.log('PASS inventory 44 routes / 10 assets; decision references present, not authenticated');
} catch(e){console.error('HOLD:',e.message);process.exitCode=1;}
