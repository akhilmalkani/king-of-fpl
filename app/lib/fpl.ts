// app/lib/fpl.ts
type ElementType = 1 | 2 | 3 | 4; // 1 GK, 2 DEF, 3 MID, 4 FWD
export type Pos = "GK" | "DEF" | "MID" | "FWD";

export type ResolvedPlayer = {
  id: number;
  name: string; // whatever name you provided in squads.ts (kept for display)
  pos: Pos;
};

export type PlayerWithPoints = ResolvedPlayer & { points: number };

const FPL_BASE = "https://fantasy.premierleague.com/api";

function posFromElementType(t: ElementType): Pos {
  if (t === 1) return "GK";
  if (t === 2) return "DEF";
  if (t === 3) return "MID";
  return "FWD";
}

function normalizeName(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .replace(/[^a-z0-9.]+/g, " ") // keep letters/numbers/dots
    .replace(/\s+/g, " ")
    .trim();
}

// small in-memory cache during dev/runtime
const cache = globalThis as any;
cache.__fpl ??= { bootstrap: null, gwLive: new Map<number, any>(), lastGw: null };

async function getBootstrap() {
  if (cache.__fpl.bootstrap) return cache.__fpl.bootstrap;
  const res = await fetch(`${FPL_BASE}/bootstrap-static/`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch bootstrap-static");
  const json = await res.json();
  cache.__fpl.bootstrap = json;
  return json;
}

async function getGwLive(gw: number) {
  if (cache.__fpl.gwLive.has(gw)) return cache.__fpl.gwLive.get(gw);
  const res = await fetch(`${FPL_BASE}/event/${gw}/live/`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to fetch event/${gw}/live`);
  const json = await res.json();
  cache.__fpl.gwLive.set(gw, json);
  return json;
}

export async function getLastFinishedGw(): Promise<number> {
  if (cache.__fpl.lastGw) return cache.__fpl.lastGw;

  const b = await getBootstrap();
  const events: Array<{ id: number; finished: boolean }> = b.events ?? [];
  const finished = events.filter((e) => e.finished).map((e) => e.id);
  const last = finished.length ? Math.max(...finished) : 0;

  cache.__fpl.lastGw = last;
  return last;
}

/**
 * Resolve your squads.ts names to FPL element IDs using fuzzy-ish matching.
 * This is what allows "B.Fernandes", "M.Salah", "Joao Pedro", etc.
 */
export async function resolvePlayersByName(names: string[]): Promise<ResolvedPlayer[]> {
  const b = await getBootstrap();
  const elements: Array<{ id: number; web_name: string; first_name: string; second_name: string; element_type: ElementType }> =
    b.elements ?? [];

  // Build search index
  const index = elements.map((e) => {
    const full = `${e.first_name} ${e.second_name}`.trim();
    return {
      id: e.id,
      web: e.web_name,
      full,
      pos: posFromElementType(e.element_type),
      n_web: normalizeName(e.web_name),
      n_full: normalizeName(full),
      n_second: normalizeName(e.second_name),
    };
  });

  function scoreMatch(q: string, cand: (typeof index)[number]) {
    const nq = normalizeName(q);

    // perfect matches
    if (nq === cand.n_web) return 1000;
    if (nq === cand.n_full) return 950;
    if (nq === cand.n_second) return 900;

    // common cases: "b.fernandes" should match "fernandes" / "bruno fernandes"
    const strippedInitial = nq.replace(/^[a-z]\./, "").trim(); // "b.fernandes" -> "fernandes"
    if (strippedInitial && strippedInitial === cand.n_web) return 880;
    if (strippedInitial && strippedInitial === cand.n_second) return 860;
    if (strippedInitial && cand.n_full.includes(strippedInitial)) return 820;

    // partial contains
    if (cand.n_full.includes(nq)) return 780;
    if (cand.n_web.includes(nq)) return 760;
    if (cand.n_second.includes(nq)) return 740;

    // handle "van de ven" vs "van de ven"
    const nqNoDots = nq.replace(/\./g, "");
    if (cand.n_full.replace(/\./g, "").includes(nqNoDots)) return 720;

    return 0;
  }

  const resolved: ResolvedPlayer[] = [];
  for (const name of names) {
    let best: { s: number; c: (typeof index)[number] | null } = { s: 0, c: null };
    for (const cand of index) {
      const s = scoreMatch(name, cand);
      if (s > best.s) best = { s, c: cand };
    }
    if (!best.c || best.s < 650) {
      throw new Error(`Could not match player name: "${name}". Try using their FPL web name spelling.`);
    }
    resolved.push({ id: best.c.id, name, pos: best.c.pos });
  }
  return resolved;
}

export async function getPointsForGw(gw: number, ids: number[]): Promise<Map<number, number>> {
  const live = await getGwLive(gw);
  const elements: Array<{ id: number; stats: { total_points: number } }> = live.elements ?? [];
  const pointsById = new Map<number, number>();
  const wanted = new Set(ids);

  for (const e of elements) {
    if (wanted.has(e.id)) pointsById.set(e.id, e.stats?.total_points ?? 0);
  }

  // Ensure missing ids become 0
  for (const id of ids) if (!pointsById.has(id)) pointsById.set(id, 0);

  return pointsById;
}

// Legal FPL formations
const FORMATIONS = [
  { name: "3-4-3", DEF: 3, MID: 4, FWD: 3 },
  { name: "3-5-2", DEF: 3, MID: 5, FWD: 2 },
  { name: "4-3-3", DEF: 4, MID: 3, FWD: 3 },
  { name: "4-4-2", DEF: 4, MID: 4, FWD: 2 },
  { name: "4-5-1", DEF: 4, MID: 5, FWD: 1 },
  { name: "5-3-2", DEF: 5, MID: 3, FWD: 2 },
  { name: "5-4-1", DEF: 5, MID: 4, FWD: 1 },
] as const;

export function bestXI(players: PlayerWithPoints[]): {
  formation: string;
  xi: PlayerWithPoints[];
  bestXI: number;
} {
  const gks = players.filter((p) => p.pos === "GK").sort((a, b) => b.points - a.points);
  const defs = players.filter((p) => p.pos === "DEF").sort((a, b) => b.points - a.points);
  const mids = players.filter((p) => p.pos === "MID").sort((a, b) => b.points - a.points);
  const fwds = players.filter((p) => p.pos === "FWD").sort((a, b) => b.points - a.points);

  let best = { formation: "4-4-2", xi: [] as PlayerWithPoints[], bestXI: -Infinity };

  for (const f of FORMATIONS) {
    if (gks.length < 1 || defs.length < f.DEF || mids.length < f.MID || fwds.length < f.FWD) continue;

    const xi = [
      ...gks.slice(0, 1),
      ...defs.slice(0, f.DEF),
      ...mids.slice(0, f.MID),
      ...fwds.slice(0, f.FWD),
    ];

    const sum = xi.reduce((acc, p) => acc + p.points, 0);
    if (sum > best.bestXI) best = { formation: f.name, xi, bestXI: sum };
  }

  // fallback (should never happen if squads are valid)
  if (best.bestXI === -Infinity) {
    const xi = players.sort((a, b) => b.points - a.points).slice(0, 11);
    return { formation: "N/A", xi, bestXI: xi.reduce((a, p) => a + p.points, 0) };
  }

  return best;
}