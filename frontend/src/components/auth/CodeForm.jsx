import { useEffect, useState } from 'react'
import { MailCheck, RotateCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { Button, Input } from '../ui'
import { parseApiError } from '../../utils/errors'
import { tx } from '../../i18n'

export const RESEND_SECONDS = 60
const CODE_STYLE = { textAlign: 'center', fontSize: '1.5rem', fontWeight: 600, letterSpacing: '0.5em' }
const RESET_CODES = new Set(['too_many_attempts', 'code_expired'])

export default function CodeForm({ notice, onVerify, onResend, onError, initialCooldown = 0, beforeCode, afterCode, validate, submitLabel = tx('Doğrula ve Devam Et') }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [cooldown, setCooldown] = useState(initialCooldown)

  useEffect(() => {
    if (cooldown <= 0) return undefined
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const invalid = validate?.('submit')
    if (invalid) return setError(invalid)
    if (!/^\d{6}$/.test(code)) return setError(tx('Kod 6 haneli olmalıdır.'))
    setSubmitting(true)
    try {
      await onVerify(code)
    } catch (err) {
      const parsed = parseApiError(err)
      if (onError?.(parsed)) return
      setError(parsed.fieldErrors.code?.[0] ?? parsed.message)
      if (RESET_CODES.has(parsed.code)) setCode('')
    } finally {
      setSubmitting(false)
    }
  }

  const resend = async () => {
    setError('')
    const invalid = validate?.('resend')
    if (invalid) return setError(invalid)
    setResending(true)
    try {
      await onResend()
      toast.success(tx('Yeni kod e-postanıza gönderildi.'))
      setCode('')
      setCooldown(RESEND_SECONDS)
    } catch (err) {
      const parsed = parseApiError(err)
      if (onError?.(parsed)) return
      setError(parsed.message)
      const wait = Number(parsed.message.match(/(\d+) saniye/)?.[1])
      if (parsed.code === 'resend_too_soon' && wait) setCooldown(wait)
    } finally {
      setResending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="flex items-start gap-3 rounded-sm border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-text">
        <MailCheck size={20} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <p>{notice}</p>
      </div>

      {error && (
        <div role="alert" className="rounded-sm border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {error}
        </div>
      )}

      {beforeCode}
      <Input
        label={tx('Doğrulama kodu')}
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="••••••"
        maxLength={6}
        required
        autoFocus
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        style={CODE_STYLE}
      />
      {afterCode}
      <Button type="submit" size="lg" fullWidth loading={submitting} disabled={code.length !== 6}>{submitLabel}</Button>
      <Button type="button" variant="ghost" fullWidth onClick={resend} loading={resending} disabled={cooldown > 0}
        leftIcon={<RotateCw size={16} />}>
        {cooldown > 0 ? tx('Kodu yeniden gönder ({cooldown} sn)', { cooldown }) : tx('Kodu yeniden gönder')}
      </Button>
    </form>
  )
}
