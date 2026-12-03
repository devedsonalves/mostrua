import { DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '../lib/utils'

/** Lista reordenável por mouse, toque e teclado (espaço para pegar, setas para mover). */
export const SortableList = ({ ids, onMove, grid, children }: { ids: string[]; onMove: (from: number, to: number) => void; grid?: boolean; children: ReactNode }) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
  }
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>{children}</SortableContext>
    </DndContext>
  )
}

export const SortableItem = ({ id, label, className, handleClassName, children }: {
  id: string; label: string; className?: string; handleClassName?: string; children: ReactNode
}) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cx(className, isDragging && 'relative z-10 opacity-80 shadow-lg')}>
      <button type="button" ref={setActivatorNodeRef} aria-label={`Mover ${label}`} {...attributes} {...listeners}
        className={cx('grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-full text-ink-3 active:cursor-grabbing', handleClassName)}>
        <GripVertical size={18} />
      </button>
      {children}
    </li>
  )
}
