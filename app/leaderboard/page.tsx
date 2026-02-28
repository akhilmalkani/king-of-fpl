"use client";

import React, { useEffect, useMemo, useState } from "react";

type Pos = "GK" | "DEF" | "MID" | "FWD";

type PlayerPick = {
  id: number;
  name: string;
  pos: Pos;
  points: number;
};

type PerGwRow = {
  gw: number;
  total18: number;
  bestXI: number;
  formation: string;
};

type ManagerRow = {
  manager: string;
  startGw: number;
  endGw: number;
  total18: number;
  bestXI: number;
  formation: string;
  xi: PlayerPick[];
  squad: PlayerPick[];
  perGw?: PerGwRow[];
};

type ApiResponse = {
  leaderboard: ManagerRow[];
  error?: string;
};

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

function posPillClass(pos: Pos) {
  switch (pos) {
    case "GK":
      return "bg-white/10 text-white/80 border-white/10";
    case "DEF":
      return "bg-emerald-500/12 text-emerald-200 border-emerald-500/20";
    case "MID":
      return "bg-sky-500/12 text-sky-200 border-sky-500/20";
    case "FWD":
      return "bg-rose-500/12 text-rose-200 border-rose-500/20";
  }
}

function posLabel(pos: Pos) {
  switch (pos) {
    case "GK":
      return "Goalkeeper";
    case "DEF":
      return "Defender";
    case "MID":
      return "Midfielder";
    case "FWD":
      return "Forward";
  }
}

function StatCard({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div
      className={cx(
        "rounded-2xl border bg-black/20 p-4",
        accent ? "border-yellow-400/30 shadow-[0_0_0_1px_rgba(251,191,36,0.12)]" : "border-white/10"
      )}
    >
      <div className="text-xs text-white/60">{label}</div>
      <div className="mt-1 text-3xl font-extrabold tracking-tight">{value}</div>
      {sub ? <div className="mt-1 text-xs text-white/60">{sub}</div> : null}
    </div>
  );
}

/** Gold wrapper for big cards */
function GoldCard({
  children,
  isKing,
}: {
  children: React.ReactNode;
  isKing?: boolean;
}) {
  return (
    <div className="relative">
      {/* subtle gold aura */}
      <div
        className={cx(
          "pointer-events-none absolute -inset-[1px] rounded-3xl opacity-0 blur-md transition",
          "bg-[radial-gradient(circle_at_20%_20%,rgba(251,191,36,0.24),transparent_55%),radial-gradient(circle_at_80%_30%,rgba(251,191,36,0.16),transparent_55%)]",
          isKing ? "opacity-70" : "group-hover:opacity-35"
        )}
      />
      <div
        className={cx(
          "rounded-3xl border bg-white/[0.04] shadow-2xl backdrop-blur-xl",
          isKing ? "border-yellow-400/25" : "border-white/10"
        )}
      >
        {children}
      </div>
    </div>
  );
}

type Highlights = {
  bestByPos: Partial<Record<Pos, { id: number; points: number; name: string; manager: string }>>;
  topOverall?: { id: number; points: number; name: string; manager: string; pos: Pos };
};

