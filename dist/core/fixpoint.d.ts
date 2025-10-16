import type { FixpointOptions, FixpointResult, State, Universe } from "./types.js";
export declare const fixpoint: <S extends State>(universe: Universe<S>, options: FixpointOptions<S>) => Promise<FixpointResult<S>>;
