import { Suspense } from "react";
import CompareView from "./compare-view";

// S6·S7·S9·S10·S11·S12: 비교 화면 (주소 /trips/{tripId}/compare)
export default function ComparePage() {
  return (
    <main className="mx-auto max-w-3xl p-4">
      {/* useParams는 Cache Components에서 Suspense 안에 있어야 한다 */}
      <Suspense fallback={<p className="text-gray-500">불러오는 중…</p>}>
        <CompareView />
      </Suspense>
    </main>
  );
}
