import { ChevronDown, Eye, EyeOff, Plus, Trash2, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AA_TEXT, FONTS, PRESETS, PRESET_LABELS, type SectionId, type Theme, type ThemeFont, applyPreset, contrastRatio } from '@mostrua/contracts'
import { PresetPreview } from '@/features/auth/onboarding'
import { cx, moveItem } from '@/shared/lib/utils'
import { Button, IconButton } from '@/shared/ui/button'
import { Input, Segmented, Select, Switch, Textarea } from '@/shared/ui/form'
import { ImagePicker } from '@/shared/ui/image-picker'
import { SortableItem, SortableList } from '@/shared/ui/sortable'

export interface PanelProps {
  theme: Theme
  change: (update: (theme: Theme) => Theme) => void
}
const FONT_LABELS: Record<ThemeFont, string> = { archivo: 'Archivo', manrope: 'Manrope', fraunces: 'Fraunces (com serifa)', 'dm-sans': 'DM Sans', figtree: 'Figtree' }
const SECTION_LABELS: Record<SectionId, string> = { hero: 'Banner principal', categories: 'Categorias', featured: 'Destaques', new: 'Novidades', promo: 'Faixa promocional', quiz: 'Teste de produtos', about: 'Sobre a loja' }

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <details name="personalizador" className="group rounded-card bg-white">
    <summary className="flex min-h-14 list-none items-center justify-between rounded-card px-5 font-semibold">{title}<ChevronDown size={18} className="transition-transform group-open:rotate-180" /></summary>
    <div className="grid gap-4 px-5 pt-1 pb-5">{children}</div>
  </details>
)

