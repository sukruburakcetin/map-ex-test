#!/usr/bin/env node
// Mapillary Explorer Impeccable UI 3.20 over 3.19.
// Run from the widget root. Never replay earlier releases on an updated tree.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const z = require('node:zlib')
const { createHash } = require('node:crypto')
const mode = process.argv[2] || '--check'
if (process.argv.length > 3 || !['--apply','--check','--undo'].includes(mode)) {
  throw Error('Use --check, --apply or --undo')
}
const files = JSON.parse(z.gunzipSync(Buffer.from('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','base64')))
const backup = '.impeccable-ui-3-20-backup.json.gz'
const undo = mode === '--undo'
const originals = undo ? JSON.parse(z.gunzipSync(fs.readFileSync(backup))) : {}
const read = name => fs.existsSync(name) ? fs.readFileSync(name) : null
const hash = data => data === null ? null : createHash('sha256')
  .update(data.toString().replace(/\r\n/g,'\n')).digest('hex')
const pending = []
for (const [name, before, text] of files) {
  const current = read(name)
  const revision = hash(current)
  const after = hash(text)
  if (undo) {
    if (!Object.hasOwn(originals,name)) continue
    const previous = originals[name] === null ? null : Buffer.from(originals[name],'base64')
    if (hash(previous) !== before || revision !== after) throw Error('Unexpected revision: '+name)
    pending.push([name,current,previous])
  } else {
    if (revision === after) continue
    if (revision !== before) throw Error('Expected Impeccable UI 3.19: '+name+'. Nothing changed.')
    originals[name] = current?.toString('base64') ?? null
    pending.push([name,current,Buffer.from(current?.includes('\r\n') ? text.replace(/\n/g,'\r\n') : text)])
  }
}
console.log('Files requiring change:',pending.length)
if (mode === '--check' || !pending.length) process.exit(0)
if (!undo) fs.writeFileSync(backup,z.gzipSync(JSON.stringify(originals)),{flag:'wx'})
function save(name,data) {
  if (data === null) fs.unlinkSync(name)
  else {
    fs.mkdirSync(path.dirname(name),{recursive:true})
    fs.writeFileSync(name,data)
  }
}
const done = []
try {
  for (const item of pending) {
    const [name,current,next] = item
    const live = read(name)
    if (current === null ? live !== null : !current.equals(live ?? Buffer.alloc(0))) throw Error('Changed during update: '+name)
    done.push(item)
    save(name,next)
  }
} catch (error) {
  for (const [name,original] of done.reverse()) save(name,original)
  if (!undo) fs.unlinkSync(backup)
  throw error
}
if (undo) fs.unlinkSync(backup)
console.log(undo ? 'Restored originals' : 'Installed Impeccable UI 3.20. Keep '+backup)
