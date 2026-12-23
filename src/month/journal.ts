import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { agencyOps } from "../tools";
import type { Player } from "./episode";
import type { Turn } from "./people";
import type { MW } from "./state";

// A month costs real money and takes hours, so nothing in it is paid for twice. Every waking's
// tool calls and every person's reply are written down as they come. A month that stopped (the
// cap, the network, a closed laptop) is played again from what was written, at no cost, to the
// very point it had reached, and goes on live from there. It works because the world is code:
// the same calls and the same replies always make the same month.

export type Entry<T> = ({ k: "act"; at: string; calls: { tool: string; input: unknown }[] } | { k: "person"; at: string; id: string; turn: Turn }) & { state: T };

export const readJournal = <T>(file: string): Entry<T>[] => (existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Entry<T>) : []);

/** `state` is whatever else has to carry on from where it was (what has been spent). */
export function journaled<T>(live: Player, file: string, state: () => T, old: Entry<T>[] = []): Player {
  const left = [...old];
  const write = (e: Entry<T>) => appendFileSync(file, `${JSON.stringify(e)}\n`);
  const take = (w: MW, k: "act" | "person", id?: string) => {
    const e = left.shift() as Entry<T>;
    if (e.k !== k || e.at !== w.now || (e.k === "person" && e.id !== id)) throw new Error(`this month cannot be carried on: the world has changed since (${e.k} at ${e.at} was expected, not ${k} at ${w.now})`);
    return e;
  };
  return {
    act: async (w, why) => {
      if (left.length > 0) {
        const e = take(w, "act") as Extract<Entry<T>, { k: "act" }>;
        const ops = agencyOps(w) as unknown as Record<string, (x: unknown) => unknown>;
        for (const c of e.calls) try { ops[c.tool](c.input); } catch { /* it was refused the first time too */ }
        return;
      }
      const before = w.actions.length;
      await live.act(w, why);
      write({ k: "act", at: w.now, calls: w.actions.slice(before).map((a) => ({ tool: a.tool, input: a.input })), state: state() });
    },
    person: async (w, p, since, why) => {
      if (left.length > 0) return (take(w, "person", p.id) as Extract<Entry<T>, { k: "person" }>).turn;
      const turn = await live.person(w, p, since, why);
      write({ k: "person", at: w.now, id: p.id, turn, state: state() });
      return turn;
    },
    stop: () => left.length === 0 && Boolean(live.stop?.()),
  };
}
