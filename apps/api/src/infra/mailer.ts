import nodemailer from 'nodemailer'
import type { Logger } from 'pino'
import type { Env } from '../config/env.js'

export interface Mailer {
  send(mail: { to: string; subject: string; text: string }): Promise<void>
}

export const createMailer = (env: Env, logger: Logger): Mailer => {
  if (!env.SMTP_URL) {
    return {
      async send(mail) {
        // O corpo traz links de uso único: só aparece no log fora de produção.
        if (env.NODE_ENV === 'production') logger.error('SMTP_URL não configurado: e-mail não enviado')
        else logger.info({ mail }, 'E-mail (SMTP não configurado)')
      },
    }
  }
  const transport = nodemailer.createTransport(env.SMTP_URL)
  return { send: async (mail) => void (await transport.sendMail({ from: env.MAIL_FROM, ...mail })) }
}
