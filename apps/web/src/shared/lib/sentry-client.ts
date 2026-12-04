// Só o necessário do SDK: importar o pacote inteiro de forma dinâmica impede o tree-shaking
// e traria Session Replay, tracing e afins (~160 kB gzip a mais).
export { captureException, init, setTag, withScope } from '@sentry/react'
