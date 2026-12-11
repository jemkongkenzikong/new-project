// S3·S4 (+ S13·S14 수정): 주소 → 좌표를 찾아 장소(places) 또는 후보 숙소(candidates)를 저장한다.
// - 요청한 사람이 그 여행의 준비자인지 확인한다.
// - Google Geocoding API 키는 Supabase 비밀값 GOOGLE_MAPS_API_KEY에서만 읽는다(브라우저로 가지 않음).
// - 쓰기는 서버 비밀 키로 한다. 브라우저는 이 표들에 직접 쓸 수 없다(RLS·권한).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

const secretKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}")["default"] ??
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const admin = createClient(Deno.env.get("SUPABASE_URL")!, secretKey!, {
  auth: { persistSession: false },
});

type Body = {
  action?: "create" | "update";
  kind?: "place" | "candidate";
  tripId?: string;
  id?: string; // update일 때
  name?: string;
  address?: string;
  booking_url?: string;
  total_price?: number | string;
  cancel_deadline?: string | null;
  no_free_cancel?: boolean;
};

async function geocode(address: string): Promise<{ lat: number; lng: number } | null> {
  const key = Deno.env.get("GOOGLE_MAPS_API_KEY");
  if (!key) throw new Error("GOOGLE_MAPS_API_KEY가 Supabase 비밀값에 없습니다.");
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", address);
  url.searchParams.set("language", "ko");
  url.searchParams.set("key", key);
  const res = await fetch(url);
  const data = await res.json();
  if (data.status === "ZERO_RESULTS") return null;
  if (data.status !== "OK") {
    throw new Error(`지도 API 오류: ${data.status} ${data.error_message ?? ""}`.trim());
  }
  const loc = data.results[0].geometry.location;
  return { lat: loc.lat, lng: loc.lng };
}

function validateCandidate(b: Body): string | null {
  if (!b.booking_url || !/^https?:\/\/\S+$/i.test(b.booking_url)) return "invalid_booking_url";
  const price = Number(b.total_price);
  if (b.total_price === "" || b.total_price == null || !Number.isFinite(price) || price < 0) {
    return "invalid_price";
  }
  const hasDeadline = !!b.cancel_deadline;
  if (hasDeadline === !!b.no_free_cancel) return "cancel_exactly_one";
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    // 1) 로그인한 사용자 확인
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData.user) return json({ error: "unauthorized" }, 401);
    const uid = userData.user.id;

    const b = (await req.json()) as Body;
    const action = b.action ?? "create";
    const table = b.kind === "place" ? "places" : b.kind === "candidate" ? "candidates" : null;
    if (!table || !b.tripId) return json({ error: "bad_request" }, 400);

    // 2) 준비자인지 확인
    const { data: trip } = await admin
      .from("trips").select("id").eq("id", b.tripId).eq("owner_id", uid).maybeSingle();
    if (!trip) return json({ error: "forbidden" }, 403);

    const name = (b.name ?? "").trim();
    const address = (b.address ?? "").trim();
    if (!name || !address) return json({ error: "empty_fields" }, 400);
    if (table === "candidates") {
      const v = validateCandidate(b);
      if (v) return json({ error: v }, 400);
    }

    // 3) update면 기존 행을 읽어 주소가 바뀌었는지 본다
    let existing: { address: string; lat: number; lng: number } | null = null;
    if (action === "update") {
      if (!b.id) return json({ error: "bad_request" }, 400);
      const { data } = await admin
        .from(table).select("address, lat, lng").eq("id", b.id).eq("trip_id", b.tripId).maybeSingle();
      if (!data) return json({ error: "not_found" }, 404);
      existing = data;
    }

    // 4) 주소 → 좌표 (주소가 그대로면 다시 찾지 않음)
    let coords = existing && existing.address === address ? { lat: existing.lat, lng: existing.lng } : null;
    const addressChanged = !coords;
    if (!coords) {
      coords = await geocode(address);
      if (!coords) return json({ error: "address_not_found" }, 422);
    }

    const row: Record<string, unknown> = { name, address, lat: coords.lat, lng: coords.lng };
    if (table === "candidates") {
      row.booking_url = b.booking_url!.trim();
      row.total_price = Number(b.total_price);
      row.cancel_deadline = b.no_free_cancel ? null : b.cancel_deadline;
      row.no_free_cancel = !!b.no_free_cancel;
    }

    // 5) 저장
    if (action === "create") {
      const { data, error } = await admin
        .from(table).insert({ ...row, trip_id: b.tripId }).select().single();
      if (error) {
        if (error.message.includes("max_5_per_trip")) return json({ error: "max_5" }, 409);
        return json({ error: "db_error", message: error.message }, 400);
      }
      return json({ row: data });
    }

    const { data, error } = await admin
      .from(table).update(row).eq("id", b.id!).eq("trip_id", b.tripId).select().single();
    if (error) return json({ error: "db_error", message: error.message }, 400);
    // 주소가 바뀌었으면 그 행의 이동 시간을 지운다(화면이 compute_travel_times를 다시 부름, S13·S14)
    if (addressChanged) {
      const col = table === "places" ? "place_id" : "candidate_id";
      await admin.from("travel_times").delete().eq(col, b.id!);
    }
    return json({ row: data, addressChanged });
  } catch (e) {
    return json({ error: "server_error", message: e instanceof Error ? e.message : String(e) }, 500);
  }
});
