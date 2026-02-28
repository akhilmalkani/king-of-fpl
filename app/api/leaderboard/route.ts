// app/api/leaderboard/route.ts
import { NextResponse } from "next/server";
import { squads } from "../../lib/squads";
import { bestXI, getLastFinishedGw, getPointsForGw, resolvePlayersByName, type PlayerWithPoints } from "../../lib/fpl";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const startGw = Number(searchParams.get("startGw") ?? "21");
    const endGwParam = searchParams.get("endGw");
    const lastFinished = await getLastFinishedGw();
    const endGw = endGwParam ? Number(endGwParam) : lastFinished;

    if (!Number.isFinite(startGw) || !Number.isFinite(endGw) || startGw < 1 || endGw < startGw) {
      return NextResponse.json({ error: "Invalid startGw/endGw" }, { status: 400 });
    }

    const managers = Object.keys(squads);

    const leaderboard = [];
    for (const manager of managers) {
      const names = squads[manager];
      const resolved = await resolvePlayersByName(names);

      const ids = resolved.map((p) => p.id);

      // ---- per GW breakdown
      const perGw: Array<{ gw: number; total18: number; bestXI: number; formation: string }> = [];

      // cumulative points by player id
      const cumPoints = new Map<number, number>();
      for (const id of ids) cumPoints.set(id, 0);

      for (let gw = startGw; gw <= endGw; gw++) {
        const gwPoints = await getPointsForGw(gw, ids);

        let total18 = 0;
        const gwPlayers: PlayerWithPoints[] = resolved.map((p) => {
          const pts = gwPoints.get(p.id) ?? 0;
          total18 += pts;

          // update cumulative
          cumPoints.set(p.id, (cumPoints.get(p.id) ?? 0) + pts);

          return { ...p, points: pts };
        });

        const xi = bestXI(gwPlayers);
        perGw.push({ gw, total18, bestXI: xi.bestXI, formation: xi.formation });
      }

      // ---- cumulative squad list
      const squadWithCum: PlayerWithPoints[] = resolved.map((p) => ({
        ...p,
        points: cumPoints.get(p.id) ?? 0,
      }));

      const total18Cum = squadWithCum.reduce((acc, p) => acc + p.points, 0);
      const xiCum = bestXI(squadWithCum);

      leaderboard.push({
        manager,
        startGw,
        endGw,
        total18: total18Cum,
        bestXI: xiCum.bestXI,
        formation: xiCum.formation,
        xi: xiCum.xi,
        squad: squadWithCum,
        perGw,
      });
    }

    // Sort by bestXI (winner rule)
    leaderboard.sort((a, b) => b.bestXI - a.bestXI);

    return NextResponse.json({ leaderboard }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Unknown error" }, { status: 500 });
  }
}