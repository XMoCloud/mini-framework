export function createRouter(routes) {
  const listeners = [];

  function getPath() {
    const hash = window.location.hash.slice(1);
    return hash || "/";
  }

  function navigate(path) {
    window.location.hash = path;
  }

  function current() {
    const path = getPath();
    return routes.find(r => r.path === path) || routes.find(r => r.path === "/") || routes[0];
  }

  function onChange(fn) {
    listeners.push(fn);
    return function off() {
      const idx = listeners.indexOf(fn);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }

  function notify() {
    const route = current();
    listeners.forEach(fn => fn(route, getPath()));
  }

  window.addEventListener("hashchange", notify);

  function start() {
    notify();
  }

  return { getPath, navigate, current, onChange, start };
}
