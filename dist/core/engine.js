import { sortRules } from "./rule.js";
import { applyUpdate, ensureState } from "../utils/state.js";
const defaultMax = Number.POSITIVE_INFINITY;
export class FixpointEngine {
    constructor(universe, options) {
        this.universe = universe;
        this.options = options;
        this.emissions = [];
        this.steps = 0;
        this.epochs = 0;
        this.status = "maxed";
        this.lastDistance = Number.POSITIVE_INFINITY;
        if (!universe.rules.length) {
            throw new Error("Universe must provide at least one rule to run the fixpoint engine.");
        }
        this.rules = sortRules(universe.rules);
        this.observers = [...(universe.observers ?? []), ...(options.observers ?? [])];
        this.current = ensureState(universe.state);
        this.history = [ensureState(universe.state)];
        this.maxEpoch = options.maxEpoch ?? defaultMax;
        this.minEpoch = options.minEpoch ?? 0;
        this.maxStepsPerEpoch = options.maxStepsPerEpoch ?? defaultMax;
    }
    async run() {
        while (this.status === "maxed" && this.epochs < this.maxEpoch) {
            const proceed = await this.runEpoch();
            if (!proceed) {
                break;
            }
        }
        if (this.status === "maxed") {
            this.status = this.lastDistance <= this.options.epsilon ? "converged" : "diverged";
        }
        await this.notify({
            status: this.status,
            epoch: Math.max(0, this.epochs - 1),
            state: this.current,
            distance: this.lastDistance,
        }, "onFixpoint");
        return {
            universe: {
                ...this.universe,
                state: this.current,
            },
            status: this.status,
            epochs: this.epochs,
            steps: this.steps,
            history: [...this.history],
            distance: this.lastDistance,
            emissions: [...this.emissions],
        };
    }
    async runEpoch() {
        const epochIndex = this.epochs;
        const epochStart = ensureState(this.current);
        let epochSteps = 0;
        let progressed = false;
        while (epochSteps < this.maxStepsPerEpoch) {
            const applied = await this.runSweep(epochIndex, this.maxStepsPerEpoch - epochSteps);
            if (applied === 0) {
                break;
            }
            epochSteps += applied;
            progressed = true;
        }
        this.lastDistance = this.options.metric(epochStart, this.current);
        this.epochs += 1;
        await this.notify({
            epoch: epochIndex,
            steps: epochSteps,
            state: this.current,
            previous: epochStart,
            distance: this.lastDistance,
        }, "onEpoch");
        if (this.lastDistance <= this.options.epsilon && epochIndex >= this.minEpoch) {
            this.status = "converged";
            return false;
        }
        if (!progressed) {
            this.status = "diverged";
            return false;
        }
        return true;
    }
    async runSweep(epoch, remaining) {
        if (remaining <= 0) {
            return 0;
        }
        let applied = 0;
        const contextFactory = this.createContextFactory(epoch);
        for (const rule of this.rules) {
            const context = contextFactory(this.steps + 1);
            if (!(await this.evaluateGuard(rule, this.current, context))) {
                continue;
            }
            const candidate = await this.computeCandidate(rule, this.current, context);
            if (!candidate) {
                continue;
            }
            await this.advance(rule, candidate, epoch);
            applied += 1;
            remaining -= 1;
            if (remaining <= 0) {
                break;
            }
        }
        return applied;
    }
    createContextFactory(epoch) {
        return (step) => ({
            step,
            epoch,
            history: [...this.history],
            oracle: this.universe.oracle,
            emit: (event) => {
                this.emissions.push(event);
            },
        });
    }
    async computeCandidate(rule, current, context) {
        const update = await rule.apply(current, context);
        const next = ensureState(applyUpdate(current, update));
        if (await this.evaluateUntil(rule, next, context)) {
            return undefined;
        }
        if (this.options.metric(current, next) === 0) {
            return undefined;
        }
        return next;
    }
    async advance(rule, nextState, epoch) {
        const previous = this.current;
        this.current = nextState;
        this.history.push(nextState);
        this.steps += 1;
        await this.notify({
            step: this.steps,
            epoch,
            rule,
            state: nextState,
            previous,
        }, "onStep");
    }
    async evaluateGuard(rule, state, ctx) {
        if (!rule.guard) {
            return true;
        }
        return Boolean(await rule.guard(state, ctx));
    }
    async evaluateUntil(rule, state, ctx) {
        if (!rule.until) {
            return false;
        }
        return Boolean(await rule.until(state, ctx));
    }
    async notify(event, key) {
        if (!this.observers.length) {
            return;
        }
        const tasks = this.observers
            .map((observer) => observer[key])
            .filter(Boolean)
            .map((handler) => handler(event));
        if (!tasks.length) {
            return;
        }
        await Promise.all(tasks);
    }
}
//# sourceMappingURL=engine.js.map