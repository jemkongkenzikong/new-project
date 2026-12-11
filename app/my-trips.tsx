"use client";

import { useEffect, useState } from "react";
import { ensureAnonymousUser } from "@/lib/supabase";

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "empty"; userId: string };
// '내 여행 있음(목록)' 상태는 S2에서 trips 테이블이 생기면 추가한다.

export default function MyTrips() {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    ensureAnonymousUser()
      .then((user) => setState({ kind: "empty", userId: user.id }))
      .catch((e: unknown) =>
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
      <p className="mb-3">아직 여행이 없어요</p>
      {/* 여행 만들기는 S2에서 연결한다. */}
      <button
        type="button"
        disabled
        className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
      >
        여행 만들기
      </button>
      <p className="mt-8 text-xs text-gray-400" data-testid="user-id">
        내 사용자 ID: {state.userId}
      </p>
    </div>
  );
}
