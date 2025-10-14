import type { State } from "../core/types.js";
import { clone } from "./clone.js";

export const applyUpdate = <S extends State>(state: S, update: S | Partial<S> | void): S => {
  if (update == null) {
    return state;
  }

  if (update === state) {
    return state;
  }

  const base = clone(state);
  const patch = update as Partial<S>;
  return Object.assign(base, patch);
};

export const ensureState = <S extends State>(state: S): S => clone(state);
