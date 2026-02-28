import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-black text-white">
      <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-24">
        <div className="w-full rounded-3xl border border-white/10 bg-white/[0.04] p-12 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-yellow-400/30 bg-yellow-400/10 text-2xl">
            👑
          </div>

          <h1 className="text-balance text-5xl font-semibold tracking-tight">
            <span className="bg-gradient-to-r from-yellow-200 via-yellow-400 to-amber-300 bg-clip-text text-transparent">
              King of FPL
            </span>{" "}
            <span className="text-white/80">25/26 Season</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-lg text-white/65">
            The ultimate auction fantasy league. Track squads, dominate gameweeks, and rise to the
            throne.
          </p>

          {/* Single primary CTA */}
          <div className="mt-12 flex items-center justify-center">
            <Link
              href="/leaderboard"
              className="
                inline-flex h-12 items-center justify-center rounded-full
                bg-gradient-to-r from-yellow-300 to-amber-500
                px-10 font-semibold text-black
                shadow-[0_10px_40px_rgba(255,193,7,0.35)]
                transition hover:brightness-110 active:scale-[0.98]
              "
            >
              Enter The Kingdom
            </Link>
          </div>

          <div className="mt-12 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/60">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Live-ready UI • Modern glass + aurora
          </div>
        </div>
      </main>
    </div>
  );
}