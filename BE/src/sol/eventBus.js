import { EventEmitter } from "node:events";

// Synchronization & Events (brief point 1): an in-process pub/sub, not a
// message broker — that's the right amount for a POC. Subscribers (e.g.
// audit logging) register via the standard EventEmitter `on()`; the pipeline
// emits via `emitAndWait()` below rather than the bare EventEmitter `emit()`
// because EventEmitter doesn't await async listeners — without this, a
// script could disconnect Prisma (or otherwise exit) before an async
// listener's DB write actually completes, silently losing audit rows.
export const bus = new EventEmitter();

export async function emitAndWait(event, payload) {
  const handlers = bus.listeners(event);
  await Promise.all(
    handlers.map((handler) =>
      Promise.resolve()
        .then(() => handler(payload))
        .catch((err) => console.error(`[eventBus] subscriber for "${event}" failed:`, err))
    )
  );
}
