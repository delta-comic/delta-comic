import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { generateArtifacts } from './artifacts'
import { loadTables, schemaExportName } from './run'
import {
  camelCase,
  generateCamelCaseRuntimeTableSchema,
  generateRuntimeTableSchema,
} from './schema'

export const codegenDefinitions = [
  ['script/codegen/src/client.table.ts', 'packages/platform/lib/db/generated'],
] as const

export async function checkCodegen(root: string): Promise<void> {
  for (const [definitionPath, outputDir] of codegenDefinitions) {
    const tables = await loadTables(root, definitionPath)
    const expectedArtifacts = generateArtifacts(tables, schemaExportName)
    for (const [file, expectedContent] of expectedArtifacts) {
      const actualPath = resolve(root, outputDir, file)
      if (file === 'schemas.ts') {
        const schemas = await import(pathToFileURL(actualPath).href)
        for (const table of tables) {
          const check = (map: string, key: string, expected: unknown) => {
            if (JSON.stringify(schemas[map]?.[key]) !== JSON.stringify(expected))
              throw new Error(`generated file is stale: ${outputDir}/${file} (${map}.${key})`)
          }
          check(schemaExportName, table.name, generateRuntimeTableSchema(table))
          if (table.kyselyCamelCase)
            check(
              'clientCamelRowSchemas',
              camelCase(table.name),
              generateCamelCaseRuntimeTableSchema(table),
            )
        }
      } else {
        const actualContent = await readFile(actualPath, 'utf8')
        const normalize = (content: string) => {
          if (!file.endsWith('.ts')) return content
          const lines = content.split('\n')
          const imports: string[] = []
          const rest: string[] = []
          for (const line of lines) {
            if (line.startsWith('import ')) imports.push(line)
            else rest.push(line)
          }
          return [...imports.sort(), ...rest]
            .join('')
            .replace(/\s+/g, '')
            .replace(/:\|/g, ':')
            .replace(/"/g, "'")
        }
        if (normalize(actualContent) !== normalize(expectedContent))
          throw new Error(`generated file is stale: ${outputDir}/${file}`)
      }
    }
  }

  console.log('schema consistency check passed')
}