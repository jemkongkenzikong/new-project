import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

// 공개 키(publishable key)만 쓴다. 비밀 키는 절대 브라우저 코드에 넣지 않는다.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// 세션은 브라우저 localStorage에 저장된다 → 같은 브라우저에서는 같은 익명 계정 유지 (Q2).
// 환경 변수가 없어도 빌드는 깨지지 않게, 처음 쓸 때 만든다.
let client: SupabaseClient | null = null;
export function getSupabase(): SupabaseClient {
  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 가 .env.local(또는 Vercel 환경 변수)에 없습니다.",
    );
  }
  client ??= createClient(url, key);
  return client;
}

let pending: Promise<User> | null = null;

/**
 * S1: 이미 세션이 있으면 그 사용자를, 없으면 익명 계정을 새로 만든다.
 * 화면이 두 번 그려져도(개발 모드) 익명 계정이 두 개 생기지 않도록 한 번만 실행한다.
 */
export function ensureAnonymousUser(): Promise<User> {
  if (!pending) {
    pending = (async () => {
      const supabase = getSupabase();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (sessionData.session) return sessionData.session.user;

      const { data, error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      if (!data.user) throw new Error("익명 계정을 만들지 못했습니다.");
      return data.user;
    })();
    pending.catch(() => {
      pending = null; // 실패하면 다음에 다시 시도할 수 있게
    });
  }
  return pending;
}
