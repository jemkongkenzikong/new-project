import MyTrips from "./my-trips";

// S1: 내 여행 목록 화면 (주소 /)
export default function Home() {
  return (
    <main className="mx-auto max-w-md p-4">
      <h1 className="mb-4 text-xl font-bold">내 여행</h1>
      <MyTrips />
    </main>
  );
}
