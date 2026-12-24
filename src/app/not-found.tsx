import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-2xl font-bold">없는 화면입니다</h1>
      <p className="mt-2 leading-7 text-sub">주소가 틀렸거나, 답 한 곳에만 나와 따로 화면을 만들지 않은 브랜드일 수 있습니다.</p>
      <Link href="/#brand" className="tap mt-6 rounded-md bg-probe px-5 font-semibold text-ground">첫 화면에서 브랜드 찾기</Link>
    </div>
  );
}
