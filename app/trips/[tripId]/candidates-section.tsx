"use client";

import { useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase";
import {
  cancelLabel,
  formatPrice,
  MAX_PER_TRIP,
  saveWithGeocode,
  type Candidate,
} from "@/lib/trips";
import type { TripData } from "@/lib/use-trip";

const input = "mt-1 block w-full rounded border px-3 py-2";

// S4: 후보 숙소 넣기 / S5: 후보마다 이동 시간 / S14: 후보 고치기·지우기
export default function CandidatesSection({
  d,
  reload,
  recompute,
  computing,
}: {
  d: TripData;
  reload: () => void;
  recompute: () => void;
  computing: boolean;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const full = d.candidates.length >= MAX_PER_TRIP;

  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">후보 숙소 ({d.candidates.length}/{MAX_PER_TRIP})</h2>
      {d.candidates.length === 0 ? (
        <p className="mb-3 text-sm text-gray-500">아직 후보가 없어요. 예약 페이지를 보며 후보를 넣어 주세요.</p>
      ) : (
        <ul className="mb-3 divide-y rounded border" data-testid="candidate-list">
          {d.candidates.map((c) =>
            editing === c.id ? (
              <li key={c.id} className="p-3">
                <CandidateForm
                  d={d}
                  candidate={c}
                  onDone={(changed) => {
                    setEditing(null);
                    if (changed) recompute();
                  }}
                />
              </li>
            ) : (
              <CandidateRow
                key={c.id}
                d={d}
                c={c}
                computing={computing}
                onEdit={() => setEditing(c.id)}
                onDeleted={reload}
              />
            ),
          )}
        </ul>
      )}
      {d.isOwner &&
        (full ? (
          <p className="text-sm text-gray-500">최대 {MAX_PER_TRIP}곳까지 넣을 수 있어요.</p>
        ) : (
          editing === null && <CandidateForm d={d} onDone={(changed) => changed && recompute()} />
        ))}
    </section>
  );
}

function TravelLine({ d, c, computing }: { d: TripData; c: Candidate; computing: boolean }) {
  if (d.places.length === 0) {
    return <p className="mt-1 text-sm text-gray-500">일정 장소를 넣으면 이동 시간이 계산돼요.</p>;
  }
  return (
    <p className="mt-1 text-sm" data-testid="travel-line">
      {d.places.map((p, i) => {
        const tt = d.travelTimes.find((t) => t.candidate_id === c.id && t.place_id === p.id);
        const value = !tt ? (computing ? "계산 중" : "계산 전") : tt.status === "ok" ? `${tt.minutes}분` : "경로 없음";
        return (
          <span key={p.id}>
            {i > 0 && ", "}
            {p.name} {value}
          </span>
        );
      })}
    </p>
  );
}

function CandidateRow({
  d,
  c,
  computing,
  onEdit,
  onDeleted,
}: {
  d: TripData;
  c: Candidate;
  computing: boolean;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const decided = d.trip.decided_candidate_id === c.id;

  async function onDelete() {
    const msg = decided
      ? `'${c.name}'은(는) 확정된 숙소예요. 지우면 확정이 풀려요. 지울까요?`
      : `'${c.name}'을(를) 지울까요? 이 후보의 이동 시간과 의견도 지워져요.`;
    if (!window.confirm(msg)) return;
    setBusy(true);
    const { error } = await getSupabase().from("candidates").delete().eq("id", c.id);
    setBusy(false);
    if (error) setError(`지우지 못했어요: ${error.message}`);
    else onDeleted();
  }

  return (
    <li className="p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">
            {c.name} {decided && <span className="ml-1 rounded bg-green-600 px-1.5 text-xs text-white">확정</span>}
          </p>
          <p className="text-sm">
            {formatPrice(c.total_price, d.trip.currency)} · {cancelLabel(c)}
          </p>
          <p className="text-xs text-gray-500">{c.address}</p>
        </div>
        {d.isOwner && (
          <div className="flex shrink-0 gap-2 text-sm">
            <button type="button" onClick={onEdit} className="text-blue-600" disabled={busy}>
              수정
            </button>
            <button type="button" onClick={onDelete} className="text-red-600" disabled={busy}>
              {busy ? "지우는 중…" : "지우기"}
            </button>
          </div>
        )}
      </div>
      <TravelLine d={d} c={c} computing={computing} />
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </li>
  );
}

function CandidateForm({
  d,
  candidate,
  onDone,
}: {
  d: TripData;
  candidate?: Candidate;
  onDone: (changed: boolean) => void;
}) {
  const [name, setName] = useState(candidate?.name ?? "");
  const [address, setAddress] = useState(candidate?.address ?? "");
  const [bookingUrl, setBookingUrl] = useState(candidate?.booking_url ?? "");
  const [price, setPrice] = useState(candidate ? String(candidate.total_price) : "");
  const [deadline, setDeadline] = useState(candidate?.cancel_deadline ?? "");
  const [noFreeCancel, setNoFreeCancel] = useState(candidate?.no_free_cancel ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    // 입력 오류 (서버·DB도 같은 규칙으로 한 번 더 막는다)
    if (!name.trim() || !address.trim() || !bookingUrl.trim() || !price.trim()) {
      setError("빈 칸을 모두 채워 주세요.");
      return;
    }
    if (!/^https?:\/\/\S+$/i.test(bookingUrl.trim())) {
      setError("예약 페이지 링크는 http:// 또는 https://로 시작해야 해요.");
      return;
    }
    const n = Number(price.replace(/,/g, ""));
    if (!Number.isFinite(n) || n < 0) {
      setError("최종 가격은 0 이상의 숫자로 적어 주세요.");
      return;
    }
    if (!noFreeCancel && !deadline) {
      setError("무료 취소 마감일을 넣거나 '무료 취소 불가'를 골라 주세요.");
      return;
    }

    setSaving(true);
    try {
      await saveWithGeocode({
        action: candidate ? "update" : "create",
        kind: "candidate",
        tripId: d.trip.id,
        id: candidate?.id,
        name,
        address,
        booking_url: bookingUrl.trim(),
        total_price: String(n),
        cancel_deadline: noFreeCancel ? null : deadline,
        no_free_cancel: noFreeCancel,
      });
      if (!candidate) {
        setName("");
        setAddress("");
        setBookingUrl("");
        setPrice("");
        setDeadline("");
        setNoFreeCancel(false);
      }
      onDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-2 rounded border border-dashed p-3" noValidate>
      <p className="text-sm font-medium">{candidate ? "후보 고치기" : "후보 추가"}</p>
      <label className="block text-sm">
        숙소 이름
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 호텔 루브르" />
      </label>
      <label className="block text-sm">
        주소
        <input className={input} value={address} onChange={(e) => setAddress(e.target.value)} />
      </label>
      <label className="block text-sm">
        예약 페이지 링크
        <input
          className={input}
          value={bookingUrl}
          onChange={(e) => setBookingUrl(e.target.value)}
          placeholder="https://"
          inputMode="url"
        />
      </label>
      <label className="block text-sm">
        최종 가격 (전체 숙박 총액, 세금·수수료 포함, {d.trip.currency})
        <input className={input} value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" />
      </label>
      <div className="text-sm">
        <label className="block">
          무료 취소 마감일
          <input
            type="date"
            className={input}
            value={deadline}
            disabled={noFreeCancel}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </label>
        <label className="mt-1 flex items-center gap-1">
          <input
            type="checkbox"
            checked={noFreeCancel}
            onChange={(e) => {
              setNoFreeCancel(e.target.checked);
              if (e.target.checked) setDeadline("");
            }}
          />
          무료 취소 불가
        </label>
      </div>
      {error && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="rounded bg-gray-800 px-3 py-1.5 text-sm text-white disabled:opacity-50">
          {saving ? "저장 중…" : candidate ? "저장" : "추가"}
        </button>
        {candidate && (
          <button type="button" onClick={() => onDone(false)} className="px-3 py-1.5 text-sm">
            취소
          </button>
        )}
      </div>
    </form>
  );
}
