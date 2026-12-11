import Link from "next/link";
import NewTripForm from "./new-trip-form";

// S2: 여행 만들기 화면 (주소 /trips/new)
export default function NewTripPage() {
  return (
    <main className="mx-auto max-w-md p-4">
      <Link href="/" className="text-sm text-blue-600">
        ← 내 여행
      </Link>
      <h1 className="mt-2 mb-4 text-xl font-bold">여행 만들기</h1>
      <NewTripForm />
    </main>
  );
}
