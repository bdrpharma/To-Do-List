import { useCallback } from 'react'
import { useAppData } from '@/context/AppDataContext'
import { useToast } from '@/context/ToastContext'
import { relativeDay } from '@/utils/date'

/** "today"/"tomorrow" read naturally mid-sentence; real dates keep their capitals ("Dec 13"). */
const dayPhrase = (key) => {
  const d = relativeDay(key)
  return ['Today', 'Tomorrow', 'Yesterday'].includes(d) ? d.toLowerCase() : `on ${d}`
}

const quote = (s) => (s.length > 32 ? `“${s.slice(0, 30)}…”` : `“${s}”`)

/** Task actions wired to feedback: toasts with Undo for every destructive or state-changing action. */
export function useTaskActions() {
  const { toggleTask, deleteTasks, restoreTasks, duplicateTask, completeTasks, rescheduleTasks, markTasks } = useAppData()
  const { toast } = useToast()

  const toggle = useCallback(
    (task) => {
      const r = toggleTask(task.id)
      if (!r.completed) return
      toast(r.next ? `Completed · next one ${dayPhrase(r.next.dueDate)}` : 'Task completed', 'success', {
        description: task.title,
        action: { label: 'Undo', onClick: () => toggleTask(task.id) },
      })
    },
    [toggleTask, toast],
  )

  const remove = useCallback(
    (tasks) => {
      const list = Array.isArray(tasks) ? tasks : [tasks]
      if (!list.length) return
      const snapshot = deleteTasks(list.map((t) => t.id))
      toast(list.length === 1 ? `Deleted ${quote(list[0].title)}` : `Deleted ${list.length} tasks`, 'info', {
        action: { label: 'Undo', onClick: () => restoreTasks(snapshot) },
      })
    },
    [deleteTasks, restoreTasks, toast],
  )

  const duplicate = useCallback(
    (task) => {
      const copy = duplicateTask(task.id)
      if (copy) toast('Task duplicated', 'success', { description: copy.title })
    },
    [duplicateTask, toast],
  )

  const completeMany = useCallback(
    (tasks) => {
      const ids = tasks.filter((t) => !t.completed).map((t) => t.id)
      if (!ids.length) return
      completeTasks(ids)
      toast(`Completed ${ids.length} task${ids.length === 1 ? '' : 's'}`, 'success', {
        action: { label: 'Undo', onClick: () => ids.forEach((id) => toggleTask(id)) },
      })
    },
    [completeTasks, toggleTask, toast],
  )

  const reschedule = useCallback(
    (tasks, dueDate) => {
      const list = Array.isArray(tasks) ? tasks : [tasks]
      if (!list.length) return
      const before = rescheduleTasks(list.map((t) => t.id), dueDate)
      toast(
        `${list.length === 1 ? quote(list[0].title) : `${list.length} tasks`} moved to ${dueDate ? dayPhrase(dueDate).replace(/^on /, '') : 'no date'}`,
        'success',
        { action: { label: 'Undo', onClick: () => markTasks(before) } },
      )
    },
    [rescheduleTasks, markTasks, toast],
  )

  return { toggle, remove, duplicate, completeMany, reschedule }
}
