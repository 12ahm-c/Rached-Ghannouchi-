export class ArchiveDataUnavailableError extends Error {
  constructor() {
    super('The archive data source is not configured.');
    this.name = 'ArchiveDataUnavailableError';
    this.status = 503;
    this.code = 'DATA_SOURCE_UNAVAILABLE';
  }
}

export function requireArchiveStore(store) {
  if (!store || typeof store !== 'object') throw new ArchiveDataUnavailableError();
  return store;
}
