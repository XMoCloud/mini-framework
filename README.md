# Mini Framework Documentation

## Overview

Mini Framework is a lightweight JavaScript framework for building web applications. Unlike a library where your code is in control, this framework uses **Inversion of Control**—you declare your state and your views, and the framework calls your code to assemble the application. It gives you four core architectural pillars out of the box:

- **Virtual DOM (`vdom.js`)** -- Abstracting the DOM. A way to describe your UI as plain JavaScript objects (blueprints), allowing the framework's `diff()` engine to figure out the minimal set of real DOM changes needed.
- **State Management (`state.js`)** -- A centralized store (Redux pattern) that acts as the single source of truth for your application data. When the state changes, the framework triggers an automatic UI re-render.
- **Routing (`router.js`)** -- A hash-based URL routing system that keeps the URL in sync with the application state without full-page reloads (Single Page Application).
- **Event Handling (`events.js` & `vdom.js`)** -- Automatic synthetic event delegation through the virtual DOM, plus standalone delegation and keyboard utilities for elements that exist outside the virtual DOM lifecycle.

There are no build steps and no dependencies. You write ES modules, import what you need, and open your HTML file through any static server.

---

## Getting Started

Your project structure can look like this:

```
my-app/
  index.html
  app.js
  framework/   (copy or reference the framework folder)
```

In `index.html`, add a root element and load your script as a module:

```html
<div id="app"></div>
<script type="module" src="app.js"></script>
```

In `app.js`, import from the framework:

```js
import { h, render } from "./framework/index.js";
```

That is all you need to start.

### Running From the Repo Root

Because ES modules are used, you should run the app through a local static server (opening the HTML file directly from disk can fail due to browser module/CORS rules).

- Option A (Node): run `npx serve` in the repo root, then open `/todoapp/`.
- Option B (Python): run `python -m http.server` in the repo root, then open `http://localhost:8000/todoapp/`.

---

## Creating Elements

The `h` function creates virtual DOM nodes. It takes a tag name, an attributes object, and any number of children.

```js
import { h, render } from "./framework/index.js";

const el = h("div", { id: "greeting" }, "Hello, world!");
```

This produces a plain object that looks like:

```js
{
  tag: "div",
  attrs: { id: "greeting" },
  children: [{ tag: "TEXT", text: "Hello, world!" }]
}
```

To put it on the page, use `render` to turn it into a real DOM node and append it:

```js
const root = document.getElementById("app");
root.appendChild(render(el));
```

### Adding Attributes

Pass any HTML attribute as a key in the second argument:

```js
h("input", { type: "text", placeholder: "Your name", className: "input-field" })
```

Use `className` instead of `class` since `class` is a reserved word in JavaScript.

(In practice, you *can* use `class` as an object key, but this framework standardizes on `className` for consistency and to match DOM APIs.)

For boolean attributes like `checked` or `disabled`, pass `true` or `false`:

```js
h("input", { type: "checkbox", checked: true })
```

Inline styles can be passed as an object:

```js
h("div", { style: { color: "red", fontSize: "18px" } }, "Styled text")
```

### Nesting Elements

Children are passed as additional arguments after the attributes object. You can nest as deep as you want:

```js
h("div", { className: "card" },
  h("h2", {}, "Title"),
  h("p", {}, "Some paragraph text."),
  h("ul", {},
    h("li", {}, "First item"),
    h("li", {}, "Second item")
  )
)
```

You can also spread an array of children:

```js
const items = ["Apple", "Banana", "Cherry"];

h("ul", {},
  ...items.map(item => h("li", {}, item))
)
```

---

## Event Handling

### Inline Events

The simplest way to handle events is through the attributes object. Any key that starts with `on` followed by the event name (capitalized) will be treated as an event listener.

```js
h("button", {
  onClick: function () {
    console.log("clicked");
  }
}, "Click me")
```

Common event names:

