import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Bell, Check, Download, Monitor, Moon, Palette, RotateCcw, Sun, Trash2, Upload, Database, SlidersHorizontal } from 'lucide-react'
import { PageHeader, Card, CardHeader, Button, Input, Toggle, Modal, Select } from '@/components/ui'
import { useTheme } from '@/context/ThemeContext'
import { useAppData } from '@/context/AppDataContext'
import { useToast } from '@/context/ToastContext'
import { ACCENTS } from '@/constants'
import { useNotifications } from '@/context/NotificationContext'
import { getNotificationPermission, notificationsSupported, requestNotificationPermission } from '@/native/notifications'
import { saveTextFile } from '@/native/files'
import { isNative } from '@/native/platform'
import { REMINDERS } from '@/utils/tasks'
import { AccountSettings } from '@/components/auth/AccountSettings'
import { cn } from '@/utils/cn'

const THEMES = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
]

function ThemePreview({ dark }) {
  return (
    <div className={cn('flex h-20 overflow-hidden rounded-lg', dark ? 'bg-[#0a0c12]' : 'bg-slate-100')}>
      <div className={cn('w-1/4 space-y-1 p-1.5', dark ? 'bg-[#10131c]' : 'bg-white')}>
        <div className="h-1.5 w-3/4 rounded bg-brand-500" />
        <div className={cn('h-1 w-full rounded', dark ? 'bg-white/10' : 'bg-slate-200')} />
        <div className={cn('h-1 w-2/3 rounded', dark ? 'bg-white/10' : 'bg-slate-200')} />
      </div>
      <div className="flex-1 space-y-1.5 p-2">
        <div className={cn('h-5 rounded', dark ? 'bg-[#10131c]' : 'bg-white')} />
        <div className="flex gap-1.5">
          <div className={cn('h-7 flex-1 rounded', dark ? 'bg-[#10131c]' : 'bg-white')} />
          <div className={cn('h-7 flex-1 rounded', dark ? 'bg-[#10131c]' : 'bg-white')} />
        </div>
      </div>
    </div>
  )
}

function Row({ title, description, children }) {
  return (
    <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="muted text-xs">{description}</p>}
      </div>
      {children}
    </div>
  )
}

