import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Bold, Heading, Italic, List, ListOrdered } from 'lucide-react'
import { cx } from '@/shared/lib/utils'

/** Carregado sob demanda pelo editor de produto. */
const RichText = ({ value, onChange }: { value: string; onChange: (html: string) => void }) => {
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [3] }, code: false, codeBlock: false, horizontalRule: false, link: { openOnClick: false } })],
    content: value,
    editorProps: { attributes: { class: 'prose-product min-h-36 px-4 py-3 outline-none', 'aria-label': 'Descrição', role: 'textbox', 'aria-multiline': 'true' } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  })
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ bold: e.isActive('bold'), italic: e.isActive('italic'), heading: e.isActive('heading'), bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList') }),
  })
  const tools = [
    { label: 'Negrito', icon: Bold, on: active.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: 'Itálico', icon: Italic, on: active.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: 'Subtítulo', icon: Heading, on: active.heading, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
    { label: 'Lista', icon: List, on: active.bullet, run: () => editor.chain().focus().toggleBulletList().run() },
    { label: 'Lista numerada', icon: ListOrdered, on: active.ordered, run: () => editor.chain().focus().toggleOrderedList().run() },
  ]
  return (
    <div className="overflow-hidden rounded-field border border-line bg-field focus-within:outline-2 focus-within:-outline-offset-1">
      <div role="toolbar" aria-label="Formatação" className="flex gap-0.5 border-b border-line p-1">
        {tools.map(({ label, icon: Icon, on, run }) => (
          <button key={label} type="button" aria-label={label} title={label} aria-pressed={on} onClick={run} className={cx('grid size-11 place-items-center rounded-full', on ? 'bg-ink text-white' : 'hover:bg-line-2')}><Icon size={17} /></button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
export default RichText