function PlayerRow({
  p,
  isBestInLeague,
  isTopOverall,
}: {
  p: PlayerPick;
  isBestInLeague?: boolean;
  isTopOverall?: boolean;
}) {
  return (
    <div
      className={cx(
        "flex items-center justify-between rounded-2xl border px-4 py-3",
        "bg-white/[0.04]",
        isTopOverall
          ? "border-yellow-400/35 shadow-[0_0_0_1px_rgba(251,191,36,0.16)]"
          : isBestInLeague
          ? "border-yellow-400/25"
          : "border-white/10"
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={cx(
            "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold tracking-wide",
            posPillClass(p.pos)
          )}
        >
          {p.pos}
        </span>

        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="truncate text-base font-semibold text-white">{p.name}</div>

            {isTopOverall ? (
              <span className="shrink-0 rounded-full border border-yellow-400/30 bg-yellow-400/10 px-2 py-[2px] text-[11px] font-semibold text-yellow-200">
                ⭐ TOP SCORER
              </span>
            ) : isBestInLeague ? (
              <span className="shrink-0 rounded-full border border-yellow-400/25 bg-yellow-400/10 px-2 py-[2px] text-[11px] font-semibold text-yellow-200">
                👑 BEST {p.pos}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div
        className={cx(
          "rounded-full border px-4 py-1 text-sm font-semibold",
          isTopOverall
            ? "border-yellow-400/30 bg-yellow-400/10 text-yellow-100"
            : "border-white/10 bg-black/25 text-white/90"
        )}
      >
        {p.points} pts
      </div>
    </div>
  );
}

function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-3">
      <div className="text-sm font-semibold text-white">{title}</div>
      {sub ? <div className="mt-1 text-xs text-white/60">{sub}</div> : null}
    </div>
  );
}

function groupByPos(players: PlayerPick[]) {
  const gk = players.filter((p) => p.pos === "GK").sort((a, b) => b.points - a.points);
  const def = players.filter((p) => p.pos === "DEF").sort((a, b) => b.points - a.points);
  const mid = players.filter((p) => p.pos === "MID").sort((a, b) => b.points - a.points);
  const fwd = players.filter((p) => p.pos === "FWD").sort((a, b) => b.points - a.points);
  return { gk, def, mid, fwd };
}

function BestXIList({
  xi,
  highlights,
}: {
  xi: PlayerPick[];
  highlights: Highlights;
}) {
  const { gk, def, mid, fwd } = useMemo(() => groupByPos(xi), [xi]);

  const isBest = (p: PlayerPick) => highlights.bestByPos[p.pos]?.id === p.id;
  const isTop = (p: PlayerPick) => highlights.topOverall?.id === p.id;

  return (
    <div className="mt-5 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <SectionTitle title="Best XI" sub="Grouped by position (descending points)" />

      <div className="grid gap-5">
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/60">
            {posLabel("GK")}
          </div>
          <div className="grid gap-2">
            {gk.map((p) => (
              <PlayerRow key={p.id} p={p} isBestInLeague={isBest(p)} isTopOverall={isTop(p)} />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/60">
            {posLabel("DEF")}
          </div>
          <div className="grid gap-2">
            {def.map((p) => (
              <PlayerRow key={p.id} p={p} isBestInLeague={isBest(p)} isTopOverall={isTop(p)} />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/60">
            {posLabel("MID")}
          </div>
          <div className="grid gap-2">
            {mid.map((p) => (
              <PlayerRow key={p.id} p={p} isBestInLeague={isBest(p)} isTopOverall={isTop(p)} />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/60">
            {posLabel("FWD")}
          </div>
          <div className="grid gap-2">
            {fwd.map((p) => (
              <PlayerRow key={p.id} p={p} isBestInLeague={isBest(p)} isTopOverall={isTop(p)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BenchList({ squad, xi }: { squad: PlayerPick[]; xi: PlayerPick[] }) {
  const xiIds = useMemo(() => new Set(xi.map((p) => p.id)), [xi]);
  const remaining = useMemo(
    () => squad.filter((p) => !xiIds.has(p.id)).sort((a, b) => b.points - a.points),
    [squad, xiIds]
  );

  if (!remaining.length) return null;

  return (
    <div className="mt-5 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <SectionTitle
        title="Squad players outside Best XI"
        sub="Bench / remaining players (descending points)"
      />
      <div className="grid gap-2">
        {remaining.map((p) => (
          <div key={p.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={cx(
                  "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold tracking-wide",
                  posPillClass(p.pos)
                )}
              >
                {p.pos}
              </span>
              <div className="truncate text-base font-semibold text-white">{p.name}</div>
            </div>
            <div className="rounded-full border border-white/10 bg-black/25 px-4 py-1 text-sm font-semibold text-white/90">
              {p.points} pts
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LeaderboardPage() {
  const [startGw, setStartGw] = useState<number>(21);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [err, setErr] = useState<string | null>(null);

  async function load(gw: number) {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch(`/api/leaderboard?startGw=${gw}`, { cache: "no-store" });
      const json = (await res.json()) as ApiResponse;
      if (!res.ok || json.error) throw new Error(json.error || "Failed to load leaderboard");
      setData(json);
    } catch (e: any) {
      setErr(e?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(startGw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const leaderboard = data?.leaderboard || [];
  const sorted = useMemo(() => [...leaderboard].sort((a, b) => b.bestXI - a.bestXI), [leaderboard]);
  const king = sorted[0];

  // 🔥 Compute "best-in-league" by position + top scorer overall across all managers' Best XI
  const highlights: Highlights = useMemo(() => {
    const allXi = sorted.flatMap((m) => m.xi.map((p) => ({ ...p, manager: m.manager })));

    const bestByPos: Highlights["bestByPos"] = {};
    (["GK", "DEF", "MID", "FWD"] as Pos[]).forEach((pos) => {
      const pool = allXi.filter((p) => p.pos === pos);
      if (!pool.length) return;
      const best = pool.reduce((acc, cur) => (cur.points > acc.points ? cur : acc), pool[0]);
      bestByPos[pos] = { id: best.id, points: best.points, name: best.name, manager: best.manager };
    });

    const topOverall = allXi.length
      ? allXi.reduce((acc, cur) => (cur.points > acc.points ? cur : acc), allXi[0])
      : undefined;

    return {
      bestByPos,
      topOverall: topOverall
        ? { id: topOverall.id, points: topOverall.points, name: topOverall.name, manager: topOverall.manager, pos: topOverall.pos }
        : undefined,
    };
  }, [sorted]);

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Same aura / grid vibe as homepage */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(245,158,11,0.18),transparent_45%),radial-gradient(circle_at_80%_40%,rgba(34,197,94,0.14),transparent_48%),radial-gradient(circle_at_30%_90%,rgba(168,85,247,0.12),transparent_42%)]" />
        <div className="absolute inset-0 opacity-30 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:64px_64px]" />
      </div>

      <div className="mx-auto max-w-7xl px-6 py-10">
        {/* Header card */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-2xl backdrop-blur-xl">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-yellow-400/30 bg-yellow-400/10 text-xl">
                  👑
                </div>
                <div>
                  <div className="text-3xl font-extrabold tracking-tight">
                    <span className="bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-300 bg-clip-text text-transparent">
                      King of FPL
                    </span>{" "}
                    <span className="text-white/80">Leaderboard</span>
                  </div>
                  <div className="mt-1 text-sm text-white/60">
                    Winner based on <b>Best XI</b> (legal formation). Data pulled from FPL.
                  </div>

                  {/* 🔥 highlight summary */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-white/65">
                    {highlights.bestByPos.GK ? (
                      <span className="rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1">
                        👑 Best GK: <b>{highlights.bestByPos.GK.name}</b> ({highlights.bestByPos.GK.points} pts)
                      </span>
                    ) : null}
                    {highlights.bestByPos.DEF ? (
                      <span className="rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1">
                        👑 Best DEF: <b>{highlights.bestByPos.DEF.name}</b> ({highlights.bestByPos.DEF.points} pts)
                      </span>
                    ) : null}
                    {highlights.topOverall ? (
                      <span className="rounded-full border border-yellow-400/25 bg-yellow-400/10 px-3 py-1">
                        ⭐ Top scorer: <b>{highlights.topOverall.name}</b> ({highlights.topOverall.points} pts)
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2">
                <div className="text-xs text-white/60">Start GW</div>
                <input
                  className="mt-1 w-24 bg-transparent text-lg font-semibold outline-none"
                  value={startGw}
                  onChange={(e) => setStartGw(Number(e.target.value || 21))}
                  type="number"
                  min={1}
                  max={38}
                />
              </div>

              <button
                className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] px-6 font-semibold text-white/85 transition hover:bg-white/[0.06]"
                onClick={() => load(startGw)}
                disabled={loading}
              >
                {loading ? "Loading..." : "Refresh"}
              </button>

              <button
                className="inline-flex h-12 items-center justify-center rounded-full bg-gradient-to-r from-yellow-300 to-amber-500 px-7 font-semibold text-black shadow-[0_10px_40px_rgba(255,193,7,0.30)] transition hover:brightness-110 active:scale-[0.98]"
                onClick={() => {
                  setStartGw(21);
                  load(21);
                }}
                disabled={loading}
              >
                Reset
              </button>
            </div>
          </div>

          {err && (
            <div className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-100">
              {err}
            </div>
          )}
        </div>

        {/* Cards */}
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {sorted.map((m) => {
            const isKing = king?.manager === m.manager;
            const gap = isKing ? 0 : (king?.bestXI ?? 0) - m.bestXI;

            return (
              <div key={m.manager} className="group">
                <GoldCard isKing={isKing}>
                  <div className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs text-white/60">Manager</div>
                        <div className="mt-1 text-2xl font-extrabold tracking-tight">{m.manager}</div>
                      </div>

                      {isKing && (
                        <div className="inline-flex items-center gap-2 rounded-full border border-yellow-400/30 bg-yellow-400/10 px-3 py-1 text-xs font-semibold text-yellow-200">
                          👑 KING
                        </div>
                      )}
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <StatCard label="Best XI" value={m.bestXI} sub={`Formation: ${m.formation}`} accent={isKing} />
                      <StatCard label="Total 18" value={m.total18} sub={`Gap to King: ${gap}`} />
                    </div>

                    <BestXIList xi={m.xi} highlights={highlights} />
                    <BenchList squad={m.squad} xi={m.xi} />

                    {m.perGw?.length ? (
                      <div className="mt-5 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
                        <SectionTitle title="GW Breakdown (Best XI)" sub="Per-gameweek Best XI score" />
                        <div className="mt-2 grid grid-cols-4 gap-2">
                          {m.perGw.map((r) => (
                            <div
                              key={r.gw}
                              className="rounded-2xl border border-white/10 bg-black/20 px-3 py-2"
                            >
                              <div className="text-xs text-white/60">GW{r.gw}</div>
                              <div className="text-lg font-extrabold">{r.bestXI}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </GoldCard>
              </div>
            );
          })}
        </div>

        {/* Footer pill */}
        <div className="mt-10 flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/60">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Live scoring • Auction squads • Best XI crown rules
          </div>
        </div>
      </div>
    </div>
  );
}