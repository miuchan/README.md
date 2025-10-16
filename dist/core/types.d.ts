export type State = Record<string, unknown>;
export type OracleRequest = {
    type: string;
    payload?: unknown;
};
export type OracleResponse = unknown;
export type Oracle = <R = OracleResponse>(request: OracleRequest) => Promise<R> | R;
export interface RuleContext<S extends State = State> {
    readonly step: number;
    readonly epoch: number;
    readonly history: ReadonlyArray<Readonly<S>>;
    readonly oracle?: Oracle;
    emit(event: RuleEmission<S>): void;
}
export interface Rule<S extends State = State> {
    readonly name: string;
    readonly role?: string;
    readonly priority?: number;
    guard?(state: Readonly<S>, ctx: RuleContext<S>): boolean | Promise<boolean>;
    until?(state: Readonly<S>, ctx: RuleContext<S>): boolean | Promise<boolean>;
    apply(state: Readonly<S>, ctx: RuleContext<S>): Promise<S | Partial<S> | void> | S | Partial<S> | void;
}
export interface RuleEmission<S extends State = State> {
    readonly rule: string;
    readonly state: Readonly<S>;
    readonly payload?: unknown;
}
export interface Universe<S extends State = State> {
    readonly state: S;
    readonly rules: ReadonlyArray<Rule<S>>;
    readonly observers?: ReadonlyArray<Observer<S>>;
    readonly oracle?: Oracle;
    readonly metadata?: Record<string, unknown>;
}
export type FixpointStatus = "converged" | "diverged" | "maxed";
export interface StepEvent<S extends State = State> {
    readonly step: number;
    readonly epoch: number;
    readonly rule: Rule<S>;
    readonly state: S;
    readonly previous: Readonly<S>;
}
export interface EpochEvent<S extends State = State> {
    readonly epoch: number;
    readonly steps: number;
    readonly state: S;
    readonly previous: Readonly<S>;
    readonly distance: number;
}
export interface FixpointEvent<S extends State = State> {
    readonly status: FixpointStatus;
    readonly epoch: number;
    readonly state: S;
    readonly distance: number;
}
export interface FixpointOptions<S extends State = State> {
    readonly metric: (previous: Readonly<S>, next: Readonly<S>) => number;
    readonly epsilon: number;
    readonly maxEpoch?: number;
    readonly maxStepsPerEpoch?: number;
    readonly minEpoch?: number;
    readonly observers?: ReadonlyArray<Observer<S>>;
}
export interface FixpointResult<S extends State = State> {
    readonly universe: Universe<S>;
    readonly status: FixpointStatus;
    readonly epochs: number;
    readonly steps: number;
    readonly history: ReadonlyArray<S>;
    readonly distance: number;
    readonly emissions: ReadonlyArray<RuleEmission<S>>;
}
export interface Observer<S extends State = State> {
    onStep?(event: StepEvent<S>): void | Promise<void>;
    onEpoch?(event: EpochEvent<S>): void | Promise<void>;
    onFixpoint?(event: FixpointEvent<S>): void | Promise<void>;
}
