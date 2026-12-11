"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { cancelLabel, formatPrice, travelModeLabel, type Candidate } from "@/lib/trips";
import { useTrip, type TripData } from "@/lib/use-trip";
import SharePanel from "./share-panel";
import OpinionCell from "./opinion-cell";

export default function CompareView() {
  const { tripId } = useParams<{ tripId: string }>();
  const { state, reload } = useTrip(tripId);

  if (state.kind === "loading") return <p className="text-gray-500">불러오는 중…</p>;
  if (state.kind === "forbidden") return <p className="font-semibold">볼 수 없는 여행이에요.</p>;
  if (state.kind === "error") {
    return <p className="rounded bg-red-50 p-2 text-sm break-all text-red-700">불러오지 못했어요: {state.message}</p>;
  }

  const d = state.data;
  return (
    <div className="space-y-6">
      <div>
        <Link href={d.isOwner ? `/trips/${tripId}` : "/"} className="text-sm text-blue-600">
          ← {d.isOwner ? "여행 화면" : "내 여행"}
        </Link>
        <h1 className="mt-2 text-xl font-bold">{d.trip.name} · 비교</h1>
        <p className="text-sm text-gray-500">
          {d.trip.check_in} ~ {d.trip.check_out} · {travelModeLabel(d.trip.travel_mode)} 편도 기준
          {!d.isOwner && " · 동행으로 보고 있어요"}
        </p>
      </div>

      {d.isOwner && <SharePanel tripId={tripId} />}

      {d.candidates.length === 0 ? (
        <p className="rounded border p-4 text-gray-600">
          후보를 넣어 주세요.
          {d.isOwner && (
            <Link href={`/trips/${tripId}`} className="ml-2 text-blue-600">
              후보 넣으러 가기
            </Link>
          )}
        </p>
      ) : (
        <CompareTable d={d} reload={reload} />
      )}

      {d.members.length > 0 && (
        <p className="text-xs text-gray-500">참여한 동행: {d.members.map((m) => m.nickname).join(", ")}</p>
      )}
    </div>
  );
}

function CompareTable({ d, reload }: { d: TripData; reload: () => void }) {
  const th = "sticky left-0 z-10 w-28 min-w-28 bg-gray-50 p-2 text-left align-top text-xs font-medium text-gray-600";
  const td = "min-w-40 border-l p-2 align-top";

  function minutesCell(c: Candidate, placeId: string) {
    const tt = d.travelTimes.find((t) => t.candidate_id === c.id && t.place_id === placeId);
    if (!tt) return <span className="text-gray-400">계산 중</span>;
    if (tt.status === "failed") return <span className="text-gray-400">경로 없음</span>;
    return `${tt.minutes}분`;
  }

  // 가장 낮은 값 강조 (가격·평균 이동 시간)
  const minPrice = Math.min(...d.candidates.map((c) => c.total_price));
  const avgs = d.comparison.map((x) => x.avg_minutes).filter((x): x is number => x != null);
  const minAvg = avgs.length ? Math.min(...avgs) : null;

  return (
    // 휴대폰에서는 가로로 밀어서 본다 (Q16)
    <div className="overflow-x-auto rounded border">
      <table className="w-max min-w-full border-collapse text-sm" data-testid="compare-table">
        <thead>
          <tr className="border-b bg-gray-50">
            <th className={th}>후보</th>
            {d.candidates.map((c) => (
              <th key={c.id} className={`${td} text-left font-semibold`}>
                {c.name}
                {d.trip.decided_candidate_id === c.id && (
                  <span className="ml-1 rounded bg-green-600 px-1.5 text-xs text-white">확정</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b">
            <th className={th}>최종 가격</th>
            {d.candidates.map((c) => (
              <td key={c.id} className={`${td} ${c.total_price === minPrice ? "font-semibold text-blue-700" : ""}`}>
                {formatPrice(c.total_price, d.trip.currency)}
              </td>
            ))}
          </tr>
          {d.places.length === 0 ? (
            <tr className="border-b">
              <th className={th}>이동 시간</th>
              <td className={td} colSpan={d.candidates.length}>
                <span className="text-gray-500">일정 장소를 넣으면 계산돼요</span>
              </td>
            </tr>
          ) : (
            d.places.map((p) => (
              <tr key={p.id} className="border-b">
                <th className={th}>→ {p.name}</th>
                {d.candidates.map((c) => (
                  <td key={c.id} className={td}>
                    {minutesCell(c, p.id)}
                  </td>
                ))}
              </tr>
            ))
          )}
          <tr className="border-b">
            <th className={th}>평균 이동 시간</th>
            {d.candidates.map((c) => {
              const cmp = d.comparison.find((x) => x.candidate_id === c.id);
              const avg = cmp?.avg_minutes ?? null;
              return (
                <td key={c.id} className={`${td} ${avg != null && avg === minAvg ? "font-semibold text-blue-700" : ""}`}>
                  {avg == null ? <span className="text-gray-400">-</span> : `${avg}분`}
                  {avg != null && cmp && cmp.ok_count < d.places.length && (
                    <span className="block text-xs text-gray-400">계산된 {cmp.ok_count}곳 기준</span>
                  )}
                </td>
              );
            })}
          </tr>
          <tr className="border-b">
            <th className={th}>무료 취소</th>
            {d.candidates.map((c) => (
              <td key={c.id} className={`${td} ${c.no_free_cancel ? "text-red-700" : ""}`}>
                {cancelLabel(c)}
              </td>
            ))}
          </tr>
          <tr className="border-b">
            <th className={th}>의견</th>
            {d.candidates.map((c) => (
              <td key={c.id} className={td}>
                <OpinionCell d={d} candidateId={c.id} reload={reload} />
              </td>
            ))}
          </tr>
          <tr>
            <th className={th}>확정</th>
            {d.candidates.map((c) => (
              <td key={c.id} className={td}>
                <DecideCell d={d} c={c} reload={reload} />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// S10: 준비자만 확정하고 바꾼다. 확정 후 버튼은 예약 페이지를 새 탭으로 열기만 한다(지킬 것 3).
function DecideCell({ d, c, reload }: { d: TripData; c: Candidate; reload: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const decided = d.trip.decided_candidate_id === c.id;

  async function decide() {
    setSaving(true);
    setError(null);
    const { error } = await getSupabase().rpc("decide_candidate", { p_trip_id: d.trip.id, p_candidate_id: c.id });
    setSaving(false);
    if (error) setError(`저장하지 못했어요: ${error.message}`);
    else reload();
  }

  if (decided) {
    return (
      <div className="space-y-2">
        <p className="font-semibold text-green-700">✔ 확정</p>
        {d.isOwner && (
          <a
            href={c.booking_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded bg-green-600 px-3 py-1.5 text-white"
          >
            예약 페이지 열기 ↗
          </a>
        )}
      </div>
    );
  }
  if (!d.isOwner) return <span className="text-gray-400">-</span>;
  return (
    <div>
      <button
        type="button"
        onClick={decide}
        disabled={saving}
        className="rounded border border-green-600 px-3 py-1.5 text-green-700 disabled:opacity-50"
      >
        {saving ? "저장 중…" : "이 숙소로 정하기"}
      </button>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
