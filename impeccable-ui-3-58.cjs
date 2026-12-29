#!/usr/bin/env node
// Mapillary Explorer Impeccable UI 3.58 over 3.57.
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
const files = JSON.parse(z.gunzipSync(Buffer.from('H4sIAAAAAAACA41V6W7jNhB+lYGLgnIs6/ARu8o6PYKi/bEoiuyiAWr7By2NZGYlUqAoHzX8AH2P9sX6JB1KcaIESFHDhzic+Wa+ubxc9iod+ylyU2us/FIJaYZxrurE/9U+39nHH3PccSOU/IgZysQz1aHnQo9PN8n8ej6eBjMeTEIMx9PJfM75ZIZjnKSzcDrbbDCJU/4NH6fJfB5cY8xxMhqFo3ScTiyGf3UF3z1WB7CfK38lRVEqbeAEdYUPIsnQfFQxzxHOkGpVAPM8n94inEu/e89uOrYW7KL/KIp6GCvdaKyk78PnLYImHqhRV0AkUZcq5wZhL8xWSEAeb1v5juce/CR2CNXWQl+EFZgtNmAVLwhNkSdeQa5kBkpiBZWyGiAxo8SRueYyIxDDj6SFmdgQIyVBcq3VHkouMa+8lYyVrAypqbKCBSxXEmA5DLypC+yrgF5pytYuLIP2nKZP59FFI02DoJHM7NneP53DaSuwIGy9kmsbbuPt5uJV86IkpywXErkeZponAqVxjAItsq0hABjYiJrwvIKXjrN0Y5UrvXZFHxa30BwGDNjACYOBuBoF/QH7mvW9R+olhxFCHwb01ZYCD0250lrGtrng3YZz+nCyjts4T0ChqL3ExIVU6YK/dMjibdc4/RtrqJHaW4JjnwE+JGJHJctxseplWtXlqgdcCz7M+Qbzxck4rJmAe8yb4v2Mlj7rn4n5kaxOJ5uiVhqF3uR8vm2BCboqeJ7fvg/xwW81ng1sLInQFEpuNAVycZGIqsz5MWKZFgllzv58xqK0fXqn8rqQVcQ0ljS5ztQthCz4wQncMNX9PnMv8EAZkuaT+AMj5s2mGgvmNqLfLGFpfqkL1CKOmOGbOqeqy7qoSMXgwXyfi0xGLEbb8yQruM6E/CFX8ZeITcsDjMsD63B/ItNkciuSBCWRMrrGDivLoo0+YiH4MAwJeMPjL7YOMolsD7qwbVN7TVdK05jeUyfWVTQ6n8HvuDt1G7G1WTdt6Lzo2JLQdMEXPC5Orc5LGW0iHlpf7RUsFgsI4FuYBQFEMA1o0NQOdZqr/YPmZcS4PO63tDheE3/x85/sn2u6sUl8TimlgrLJa6NItBeJ2b4NZ0TBhO5rf3BJ0+RVBllca1pu5s6OIuGpksfCHN8ihoToTadvMtrw2CSi25G3p46p3UVkzf758y9GCJ2b8En+t5Uzdn6y8oxqJ/GT0UJmTndg7TSQs1f+aT4ojR1Rv39+nhWf+uvNqL2f22YXRWzHtTMcFvlxSPu4wGFRG0z67P/V9dSsGYf9jlqBaJY+YGUEUcAEyFppu4IaeTPvHtwrnkDzN0r7lRoitUHSWqEtL4xd+VWuSqw81uXV3QkvLO3uIqXeev0vLrow06cHAAA=','base64')))
const backup = '.impeccable-ui-3-58-backup.json.gz'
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
    if (revision !== before) throw Error('Expected Impeccable UI 3.57: '+name+'. Nothing changed.')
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
console.log(undo ? 'Restored originals' : 'Installed Impeccable UI 3.58. Keep '+backup)