export default function Settings() {
  const { theme, setTheme, accent, setAccent } = useTheme()
  const { profile, setProfile, exportData, importData, resetDemo, clearAll, tasks, journal, moods } = useAppData()
  const { toast } = useToast()
  const { notify } = useNotifications()
  const fileRef = useRef(null)
  const [permission, setPermission] = useState(notificationsSupported() ? (isNative ? 'default' : Notification.permission) : 'unsupported')
  useEffect(() => {
    getNotificationPermission().then(setPermission)
  }, [])

  const setDesktop = async (on) => {
    if (!on) return setProfile((p) => ({ ...p, desktopNotifications: false }))
    if (!notificationsSupported()) return toast('This browser does not support desktop notifications', 'error')
    const result = await requestNotificationPermission()
    setPermission(result)
    if (result === 'granted') {
      setProfile((p) => ({ ...p, desktopNotifications: true }))
      toast(isNative ? 'Notifications on' : 'Desktop notifications on', 'success', {
        description: isNative ? 'Reminders will arrive even when DayFlow is closed.' : 'You’ll get reminders while DayFlow is open in the background.',
      })
    } else {
      toast('Notifications are blocked', 'error', {
        description: isNative ? 'Allow notifications for DayFlow in Android Settings → Apps, then try again.' : 'Allow them in your browser’s site settings, then try again.',
      })
    }
  }
  const [confirm, setConfirm] = useState(null) // 'reset' | 'clear'

  const doExport = async () => {
    try {
      const result = await saveTextFile(`dayflow-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportData(), null, 2), 'application/json')
      if (result !== 'cancelled') toast(result === 'shared' ? 'Backup ready' : 'Backup downloaded')
    } catch {
      toast('Could not export the backup', 'error')
    }
  }

  const doImport = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      importData(JSON.parse(await file.text()))
      toast('Data imported')
    } catch (err) {
      toast(err.message || 'Could not read that file', 'error')
    }
  }

  const runConfirm = () => {
    if (confirm === 'reset') {
      resetDemo()
      toast('Demo data restored')
    } else {
      clearAll()
      toast('All data cleared', 'info')
    }
    setConfirm(null)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Settings" description="Make DayFlow feel like yours." />

      <AccountSettings />

      <Card delay={0.05}>
        <CardHeader icon={Palette} title="Appearance" subtitle="Theme and accent color" />
        <div className="space-y-6 p-5">
          <div>
            <p className="label">Theme</p>
            <div className="grid grid-cols-3 gap-3">
              {THEMES.map(({ id, label, icon: Icon }) => {
                const active = theme === id
                return (
                  <button
                    key={id}
                    onClick={() => setTheme(id)}
                    className={cn(
                      'relative rounded-xl border p-2 text-left transition',
                      active ? 'border-brand-500 ring-4 ring-brand-500/15' : 'border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20',
                    )}
                  >
                    {id === 'system' ? (
                      <div className="grid h-20 grid-cols-2 overflow-hidden rounded-lg">
                        <div className="overflow-hidden"><ThemePreview /></div>
                        <div className="overflow-hidden"><ThemePreview dark /></div>
                      </div>
                    ) : (
                      <ThemePreview dark={id === 'dark'} />
                    )}
                    <span className="mt-2 flex items-center gap-1.5 px-1 text-sm font-medium">
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </span>
                    {active && (
                      <motion.span layoutId="theme-check" className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-brand-500 text-white">
                        <Check className="h-3 w-3" />
                      </motion.span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <p className="label">Accent color</p>
            <div className="flex flex-wrap gap-3">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setAccent(a.id)}
                  className={cn('grid h-10 w-10 place-items-center rounded-full ring-offset-2 ring-offset-white transition dark:ring-offset-ink-900', accent === a.id && 'ring-2')}
                  style={{ background: a.swatch, '--tw-ring-color': a.swatch }}
                  aria-label={`${a.id} accent`}
                  aria-pressed={accent === a.id}
                >
                  {accent === a.id && <Check className="h-4 w-4 text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card delay={0.1}>
        <CardHeader icon={SlidersHorizontal} title="Preferences" />
        <div className="divide-y divide-slate-100 px-5 dark:divide-white/5">
          <Row title="Daily task goal" description="Used for the progress ring on your dashboard.">
            <div className="sm:w-28">
              <Input
                id="goal"
                type="number"
                min={1}
                max={50}
                aria-label="Daily task goal"
                value={profile.dailyGoal}
                onChange={(e) => setProfile((p) => ({ ...p, dailyGoal: Math.max(1, Math.min(50, Number(e.target.value) || 1)) }))}
              />
            </div>
          </Row>
          <Row title="Start week on Monday" description="Affects the calendar, heatmap and weekday charts.">
            <Toggle
              label="Start week on Monday"
              checked={profile.weekStartsOn === 1}
              onChange={(on) => setProfile((p) => ({ ...p, weekStartsOn: on ? 1 : 0 }))}
            />
          </Row>
        </div>
      </Card>

      <Card delay={0.12}>
        <CardHeader icon={Bell} title="Notifications" subtitle="Reminders, overdue alerts and the daily summary" />
        <div className="divide-y divide-slate-100 px-5 dark:divide-white/5">
          <Row
            title={isNative ? 'Phone notifications' : 'Desktop notifications'}
            description={
              permission === 'denied'
                ? isNative
                  ? 'Blocked in Android settings. Allow notifications for DayFlow to turn this on.'
                  : 'Blocked by your browser. Allow notifications for this site to turn this on.'
                : permission === 'unsupported'
                  ? 'Not supported in this browser. In-app notifications still work.'
                  : isNative
                    ? 'Get task reminders as Android notifications, even when the app is closed.'
                    : 'Show system notifications when DayFlow is in a background tab.'
            }
          >
            <Toggle label={isNative ? 'Phone notifications' : 'Desktop notifications'} checked={!!profile.desktopNotifications && permission === 'granted'} onChange={setDesktop} />
          </Row>
          <Row title="Default reminder" description="Pre-selected when you create a task.">
            <div className="sm:w-56">
              <Select
                value={profile.defaultReminder ?? ''}
                onChange={(e) => setProfile((p) => ({ ...p, defaultReminder: e.target.value === '' ? null : Number(e.target.value) }))}
                aria-label="Default reminder"
              >
                <option value="">No reminder</option>
                {REMINDERS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </div>
          </Row>
          <Row title="Test notification" description="Check that reminders reach you.">
            <Button variant="secondary" icon={Bell} onClick={() => notify({ type: 'reminder', title: 'This is a test reminder', body: 'Notifications are working.' })}>
              Send test
            </Button>
          </Row>
        </div>
      </Card>

      <Card delay={0.15}>
        <CardHeader icon={Database} title="Data" subtitle={`This account, on this device · ${tasks.length} tasks · ${journal.length} entries · ${Object.keys(moods).length} moods`} />
        <div className="divide-y divide-slate-100 px-5 dark:divide-white/5">
          <Row title="Export backup" description="Download everything as a JSON file.">
            <Button variant="secondary" icon={Download} onClick={doExport}>
              Export
            </Button>
          </Row>
          <Row title="Import backup" description="Replace current data with a DayFlow JSON export.">
            <Button variant="secondary" icon={Upload} onClick={() => fileRef.current?.click()}>
              Import
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={doImport} />
          </Row>
          <Row title="Restore demo data" description="Replace your data with fresh sample content.">
            <Button variant="secondary" icon={RotateCcw} onClick={() => setConfirm('reset')}>
              Restore
            </Button>
          </Row>
          <Row title="Clear all data" description="Delete every task, entry and mood check-in.">
            <Button variant="danger" icon={Trash2} onClick={() => setConfirm('clear')}>
              Clear data
            </Button>
          </Row>
        </div>
      </Card>

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        size="sm"
        title={confirm === 'reset' ? 'Restore demo data?' : 'Clear all data?'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={runConfirm}>
              {confirm === 'reset' ? 'Restore' : 'Clear everything'}
            </Button>
          </>
        }
      >
        <p className="muted text-sm">
          Your current tasks, journal entries and mood check-ins will be replaced. Export a backup first if you want to keep them.
        </p>
      </Modal>
    </div>
  )
}
