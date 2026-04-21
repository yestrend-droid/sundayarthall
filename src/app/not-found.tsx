import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6">
      <div className="text-center">
        <p className="text-[#C9A84C] font-bold text-6xl mb-4">404</p>
        <h1 className="text-2xl font-bold text-[#1C1C1E] mb-3">페이지를 찾을 수 없습니다</h1>
        <p className="text-[#9A9A9A] mb-8">요청하신 페이지가 존재하지 않거나 이동되었습니다.</p>
        <Link href="/" className="btn-primary">홈으로 돌아가기</Link>
      </div>
    </div>
  )
}
