// S2: trips 표의 모양과 화면에 쓰는 이름표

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
};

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
