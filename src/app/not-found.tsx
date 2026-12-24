import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-bold">없는 사건입니다</h1>
      <p className="mt-2 text-sub">주소가 틀렸거나 오래된 기록일 수 있습니다.</p>
      <Link href="/" className="tap mt-6 rounded-md bg-probe px-5 font-semibold text-ground">이번 주 사건 보기</Link>
    </div>
  );
}
