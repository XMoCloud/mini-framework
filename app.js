import { render, diff, createRouter } from "../framework/index.js";
import { store } from "./store.js";
import { App } from "./components.js";

const router = createRouter([
  { path: "/", filter: "all" },
  { path: "/active", filter: "active" },
  { path: "/completed", filter: "completed" },
]);

const root = document.getElementById("app");

let currentTree = null;

function update() {
  const state = store.getState();
  const newTree = App(state);

  if (!currentTree) {
    const el = render(newTree);
    root.innerHTML = "";
    root.appendChild(el);
  } else {
    diff(currentTree, newTree, root, 0);
  }

  currentTree = newTree;

  if (store.getState().editing !== null) {
    const editInput = root.querySelector(".edit-input");
    if (editInput && document.activeElement !== editInput) {
      editInput.focus();
    }
  }
}

store.subscribe(update);

router.onChange(function (route) {
  store.dispatch({ type: "SET_FILTER", filter: route.filter });
});

router.start();

// Live clock — tick every second
setInterval(function () {
  store.dispatch({ type: "TICK" });
}, 1000);
