import { clone } from "./clone.js";
export const applyUpdate = (state, update) => {
    if (update == null) {
        return state;
    }
    if (update === state) {
        return state;
    }
    const base = clone(state);
    const patch = update;
    return Object.assign(base, patch);
};
export const ensureState = (state) => clone(state);
//# sourceMappingURL=state.js.map