import { generateTableInterface } from './kysely'
import {
  camelCase,
  isJsonColumn,
  generateCamelCaseRuntimeTableSchema,
  generateRuntimeTableSchema,
  type TableSchema,
} from './schema'
import { generateTableSqlFull } from './sql'

export interface GeneratedArtifacts {
  sql: string
  types: string
  schemas: string
}

export const generateTableTypeFile = (table: TableSchema): string => {
  const source = generateTableInterface(table)
  const imports = ['Insertable', 'Selectable', 'Updateable']
  if (source.includes('Generated<')) imports.push('Generated')
  if (source.includes('JSONColumnType<')) imports.push('JSONColumnType')
  const typeImports = new Map<string, Set<string>>()
  for (const column of Object.values(table.columns)) {
    if (!isJsonColumn(column) || !column.typeImport) continue
    const names = typeImports.get(column.typeImport) ?? new Set<string>()
    names.add(column.typeName)
    typeImports.set(column.typeImport, names)
  }
  const importLines = [`import type { ${imports.join(', ')} } from 'kysely'`]
  for (const [path, names] of typeImports)
    importLines.push(`import type { ${[...names].join(', ')} } from '${path}'`)
  return `${importLines.join('\n')}\n\n${source}`
}

export const generateRuntimeSchemaFile = (
  tables: readonly TableSchema[],
  schemaExportName: string,
): string => {
  const lines = [
    `import type { TSchema } from 'typebox'

function row<const P extends Record<string, TSchema>, const K extends readonly (keyof P)[]>(properties: P, required: K) {
  return { type: 'object', properties, required, additionalProperties: false } as const
}`,
  ]
  for (const camel of [false, true]) {
    const entries: string[] = []
    for (const table of tables) {
      if (camel && !table.kyselyCamelCase) continue
      const key = camel ? camelCase(table.name) : table.name
      const name = `${camelCase(table.name)}${camel ? 'Camel' : ''}RowSchema`
      const schema = camel
        ? generateCamelCaseRuntimeTableSchema(table)
        : generateRuntimeTableSchema(table)
      lines.push(
        `export const ${name} = row(${JSON.stringify(schema.properties)}, ${JSON.stringify(schema.required)})`,
      )
      entries.push(`'${key}': ${name}`)
    }
    const map = camel
      ? `${schemaExportName.replace(/RowSchemas$/, '')}CamelRowSchemas`
      : schemaExportName
    if (!camel || entries.length)
      lines.push(`export const ${map} = {
${entries.join(',\n')}
} satisfies Record<string, TSchema>`)
  }
  return lines.join('\n\n')
}

export const generateArtifacts = (
  tables: readonly TableSchema[],
  schemaExportName: string,
): Map<string, string> => {
  const artifacts = new Map<string, string>()
  for (const table of tables) {
    artifacts.set(`${table.name}.sql`, `${generateTableSqlFull(table)}\n`)
    artifacts.set(`${table.name}.table.ts`, generateTableTypeFile(table))
  }
  artifacts.set('schemas.ts', generateRuntimeSchemaFile(tables, schemaExportName))
  return artifacts
}