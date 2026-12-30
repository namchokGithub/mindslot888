import * as Comlink from 'comlink';
import type { ProgressCallback, SimulationWorkerApi } from './types';

export interface WorkerHandle {
  api: Comlink.Remote<SimulationWorkerApi> | SimulationWorkerApi;
  wrapProgress: (fn: ProgressCallback) => ProgressCallback;
  terminate: () => void;
}

export type WorkerCrashListener = (message: string) => void;

export interface SimulationWorkerClient {
  getHandle(): WorkerHandle;
  resetOnCrash(): void;
  dispose(): void;
  onCrash(listener: WorkerCrashListener): () => void;
}

export function createSimulationWorkerClient(
  customHandleFactory?: () => WorkerHandle,
): SimulationWorkerClient {
  let handle: WorkerHandle | null = null;
  const crashListeners = new Set<WorkerCrashListener>();

  function notifyCrash(message: string): void {
    resetOnCrash();
    for (const listener of crashListeners) {
      listener(message);
    }
  }

  function createBrowserHandle(): WorkerHandle {
    const worker = new Worker(new URL('./simulation.worker.ts', import.meta.url), {
      type: 'module',
    });

    worker.addEventListener('error', (event) => {
      notifyCrash(event.message || 'Simulation worker crashed');
    });

    worker.addEventListener('messageerror', () => {
      notifyCrash('Simulation worker message error');
    });

    const api = Comlink.wrap<SimulationWorkerApi>(worker);
    return {
      api,
      wrapProgress: (fn) => Comlink.proxy(fn) as typeof fn,
      terminate: () => {
        worker.terminate();
      },
    };
  }

  function getHandle(): WorkerHandle {
    if (!handle) {
      handle = customHandleFactory ? customHandleFactory() : createBrowserHandle();
    }
    return handle;
  }

  function resetOnCrash(): void {
    if (handle) {
      try {
        handle.terminate();
      } catch {
        // Ignore termination errors on crashed worker
      }
      handle = null;
    }
  }

  function dispose(): void {
    resetOnCrash();
    crashListeners.clear();
  }

  function onCrash(listener: WorkerCrashListener): () => void {
    crashListeners.add(listener);
    return () => {
      crashListeners.delete(listener);
    };
  }

  return {
    getHandle,
    resetOnCrash,
    dispose,
    onCrash,
  };
}

export const defaultWorkerClient = createSimulationWorkerClient();
