import type { Destination } from '@delta-comic/platform/downloader'
import type { UniContentDownloadSelection } from '@delta-comic/platform/model'

export interface ContentDownloadRequest {
  destinationId?: string
  selection: UniContentDownloadSelection
}

export function resolveDestinationId(
  destinations: readonly Destination[],
  currentDestinationId?: string,
): string | undefined {
  if (
    currentDestinationId &&
    destinations.some(destination => destination.id === currentDestinationId)
  )
    return currentDestinationId

  return destinations.find(destination => destination.isDefault)?.id ?? destinations[0]?.id
}