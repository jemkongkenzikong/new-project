"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import {
  computeTravelTimes,
  nights,
  travelModeLabel,
  TRAVEL_MODES,
  type TravelMode,
} from "@/lib/trips";
import { hasMissingPairs, useTrip, type TripData } from "@/lib/use-trip";
import PlacesSection from "./places-section";
import CandidatesSection from "./candidates-section";

// S2·S3·S4·S5·S13·S14·S15: 여행 화면 (/trips/{tripId})
export default function TripView() {
  const { tripId } = useParams<{ tripId: string }>();
  const { state, reload } = useTrip(tripId);
  const [computing, setComputing] = useState(false);
  const [computeError, setComputeError] = useState<string | null>(null);
  const autoTried = useRef<string | null>(null);

  // S5: 장소·후보를 저장한 뒤 화면이 서버에 이동 시간 계산을 요청한다.
  async function recompute() {
    setComputing(true);
    setComputeError(null);
    try {
      await computeTravelTimes(tripId);
    } catch (e) {
      setComputeError(e instanceof Error ? e.message : String(e));
    } finally {
      setComputing(false);
      reload();
    }
  }

  // 준비자가 열었을 때 아직 계산 안 된 쌍이 있으면 한 번 자동으로 계산한다(이전 계산이 중간에 끊긴 경우 등).
  const data = state.kind === "ready" ? state.data : null;
  const needsCompute = !!data && data.isOwner && hasMissingPairs(data);
  useEffect(() => {
    if (needsCompute && autoTried.current !== tripId) {
      autoTried.current = tripId;
      void (async () => {
        setComputing(true);
        try {
          await computeTravelTimes(tripId);
        } catch (e) {
          setComputeError(e instanceof Error ? e.message : String(e));
        } finally {
          setComputing(false);
          reload();
        }
      })();
    }
  }, [needsCompute, tripId, reload]);

  if (state.kind === "loading") return <p className="mt-4 text-gray-500">불러오는 중…</p>;
  if (state.kind === "forbidden") return <p className="mt-4 font-semibold">볼 수 없는 여행이에요.</p>;
  if (state.kind === "error") {
    return (
      <p className="mt-4 rounded bg-red-50 p-2 text-sm break-all text-red-700">
        불러오지 못했어요: {state.message}
      </p>
    );
  }

  const d = state.data;
  return (
    <div className="mt-2 space-y-8">
      <TripInfo d={d} onChanged={recompute} />

      <Link
        href={`/trips/${tripId}/compare`}
        className="block rounded bg-blue-600 px-4 py-3 text-center font-semibold text-white"
      >
        나란히 비교하기 →
      </Link>

      {computeError && (
        <p className="rounded bg-red-50 p-2 text-sm break-all text-red-700" role="alert">
          이동 시간을 계산하지 못했어요: {computeError}
        </p>
      )}

      <PlacesSection d={d} reload={reload} recompute={recompute} />
      <CandidatesSection d={d} reload={reload} recompute={recompute} computing={computing} />

      {d.isOwner && <DeleteTrip tripId={tripId} />}
    </div>
  );
}

function TripInfo({ d, onChanged }: { d: TripData; onChanged: () => void }) {
  const t = d.trip;
  const [mode, setMode] = useState<TravelMode>(t.travel_mode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // S13: 이동 수단을 바꾸면 DB 트리거가 그 여행의 이동 시간을 지우고, 화면이 다시 계산을 요청한다.
  async function changeMode(next: TravelMode) {
    setMode(next);
    setSaving(true);
    setError(null);
    const { error } = await getSupabase().from("trips").update({ travel_mode: next }).eq("id", t.id);
    setSaving(false);
    if (error) {
      setError(`바꾸지 못했어요: ${error.message}`);
      setMode(t.travel_mode);
      return;
    }
    onChanged();
  }

  return (
    <section>
      <h1 className="mb-1 text-xl font-bold">{t.name}</h1>
      {!d.isOwner && <p className="mb-2 text-xs text-gray-500">동행으로 보고 있어요</p>}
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
        <dd>
          {d.isOwner ? (
            <select
              aria-label="이동 수단"
              className="rounded border px-2 py-1"
              value={mode}
              disabled={saving}
              onChange={(e) => changeMode(e.target.value as TravelMode)}
            >
              {TRAVEL_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          ) : (
            travelModeLabel(t.travel_mode)
          )}
          {saving && <span className="ml-2 text-gray-500">바꾸는 중…</span>}
        </dd>
      </dl>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </section>
  );
}

// S15: 여행 지우기
function DeleteTrip({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    if (!window.confirm("이 여행을 지울까요? 장소·후보·의견이 모두 지워지고 공유 링크도 열리지 않아요.")) return;
    setDeleting(true);
    const { error } = await getSupabase().from("trips").delete().eq("id", tripId);
    if (error) {
      setError(`지우지 못했어요: ${error.message}`);
      setDeleting(false);
      return;
    }
    router.push("/");
  }

  return (
    <section className="border-t pt-4">
      <button
        type="button"
        onClick={onDelete}
        disabled={deleting}
        className="text-sm text-red-600 underline disabled:opacity-50"
      >
        {deleting ? "지우는 중…" : "여행 지우기"}
      </button>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </section>
  );
}
