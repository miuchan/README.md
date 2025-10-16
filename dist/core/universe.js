import { sortRules } from "./rule.js";
import { ensureState } from "../utils/state.js";
export const createUniverse = (config) => {
    if (!config.rules.length) {
        throw new Error("Universe requires at least one rule.");
    }
    return {
        state: ensureState(config.state),
        rules: sortRules(config.rules),
        observers: config.observers ? [...config.observers] : undefined,
        oracle: config.oracle,
        metadata: config.metadata,
    };
};
//# sourceMappingURL=universe.js.map