import { sortRules } from "./rule.js";
import type {
  EpochEvent,
  FixpointEvent,
  FixpointOptions,
  FixpointResult,
  FixpointStatus,
  Observer,
  Rule,
  RuleContext,
  StepEvent,
  Universe,
} from "./types.js";
import { applyUpdate, ensureState } from "../utils/state.js";

const notify = async <S>(
  observers: ReadonlyArray<Observer<S>>,
  event: StepEvent<S> | EpochEvent<S> | FixpointEvent<S>,
  kind: "onStep" | "onEpoch" | "onFixpoint"
) => {
  await Promise.all(
    observers
      .map((observer) => observer[kind]?.(event as never))
      .filter(Boolean) as Promise<void>[]
  );
};

const defaultMax = Number.POSITIVE_INFINITY;

export const fixpoint = async <S>(
  universe: Universe<S>,
  options: FixpointOptions<S>
): Promise<FixpointResult<S>> => {
  const observers = [...(universe.observers ?? []), ...(options.observers ?? [])];
  const rules = sortRules(universe.rules);

  if (rules.length === 0) {
    throw new Error("Universe must provide at least one rule to run the fixpoint engine.");
  }

  const history: S[] = [ensureState(universe.state)];
  let current = ensureState(universe.state);
  let steps = 0;
  let epochs = 0;
  let status: FixpointStatus = "maxed";
  let lastDistance = Number.POSITIVE_INFINITY;

  const maxEpoch = options.maxEpoch ?? defaultMax;
  const minEpoch = options.minEpoch ?? 0;
  const maxStepsPerEpoch = options.maxStepsPerEpoch ?? defaultMax;

  const buildContext = (step: number, epoch: number): RuleContext<S> => ({
    step,
    epoch,
    history: [...history],
    oracle: universe.oracle,
    emit: () => {
      /* no-op placeholder for future streaming observers */
    },
  });

  outer: for (let epoch = 0; epoch < maxEpoch; epoch += 1) {
    const epochStart = ensureState(current);
    let epochSteps = 0;
    let progressed = false;

    while (epochSteps < maxStepsPerEpoch) {
      let appliedInSweep = false;

      for (const rule of rules) {
        const context = buildContext(steps + 1, epoch);
        if (!(await evaluateGuard(rule, current, context))) {
          continue;
        }

        const update = await rule.apply(current, context);
        const next = applyUpdate(current, update);
        const candidate = ensureState(next);

        if (await evaluateUntil(rule, candidate, context)) {
          continue;
        }

        const delta = options.metric(current, candidate);

        if (delta === 0) {
          continue;
        }

        const nextState = candidate;
        const stepEvent: StepEvent<S> = {
          step: steps + 1,
          epoch,
          rule,
          state: nextState,
          previous: current,
        };

        await notify(observers, stepEvent, "onStep");

        current = nextState;
        history.push(nextState);
        steps += 1;
        epochSteps += 1;
        progressed = true;
        appliedInSweep = true;

        if (epochSteps >= maxStepsPerEpoch) {
          break;
        }
      }

      if (!appliedInSweep) {
        break;
      }
    }

    lastDistance = options.metric(epochStart, current);
    epochs = epoch + 1;

    const epochEvent: EpochEvent<S> = {
      epoch,
      steps: epochSteps,
      state: current,
      previous: epochStart,
      distance: lastDistance,
    };

    await notify(observers, epochEvent, "onEpoch");

    if (lastDistance <= options.epsilon && epoch >= minEpoch) {
      status = "converged";
      break outer;
    }

    if (!progressed) {
      status = "diverged";
      break outer;
    }
  }

  if (status === "maxed" && epochs >= (options.maxEpoch ?? defaultMax)) {
    if (lastDistance <= options.epsilon) {
      status = "converged";
    } else {
      status = "diverged";
    }
  }

  const fixpointEvent: FixpointEvent<S> = {
    status,
    epoch: Math.max(0, epochs - 1),
    state: current,
    distance: lastDistance,
  };

  await notify(observers, fixpointEvent, "onFixpoint");

  return {
    universe: {
      ...universe,
      state: current,
    },
    status,
    epochs,
    steps,
    history,
    distance: lastDistance,
  };
};

const evaluateGuard = async <S>(rule: Rule<S>, state: Readonly<S>, ctx: RuleContext<S>) => {
  if (!rule.guard) {
    return true;
  }

  return Boolean(await rule.guard(state, ctx));
};

const evaluateUntil = async <S>(rule: Rule<S>, state: Readonly<S>, ctx: RuleContext<S>) => {
  if (!rule.until) {
    return false;
  }

  return Boolean(await rule.until(state, ctx));
};
