import type { State } from "../core/types.js";
export declare const applyUpdate: <S extends State>(state: S, update: S | Partial<S> | void) => S;
export declare const ensureState: <S extends State>(state: S) => S;
