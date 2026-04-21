'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function RegisterPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('비밀번호가 일치하지 않습니다.')
      return
    }
    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 합니다.')
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${location.origin}/auth/callback`,
      },
    })

    if (error) {
      setError(
        error.message.includes('already registered')
          ? '이미 가입된 이메일입니다.'
          : '회원가입에 실패했습니다. 다시 시도해주세요.'
      )
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  if (success) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-6">
        <div className="w-full max-w-md text-center">
          <div className="text-5xl mb-4">✉️</div>
          <h2 className="text-2xl font-bold text-[#1C1C1E] mb-3">이메일을 확인하세요</h2>
          <p className="text-[#6B6B6B] leading-relaxed mb-6">
            <strong>{email}</strong>로 인증 링크를 보냈습니다.
            <br />이메일의 링크를 클릭하면 가입이 완료됩니다.
          </p>
          <Link href="/auth/login" className="btn-primary inline-block">
            로그인으로 이동
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <span className="text-[#C9A84C] text-2xl">◆</span>
            <span className="font-bold text-[#1C1C1E] text-lg">선데이아트홀</span>
          </Link>
          <h1 className="text-2xl font-bold text-[#1C1C1E]">회원가입</h1>
          <p className="text-[#9A9A9A] text-sm mt-2">계정을 만들고 경매에 참여하세요.</p>
        </div>

        <div className="card p-8">
          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label htmlFor="fullName" className="field-label">이름</label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="홍길동"
                className="input-field"
                required
                autoComplete="name"
              />
            </div>
            <div>
              <label htmlFor="email" className="field-label">이메일</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="input-field"
                required
                autoComplete="email"
              />
            </div>
            <div>
              <label htmlFor="password" className="field-label">비밀번호 (8자 이상)</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
                required
                autoComplete="new-password"
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="field-label">비밀번호 확인</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
                required
                autoComplete="new-password"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-sm p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <p className="text-xs text-[#9A9A9A]">
              가입하면 선데이아트홀의{' '}
              <span className="text-[#C9A84C]">이용약관</span> 및{' '}
              <span className="text-[#C9A84C]">개인정보처리방침</span>에 동의합니다.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-base"
            >
              {loading ? '처리 중...' : '회원가입'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-[#9A9A9A]">
            이미 계정이 있으신가요?{' '}
            <Link href="/auth/login" className="text-[#C9A84C] hover:underline font-medium">
              로그인
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
