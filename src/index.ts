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
export { createUniverse } from "./core/universe.js";
export { fixpoint } from "./core/fixpoint.js";

export const God = {
  universe: createUniverse,
};
