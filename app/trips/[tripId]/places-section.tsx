"use client";

import { useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase";
import { MAX_PER_TRIP, saveWithGeocode, type Place } from "@/lib/trips";
import type { TripData } from "@/lib/use-trip";

const input = "mt-1 block w-full rounded border px-3 py-2";

// S3: 일정 장소 넣기 / S13: 장소 고치기·지우기
export default function PlacesSection({
  d,
  reload,
  recompute,
}: {
  d: TripData;
  reload: () => void;
  recompute: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const full = d.places.length >= MAX_PER_TRIP;

  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">일정 장소 ({d.places.length}/{MAX_PER_TRIP})</h2>
      {d.places.length === 0 ? (
        <p className="mb-3 text-sm text-gray-500">아직 장소가 없어요. 여행에서 갈 곳을 넣어 주세요.</p>
      ) : (
        <ul className="mb-3 divide-y rounded border" data-testid="place-list">
          {d.places.map((p) =>
            editing === p.id ? (
              <li key={p.id} className="p-3">
                <PlaceForm
                  d={d}
                  place={p}
                  onDone={(changed) => {
                    setEditing(null);
                    if (changed) recompute();
                  }}
                />
              </li>
            ) : (
              <PlaceRow
                key={p.id}
                d={d}
                place={p}
                onEdit={() => setEditing(p.id)}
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
          editing === null && <PlaceForm d={d} onDone={(changed) => changed && recompute()} />
        ))}
    </section>
  );
}

function PlaceRow({
  d,
  place,
  onEdit,
  onDeleted,
}: {
  d: TripData;
  place: Place;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    if (!window.confirm(`'${place.name}'을(를) 지울까요? 이 장소까지의 이동 시간도 지워져요.`)) return;
    setBusy(true);
    const { error } = await getSupabase().from("places").delete().eq("id", place.id);
    setBusy(false);
    if (error) setError(`지우지 못했어요: ${error.message}`);
    else onDeleted();
  }

  return (
    <li className="p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">{place.name}</p>
          <p className="text-sm text-gray-500">{place.address}</p>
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
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </li>
  );
}

function PlaceForm({
  d,
  place,
  onDone,
}: {
  d: TripData;
  place?: Place;
  onDone: (changed: boolean) => void;
}) {
  const [name, setName] = useState(place?.name ?? "");
  const [address, setAddress] = useState(place?.address ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !address.trim()) {
      setError("이름과 주소를 모두 넣어 주세요.");
      return;
    }
    setSaving(true);
    try {
      await saveWithGeocode({
        action: place ? "update" : "create",
        kind: "place",
        tripId: d.trip.id,
        id: place?.id,
        name,
        address,
      });
      if (!place) {
        setName("");
        setAddress("");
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
      <p className="text-sm font-medium">{place ? "장소 고치기" : "장소 추가"}</p>
      <label className="block text-sm">
        이름
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 루브르 박물관" />
      </label>
      <label className="block text-sm">
        주소
        <input
          className={input}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="예: Rue de Rivoli, 75001 Paris"
        />
      </label>
      {error && (
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="rounded bg-gray-800 px-3 py-1.5 text-sm text-white disabled:opacity-50">
          {saving ? "주소 찾는 중…" : place ? "저장" : "추가"}
        </button>
        {place && (
          <button type="button" onClick={() => onDone(false)} className="px-3 py-1.5 text-sm">
            취소
          </button>
        )}
      </div>
    </form>
  );
}
