"use client";

import { useCallback, useEffect, useState } from "react";
import { ensureAnonymousUser, getSupabase } from "@/lib/supabase";
import {
  TRIP_COLUMNS,
  type Candidate,
  type Comparison,
  type Member,
  type Opinion,
  type Place,
  type TravelTime,
  type Trip,
} from "@/lib/trips";

export type TripData = {
  uid: string;
  isOwner: boolean;
  trip: Trip;
  places: Place[];
  candidates: Candidate[];
  travelTimes: TravelTime[];
  comparison: Comparison[];
  members: Member[];
  opinions: Opinion[];
};

export type TripState =
  | { kind: "loading" }
  | { kind: "forbidden" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: TripData };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function load(tripId: string): Promise<TripState> {
  const user = await ensureAnonymousUser();
  const sb = getSupabase();
  // 남의 여행이면 RLS가 행을 숨겨서 null이 온다(준비자 또는 동행만 읽음).
  const { data: trip, error } = await sb.from("trips").select(TRIP_COLUMNS).eq("id", tripId).maybeSingle();
  if (error) throw error;
  if (!trip) return { kind: "forbidden" };

  const [places, candidates, travelTimes, comparison, members, opinions] = await Promise.all([
    sb.from("places").select("*").eq("trip_id", tripId).order("created_at"),
    sb.from("candidates").select("*").eq("trip_id", tripId).order("created_at"),
    sb.from("travel_times").select("candidate_id, place_id, minutes, status, computed_at").eq("trip_id", tripId),
    sb.from("trip_comparison").select("candidate_id, avg_minutes, ok_count").eq("trip_id", tripId),
    sb.from("trip_members").select("user_id, nickname, joined_at").eq("trip_id", tripId).order("joined_at"),
    sb.from("opinions").select("id, candidate_id, user_id, liked, memo, updated_at").eq("trip_id", tripId),
  ]);
  for (const r of [places, candidates, travelTimes, comparison, members, opinions]) {
    if (r.error) throw r.error;
  }
  const t = trip as unknown as Trip;
  return {
    kind: "ready",
    data: {
      uid: user.id,
      isOwner: t.owner_id === user.id,
      trip: t,
      places: places.data as Place[],
      candidates: (candidates.data as Candidate[]).map((c) => ({ ...c, total_price: Number(c.total_price) })),
      travelTimes: travelTimes.data as TravelTime[],
      comparison: comparison.data as Comparison[],
      members: members.data as Member[],
      opinions: opinions.data as Opinion[],
    },
  };
}

/** 여행 하나에 딸린 모든 데이터를 읽는다. reload()로 다시 읽는다. */
export function useTrip(tripId: string) {
  const validId = UUID.test(tripId);
  const [state, setState] = useState<TripState>({ kind: "loading" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!validId) return;
    let alive = true;
    load(tripId)
      .then((s) => alive && setState(s))
      .catch((e: unknown) =>
        alive && setState({ kind: "error", message: e instanceof Error ? e.message : String(e) }),
      );
    return () => {
      alive = false;
    };
  }, [tripId, validId, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { state: validId ? state : ({ kind: "forbidden" } as TripState), reload };
}

/** 아직 이동 시간이 없는 (후보, 장소) 쌍이 있는가 */
export function hasMissingPairs(d: TripData): boolean {
  const done = new Set(d.travelTimes.map((t) => `${t.candidate_id}|${t.place_id}`));
  return d.candidates.some((c) => d.places.some((p) => !done.has(`${c.id}|${p.id}`)));
}

/** 의견 작성자 이름: 동행 닉네임, 준비자는 "준비자"(S11 가정) */
export function authorName(d: TripData, userId: string): string {
  if (userId === d.trip.owner_id) return "준비자";
  return d.members.find((m) => m.user_id === userId)?.nickname ?? "동행";
}
