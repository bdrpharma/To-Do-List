import { motion } from 'framer-motion'

export function Logo({ collapsed }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 shadow-glow">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {!collapsed && (
        <motion.span
          initial={{ opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-lg font-bold tracking-tight"
        >
          Day<span className="text-brand-500">Flow</span>
        </motion.span>
      )}
    </div>
  )
}
