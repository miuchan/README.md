import { describe, expect, it } from "vitest";
import { God, fixpoint, rule } from "../src/index.js";

describe("fixpoint", () => {
  it("reaches a numeric fixpoint", async () => {
    const events: string[] = [];

    const decrement = rule(
      "decrement",
      (state, ctx) => {
        const nextCounter = Math.max(0, (state.counter as number) - 1);
        ctx.emit({
          rule: "decrement",
          state,
          payload: { nextCounter },
        });

        return {
          counter: nextCounter,
        };
      },
      {
        guard: (state) => (state.counter as number) > 0,
      }
    );

    const universe = God.universe({
      state: { counter: 3 },
      rules: [decrement],
      observers: [
        {
          onStep: ({ state }) => {
            events.push(`step:${state.counter}`);
          },
          onFixpoint: ({ status }) => {
            events.push(`fixpoint:${status}`);
          },
        },
      ],
    });

    const result = await fixpoint(universe, {
      metric: (a, b) => Math.abs((a.counter as number) - (b.counter as number)),
      epsilon: 0,
      maxEpoch: 4,
    });

    expect(result.status).toBe("converged");
    expect(result.universe.state.counter).toBe(0);
    expect(result.steps).toBe(3);
    expect(result.emissions).toHaveLength(3);
    expect(result.emissions[0]?.payload).toMatchObject({ nextCounter: 2 });
    expect(events).toContain("fixpoint:converged");
    expect(events.filter((event) => event.startsWith("step"))).toHaveLength(3);
  });

  it("marks divergence when stuck before epsilon", async () => {
    const toggle = rule("toggle", (state) => ({ locked: !(state.locked as boolean) }));

    const universe = God.universe({
      state: { locked: true },
      rules: [toggle],
    });

    const result = await fixpoint(universe, {
      metric: (a, b) => ((a.locked === b.locked) ? 0 : 1),
      epsilon: 0,
      maxEpoch: 3,
      maxStepsPerEpoch: 1,
    });

    expect(result.status).toBe("diverged");
    expect(result.epochs).toBeGreaterThan(0);
  });
});