| Attribute    | DOM Event   |
|-------------|-------------|
| `onClick`    | click       |
| `onInput`    | input       |
| `onKeyDown`  | keydown     |
| `onBlur`     | blur        |
| `onDblClick` | dblclick    |
| `onChange`    | change      |
| `onSubmit`   | submit      |

The framework strips the `on` prefix and lowercases the rest to get the actual event name. So `onKeyDown` becomes `keydown`, `onClick` becomes `click`, and so on.

The framework automatically manages event delegation using a single global event listener per event type. When the virtual DOM is patched, it updates the handlers stored directly on the elements without needing to attach and detach `EventListener`s, leading to higher performance and completely preventing stale handlers.

### Event Delegation Utility

While `vdom.js` automatically handles delegated events for elements created via `h()`, what if you are working with static HTML written in your `index.html` file before the framework loads? 

For cases where you want to handle events on elements outside the Virtual DOM, the framework provides a standalone `delegate` function:

```js
import { delegate } from "./framework/index.js";

const root = document.getElementById("app");

delegate(root, "click", ".delete-btn", function (e, target) {
  console.log("Delete button clicked:", target);
});
```

`delegate` attaches a single listener on the root element and checks if the event target matches the given CSS selector. This is useful when you have lists of items that change over time.

It returns a function you can call to remove the delegation:

```js
const off = delegate(root, "click", ".delete-btn", handler);
off(); // stops listening
```

### Keyboard Shortcuts

The `onKey` helper lets you map specific keys to handlers on an element:

```js
import { onKey } from "./framework/index.js";

const input = document.querySelector(".my-input");
onKey(input, {
  Enter: function (e) { console.log("Enter pressed"); },
  Escape: function (e) { console.log("Escape pressed"); },
});
```

---

## State Management

The framework includes a `createStore` function inspired by the reducer pattern. You define an initial state and a reducer function, and the store takes care of the rest.

### Creating a Store

```js
import { createStore } from "./framework/index.js";

const initial = { count: 0 };

function reducer(state, action) {
  switch (action.type) {
    case "INCREMENT":
      return { ...state, count: state.count + 1 };
    case "DECREMENT":
      return { ...state, count: state.count - 1 };
    default:
      return state;
  }
}

const store = createStore(initial, reducer);
```

### Reading State

```js
const current = store.getState();
console.log(current.count); // 0
```

### Dispatching Actions

```js
store.dispatch({ type: "INCREMENT" });
console.log(store.getState().count); // 1
```

### Subscribing to Changes

Every time an action is dispatched, all subscribers are called with the new state:

```js
store.subscribe(function (state) {
  console.log("State changed:", state);
});
```

`subscribe` returns an unsubscribe function:

```js
const unsub = store.subscribe(fn);
unsub(); // no longer called on state changes
```

### Connecting State to the UI

The typical pattern is to subscribe to the store and re-render the app whenever the state changes. The virtual DOM diffing makes this efficient because only the parts that actually changed in the DOM get updated.

```js
import { h, render, diff } from "./framework/index.js";

let currentTree = null;

function view(state) {
  return h("div", {},
    h("p", {}, "Count: " + state.count),
    h("button", { onClick: () => store.dispatch({ type: "INCREMENT" }) }, "+"),
    h("button", { onClick: () => store.dispatch({ type: "DECREMENT" }) }, "-")
  );
}

function update() {
  const newTree = view(store.getState());
  if (!currentTree) {
    root.appendChild(render(newTree));
  } else {
    diff(currentTree, newTree, root, 0);
  }
  currentTree = newTree;
}

store.subscribe(update);
update();
```

---

## Routing

The router uses the hash portion of the URL (everything after `#`). When the hash changes, the router finds the matching route and notifies your app.

### Setting Up Routes

```js
import { createRouter } from "./framework/index.js";

const router = createRouter([
  { path: "/", name: "home" },
  { path: "/about", name: "about" },
  { path: "/contact", name: "contact" },
]);
```

