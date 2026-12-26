// In-memory IndexedDB so Dexie runs under Vitest's node environment.
import 'fake-indexeddb/auto';

// jsdom has <dialog> but not its methods. Only what the app uses.
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
}
