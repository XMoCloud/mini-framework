export function h(tag, attrs = {}, ...children) {
  const flatChildren = children
    .flat(Infinity)
    .filter(c => c != null && c !== false);

  return {
    tag,
    attrs: attrs || {},
    children: flatChildren.map(c =>
      typeof c === "string" || typeof c === "number"
        ? { tag: "TEXT", attrs: {}, children: [], text: String(c) }
        : c
    ),
  };
}

export function render(vnode) {
  if (!vnode) return document.createTextNode("");

  if (vnode.tag === "TEXT") {
    return document.createTextNode(vnode.text);
  }

  const el = document.createElement(vnode.tag);

  for (const [key, value] of Object.entries(vnode.attrs)) {
    applyAttr(el, key, value);
  }

  for (const child of vnode.children) {
    el.appendChild(render(child));
  }

  return el;
}

const delegatedEvents = new Set();

function handleDelegatedEvent(e) {
  let target = e.target;
  while (target) {
    if (target.__vdomHandlers && target.__vdomHandlers[e.type]) {
      target.__vdomHandlers[e.type](e);
    }
    target = target.parentNode;
  }
}

function applyAttr(el, key, value) {
  if (key.startsWith("on")) {
    if (typeof value === "function") {
      const eventName = key.slice(2).toLowerCase();
      el.__vdomHandlers = el.__vdomHandlers || {};
      el.__vdomHandlers[eventName] = value;
      
      if (!delegatedEvents.has(eventName)) {
        delegatedEvents.add(eventName);
        document.addEventListener(eventName, handleDelegatedEvent, true);
      }
    }
    return;
  }

  if (key === "className") {
    el.setAttribute("class", value);
    return;
  }

  if (key === "style" && typeof value === "object") {
    Object.assign(el.style, value);
    return;
  }

  if (key === "checked" || key === "value" || key === "disabled") {
    el[key] = value;
    if (typeof value === "boolean") {
      if (value) el.setAttribute(key, "");
      else el.removeAttribute(key);
    } else {
      el.setAttribute(key, value);
    }
    return;
  }

  if (value === true) {
    el.setAttribute(key, "");
  } else if (value !== false && value != null) {
    el.setAttribute(key, value);
  }
}

function removeAttr(el, key, value) {
  if (key.startsWith("on")) {
    const eventName = key.slice(2).toLowerCase();
    if (el.__vdomHandlers) {
      delete el.__vdomHandlers[eventName];
    }
    return;
  }

  if (key === "className") {
    el.removeAttribute("class");
    return;
  }

  if (key === "checked" || key === "value" || key === "disabled") {
    el[key] = key === "value" ? "" : false;
    el.removeAttribute(key);
    return;
  }

  el.removeAttribute(key);
}

export function diff(oldTree, newTree, parent, index = 0) {
  const existing = parent.childNodes[index];

  if (!oldTree && newTree) {
    parent.appendChild(render(newTree));
    return;
  }

  if (oldTree && !newTree) {
    if (existing) parent.removeChild(existing);
    return;
  }

  if (!oldTree && !newTree) return;

  if (oldTree.tag === "TEXT" && newTree.tag === "TEXT") {
    if (oldTree.text !== newTree.text) {
      if (existing) existing.textContent = newTree.text;
    }
    return;
  }

  if (oldTree.tag !== newTree.tag) {
    parent.replaceChild(render(newTree), existing);
    return;
  }

  patchAttrs(existing, oldTree.attrs, newTree.attrs);

  const oldChildren = oldTree.children;
  const newChildren = newTree.children;

  for (let i = oldChildren.length - 1; i >= newChildren.length; i--) {
    const child = existing.childNodes[i];
    if (child) existing.removeChild(child);
  }

  for (let i = 0; i < newChildren.length; i++) {
    if (i < oldChildren.length) {
      diff(oldChildren[i], newChildren[i], existing, i);
    } else {
      existing.appendChild(render(newChildren[i]));
    }
  }
}

function patchAttrs(el, oldAttrs, newAttrs) {
  for (const key of Object.keys(oldAttrs)) {
    if (!(key in newAttrs)) {
      removeAttr(el, key, oldAttrs[key]);
    }
  }

  for (const [key, value] of Object.entries(newAttrs)) {
    if (key.startsWith("on")) {
      const eventName = key.slice(2).toLowerCase();
      if (typeof value === "function") {
        el.__vdomHandlers = el.__vdomHandlers || {};
        el.__vdomHandlers[eventName] = value;
        
        if (!delegatedEvents.has(eventName)) {
          delegatedEvents.add(eventName);
          document.addEventListener(eventName, handleDelegatedEvent, true);
        }
      }
      continue;
    }

    if (key === "checked" || key === "value") {
      if (key === "value" && document.activeElement === el) {
        continue;
      }
      if (el[key] !== value) {
        applyAttr(el, key, value);
      }
      continue;
    }

    if (oldAttrs[key] !== value) {
      applyAttr(el, key, value);
    }
  }
}
