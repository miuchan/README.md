import { createUniverse } from "./core/universe.js";
export type { State, Rule, RuleContext, Universe, Observer, FixpointOptions, FixpointResult, FixpointStatus, StepEvent, EpochEvent, FixpointEvent, } from "./core/types.js";
export { rule } from "./core/rule.js";
export { createUniverse };
export { fixpoint } from "./core/fixpoint.js";
export { FixpointEngine } from "./core/engine.js";
export declare const God: {
    universe: <S extends import("./core/types.js").State>(config: import("./core/universe.js").UniverseConfig<S>) => import("./core/types.js").Universe<S>;
    run: {
        fixpoint: <S extends import("./core/types.js").State>(universe: import("./core/types.js").Universe<S>, options: import("./core/types.js").FixpointOptions<S>) => Promise<import("./core/types.js").FixpointResult<S>>;
    };
};
