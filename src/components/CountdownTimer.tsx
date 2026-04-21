'use client'

import { useEffect, useState } from 'react'
import { getNextSundayMidnight } from '@/types'

interface TimeLeft {
  days: number
  hours: number
  minutes: number
  seconds: number
}

function calcTimeLeft(endTime: Date): TimeLeft {
  const diff = endTime.getTime() - Date.now()
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  }
}

export default function CountdownTimer({ endTime }: { endTime?: string }) {
  const target = endTime ? new Date(endTime) : getNextSundayMidnight()
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calcTimeLeft(target))

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calcTimeLeft(target))
    }, 1000)
    return () => clearInterval(timer)
  }, [endTime])

  const isUrgent = timeLeft.days === 0 && timeLeft.hours < 1

  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <div className={`flex items-center gap-2 ${isUrgent ? 'text-red-500' : 'text-[#C9A84C]'}`}>
      <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className="font-mono font-semibold text-sm">
        {timeLeft.days > 0 && `${timeLeft.days}일 `}
        {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
      </span>
    </div>
  )
}

export function CountdownBadge({ endTime }: { endTime?: string }) {
  const target = endTime ? new Date(endTime) : getNextSundayMidnight()
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calcTimeLeft(target))

  useEffect(() => {
    const timer = setInterval(() => setTimeLeft(calcTimeLeft(target)), 1000)
    return () => clearInterval(timer)
  }, [endTime])

  const isUrgent = timeLeft.days === 0 && timeLeft.hours < 3
  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold ${
      isUrgent
        ? 'bg-red-50 text-red-600 border border-red-200'
        : 'bg-[#FFF9EC] text-[#C9A84C] border border-[#E8D5A3]'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isUrgent ? 'bg-red-500' : 'bg-[#C9A84C]'}`} />
      {timeLeft.days > 0 && `${timeLeft.days}일 `}
      {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)} 남음
    </div>
  )
}
