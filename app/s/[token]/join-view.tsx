"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ensureAnonymousUser, getSupabase } from "@/lib/supabase";

type State =
  | { kind: "checking" }
  | { kind: "invalid" }
  | { kind: "error"; message: string }
  | { kind: "new"; tripId: string; tripName: string };

export default function JoinView() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "checking" });
  const [nickname, setNickname] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      await ensureAnonymousUser(); // 동행도 가입 없이 익명 계정 (S1과 같음, Q2)
      const { data, error } = await getSupabase().rpc("share_link_status", { p_token: token });
      if (error) throw error;
      const row = (data as { trip_id: string; trip_name: string; role: string }[])[0];
      if (!row) return setState({ kind: "invalid" });
      // 준비자 본인이거나 이미 참여했으면 바로 비교 화면으로
      if (row.role === "owner" || row.role === "member") {
        router.replace(`/trips/${row.trip_id}/compare`);
        return;
      }
      setState({ kind: "new", tripId: row.trip_id, tripName: row.trip_name });
    })().catch((e: unknown) => setState({ kind: "error", message: e instanceof Error ? e.message : String(e) }));
  }, [token, router]);

  async function onJoin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = nickname.trim();
    if (name.length < 1 || name.length > 20) {
      setFormError("닉네임은 1~20자로 적어 주세요.");
      return;
    }
    setSaving(true);
    setFormError(null);
    const { data, error } = await getSupabase().rpc("join_trip", { p_token: token, p_nickname: name });
    if (error) {
      setSaving(false);
      if (error.message.includes("invalid_link")) setState({ kind: "invalid" });
      else setFormError(`들어가지 못했어요: ${error.message}`);
      return;
    }
    router.replace(`/trips/${data as string}/compare`);
  }

  if (state.kind === "checking") return <p className="text-gray-500">링크 확인 중…</p>;
  if (state.kind === "invalid") return <p className="font-semibold">없는 링크예요.</p>;
  if (state.kind === "error") {
    return <p className="rounded bg-red-50 p-2 text-sm break-all text-red-700">열지 못했어요: {state.message}</p>;
  }

  return (
    <div>
      <h1 className="mb-1 text-xl font-bold">{state.tripName}</h1>
      <p className="mb-4 text-sm text-gray-600">숙소 비교에 초대받았어요. 동행에게 보일 닉네임을 넣어 주세요.</p>
      <form onSubmit={onJoin} className="space-y-3" noValidate>
        <label className="block">
          닉네임
          <input
            className="mt-1 block w-full rounded border px-3 py-2"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={20}
            placeholder="예: 민지"
          />
        </label>
        {formError && (
          <p className="text-sm text-red-700" role="alert">
            {formError}
          </p>
        )}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {saving ? "들어가는 중…" : "비교 보러 가기"}
        </button>
      </form>
    </div>
  );
}
