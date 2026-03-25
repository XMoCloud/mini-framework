import { createStore } from "../framework/index.js";

let nextId = 1;

const initialState = {
  todos: [],
  filter: "all",
  editing: null,
  time: new Date(),
};

function reducer(state, action) {
  switch (action.type) {
    case "ADD_TODO": {
      const title = action.title.trim();
      if (!title) return state;
      return {
        ...state,
        todos: [
          ...state.todos,
          { id: nextId++, title, completed: false },
        ],
      };
    }

    case "TOGGLE_TODO": {
      return {
        ...state,
        todos: state.todos.map(t =>
          t.id === action.id ? { ...t, completed: !t.completed } : t
        ),
      };
    }

    case "DESTROY_TODO": {
      return {
        ...state,
        todos: state.todos.filter(t => t.id !== action.id),
      };
    }

    case "EDIT_TODO": {
      return { ...state, editing: action.id };
    }

    case "SAVE_TODO": {
      const title = action.title.trim();
      if (!title) {
        return {
          ...state,
          editing: null,
          todos: state.todos.filter(t => t.id !== action.id),
        };
      }
      return {
        ...state,
        editing: null,
        todos: state.todos.map(t =>
          t.id === action.id ? { ...t, title } : t
        ),
      };
    }

    case "CANCEL_EDIT": {
      return { ...state, editing: null };
    }

    case "TOGGLE_ALL": {
      const allDone = state.todos.every(t => t.completed);
      return {
        ...state,
        todos: state.todos.map(t => ({ ...t, completed: !allDone })),
      };
    }

    case "CLEAR_COMPLETED": {
      return {
        ...state,
        todos: state.todos.filter(t => !t.completed),
      };
    }

    case "SET_FILTER": {
      return { ...state, filter: action.filter };
    }

    case "TICK": {
      return { ...state, time: new Date() };
    }

    default:
      return state;
  }
}

export const store = createStore(initialState, reducer);