Each route is an object with a `path` and whatever other data you want to attach to it. The framework does not enforce any particular shape -- it just matches the `path` field against the current hash.

### Navigating

```js
router.navigate("/about"); // sets window.location.hash to #/about
```

Or just use regular anchor tags:

```html
<a href="#/about">About</a>
```

### Listening for Route Changes

```js
router.onChange(function (route, path) {
  console.log("Now on:", path, route);
});

router.start();
```

Call `start()` after setting up your listener to trigger the initial route.

### Getting the Current Route

```js
const route = router.current();
```

If no route matches, it falls back to the route with `path: "/"`.

### Connecting Routing to State

A natural pattern is to store the current filter or page in your app state, and dispatch an action when the route changes:

```js
router.onChange(function (route) {
  store.dispatch({ type: "SET_PAGE", page: route.name });
});
```

This way, your view function can read `state.page` and decide what to render.

---

## How It Works

### Virtual DOM and Diffing

When you call `h()`, you are building a lightweight tree of plain objects. This tree describes what the DOM should look like, but it is not the DOM itself.

When the state changes, you build a new tree. The `diff` function walks both the old tree and the new tree at the same time, comparing them node by node:

- If a node was added, it creates the real DOM element and appends it.
- If a node was removed, it removes the real DOM element.
- If the tag changed, it replaces the element entirely.
- If only attributes changed, it patches just those attributes.
- If only text changed, it updates the text content.
- Children are compared by index -- the function walks through them and recursively diffs each pair.

This means that even if your view function rebuilds the entire tree every time, the actual DOM operations are minimal. The browser only touches the elements that truly changed.

### State and Rendering Cycle (Separation of Concerns)

Our framework separates **"What to render"** (`state.js`) from **"How to render it"** (`vdom.js`). The typical application flow loop looks like this:

1. **User Interaction**: Something happens (user clicks a button, types in an input via `vdom.js` delegated events).
2. **Action Dispatch**: Your event handler dispatches an action to the `store`.
3. **State Mutation**: The store's reducer processes the action and mathematically produces a brand new state object.
4. **Alarm Bells**: All subscribers to the state are called—waking up your main render loop (`app.js`).
5. **New Blueprint**: Your app requests a new Virtual DOM tree from your UI components by passing them the new state.
6. **Spot the Difference**: The VDOM `diff` engine compares the old virtual tree with the new one.
7. **Physical Updates**: Only the differences are applied to the real browser DOM.

Because the store is a single object, any part of the app can read from it. There is no prop-drilling or complicated data flow. The state is always available through `store.getState()`, ensuring your user interface is purely a downstream reflection of your application's data.

### Why Hash Routing

Hash routing (`#/path`) works without any server configuration. The browser does not send the hash to the server, so you can open the HTML file directly or serve it from any static file server and routing will work. It also integrates naturally with the `hashchange` event, making it simple to react to URL changes.

---

## Full Example: A Counter App

Here is a complete, working example you can copy into a file and run:

```js
import { h, render, diff, createStore } from "./framework/index.js";

const store = createStore({ count: 0 }, function (state, action) {
  if (action.type === "INC") return { count: state.count + 1 };
  if (action.type === "DEC") return { count: state.count - 1 };
  return state;
});

const root = document.getElementById("app");
let tree = null;

function view(state) {
  return h("div", {},
    h("h1", {}, "Counter: " + state.count),
    h("button", { onClick: () => store.dispatch({ type: "INC" }) }, "Increment"),
    h("button", { onClick: () => store.dispatch({ type: "DEC" }) }, "Decrement")
  );
}

function update() {
  const next = view(store.getState());
  if (!tree) {
    root.appendChild(render(next));
  } else {
    diff(tree, next, root, 0);
  }
  tree = next;
}

store.subscribe(update);
update();
```

That is everything. No build tools, no configuration, no dependencies.
