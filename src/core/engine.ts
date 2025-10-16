import { sortRules } from "./rule.js";
import type {
  FixpointOptions,
  FixpointResult,
  FixpointStatus,
  Observer,
  Rule,
  RuleContext,
  RuleEmission,
  State,
  Universe,
} from "./types.js";
import { applyUpdate, ensureState } from "../utils/state.js";

const defaultMax = Number.POSITIVE_INFINITY;

type ObserverKey = "onStep" | "onEpoch" | "onFixpoint";

export class FixpointEngine<S extends State = State> {
  private readonly observers: Observer<S>[];
  private readonly rules: Rule<S>[];
  private readonly maxEpoch: number;
  private readonly minEpoch: number;
  private readonly maxStepsPerEpoch: number;
  private readonly emissions: RuleEmission<S>[] = [];

  private current: S;
  private history: S[];
  private steps = 0;
  private epochs = 0;
  private status: FixpointStatus = "maxed";
  private lastDistance = Number.POSITIVE_INFINITY;

  constructor(private readonly universe: Universe<S>, private readonly options: FixpointOptions<S>) {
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

  async run(): Promise<FixpointResult<S>> {
    while (this.status === "maxed" && this.epochs < this.maxEpoch) {
      const proceed = await this.runEpoch();
      if (!proceed) {
        break;
      }
    }

    if (this.status === "maxed") {
      this.status = this.lastDistance <= this.options.epsilon ? "converged" : "diverged";
    }

    await this.notify(
      {
        status: this.status,
        epoch: Math.max(0, this.epochs - 1),
        state: this.current,
        distance: this.lastDistance,
      },
      "onFixpoint"
    );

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

  private async runEpoch(): Promise<boolean> {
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

    await this.notify(
      {
        epoch: epochIndex,
        steps: epochSteps,
        state: this.current,
        previous: epochStart,
        distance: this.lastDistance,
      },
      "onEpoch"
    );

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

  private async runSweep(epoch: number, remaining: number): Promise<number> {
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

  private createContextFactory(epoch: number) {
    return (step: number): RuleContext<S> => ({
      step,
      epoch,
      history: [...this.history],
      oracle: this.universe.oracle,
      emit: (event) => {
        this.emissions.push(event);
      },
    });
  }

  private async computeCandidate(
    rule: Rule<S>,
    current: Readonly<S>,
    context: RuleContext<S>
  ): Promise<S | undefined> {
    const update = await rule.apply(current, context);
    const next = ensureState(applyUpdate(current as S, update as S | Partial<S> | void));

    if (await this.evaluateUntil(rule, next, context)) {
      return undefined;
    }

    if (this.options.metric(current, next) === 0) {
      return undefined;
    }

    return next;
  }

  private async advance(rule: Rule<S>, nextState: S, epoch: number) {
    const previous = this.current;
    this.current = nextState;
    this.history.push(nextState);
    this.steps += 1;

    await this.notify(
      {
        step: this.steps,
        epoch,
        rule,
        state: nextState,
        previous,
      },
      "onStep"
    );
  }

  private async evaluateGuard(rule: Rule<S>, state: Readonly<S>, ctx: RuleContext<S>) {
    if (!rule.guard) {
      return true;
    }

    return Boolean(await rule.guard(state, ctx));
  }

  private async evaluateUntil(rule: Rule<S>, state: Readonly<S>, ctx: RuleContext<S>) {
    if (!rule.until) {
      return false;
    }

    return Boolean(await rule.until(state, ctx));
  }

  private async notify<T>(event: T, key: ObserverKey) {
    if (!this.observers.length) {
      return;
    }

    const tasks = this.observers
      .map((observer) => observer[key as keyof Observer<S>])
      .filter(Boolean)
      .map((handler) => handler!(event as never));

    if (!tasks.length) {
      return;
    }

    await Promise.all(tasks);
  }
}

export type { FixpointResult };
