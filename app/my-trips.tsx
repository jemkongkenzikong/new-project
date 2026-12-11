"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ensureAnonymousUser, getSupabase } from "@/lib/supabase";
import { nights, TRIP_COLUMNS, type Trip } from "@/lib/trips";

type TripRow = Trip & { decided: { name: string } | null };

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; userId: string; trips: TripRow[] };

// S1·S2·S8·S10: 내 여행 목록 (/)
export default function MyTrips() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    (async () => {
      const user = await ensureAnonymousUser();
      // RLS 때문에 내가 만든 여행과 동행으로 참여한 여행만 돌아온다.
      const { data, error } = await getSupabase()
        .from("trips")
        .select(`${TRIP_COLUMNS}, decided:candidates!trips_decided_candidate_in_trip(name)`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      setState({ kind: "ready", userId: user.id, trips: data as unknown as TripRow[] });
    })().catch((e: unknown) =>
      setState({
        kind: "error",
        message: e instanceof Error ? e.message : String(e),
      }),
    );
  }, []);

  if (state.kind === "loading") {
    return <p className="text-gray-500">계정 만드는 중…</p>;
  }

  if (state.kind === "error") {
    return (
      <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
        <p className="font-semibold">시작하지 못했어요.</p>
        <p className="mt-1 break-all">{state.message}</p>
      </div>
    );
  }

  return (
    <div>
      {state.trips.length === 0 ? (
        <p className="mb-3">아직 여행이 없어요</p>
      ) : (
        <ul className="mb-4 divide-y rounded border" data-testid="trip-list">
          {state.trips.map((t) => {
            const mine = t.owner_id === state.userId;
            return (
              <li key={t.id}>
                <Link
                  href={mine ? `/trips/${t.id}` : `/trips/${t.id}/compare`}
                  className="block p-3 hover:bg-gray-50"
                >
                  <span className="font-medium">{t.name}</span>
                  {!mine && <span className="ml-2 rounded bg-gray-200 px-1.5 text-xs">동행</span>}
                  <span className="block text-sm text-gray-500">
                    {t.check_in} ~ {t.check_out} ({nights(t.check_in, t.check_out)}박)
                  </span>
                  {t.decided && <span className="block text-sm text-green-700">✔ 확정: {t.decided.name}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Link href="/trips/new" className="inline-block rounded bg-blue-600 px-4 py-2 text-white">
        여행 만들기
      </Link>
      <p className="mt-8 text-xs text-gray-400" data-testid="user-id">
        내 사용자 ID: {state.userId}
      </p>
    </div>
  );
}
