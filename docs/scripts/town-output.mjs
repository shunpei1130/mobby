import { fileURLToPath } from 'node:url'
import { mkdir, writeFile, rename, copyFile, unlink } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

// Back up previously generated assets outside the served routes and replace each in a single rename.
export async function townAsset(name, data) {
  if (!/^[a-z0-9.-]+\.(?:js|webp)$/i.test(name)) throw Error('Invalid asset name')
  const file = fileURLToPath(new URL('../town/' + name, import.meta.url))
  const backups = new URL('../dist/mobby-town-backups/', import.meta.url)
  await mkdir(backups, { recursive: true })
  const id = randomUUID(),
    temp = file + '.' + id + '.tmp'
  try {
    await copyFile(file, new URL(name + '-' + id + '.bak', backups))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  try {
    await writeFile(temp, data, { encoding: 'utf8', flag: 'wx' })
    await rename(temp, file)
  } finally {
    await unlink(temp).catch(e => {
      if (e.code !== 'ENOENT') throw e
    })
  }
}
