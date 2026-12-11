import { Suspense } from "react";
import JoinView from "./join-view";

// S8: 동행이 공유 링크로 들어오는 화면 (주소 /s/{shareToken})
export default function SharePage() {
  return (
    <main className="mx-auto max-w-md p-4">
      <Suspense fallback={<p className="text-gray-500">링크 확인 중…</p>}>
        <JoinView />
      </Suspense>
    </main>
  );
}
