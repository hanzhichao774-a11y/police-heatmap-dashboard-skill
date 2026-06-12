export function formatNumber(value: number): string {
  return new Intl.NumberFormat('zh-CN').format(Math.round(value))
}

export function signedClass(value: string): 'positive' | 'negative' | 'neutral' {
  if (value.trim().startsWith('+')) return 'positive'
  if (value.trim().startsWith('-')) return 'negative'
  return 'neutral'
}

export function dayLabel(day: number): string {
  return `${day}日`
}
