import type { ModuleFactory, Registration } from '@delta-comic/runtime'

export async function registerScript(name: string, bytes: Uint8Array): Promise<ModuleFactory> {
  const script = Object.assign(document.createElement('script'), {
    registerPlugin: undefined as ((record: Registration) => void) | undefined,
  })
  const url = URL.createObjectURL(
    new Blob([Uint8Array.from(bytes)], { type: 'application/javascript' }),
  )
  try {
    return await new Promise<ModuleFactory>((resolve, reject) => {
      let factory: ModuleFactory | undefined
      script.registerPlugin = record => {
        if (factory || record?.package !== name || typeof record?.factory !== 'function')
          reject(new Error(`invalid or duplicate registration: ${name}`))
        else factory = record.factory
      }
      script.onload = () =>
        factory ? resolve(factory) : reject(new Error(`missing registration: ${name}`))
      script.onerror = () => reject(new Error(`registration failed: ${name}`))
      script.src = url
      document.head.append(script)
    })
  } finally {
    script.registerPlugin = undefined
    script.remove()
    URL.revokeObjectURL(url)
  }
}