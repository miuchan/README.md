import { FixpointEngine } from "./engine.js";
export const fixpoint = async (universe, options) => {
    const engine = new FixpointEngine(universe, options);
    return engine.run();
};
//# sourceMappingURL=fixpoint.js.map