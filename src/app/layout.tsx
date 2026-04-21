import type { Metadata } from 'next'
import './globals.css'
import Navbar from '@/components/Navbar'

export const metadata: Metadata = {
  title: '선데이아트홀 | Sunday Art Hall',
  description: '매주 일요일 자정, 새로운 작품과의 만남. 온라인 미술 경매 플랫폼.',
  keywords: '미술경매, 온라인갤러리, 현대미술, 아트홀',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[#E5E0D8] bg-[#1C1C1E] text-[#9A9A9A] py-10 mt-20">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-white font-bold text-lg mb-3">선데이아트홀</h3>
              <p className="text-sm leading-relaxed">
                매주 일요일 자정 마감되는<br />
                온라인 미술 경매 플랫폼입니다.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-3">수익 분배 구조</h4>
              <ul className="text-sm space-y-1">
                <li>작가 <span className="text-[#C9A84C]">75%</span></li>
                <li>플랫폼 <span className="text-[#C9A84C]">15%</span></li>
                <li>큐레이터 <span className="text-[#C9A84C]">10%</span></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-3">안내</h4>
              <ul className="text-sm space-y-1">
                <li>경매는 매주 일요일 23:59 마감</li>
                <li>결제: Toss Payments</li>
                <li>문의: hello@sundayarthall.kr</li>
              </ul>
            </div>
          </div>
          <div className="max-w-6xl mx-auto px-6 mt-8 pt-6 border-t border-[#333] text-sm text-center">
            © 2025 선데이아트홀. All rights reserved.
          </div>
        </footer>
      </body>
    </html>
  )
}
