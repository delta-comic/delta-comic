import { useQuery, type EntryKey } from '@pinia/colada'
import type { Kysely } from 'kysely'

import { CommonQueryKey } from './utils'

import type { DB } from '.'

export const createTableQuery =
  <Builder>(select: (database: Kysely<DB>) => Builder, key: string) =>
  <T>(
    query: (builder: Builder) => Promise<T>,
    otherKeys: readonly EntryKey[] = [],
    initialData?: () => T,
  ) =>
    useQuery({
      query: async () => {
        const { db } = await import('.')
        return query(select(db))
      },
      key: () => [CommonQueryKey.common, key, query, ...otherKeys],
      staleTime: 15000,
      refetchOnMount: 'always',
      initialData,
      initialDataUpdatedAt: 0,
    })