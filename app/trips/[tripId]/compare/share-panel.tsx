"use client";

import { useState } from "react";
import { getSupabase } from "@/lib/supabase";

type State =
  | { kind: "none" }
  | { kind: "creating" }
  | { kind: "ready"; url: string; copied: "no" | "yes" | "failed" }
  | { kind: "error"; message: string };

// S7: 공유 링크 만들기·복사 (준비자만)
export default function SharePanel({ tripId }: { tripId: string }) {
  const [state, setState] = useState<State>({ kind: "none" });

  async function create() {
    setState({ kind: "creating" });
    // 이미 링크가 있으면 같은 토큰이 돌아온다(만료 없음, Q4)
    const { data, error } = await getSupabase().rpc("create_share_link", { p_trip_id: tripId });
    if (error) {
      setState({ kind: "error", message: error.message });
      return;
    }
    setState({ kind: "ready", url: `${window.location.origin}/s/${data as string}`, copied: "no" });
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setState({ kind: "ready", url, copied: "yes" });
    } catch {
      setState({ kind: "ready", url, copied: "failed" });
    }
  }

  return (
    <section className="rounded border bg-gray-50 p-3" data-testid="share-panel">
      <h2 className="mb-2 font-semibold">동행에게 공유</h2>
      {(state.kind === "none" || state.kind === "creating" || state.kind === "error") && (
        <>
          <button
            type="button"
            onClick={create}
            disabled={state.kind === "creating"}
            className="rounded bg-gray-800 px-3 py-1.5 text-sm text-white disabled:opacity-50"
          >
            {state.kind === "creating" ? "만드는 중…" : "공유 링크 만들기"}
          </button>
          {state.kind === "error" && <p className="mt-1 text-sm text-red-700">만들지 못했어요: {state.message}</p>}
        </>
      )}
      {state.kind === "ready" && (
        <div className="space-y-2">
          <input
            readOnly
            value={state.url}
            onFocus={(e) => e.currentTarget.select()}
            className="block w-full rounded border bg-white px-2 py-1 text-xs"
            aria-label="공유 링크"
            data-testid="share-url"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copy(state.url)}
              className="rounded bg-gray-800 px-3 py-1.5 text-sm text-white"
            >
              복사
            </button>
            {state.copied === "yes" && <span className="text-sm text-green-700">복사됐어요</span>}
            {state.copied === "failed" && (
              <span className="text-sm text-red-700">복사하지 못했어요. 위 링크를 길게 눌러 직접 복사해 주세요.</span>
            )}
          </div>
          <p className="text-xs text-gray-500">링크를 아는 사람은 누구나 볼 수 있어요.</p>
        </div>
      )}
    </section>
  );
}
