#!/usr/bin/env node
// Mapillary Explorer Impeccable UI 3.29 over 3.28.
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
const backup = '.impeccable-ui-3-29-backup.json.gz'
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
    if (revision !== before) throw Error('Expected Impeccable UI 3.28: '+name+'. Nothing changed.')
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
console.log(undo ? 'Restored originals' : 'Installed Impeccable UI 3.29. Keep '+backup)
