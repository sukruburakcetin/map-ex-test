#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const patches = [
  [
    "src/styles/widgetLayout.ts",
    [
      [
        "  width: \"max-content\",\n  whiteSpace: \"normal\",\n  boxSizing: \"border-box\",\n};\n\n// Reserve the lower navigation area without tracking moving SDK arrows.\nexport const toastRules = `\n:is(.mly-viewer-workspace, .mly-fullscreen-imagery) > .mly-toast {\n  bottom: clamp(266px, 32cqh, 320px);\n  line-height: 1.35;\n}\n.mly-toast .mly-cloud-counts { display: block; margin-top: 2px; opacity: .88 }\n.mly-toast [style*=\"animation: spin\"] { border-top-color: currentColor !important }\n@container mly-viewer-pane (height < 700px) {\n  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) > .mly-toast { bottom: 38cqh }\n}\n@container mly-viewer-pane (height < 450px) {\n  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) > .mly-toast { top: 26cqh; bottom: auto }\n}\n@container mly-viewer-pane (height < 450px) or (width < 460px) {\n  .mly-toast .mly-cloud-total { display: none }\n  .mly-toast .mly-cloud-counts { display: inline; margin-inline-start: .4em }\n}\n",
        "  width: \"max-content\",\n  whiteSpace: \"normal\",\n  boxSizing: \"border-box\",\n};\n\n// Reserve the lower navigation area without tracking moving SDK arrows.\nexport const toastRules = `\n:is(.mly-viewer-workspace, .mly-fullscreen-imagery) > .mly-toast {\n  bottom: clamp(130px, 90px + 10cqh, 180px);\n  line-height: 1.35;\n}\n.mly-toast .mly-cloud-counts { display: block; margin-top: 2px; opacity: .88 }\n.mly-toast [style*=\"animation: spin\"] { border-top-color: currentColor !important }\n@container mly-viewer-pane (height < 600px) {\n  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) > .mly-toast { bottom: calc(70px + 40cqh / 3) }\n}\n@container mly-viewer-pane (height < 450px) {\n  :is(.mly-viewer-workspace, .mly-fullscreen-imagery) > .mly-toast { top: 26cqh; bottom: auto }\n}\n@container mly-viewer-pane (height < 450px) or (width < 460px) {\n  .mly-toast .mly-cloud-total { display: none }\n  .mly-toast .mly-cloud-counts { display: inline; margin-inline-start: .4em }\n}\n"
      ]
    ]
  ]
];
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const root = fs.realpathSync('.');
const backup = path.join(root, 'mapillary-toast-clearance-19-20-3-' + hash(root).slice(0,24));
const normalize = data => data.toString('utf8').replace(/\r\n/g,'\n');

function update(data, edits, reverse) {
  let text = normalize(data);
  for (const [oldCode, newCode] of edits) {
    const before = reverse ? newCode : oldCode;
    const after = reverse ? oldCode : newCode;
    if (text.split(before).length !== 2) throw Error('Unexpected or ambiguous source block');
    text = text.replace(before, () => after);
  }
  return Buffer.from(data.includes('\r\n') ? text.replace(/\n/g,'\r\n') : text);
}

function write(file, expected, data) {
  if (!fs.readFileSync(file).equals(expected)) throw Error('Concurrent edit in ' + file);
  const temp = file + '.' + crypto.randomUUID();
  fs.writeFileSync(temp, data, {flag:'wx',mode:fs.statSync(file).mode & 0o777});
  try { fs.renameSync(temp,file); }
  finally { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
}

function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => !['--check','--undo'].includes(arg))) throw Error('Usage: node toast-clearance-19-20-3.cjs [--check] [--undo]');
  const undo = args.includes('--undo');
  if (JSON.parse(fs.readFileSync('manifest.json','utf8').replace(/^\uFEFF/,'')).name !== 'mapillary-explorer') throw Error('Run from the Mapillary Explorer widget directory.');
  const saved = fs.existsSync(backup);
  if (undo && !saved) throw Error('No local backup for this widget folder.');
  if (saved && !fs.lstatSync(backup).isDirectory()) throw Error('Invalid backup directory');
  if (!saved && patches.every(([name, edits]) => {
    try {
      const data = fs.readFileSync(path.join(root, name));
      return update(update(data, edits, true), edits, false).equals(data);
    } catch { return false; }
  })) return console.log('Phase 19.20.3 toast clearance source already present. No files changed.');
  const changes = [];
  for (const [name, edits] of patches) {
    const file = path.join(root,name);
    if (fs.realpathSync(file) !== file || !fs.lstatSync(file).isFile()) throw Error('Unexpected file path ' + name);
    const current = fs.readFileSync(file);
    const originalFile = path.join(backup,path.basename(name));
    try {
      const original = saved ? fs.readFileSync(originalFile) : current;
      const patched = update(original,edits,false);
      if (normalize(update(patched,edits,true)) !== normalize(original)) throw Error('Patch validation failed');
      if (saved && !current.equals(patched)) throw Error('Later edits detected. Undo newer patches first.');
      changes.push({file,current,originalFile,next:undo ? original : patched});
    } catch(error) { throw Error(name + ' — ' + error.message); }
  }
  if (saved && !undo) return console.log('Phase 19.20.3 toast clearance already installed.');
  if (args.includes('--check')) return console.log('Preflight passed for ' + changes.length + ' files.');
  const removeBackup = () => {
    for (const item of changes) {
      if (fs.existsSync(item.originalFile)) fs.unlinkSync(item.originalFile);
    }
    fs.rmdirSync(backup);
  };
  const applied = [];
  if (!undo) fs.mkdirSync(backup,{mode:0o700});
  try {
    if (!undo) for (const item of changes) fs.writeFileSync(item.originalFile,item.current,{mode:0o600,flag:'wx'});
    for (const item of changes) {
      write(item.file,item.current,item.next);
      applied.push(item);
    }
  } catch(error) {
    for (const item of applied.reverse()) write(item.file,item.next,item.current);
    if (!undo) removeBackup();
    throw error;
  }
  if (undo) removeBackup();
  console.log(undo ? 'Phase 19.20.2 restored.' : 'Phase 19.20.3 toast clearance installed. Keep the backup for undo at ' + backup);
}
try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
