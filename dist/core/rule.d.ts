import type { Rule, State } from "./types.js";
export interface RuleConfig<S extends State = State> {
    readonly guard?: Rule<S>["guard"];
    readonly until?: Rule<S>["until"];
    readonly priority?: number;
    readonly role?: string;
}
export type RuleFactory<S extends State = State> = (name: string, apply: Rule<S>["apply"], config?: RuleConfig<S>) => Rule<S>;
export declare const rule: RuleFactory;
export declare const sortRules: <S extends State>(rules: ReadonlyArray<Rule<S>>) => Rule<S>[];
