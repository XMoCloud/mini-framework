import { h } from "../framework/index.js";
import { store } from "./store.js";


function TerminalWindow(title, ...children) {
  return h("div", { className: "terminal-window" },
    h("div", { className: "title-bar" },
      h("span", { className: "title-bar-text" }, title),
      h("div", { className: "window-buttons" },
        h("button", { className: "window-btn window-btn-minimize" }, "-"),
        h("button", { className: "window-btn window-btn-maximize" }, "\u25a1"),
        h("button", { className: "window-btn window-btn-close" }, "\u00d7")
      )
    ),
    h("div", { className: "window-content" }, ...children)
  );
}


function TodoInput() {
  return h("header", { className: "header todo-input-row" },
    h("span", { className: "prompt" }, ">"),
    h("input", {
      className: "new-todo",
      placeholder: "What needs to be done?",
      autofocus: true,
      onKeyDown: function (e) {
        if (e.key === "Enter") {
          const title = e.target.value.trim();
          if (title) {
            store.dispatch({ type: "ADD_TODO", title: title });
            e.target.value = "";
          }
        }
      },
    })
  );
}


function ToggleAll(todos) {
  if (todos.length === 0) return null;
  var allDone = todos.every(function (t) { return t.completed; });
  return h("div", { className: "toggle-all-row" },
    h("input", {
      id: "toggle-all",
      className: "toggle-all hidden-toggle",
      type: "checkbox",
      checked: allDone,
      onChange: function () {
        store.dispatch({ type: "TOGGLE_ALL" });
      },
    }),
    h("label", {
      for: "toggle-all",
      className: "mark-all-btn",
    }, (allDone ? "\u2611" : "\u2610") + " MARK ALL")
  );
}


function TodoItem(todo, editing) {
  var isEditing = editing === todo.id;
  var cls = "todo-item" + (todo.completed ? " completed" : "") + (isEditing ? " editing" : "");

  return h("li", { className: cls, "data-id": todo.id },
    h("div", { className: "view" + (isEditing ? " hidden-view" : "") },
      h("input", {
        className: "toggle terminal-checkbox",
        type: "checkbox",
        checked: todo.completed,
        onChange: function () {
          store.dispatch({ type: "TOGGLE_TODO", id: todo.id });
        },
      }),
      h("label", {
        className: "todo-title" + (todo.completed ? " done" : ""),
        onDblClick: function () {
          store.dispatch({ type: "EDIT_TODO", id: todo.id });
        },
      }, todo.title),
      h("button", {
        className: "destroy destroy-btn",
        onClick: function () {
          store.dispatch({ type: "DESTROY_TODO", id: todo.id });
        },
      }, "[DEL]")
    ),
    isEditing ? h("input", {
      className: "edit edit-input",
      value: todo.title,
      onFocusIn: function (e) {
        var val = e.target.value;
        e.target.value = "";
        e.target.value = val;
      },
      onKeyDown: function (e) {
        if (e.key === "Enter") {
          store.dispatch({ type: "SAVE_TODO", id: todo.id, title: e.target.value });
        }
        if (e.key === "Escape") {
          store.dispatch({ type: "CANCEL_EDIT" });
        }
      },
      onBlur: function (e) {
        if (store.getState().editing === todo.id) {
          store.dispatch({ type: "SAVE_TODO", id: todo.id, title: e.target.value });
        }
      },
    }) : null
  );
}


function TodoList(state) {
  var filtered = state.todos.filter(function (t) {
    if (state.filter === "active") return !t.completed;
    if (state.filter === "completed") return t.completed;
    return true;
  });

  return h("ul", { className: "todo-list todo-list-container" },
    ...filtered.map(function (t) { return TodoItem(t, state.editing); })
  );
}


function TodoWindow(state) {
  return TerminalWindow("TODOS",
    TodoInput(),
    h("section", { className: "main" },
      ToggleAll(state.todos),
      TodoList(state)
    )
  );
}


function FiltersWindow(state) {
  if (state.todos.length === 0) return null;

  var remaining = state.todos.filter(function (t) { return !t.completed; }).length;
  var hasCompleted = state.todos.some(function (t) { return t.completed; });
  var word = remaining === 1 ? "item" : "items";

  var filters = [
    { label: "ALL", value: "all", hash: "#/" },
    { label: "ACTIVE", value: "active", hash: "#/active" },
    { label: "COMPLETED", value: "completed", hash: "#/completed" },
  ];

  return TerminalWindow("FILTERS",
    h("footer", { className: "footer flex-footer filters-bar" },
      h("div", { className: "items-left-container" },
        h("span", { className: "todo-count items-left" },
          h("strong", { className: "items-left-count" }, String(remaining)),
          " " + word + " left"
        )
      ),
      h("ul", { className: "filters filter-buttons" },
        ...filters.map(function (f) {
          return h("li", {}, 
            h("a", {
              className: "filter-btn" + (state.filter === f.value ? " selected" : ""),
              href: f.hash,
            }, f.label)
          );
        })
      ),
      h("div", { className: "clear-completed-container" },
        hasCompleted
          ? h("button", {
              className: "clear-completed clear-completed-btn",
              onClick: function () {
                store.dispatch({ type: "CLEAR_COMPLETED" });
              },
            }, "[CLEAR COMPLETED]")
          : null
      )
    )
  );
}


function ClockWindow(state) {
  var now = state.time;
  var timeStr = now.toLocaleTimeString("en-US", { hour12: false });
  var dateStr = now.toLocaleDateString("en-US", {
    day: "numeric", month: "long", year: "numeric",
  });
  return TerminalWindow("CLOCK",
    h("div", { className: "clock-display" },
      h("div", { className: "clock-time" }, timeStr),
      h("div", { className: "clock-date" }, dateStr)
    )
  );
}


function LainLogsWindow(state) {
  var total = state.todos.length;
  var completed = state.todos.filter(function (t) { return t.completed; }).length;
  var pending = total - completed;

  return TerminalWindow("LAIN LOGS",
    h("div", { className: "lain-logs-container" },
      h("div", { className: "eyes-container" },
        h("img", { className: "eyes-img", src: "lain-bg.gif", alt: "Lain" }),
        h("div", { className: "eyes-overlay" })
      ),
      h("div", { className: "log-entries" },
        h("p", {}, h("span", { className: "log-label" }, "SYS"), " > TodoMVC initialized"),
        h("p", {}, h("span", { className: "log-label" }, "SYS"), " > Layer 01: Connected"),
        h("p", {}, h("span", { className: "log-label" }, "NET"), " > Wired protocol active"),
        h("p", {}, h("span", { className: "log-label" }, "SYS"), " > Total tasks: " + total),
        h("p", {}, h("span", { className: "log-label" }, "SYS"), " > Completed: " + completed),
        h("p", {}, h("span", { className: "log-label" }, "SYS"), " > Pending: " + pending),
        h("p", { className: "blink-cursor" }, "_")
      )
    )
  );
}


export function App(state) {
  return h("div", { className: "lain-app todoapp" },
    h("div", { className: "grid-container" },
      h("div", { className: "main-column" },
        TodoWindow(state),
        FiltersWindow(state)
      ),
      h("div", { className: "sidebar" },
        ClockWindow(state),
        LainLogsWindow(state)
      )
    ),
    h("div", { className: "bottom-info" },
      h("p", {},
        "Created with ",
        h("a", { href: "../documentation.md" }, "Mini Framework")
      )
    )
  );
}
