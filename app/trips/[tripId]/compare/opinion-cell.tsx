"use client";

import { useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase";
import { authorName, type TripData } from "@/lib/use-trip";

const MEMO_MAX = 100; // 한 줄, 최대 100자(가정)

// S9: 좋아요·메모 남기기 (동행) / S11: 준비자도 남기기 / S12: 자기 의견 고치기·지우기
export default function OpinionCell({
  d,
  candidateId,
  reload,
}: {
  d: TripData;
  candidateId: string;
  reload: () => void;
}) {
  const all = d.opinions.filter((o) => o.candidate_id === candidateId);
  const mine = all.find((o) => o.user_id === d.uid);
  const likes = all.filter((o) => o.liked).length;
  const memos = all.filter((o) => o.memo);

  const [liked, setLiked] = useState(mine?.liked ?? false);
  const [memo, setMemo] = useState(mine?.memo ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "deleting" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("saving");
    setError(null);
    // 같은 후보에 다시 저장하면 덮어쓴다. user_id는 DB 기본값 auth.uid().
    const { error } = await getSupabase()
      .from("opinions")
      .upsert(
        { trip_id: d.trip.id, candidate_id: candidateId, liked, memo: memo.trim() || null },
        { onConflict: "candidate_id,user_id" },
      );
    if (error) {
      setStatus("error");
      setError(`저장하지 못했어요: ${error.message}`);
      return;
    }
    setStatus("idle");
    reload();
  }

  async function onDelete() {
    if (!mine) return;
    setStatus("deleting");
    const { error } = await getSupabase().from("opinions").delete().eq("id", mine.id);
    if (error) {
      setStatus("error");
      setError(`지우지 못했어요: ${error.message}`);
      return;
    }
    setLiked(false);
    setMemo("");
    setStatus("idle");
    reload();
  }

  return (
    <div className="space-y-2" data-testid={`opinions-${candidateId}`}>
      <p className="text-sm">
        <span aria-hidden>👍</span> 좋아요 {likes}
      </p>
      {memos.length === 0 ? (
        <p className="text-xs text-gray-400">아직 메모가 없어요</p>
      ) : (
        <ul className="space-y-1 text-xs">
          {memos.map((o) => (
            <li key={o.id}>
              <span className="font-medium">{authorName(d, o.user_id)}</span>: {o.memo}
            </li>
          ))}
        </ul>
      )}

      {/* 준비자와 동행 모두 자기 의견을 남긴다(S9 + S11) */}
      <form onSubmit={onSave} className="space-y-1 border-t pt-2">
        <label className="flex items-center gap-1 text-xs">
          <input type="checkbox" checked={liked} onChange={(e) => setLiked(e.target.checked)} />
          좋아요
        </label>
        <input
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          maxLength={MEMO_MAX}
          placeholder="한 줄 메모"
          aria-label="한 줄 메모"
          className="block w-full rounded border px-2 py-1 text-xs"
        />
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={status === "saving" || status === "deleting"}
            className="rounded bg-gray-800 px-2 py-1 text-xs text-white disabled:opacity-50"
          >
            {status === "saving" ? "저장 중…" : "저장"}
          </button>
          {mine && (
            <button
              type="button"
              onClick={onDelete}
              disabled={status === "saving" || status === "deleting"}
              className="text-xs text-red-600 disabled:opacity-50"
            >
              {status === "deleting" ? "지우는 중…" : "내 의견 지우기"}
            </button>
          )}
        </div>
        {mine && status === "idle" && <p className="text-xs text-gray-400">내 의견이 저장돼 있어요</p>}
        {error && <p className="text-xs text-red-700">{error}</p>}
      </form>
    </div>
  );
}
