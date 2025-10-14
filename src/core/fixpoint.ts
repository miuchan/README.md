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
  State,
  StepEvent,
  Universe,
} from "./types.js";
import { applyUpdate, ensureState } from "../utils/state.js";

// 修复：添加明确的类型守卫和约束
const notify = async <S extends State>(
  observers: ReadonlyArray<Observer<S>>,
  event: StepEvent<S> | EpochEvent<S> | FixpointEvent<S>,
  kind: "onStep" | "onEpoch" | "onFixpoint"
) => {
  await Promise.all(
    observers
      .map((observer) => observer[kind]?.(event as any))
      .filter(Boolean) as Promise<void>[]
  );
};

const defaultMax = Number.POSITIVE_INFINITY;

// 修复：添加 State 约束
export const fixpoint = async <S extends State>(
  universe: Universe<S>,
  options: FixpointOptions<S>
): Promise<FixpointResult<S>> => {
  const observers = [...(universe.observers ?? []), ...(options.observers ?? [])];
  const rules = sortRules(universe.rules);

  if (rules.length === 0) {
    throw new Error("Universe must provide at least one rule to run the fixpoint engine.");
  }

  // 修复：显式类型断言
  const history: S[] = [ensureState(universe.state) as S];
  let current = ensureState(universe.state) as S;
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
    history: [...history] as ReadonlyArray<Readonly<S>>,
    oracle: universe.oracle,
    emit: () => {
      /* no-op placeholder for future streaming observers */
    },
  });

  outer: for (let epoch = 0; epoch < maxEpoch; epoch += 1) {
    const epochStart = ensureState(current) as S;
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
        const candidate = ensureState(next) as S;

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
          rule: rule as Rule<S>,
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

  // 修复：循环结束后的状态判定
  // 如果循环自然结束（达到 maxEpoch）且状态还是 "maxed"，说明发散了
  if (epochs >= maxEpoch && status === "maxed") {
    status = "diverged";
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
    history: history as ReadonlyArray<S>,
    distance: lastDistance,
  };
};

// 修复：添加 State 约束
const evaluateGuard = async <S extends State>(
  rule: Rule<S>, 
  state: Readonly<S>, 
  ctx: RuleContext<S>
) => {
  if (!rule.guard) {
    return true;
  }

  return Boolean(await rule.guard(state, ctx));
};

// 修复：添加 State 约束
const evaluateUntil = async <S extends State>(
  rule: Rule<S>, 
  state: Readonly<S>, 
  ctx: RuleContext<S>
) => {
  if (!rule.until) {
    return false;
  }

  return Boolean(await rule.until(state, ctx));
};
