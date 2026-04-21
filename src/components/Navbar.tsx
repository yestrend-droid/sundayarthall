'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const navLinks = [
    { href: '/gallery', label: '갤러리' },
    { href: '/settlement', label: '정산 현황' },
  ]

  return (
    <header className="sticky top-0 z-50 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E5E0D8]">
      <div className="max-w-6xl mx-auto px-6 flex items-center justify-between h-16">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <span className="text-[#C9A84C] text-2xl">◆</span>
          <span className="font-bold text-[#1C1C1E] text-lg tracking-tight group-hover:text-[#C9A84C] transition-colors">
            선데이아트홀
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-4 py-2 text-sm font-medium rounded-sm transition-colors ${
                pathname === link.href
                  ? 'text-[#C9A84C]'
                  : 'text-[#6B6B6B] hover:text-[#1C1C1E]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Auth */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link href="/dashboard" className="text-sm text-[#6B6B6B] hover:text-[#1C1C1E] transition-colors">
                마이페이지
              </Link>
              <button onClick={handleSignOut} className="btn-outline text-sm py-2 px-4">
                로그아웃
              </button>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="text-sm text-[#6B6B6B] hover:text-[#1C1C1E] transition-colors">
                로그인
              </Link>
              <Link href="/auth/register" className="btn-primary text-sm py-2 px-4">
                회원가입
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          className="md:hidden p-2 text-[#1C1C1E]"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="메뉴"
        >
          <div className="w-5 h-0.5 bg-current mb-1 transition-all" />
          <div className="w-5 h-0.5 bg-current mb-1 transition-all" />
          <div className="w-5 h-0.5 bg-current transition-all" />
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden bg-[#FAF7F2] border-t border-[#E5E0D8] px-6 py-4 space-y-3">
          {navLinks.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className="block text-sm font-medium text-[#1C1C1E] py-2"
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="border-t border-[#E5E0D8] pt-3 space-y-2">
            {user ? (
              <>
                <Link href="/dashboard" className="block text-sm py-2" onClick={() => setMenuOpen(false)}>
                  마이페이지
                </Link>
                <button onClick={handleSignOut} className="block text-sm text-red-500 py-2">
                  로그아웃
                </button>
              </>
            ) : (
              <>
                <Link href="/auth/login" className="block text-sm py-2" onClick={() => setMenuOpen(false)}>
                  로그인
                </Link>
                <Link href="/auth/register" className="block text-sm text-[#C9A84C] font-semibold py-2" onClick={() => setMenuOpen(false)}>
                  회원가입
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
