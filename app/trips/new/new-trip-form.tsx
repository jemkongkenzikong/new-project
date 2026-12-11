"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ensureAnonymousUser, getSupabase } from "@/lib/supabase";
import { CURRENCIES, TRAVEL_MODES, type TravelMode } from "@/lib/trips";

const field = "mt-1 block w-full rounded border px-3 py-2";

export default function NewTripForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [currency, setCurrency] = useState("KRW");
  const [travelMode, setTravelMode] = useState<TravelMode>("transit");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    // 입력 오류 (DB에서도 같은 규칙으로 한 번 더 막는다)
    if (!name.trim() || !checkIn || !checkOut) {
      setError("빈 칸을 모두 채워 주세요.");
      return;
    }
    if (checkOut <= checkIn) {
      setError("체크아웃은 체크인 다음 날 이후여야 해요.");
      return;
    }

    setSaving(true);
    try {
      await ensureAnonymousUser();
      // owner_id는 보내지 않는다: DB 기본값 auth.uid()가 채운다.
      const { data, error } = await getSupabase()
        .from("trips")
        .insert({
          name: name.trim(),
          check_in: checkIn,
          check_out: checkOut,
          currency,
          travel_mode: travelMode,
        })
        .select("id")
        .single();
      if (error) throw error;
      router.push(`/trips/${data.id}`);
    } catch (err: unknown) {
      setError(
        `저장하지 못했어요: ${err instanceof Error ? err.message : String(err)}`,
      );
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <label className="block">
        여행 이름
        <input
          className={field}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="예: 파리 여름휴가"
          maxLength={100}
        />
      </label>
      <div className="flex gap-2">
        <label className="block flex-1">
          체크인
          <input
            type="date"
            className={field}
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
          />
        </label>
        <label className="block flex-1">
          체크아웃
          <input
            type="date"
            className={field}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
          />
        </label>
      </div>
      <label className="block">
        통화 (모든 후보 가격에 같이 써요)
        <select
          className={field}
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
        >
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>이동 수단</legend>
        <div className="mt-1 flex gap-4">
          {TRAVEL_MODES.map((m) => (
            <label key={m.value} className="flex items-center gap-1">
              <input
                type="radio"
                name="travel_mode"
                value={m.value}
                checked={travelMode === m.value}
                onChange={() => setTravelMode(m.value)}
              />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p className="rounded bg-red-50 p-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
      >
        {saving ? "저장 중…" : "저장"}
      </button>
    </form>
  );
}
