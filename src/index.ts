import { createUniverse } from "./core/universe.js";
import { fixpoint } from "./core/fixpoint.js";

export type {
  State,
  Rule,
  RuleContext,
  Universe,
  Observer,
  FixpointOptions,
  FixpointResult,
  FixpointStatus,
  StepEvent,
  EpochEvent,
  FixpointEvent,
} from "./core/types.js";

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
