import { buildMonth } from "./episode";
import type { MW } from "./state";

/** What was saved, over a fresh month: the parts of the world that are code come from the fresh one. */
export function restore(world: MW): MW {
  const fresh = buildMonth();
  const m = { ...fresh.m, ...world.m, deeds: fresh.m.deeds, knows: fresh.m.knows, access: fresh.m.access, inspections: fresh.m.inspections, nudges: [], faults: world.m.faults.map((f) => ({ ...fresh.m.faults.find((x) => x.id === f.id), ...f })) };
  return { ...fresh, ...world, events: [], sims: [], appointmentSims: [], m };
}
