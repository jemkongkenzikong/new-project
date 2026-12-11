// 표의 모양, 화면에 쓰는 이름표, 서버 함수 호출

import { getSupabase } from "@/lib/supabase";

export type TravelMode = "transit" | "walking" | "driving";

export type Trip = {
  id: string;
  owner_id: string;
  name: string;
  check_in: string; // YYYY-MM-DD
  check_out: string;
  currency: string;
  travel_mode: TravelMode;
  created_at: string;
  decided_candidate_id: string | null;
  decided_at: string | null;
};

// share_token·지표 칼럼은 브라우저에서 읽을 수 없다(칼럼 권한). 읽을 수 있는 칼럼만 고른다.
export const TRIP_COLUMNS =
  "id, owner_id, name, check_in, check_out, currency, travel_mode, created_at, decided_candidate_id, decided_at";

export type Place = {
  id: string;
  trip_id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  created_at: string;
};

export type Candidate = Place & {
  booking_url: string;
  total_price: number;
  cancel_deadline: string | null;
  no_free_cancel: boolean;
};

export type TravelTime = {
  candidate_id: string;
  place_id: string;
  minutes: number | null;
  status: "ok" | "failed";
  computed_at: string;
};

export type Comparison = {
  candidate_id: string;
  avg_minutes: number | null;
  ok_count: number;
};

export type Member = { user_id: string; nickname: string; joined_at: string };

export type Opinion = {
  id: string;
  candidate_id: string;
  user_id: string;
  liked: boolean;
  memo: string | null;
  updated_at: string;
};

export const MAX_PER_TRIP = 5; // Q14

export const TRAVEL_MODES: { value: TravelMode; label: string }[] = [
  { value: "transit", label: "대중교통" },
  { value: "walking", label: "도보" },
  { value: "driving", label: "자동차" },
];

// 여행마다 통화 하나 (Q7). 자주 쓰는 것만 목록으로.
export const CURRENCIES = ["KRW", "JPY", "USD", "EUR", "GBP", "TWD", "THB", "VND", "SGD", "HKD", "AUD", "CNY"];

export function travelModeLabel(mode: TravelMode): string {
  return TRAVEL_MODES.find((m) => m.value === mode)?.label ?? mode;
}

export function nights(checkIn: string, checkOut: string): number {
  const ms = Date.parse(checkOut) - Date.parse(checkIn);
  return Math.round(ms / 86_400_000);
}

export function formatPrice(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("ko-KR", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${value.toLocaleString("ko-KR")} ${currency}`;
  }
}

export function cancelLabel(c: Pick<Candidate, "cancel_deadline" | "no_free_cancel">): string {
  return c.no_free_cancel ? "무료 취소 불가" : `${c.cancel_deadline}까지 무료 취소`;
}

// ---- 서버 함수(Edge Function) 호출 ----

const ERROR_TEXT: Record<string, string> = {
  address_not_found: "주소를 찾지 못했어요.",
  max_5: `최대 ${MAX_PER_TRIP}곳까지 넣을 수 있어요.`,
  empty_fields: "빈 칸을 모두 채워 주세요.",
  invalid_booking_url: "예약 페이지 링크는 http:// 또는 https://로 시작해야 해요.",
  invalid_price: "최종 가격은 0 이상의 숫자로 적어 주세요.",
  cancel_exactly_one: "무료 취소 마감일을 넣거나 '무료 취소 불가'를 골라 주세요.",
  forbidden: "준비자만 할 수 있어요.",
  unauthorized: "로그인이 풀렸어요. 새로고침해 주세요.",
};

export class FunctionError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabase().functions.invoke(name, { body });
  if (error) {
    let code = "server_error";
    let detail = error.message;
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === "function") {
      try {
        const j = await ctx.json();
        code = j.error ?? code;
        detail = j.message ?? detail;
      } catch {
        /* 본문 없음 */
      }
    }
    throw new FunctionError(code, ERROR_TEXT[code] ?? `서버 오류: ${detail}`);
  }
  return data as T;
}

export type GeocodeInput = {
  action?: "create" | "update";
  kind: "place" | "candidate";
  tripId: string;
  id?: string;
  name: string;
  address: string;
  booking_url?: string;
  total_price?: string;
  cancel_deadline?: string | null;
  no_free_cancel?: boolean;
};

export function saveWithGeocode(input: GeocodeInput) {
  return callFunction<{ row: Place | Candidate; addressChanged?: boolean }>("geocode", { ...input });
}

export function computeTravelTimes(tripId: string) {
  return callFunction<{ computed: number }>("compute_travel_times", { tripId });
}
