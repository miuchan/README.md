import { FixpointEngine } from "./engine.js";
import type { FixpointOptions, FixpointResult, State, Universe } from "./types.js";

export const fixpoint = async <S extends State>(
  universe: Universe<S>,
  options: FixpointOptions<S>
): Promise<FixpointResult<S>> => {
  const engine = new FixpointEngine(universe, options);
  return engine.run();
};
