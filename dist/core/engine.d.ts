import type { FixpointOptions, FixpointResult, State, Universe } from "./types.js";
export declare class FixpointEngine<S extends State = State> {
    private readonly universe;
    private readonly options;
    private readonly observers;
    private readonly rules;
    private readonly maxEpoch;
    private readonly minEpoch;
    private readonly maxStepsPerEpoch;
    private readonly emissions;
    private current;
    private history;
    private steps;
    private epochs;
    private status;
    private lastDistance;
    constructor(universe: Universe<S>, options: FixpointOptions<S>);
    run(): Promise<FixpointResult<S>>;
    private runEpoch;
    private runSweep;
    private createContextFactory;
    private computeCandidate;
    private advance;
    private evaluateGuard;
    private evaluateUntil;
    private notify;
}
export type { FixpointResult };
