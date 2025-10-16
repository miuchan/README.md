import type { Observer, Rule, State, Universe } from "./types.js";
export interface UniverseConfig<S extends State = State> {
    readonly state: S;
    readonly rules: ReadonlyArray<Rule<S>>;
    readonly observers?: ReadonlyArray<Observer<S>>;
    readonly oracle?: Universe<S>["oracle"];
    readonly metadata?: Universe<S>["metadata"];
}
export declare const createUniverse: <S extends State>(config: UniverseConfig<S>) => Universe<S>;
