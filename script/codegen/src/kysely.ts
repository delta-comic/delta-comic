import { IsOptional, IsUnion } from 'typebox'
import type { TSchema } from 'typebox'

import { camelCase, isAutoIncrementColumn, isJsonColumn, type TableSchema } from './schema'

type SchemaShape = TSchema & { type?: string; description?: string }

const pascalCase = (name: string): string =>
  name
    .split('_')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')

const singularize = (name: string): string => {
  if (name.endsWith('ies')) return `${name.slice(0, -3)}y`
  return name.endsWith('s') ? name.slice(0, -1) : name
}

const tsType = (schema: SchemaShape, kyselyBoolean: boolean): string => {
  const base = tsBaseType(schema)
  const type = kyselyBoolean && schema.type === 'boolean' ? 'boolean' : base
  return IsOptional(schema) ? `${type} | null` : type
}

const tsBaseType = (schema: SchemaShape): string => {
  if (isAutoIncrementColumn(schema)) return 'Generated<number>'
  if (isJsonColumn(schema)) return `JSONColumnType<${schema.typeName}>`
  if (schema.type === 'string') return 'string'
  if (schema.type === 'integer' || schema.type === 'number' || schema.type === 'boolean')
    return 'number'
  if (IsUnion(schema)) {
    const values = (schema.anyOf ?? []).map(node => (node as { const?: unknown }).const)
    if (values.every(value => typeof value === 'string'))
      return values.map(value => `'${value}'`).join(' | ')
    if (values.every(value => typeof value === 'number')) return values.join(' | ')
  }
  if (schema.type === 'object' || schema.type === 'array') {
    throw new Error(
      `JSON column types must be defined via jsonColumn(); got plain ${JSON.stringify(schema)}`,
    )
  }
  throw new Error(`Unsupported column schema for Kysely type generation: ${JSON.stringify(schema)}`)
}

export const generateTableInterface = (table: TableSchema): string => {
  const description = table.meta.description ? [`/** ${table.meta.description} */`, ''] : []
  const interfaceName = `${pascalCase(table.name)}Table`
  const rowTypeName = singularize(pascalCase(table.name))
  const lines = Object.entries(table.columns).map(([name, schema]) => {
    const key = table.kyselyCamelCase ? camelCase(name) : name
    const comment =
      'description' in schema && typeof schema.description === 'string'
        ? ` // ${schema.description}`
        : ''
    return `  ${key}: ${tsType(schema, table.kyselyBoolean === true)}${comment}`
  })
  return [
    ...description,
    `export interface ${interfaceName} {`,
    ...lines,
    '}',
    '',
    `export type ${rowTypeName} = Selectable<${interfaceName}>`,
    `export type New${rowTypeName} = Insertable<${interfaceName}>`,
    `export type ${rowTypeName}Update = Updateable<${interfaceName}>`,
  ].join('\n')
}