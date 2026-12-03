import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import type { SessionUser } from '@mostrua/contracts'
import { sessionKey, useAppConfig, useSession } from '@/features/admin/api'
import { api, errorMessage, fieldErrors } from '@/shared/api/client'
import { useTitle } from '@/shared/lib/utils'
import { Button, buttonClass } from '@/shared/ui/button'
import { Input, PasswordInput } from '@/shared/ui/form'
import { AuthLayout } from './auth-layout'

export const GoogleButton = () => {
  const { data } = useAppConfig()
  if (!data?.googleEnabled) return null
  return (
    <>
      <a href="/api/auth/google" className={buttonClass('secondary', 'w-full')}>Continuar com o Google</a>
      <p className="my-5 flex items-center gap-3 text-sm text-ink-3 before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">ou use seu e-mail</p>
    </>
  )
}

export const FormError = ({ error }: { error: unknown }) =>
  error && !Object.keys(fieldErrors(error)).length ? (
    <p role="alert" className="rounded-field bg-accent-soft px-4 py-3 text-sm font-medium text-accent-ink">{typeof error === 'string' ? error : errorMessage(error)}</p>
  ) : null

export const LoginPage = () => {
  useTitle('Entrar | Mostrua')
  const client = useQueryClient()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const session = useSession()
  const [form, setForm] = useState({ email: '', password: '' })
  const login = useMutation({
    mutationFn: () => api.post<SessionUser>('/auth/login', form),
    onSuccess: (user) => {
      client.setQueryData(sessionKey, user)
      navigate('/painel', { replace: true })
    },
  })
  const errors = fieldErrors(login.error)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    login.mutate()
  }
  if (session.data) return <Navigate to="/painel" replace />
  return (
    <AuthLayout>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">Entre na sua loja</h1>
      <GoogleButton />
      <form onSubmit={submit} className="grid gap-4">
        <FormError error={login.error ?? (params.get('erro') ? 'O Google não confirmou o acesso. Tente de novo ou use seu e-mail' : null)} />
        <Input label="E-mail" type="email" autoComplete="email" required value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <PasswordInput label="Senha" autoComplete="current-password" required value={form.password} error={errors.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <Link to="/recuperar-senha" className="-my-2 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Esqueci minha senha</Link>
        <Button type="submit" loading={login.isPending}>Entrar</Button>
      </form>
      <p className="mt-6 text-ink-2">Ainda não tem loja? <Link to="/cadastro" className="font-semibold text-ink underline underline-offset-4">Crie a sua</Link></p>
    </AuthLayout>
  )
}
