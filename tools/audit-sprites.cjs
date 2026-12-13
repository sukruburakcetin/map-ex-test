#!/usr/bin/env node
// Offline, dependency-free integrity check for the active Mapillary release.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(file, 'utf8');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const errors = [];
// The released object atlas uses common artwork for three classification families.
function artwork(kind, code) {
  if (kind !== 'objects') return code;
  return code.replace(/^(marking--discrete--text)--(other|bus)$/, '$1')
    .replace(/^(object--traffic-light--(?:general-upright|pedestrians))-(front|back|side)$/, '$1');
}
function check(ok, message) { if (!ok) errors.push(message); }
function compare(expected, actual, scope) {
  for (const code of expected) if (!actual.has(code)) errors.push(scope + ' missing ' + code);
}
function audit(observed = {}) {
  const constants = read(path.join(root,'src/utils/constants.ts'));
  const names = new Set(Array.from(read(path.join(root,'src/utils/mapillaryObjectNameMap.ts'))
    .matchAll(/^\s*["']([^"']+)["']\s*:/gm), match => match[1]));
  for (const kind of ['signs','objects']) {
    const release = constants.match(new RegExp('sprites/(mapillary-[a-f0-9]+)/package_'+kind+'/package_'+kind))[1];
    const dir = path.join(root,'src/runtime/assets/sprites',release);
    const snapshot = JSON.parse(read(path.join(dir,'SNAPSHOT.json')));
    check(release === 'mapillary-'+snapshot.commit.slice(0,12), 'Unexpected snapshot commit');
    const indexes = [];
    for (const ratio of [1,2]) {
      const base = 'package_'+kind+'/package_'+kind+(ratio===2?'@2x':'');
      const assets = {};
      for (const ext of ['png','webp','json']) {
        const filename = base+'.'+ext;
        const file = snapshot.files.find(entry=>entry.path===filename);
        const bytes = assets[ext] = fs.readFileSync(path.join(dir,filename));
        check(file && file.bytes===bytes.length && file.sha256===hash(bytes),filename+' differs from SNAPSHOT.json');
      }
      const width=assets.png.readUInt32BE(16), height=assets.png.readUInt32BE(20);
      const cells = new Map(), metadata=JSON.parse(assets.json), size=32*ratio;
      indexes.push(new Set(Object.keys(metadata)));
      for (const [code,cell] of Object.entries(metadata)) {
        const {x,y}=cell, key=x+','+y;
        check(code.trim() && cell.pixelRatio===ratio && cell.width===size && cell.height===size &&
          Number.isInteger(x) && Number.isInteger(y) && x>=0 && y>=0 && x%size===0 && y%size===0 &&
          x+size<=width && y+size<=height,base+' invalid cell '+code);
        check(!cells.has(key) || cells.get(key)===artwork(kind,code),base+' repeated cell '+key+' for '+code);
        cells.set(key,artwork(kind,code));
      }
    }
    const [normal,retina]=indexes;
    check(normal.size>0,kind+' catalog is empty');
    compare(normal,retina,kind+' 2x');compare(retina,normal,kind+' 1x');
    if (kind==='objects') {
      compare(names,normal,'Object artwork');compare(normal,names,'Object labels');
    }
    const input=observed[kind]??[];
    if (!Array.isArray(input)||input.some(code=>typeof code!=='string')) throw Error('Expected code strings in '+kind);
    compare(new Set(input),normal,kind+' catalog');
    console.log(kind+' — '+normal.size+' base, '+retina.size+' retina, '+new Set(input).size+' observed');
  }
}
try {
  const args=process.argv.slice(2);
  if (args.length && (args.length!==2 || args[0]!=='--observed')) throw Error('Use node tools/audit-sprites.cjs [--observed codes.json]');
  const observed=args.length?JSON.parse(read(args[1])):{};
  if (!observed || Array.isArray(observed)||typeof observed!=='object'||Object.keys(observed).some(k=>!['signs','objects'].includes(k))) throw Error('Expected an object with signs and/or objects arrays');
  audit(observed);
} catch (error) { errors.push(error.message); }
if (errors.length) {
  for (const message of errors) console.error(message);
  process.exitCode=1;
} else console.log('Sprite audit passed.');
