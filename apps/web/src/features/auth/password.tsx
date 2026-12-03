import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, fieldErrors } from '@/shared/api/client'
import { useTitle } from '@/shared/lib/utils'
import { Button, ButtonLink } from '@/shared/ui/button'
import { Input, PasswordInput } from '@/shared/ui/form'
import { AuthLayout } from './auth-layout'
import { FormError } from './login'

export const ForgotPasswordPage = () => {
  useTitle('Recuperar senha | Mostrua')
  const [email, setEmail] = useState('')
  const send = useMutation({ mutationFn: () => api.post('/auth/forgot-password', { email }) })
  return (
    <AuthLayout>
      {send.isSuccess ? (
        <>
          <h1 className="text-3xl font-semibold tracking-tight">Confira seu e-mail</h1>
          <p className="mt-3 mb-6 text-ink-2">Se <strong>{email}</strong> tiver uma conta, o link para criar uma nova senha chega em instantes. Ele vale por 1 hora.</p>
          <ButtonLink to="/entrar" variant="secondary">Voltar para o login</ButtonLink>
        </>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); send.mutate() }} className="grid gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">Crie uma nova senha</h1>
          <p className="text-ink-2">Enviamos um link para o e-mail da sua conta.</p>
          <FormError error={send.error} />
          <Input label="E-mail" type="email" autoComplete="email" required value={email} error={fieldErrors(send.error).email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" loading={send.isPending}>Enviar link</Button>
          <Link to="/entrar" className="inline-flex min-h-11 items-center justify-center font-medium underline underline-offset-4">Voltar para o login</Link>
        </form>
      )}
    </AuthLayout>
  )
}

export const ResetPasswordPage = () => {
  useTitle('Nova senha | Mostrua')
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const reset = useMutation({ mutationFn: () => api.post('/auth/reset-password', { token: params.get('token') ?? '', password }) })
  return (
    <AuthLayout>
      {reset.isSuccess ? (
        <>
          <h1 className="text-3xl font-semibold tracking-tight">Senha alterada</h1>
          <p className="mt-3 mb-6 text-ink-2">Entre com a nova senha para continuar.</p>
          <ButtonLink to="/entrar">Entrar</ButtonLink>
        </>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); reset.mutate() }} className="grid gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">Escolha a nova senha</h1>
          <FormError error={reset.error} />
          <PasswordInput label="Nova senha" autoComplete="new-password" required minLength={8} hint="Pelo menos 8 caracteres" value={password} error={fieldErrors(reset.error).password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" loading={reset.isPending}>Salvar senha</Button>
          <Link to="/recuperar-senha" className="inline-flex min-h-11 items-center justify-center font-medium underline underline-offset-4">Pedir outro link</Link>
        </form>
      )}
    </AuthLayout>
  )
}
