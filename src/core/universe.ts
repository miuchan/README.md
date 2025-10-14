import { sortRules } from "./rule.js";
import type { Observer, Rule, State, Universe } from "./types.js";
import { ensureState } from "../utils/state.js";

export interface UniverseConfig<S extends State = State> {
  readonly state: S;
  readonly rules: ReadonlyArray<Rule<S>>;
  readonly observers?: ReadonlyArray<Observer<S>>;
  readonly oracle?: Universe<S>["oracle"];
  readonly metadata?: Universe<S>["metadata"];
}

export const createUniverse = <S extends State>(config: UniverseConfig<S>): Universe<S> => {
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
