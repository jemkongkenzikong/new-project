import Link from "next/link";
import { Suspense } from "react";
import TripView from "./trip-view";

// S2: 여행 화면 (주소 /trips/{tripId}). 이 슬라이스에서는 여행 정보만 보인다.
export default function TripPage() {
  return (
    <main className="mx-auto max-w-md p-4">
      <Link href="/" className="text-sm text-blue-600">
        ← 내 여행
      </Link>
      {/* useParams는 Cache Components에서 Suspense 안에 있어야 한다 */}
      <Suspense fallback={<p className="mt-4 text-gray-500">불러오는 중…</p>}>
        <TripView />
      </Suspense>
    </main>
  );
}
