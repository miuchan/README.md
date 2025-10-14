// 导出类型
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
  Oracle,
  OracleRequest,
  OracleResponse,
  RuleEmission,
} from "./core/types.js";

// 导出核心功能
export { rule } from "./core/rule.js";
export { createUniverse } from "./core/universe.js";
export { fixpoint } from "./core/fixpoint.js";

// 导出 God 命名空间
import { createUniverse } from "./core/universe.js";

export const God = {
  universe: createUniverse,
};
