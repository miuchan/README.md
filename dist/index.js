import { createUniverse } from "./core/universe.js";
import { fixpoint } from "./core/fixpoint.js";
export { rule } from "./core/rule.js";
export { createUniverse };
export { fixpoint } from "./core/fixpoint.js";
export { FixpointEngine } from "./core/engine.js";
export const God = {
    universe: createUniverse,
    run: {
        fixpoint,
    },
};
//# sourceMappingURL=index.js.map