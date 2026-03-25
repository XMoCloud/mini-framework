export function delegate(rootEl, eventType, selector, handler) {
  const rootRegistry = delegate.__rootRegistry || (delegate.__rootRegistry = new WeakMap());
  const rootData = rootRegistry.get(rootEl) || (rootRegistry.set(rootEl, new Map()), rootRegistry.get(rootEl));

  let bucket = rootData.get(eventType);
  if (!bucket) {
    bucket = { entries: [], listener: null };
    bucket.listener = function (e) {
      for (const entry of bucket.entries) {
        const target = e.target.closest(entry.selector);
        if (target && rootEl.contains(target)) entry.handler.call(target, e, target);
      }
    };
    rootEl.addEventListener(eventType, bucket.listener);
    rootData.set(eventType, bucket);
  }

  const entry = { selector, handler };
  bucket.entries.push(entry);

  return function remove() {
    const idx = bucket.entries.indexOf(entry);
    if (idx !== -1) bucket.entries.splice(idx, 1);
    if (bucket.entries.length === 0) {
      rootEl.removeEventListener(eventType, bucket.listener);
      rootData.delete(eventType);
    }
  };
}

export function onKey(el, keyMap) {
  el.addEventListener("keydown", function (e) {
    const fn = keyMap[e.key];
    if (fn) fn(e);
  });
}
