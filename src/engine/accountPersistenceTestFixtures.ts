/** Local test fixtures only. The HTTP entrypoint must never import these. */
import fs from 'node:fs';
import path from 'node:path';
import { createEmptyStoredAccountFile, migrateStoredAccountFile, type AccountPersistenceAdapter, type StoredAccountFile } from './accountPersistenceAdapter.ts';

export class MemoryAccountPersistenceAdapter implements AccountPersistenceAdapter {
  readonly driver = 'memory' as const;
  readonly description = 'In-memory ephemeral store (tests)';
  private state: StoredAccountFile;

  constructor(initial?: StoredAccountFile) {
    this.state = initial
      ? migrateStoredAccountFile(structuredClone(initial))
      : createEmptyStoredAccountFile();
  }

  async load(): Promise<StoredAccountFile> {
    return migrateStoredAccountFile(structuredClone(this.state));
  }

  async save(data: StoredAccountFile): Promise<void> {
    this.state = migrateStoredAccountFile(structuredClone(data));
  }
}

export class FileAccountPersistenceAdapter implements AccountPersistenceAdapter {
  readonly driver = 'file' as const;
  readonly description: string;
  private readonly baseDir: string;
  private readonly storePath: string;

  constructor(dataDir: string) {
    this.baseDir = path.resolve(dataDir);
    const candidate = path.resolve(this.baseDir, 'accounts.json');
    if (!candidate.startsWith(this.baseDir + path.sep)) {
      throw new Error('Invalid account store path configuration.');
    }
    this.storePath = candidate;
    this.description = `Local atomic JSON file (${this.storePath})`;
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  async load(): Promise<StoredAccountFile> {
    try {
      const raw = await fs.promises.readFile(this.storePath, 'utf8');
      return migrateStoredAccountFile(JSON.parse(raw));
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return createEmptyStoredAccountFile();
      throw new Error('Local account storage could not be read.');
    }
  }

  async save(data: StoredAccountFile): Promise<void> {
    await fs.promises.mkdir(this.baseDir, { recursive: true });
    const tmpPath = path.resolve(
      this.baseDir,
      `accounts.${process.pid}.${Date.now()}.${Math.floor(Math.random() * 10000)}.tmp`
    );
    if (!tmpPath.startsWith(this.baseDir + path.sep)) {
      throw new Error('Confined path check failed.');
    }
    await fs.promises.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.promises.rename(tmpPath, this.storePath);
  }
}
