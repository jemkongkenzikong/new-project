// S5: 여행에서 이동 시간이 아직 없는 (후보, 장소) 쌍만 골라 Google Routes API로 편도 시간을 계산해 저장한다.
// - 요청한 사람이 그 여행의 준비자인지 확인한다.
// - 여행의 이동 수단(transit·walking·driving) 하나로 계산한다(Q9). 최대 5 × 5 = 25쌍(Q14).
// - 쓰기는 서버 비밀 키로만 한다(브라우저는 travel_times에 쓸 수 없음).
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

const MODE: Record<string, string> = { transit: "TRANSIT", walking: "WALK", driving: "DRIVE" };

type Pt = { id: string; lat: number; lng: number };

function waypoint(p: Pt) {
  return { waypoint: { location: { latLng: { latitude: p.lat, longitude: p.lng } } } };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData.user) return json({ error: "unauthorized" }, 401);

    const { tripId } = (await req.json()) as { tripId?: string };
    if (!tripId) return json({ error: "bad_request" }, 400);

    const { data: trip } = await admin
      .from("trips").select("id, travel_mode")
      .eq("id", tripId).eq("owner_id", userData.user.id).maybeSingle();
    if (!trip) return json({ error: "forbidden" }, 403);

    const [{ data: candidates }, { data: places }, { data: existing }] = await Promise.all([
      admin.from("candidates").select("id, lat, lng").eq("trip_id", tripId),
      admin.from("places").select("id, lat, lng").eq("trip_id", tripId),
      admin.from("travel_times").select("candidate_id, place_id").eq("trip_id", tripId),
    ]);
    const done = new Set((existing ?? []).map((t) => `${t.candidate_id}|${t.place_id}`));

    // 아직 계산하지 않은 쌍만
    const missing: { c: Pt; p: Pt }[] = [];
    for (const c of candidates ?? []) {
      for (const p of places ?? []) {
        if (!done.has(`${c.id}|${p.id}`)) missing.push({ c, p });
      }
    }
    if (missing.length === 0) return json({ computed: 0 });

    const key = Deno.env.get("GOOGLE_MAPS_API_KEY");
    if (!key) {
      // 값은 절대 내보내지 않고, 비슷한 이름의 비밀값이 있는지 이름만 알려 준다.
      const similar = Object.keys(Deno.env.toObject()).filter((n) => /goog|map/i.test(n));
      return json({ error: "server_error", message: "GOOGLE_MAPS_API_KEY가 Supabase 비밀값에 없습니다." + (similar.length ? ` (비슷한 이름: ${similar.join(", ")})` : "") }, 500);
    }

    const origins = [...new Map(missing.map((m) => [m.c.id, m.c])).values()];
    const destinations = [...new Map(missing.map((m) => [m.p.id, m.p])).values()];

    const res = await fetch("https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "originIndex,destinationIndex,duration,condition,status",
      },
      body: JSON.stringify({
        origins: origins.map(waypoint),
        destinations: destinations.map(waypoint),
        travelMode: MODE[trip.travel_mode] ?? "TRANSIT",
      }),
    });
    if (!res.ok) {
      return json({ error: "map_api_error", message: `${res.status} ${(await res.text()).slice(0, 300)}` }, 502);
    }
    const elements = (await res.json()) as {
      originIndex: number;
      destinationIndex: number;
      duration?: string;
      condition?: string;
    }[];

    const result = new Map<string, { minutes: number | null; status: "ok" | "failed" }>();
    for (const el of elements) {
      const c = origins[el.originIndex];
      const p = destinations[el.destinationIndex];
      if (!c || !p) continue;
      const sec = el.duration ? parseInt(el.duration, 10) : NaN;
      result.set(
        `${c.id}|${p.id}`,
        el.condition === "ROUTE_EXISTS" && Number.isFinite(sec)
          ? { minutes: Math.max(1, Math.round(sec / 60)), status: "ok" }
          : { minutes: null, status: "failed" },
      );
    }

    const rows = missing.map(({ c, p }) => {
      const r = result.get(`${c.id}|${p.id}`) ?? { minutes: null, status: "failed" as const };
      return {
        candidate_id: c.id,
        place_id: p.id,
        trip_id: tripId,
        minutes: r.minutes,
        status: r.status,
        computed_at: new Date().toISOString(),
      };
    });
    const { error } = await admin.from("travel_times").upsert(rows, { onConflict: "candidate_id,place_id" });
    if (error) return json({ error: "db_error", message: error.message }, 400);

    return json({ computed: rows.length });
  } catch (e) {
    return json({ error: "server_error", message: e instanceof Error ? e.message : String(e) }, 500);
  }
});
