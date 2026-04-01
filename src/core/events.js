export function createEventBus() {
  const listeners = new Map();

  return {
    on(event, callback) {
      if (!listeners.has(event)) listeners.set(event, []);
      listeners.get(event).push(callback);
    },

    off(event, callback) {
      const list = listeners.get(event);
      if (!list) return;
      const idx = list.indexOf(callback);
      if (idx !== -1) list.splice(idx, 1);
    },

    emit(event, data) {
      const list = listeners.get(event);
      if (!list) return;
      for (const cb of list) cb(data);
    },

    clear() {
      listeners.clear();
    }
  };
}