const ColorInput = ({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) => (
  <label className="flex min-h-12 items-center gap-3 rounded-field border border-line bg-field p-1.5 pr-4 font-medium focus-within:outline-2">
    <input type="color" value={value} onChange={(e) => onChange(e.target.value.toUpperCase())} className="size-10 cursor-pointer rounded-lg border-0 bg-transparent p-0" />
    {label}<span className="ml-auto font-mono text-sm text-ink-2">{value}</span>
  </label>
)

const ContrastAlert = ({ colors }: { colors: Theme['colors'] }) => {
  const ratio = contrastRatio(colors.bg, colors.ink)
  const text = `${ratio.toFixed(1).replace('.', ',')}:1`
  return ratio >= AA_TEXT ? <p className="text-sm text-ink-2">Contraste do texto: {text}, boa leitura.</p> : (
    <p role="alert" className="flex gap-3 rounded-field bg-accent-soft p-4 text-sm font-medium text-[#8F3C13]"><TriangleAlert size={18} className="shrink-0" />O texto está difícil de ler sobre o fundo ({text}). Escureça uma das cores até passar de 4,5:1.</p>
  )
}

const QuizEditor = ({ theme, change }: PanelProps) => {
  const set = (update: (q: Theme['quiz']) => Theme['quiz']) => change((t) => ({ ...t, quiz: update(t.quiz) }))
  const setQuestion = (i: number, update: (q: Theme['quiz']['questions'][number]) => Theme['quiz']['questions'][number]) =>
    set((quiz) => ({ ...quiz, questions: quiz.questions.map((q, j) => (j === i ? update(q) : q)) }))
  return (
    <>
      <p className="text-sm text-ink-2">O cliente responde e recebe os produtos com as tags das respostas.</p>
      <Input label="Título" maxLength={80} value={theme.quiz.title} onChange={(e) => set((q) => ({ ...q, title: e.target.value }))} />
      <Input label="Introdução" maxLength={200} value={theme.quiz.intro} onChange={(e) => set((q) => ({ ...q, intro: e.target.value }))} />
      {theme.quiz.questions.map((question, i) => (
        <fieldset key={i} className="grid gap-3 rounded-2xl bg-row p-4">
          <div className="flex items-end gap-1">
            <div className="flex-1"><Input label={`Pergunta ${i + 1}`} maxLength={120} value={question.question} onChange={(e) => setQuestion(i, (q) => ({ ...q, question: e.target.value }))} /></div>
            <IconButton label={`Remover pergunta ${i + 1}`} onClick={() => set((q) => ({ ...q, questions: q.questions.filter((_, j) => j !== i) }))}><Trash2 size={17} /></IconButton>
          </div>
          {question.options.map((option, k) => {
            const setOption = (c: Partial<typeof option>) => setQuestion(i, (q) => ({ ...q, options: q.options.map((o, j) => (j === k ? { ...o, ...c } : o)) }))
            return (
              <div key={k} className="grid grid-cols-2 gap-2">
                <Input label={`Resposta ${k + 1}`} maxLength={60} value={option.label} onChange={(e) => setOption({ label: e.target.value })} />
                <Input label="Tag" maxLength={40} value={option.tag} onChange={(e) => setOption({ tag: e.target.value.toLowerCase() })} />
              </div>
            )
          })}
          <div className="flex flex-wrap gap-2">
            {question.options.length < 6 && <Button variant="ghost" onClick={() => setQuestion(i, (q) => ({ ...q, options: [...q.options, { label: 'Resposta', tag: '' }] }))}>Adicionar resposta</Button>}
            {question.options.length > 2 && <Button variant="ghost" onClick={() => setQuestion(i, (q) => ({ ...q, options: q.options.slice(0, -1) }))}>Remover última</Button>}
          </div>
        </fieldset>
      ))}
      {theme.quiz.questions.length < 6 && (
        <Button variant="secondary" icon={<Plus size={17} />} onClick={() => set((q) => ({ ...q, questions: [...q.questions, { question: 'Nova pergunta', options: [{ label: 'Resposta 1', tag: '' }, { label: 'Resposta 2', tag: '' }] }] }))}>Adicionar pergunta</Button>
      )}
    </>
  )
}

export const Panels = ({ theme, change }: PanelProps) => {
  const set = <K extends keyof Theme>(key: K, value: Partial<Theme[K]>) => change((t) => ({ ...t, [key]: { ...(t[key] as object), ...value } }))
  return (
    <div className="grid gap-2">
      <Panel title="Tema base">
        <div className="grid grid-cols-2 gap-3">
          {PRESETS.map((p) => (
            <button key={p} type="button" aria-pressed={theme.preset === p} onClick={() => change((t) => applyPreset(t, p))} className="rounded-2xl border-2 border-line p-2 text-left aria-pressed:border-ink">
              <PresetPreview preset={p} /><span className="mt-2 block px-1 text-sm font-semibold">{PRESET_LABELS[p].name}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-ink-2">Trocar o tema muda cores, fontes e formas. Seus textos e imagens continuam.</p>
      </Panel>
      <Panel title="Logo e cabeçalho">
        <ImagePicker contain label="Logo" value={theme.logoUrl} onChange={(logoUrl) => change((t) => ({ ...t, logoUrl }))} className="h-28" />
        <Segmented label="Posição do logo" value={theme.header.logoPos} onChange={(logoPos) => set('header', { logoPos })} options={[{ value: 'left', label: 'À esquerda' }, { value: 'center', label: 'No centro' }]} />
        <Switch label="Barra de anúncio" checked={theme.header.announcement.enabled} onChange={(enabled) => set('header', { announcement: { ...theme.header.announcement, enabled } })} />
        {theme.header.announcement.enabled && <Input label="Texto do anúncio" maxLength={120} value={theme.header.announcement.text} onChange={(e) => set('header', { announcement: { enabled: true, text: e.target.value } })} />}
      </Panel>
      <Panel title="Cores">
        <ColorInput label="Fundo" value={theme.colors.bg} onChange={(bg) => set('colors', { bg })} />
        <ColorInput label="Texto" value={theme.colors.ink} onChange={(ink) => set('colors', { ink })} />
        <ColorInput label="Botões" value={theme.colors.accent} onChange={(accent) => set('colors', { accent })} />
        <ContrastAlert colors={theme.colors} />
      </Panel>
      <Panel title="Tipografia e cantos">
        {(['heading', 'body'] as const).map((k) => (
          <Select key={k} label={k === 'heading' ? 'Títulos' : 'Textos'} value={theme.fonts[k]} onChange={(e) => set('fonts', { [k]: e.target.value as ThemeFont })}>
            {FONTS.map((f) => <option key={f} value={f}>{FONT_LABELS[f]}</option>)}
          </Select>
        ))}
        <label className="text-sm font-medium">Arredondamento: {theme.radius} px
          <input type="range" min={0} max={32} value={theme.radius} onChange={(e) => change((t) => ({ ...t, radius: Number(e.target.value) }))} className="mt-2 block h-11 w-full accent-ink" />
        </label>
      </Panel>
      <Panel title="Banner principal">
        <Select label="Formato" value={theme.hero.layout} onChange={(e) => set('hero', { layout: e.target.value as Theme['hero']['layout'] })}>
          <option value="wordmark">Nome gigante</option><option value="split">Texto ao lado da imagem</option><option value="centered">Texto centralizado</option><option value="full">Imagem de fora a fora</option>
        </Select>
        <ImagePicker label="Imagem" value={theme.hero.image} onChange={(image) => set('hero', { image })} />
        <Input label="Título" maxLength={120} hint="Vazio usa o nome da loja" value={theme.hero.headline} onChange={(e) => set('hero', { headline: e.target.value })} />
        <Textarea label="Texto" maxLength={240} value={theme.hero.subtitle} onChange={(e) => set('hero', { subtitle: e.target.value })} />
        <Input label="Botão" maxLength={40} value={theme.hero.cta} onChange={(e) => set('hero', { cta: e.target.value })} />
      </Panel>
      <Panel title="Produtos e categorias">
        <Segmented label="Colunas no computador" value={theme.grid.cols} onChange={(cols) => set('grid', { cols })} options={[2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }))} />
        <Segmented label="Formato das fotos" value={theme.grid.ratio} onChange={(ratio) => set('grid', { ratio })} options={[{ value: '3/4', label: 'Alta' }, { value: '4/5', label: 'Média' }, { value: '1/1', label: 'Quadrada' }]} />
        <Segmented label="Categorias" value={theme.nav.style} onChange={(style) => set('nav', { style })} options={[{ value: 'capsule', label: 'Cápsulas' }, { value: 'tiles', label: 'Quadros' }, { value: 'chips', label: 'Botões' }]} />
      </Panel>
      <Panel title="Seções da página inicial">
        <SortableList ids={theme.sections.map((s) => s.id)} onMove={(from, to) => change((t) => ({ ...t, sections: moveItem(t.sections, from, to) }))}>
          <ul className="grid gap-2">
            {theme.sections.map((s) => (
              <SortableItem key={s.id} id={s.id} label={SECTION_LABELS[s.id]} className="flex items-center rounded-full bg-row">
                <span className={cx('flex-1 font-medium', !s.visible && 'text-ink-3')}>{SECTION_LABELS[s.id]}</span>
                <IconButton label={`${s.visible ? 'Ocultar' : 'Mostrar'} ${SECTION_LABELS[s.id]}`} onClick={() => change((t) => ({ ...t, sections: t.sections.map((x) => (x.id === s.id ? { ...x, visible: !x.visible } : x)) }))}>{s.visible ? <Eye size={18} /> : <EyeOff size={18} />}</IconButton>
              </SortableItem>
            ))}
          </ul>
        </SortableList>
      </Panel>
      <Panel title="Faixa promocional">
        <Input label="Título" maxLength={100} value={theme.promo.title} onChange={(e) => set('promo', { title: e.target.value })} />
        <Textarea label="Texto" maxLength={240} value={theme.promo.text} onChange={(e) => set('promo', { text: e.target.value })} />
        <Input label="Botão" maxLength={40} value={theme.promo.cta} onChange={(e) => set('promo', { cta: e.target.value })} />
      </Panel>
      <Panel title="Teste de produtos"><QuizEditor theme={theme} change={change} /></Panel>
      <Panel title="Sobre a loja e rodapé">
        <ImagePicker label="Imagem" value={theme.about.image} onChange={(image) => set('about', { image })} />
        <Input label="Título" maxLength={100} value={theme.about.title} onChange={(e) => set('about', { title: e.target.value })} />
        <Textarea label="Texto" rows={5} maxLength={1200} value={theme.about.text} onChange={(e) => set('about', { text: e.target.value })} />
        <Textarea label="Texto do rodapé" maxLength={240} value={theme.footer.text} onChange={(e) => set('footer', { text: e.target.value })} />
      </Panel>
      <Panel title="WhatsApp e redes sociais">
        <Switch label="Botão flutuante" description="Fica no canto da tela em toda a loja" checked={theme.whatsapp.floating} onChange={(floating) => set('whatsapp', { floating })} />
        <Switch label="Lista de pedido" description="O cliente junta produtos e envia tudo numa mensagem" checked={theme.whatsapp.orderList} onChange={(orderList) => set('whatsapp', { orderList })} />
        <Link to="/painel/configuracoes?aba=contato" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">Mudar número, mensagem e redes sociais</Link>
      </Panel>
    </div>
  )
}
