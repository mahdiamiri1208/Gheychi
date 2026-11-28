import type { DemoDatabase } from "../domain/types";
import { createSeedDatabase } from "../mocks/seed";

export type DemoDatabaseListener = (snapshot: DemoDatabase) => void;
export type DemoDatabaseMutator = (draft: DemoDatabase) => void;

/**
 * Persistence-neutral bridge for a client store. Reads and writes are cloned so
 * repository callers cannot mutate the backing snapshot by reference.
 */
export interface DemoDatabaseAdapter {
  getSnapshot(): DemoDatabase;
  setSnapshot(snapshot: DemoDatabase): void;
  replaceSnapshot(snapshot: DemoDatabase): void;
  update(mutator: DemoDatabaseMutator): DemoDatabase;
  subscribe(listener: DemoDatabaseListener): () => void;
}

export interface DemoDatabaseAdapterOptions {
  initialSnapshot?: DemoDatabase;
  getSnapshot?: () => DemoDatabase;
  setSnapshot?: (snapshot: DemoDatabase) => void;
}

class InMemoryDemoDatabaseAdapter implements DemoDatabaseAdapter {
  private snapshot: DemoDatabase;
  private readonly externalGet?: () => DemoDatabase;
  private readonly externalSet?: (snapshot: DemoDatabase) => void;
  private readonly listeners = new Set<DemoDatabaseListener>();

  constructor(options: DemoDatabaseAdapterOptions) {
    if (Boolean(options.getSnapshot) !== Boolean(options.setSnapshot)) {
      throw new Error("getSnapshot and setSnapshot must be supplied together");
    }
    this.externalGet = options.getSnapshot;
    this.externalSet = options.setSnapshot;
    this.snapshot = structuredClone(
      options.initialSnapshot ?? createSeedDatabase(),
    );
  }

  getSnapshot(): DemoDatabase {
    return structuredClone(
      this.externalGet ? this.externalGet() : this.snapshot,
    );
  }

  setSnapshot(snapshot: DemoDatabase): void {
    const nextSnapshot = structuredClone(snapshot);
    if (this.externalSet) this.externalSet(structuredClone(nextSnapshot));
    else this.snapshot = nextSnapshot;
    for (const listener of this.listeners)
      listener(structuredClone(nextSnapshot));
  }

  replaceSnapshot(snapshot: DemoDatabase): void {
    this.setSnapshot(snapshot);
  }

  update(mutator: DemoDatabaseMutator): DemoDatabase {
    const draft = this.getSnapshot();
    mutator(draft);
    this.setSnapshot(draft);
    return this.getSnapshot();
  }

  subscribe(listener: DemoDatabaseListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

/**
 * Use the getter/setter pair to connect repositories to an existing persisted
 * client snapshot without coupling this layer to a state library or browser storage.
 */
export function createRepositoryAdapter(
  options: DemoDatabaseAdapterOptions = {},
): DemoDatabaseAdapter {
  return new InMemoryDemoDatabaseAdapter(options);
}
