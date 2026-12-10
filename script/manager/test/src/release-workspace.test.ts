import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, expect, it } from 'vite-plus/test'

import { ReleaseWorkspace } from '../../src/release-workspace'

let root: string

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'release-workspace-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

async function writeManifest(dir: string, manifest: object) {
  const path = join(root, 'packages', dir)
  await mkdir(path, { recursive: true })
  await writeFile(join(path, 'package.json'), JSON.stringify(manifest))
}

const published = { name: 'client', version: '1.0.0', publishConfig: { access: 'public' } }

it.each([
  [false, false],
  [true, false],
  [false, true],
  [true, true],
])('reports colliding manifests including private packages (%s, %s)', async (first, second) => {
  await writeManifest('a', { ...published, private: first })
  await writeManifest('b', { ...published, private: second })
  await expect(new ReleaseWorkspace(root).publishablePackages()).rejects.toThrow(
    /client.*packages[/\\]a[/\\]package.json.*packages[/\\]b[/\\]package.json/,
  )
})

it('ignores repeated empty private names and preserves private dependency validation', async () => {
  await writeManifest('a', { name: '', private: true })
  await writeManifest('b', { name: '', private: true })
  await writeManifest('c', published)
  const workspace = new ReleaseWorkspace(root)
  expect((await workspace.publishablePackages()).map(pkg => pkg.name)).toEqual(['client'])
  await writeManifest('c', { ...published, dependencies: { '': '*' } })
  await expect(workspace.publishablePackages()).rejects.toThrow('cannot depend on private')
})