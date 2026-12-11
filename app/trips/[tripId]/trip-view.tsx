"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ensureAnonymousUser, getSupabase } from "@/lib/supabase";
import { nights, travelModeLabel, type Trip } from "@/lib/trips";

type State =
  | { kind: "loading" }
  | { kind: "forbidden" }
  | { kind: "error"; message: string }
  | { kind: "ready"; trip: Trip };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function TripView() {
  const { tripId } = useParams<{ tripId: string }>();
  const validId = UUID.test(tripId);
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    if (!validId) return;
    (async () => {
      await ensureAnonymousUser();
      // 남의 여행이면 RLS가 행을 숨겨서 null이 온다.
      const { data, error } = await getSupabase()
        .from("trips")
        .select("*")
        .eq("id", tripId)
        .maybeSingle();
      if (error) throw error;
      setState(data ? { kind: "ready", trip: data as Trip } : { kind: "forbidden" });
    })().catch((e: unknown) =>
      setState({
        kind: "error",
        message: e instanceof Error ? e.message : String(e),
      }),
    );
  }, [tripId, validId]);

  if (!validId) {
    return <p className="mt-4 font-semibold">볼 수 없는 여행이에요.</p>;
  }
  if (state.kind === "loading") {
    return <p className="mt-4 text-gray-500">불러오는 중…</p>;
  }
  if (state.kind === "forbidden") {
    // 없는 여행과 남의 여행을 구분하지 않는다 (있는지조차 알려 주지 않음)
    return <p className="mt-4 font-semibold">볼 수 없는 여행이에요.</p>;
  }
  if (state.kind === "error") {
    return (
      <p className="mt-4 rounded bg-red-50 p-2 text-sm break-all text-red-700">
        불러오지 못했어요: {state.message}
      </p>
    );
  }

  const t = state.trip;
  return (
    <div className="mt-2">
      <h1 className="mb-4 text-xl font-bold">{t.name}</h1>
      <dl className="grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
        <dt className="text-gray-500">체크인</dt>
        <dd>{t.check_in}</dd>
        <dt className="text-gray-500">체크아웃</dt>
        <dd>
          {t.check_out} ({nights(t.check_in, t.check_out)}박)
        </dd>
        <dt className="text-gray-500">통화</dt>
        <dd>{t.currency}</dd>
        <dt className="text-gray-500">이동 수단</dt>
        <dd>{travelModeLabel(t.travel_mode)}</dd>
      </dl>
    </div>
  );
}
