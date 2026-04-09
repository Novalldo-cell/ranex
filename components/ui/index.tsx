import { cn } from '@/lib/utils'
import { ReactNode } from 'react'

// ---------- BADGE ----------
interface BadgeProps {
  children: ReactNode
  className?: string
  variant?: 'green' | 'blue' | 'yellow' | 'red' | 'purple' | 'gray' | 'cyan'
}
const BADGE_VARIANTS = {
  green:  'bg-green-500/15  text-green-400',
  blue:   'bg-blue-500/15   text-blue-400',
  yellow: 'bg-yellow-500/15 text-yellow-400',
  red:    'bg-red-500/15    text-red-400',
  purple: 'bg-purple-500/15 text-purple-400',
  gray:   'bg-gray-500/15   text-gray-400',
  cyan:   'bg-cyan-500/15   text-cyan-400',
}
export function Badge({ children, className, variant = 'blue' }: BadgeProps) {
  return (
    <span className={cn('badge', BADGE_VARIANTS[variant], className)}>
      {children}
    </span>
  )
}

// ---------- BUTTON ----------
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  icon?: ReactNode
}
const BTN_VARIANTS = {
  primary:   'btn-primary',
  secondary: 'btn-secondary',
  danger:    'btn-danger',
  ghost:     'text-[#8BAAC8] hover:text-white hover:bg-[#1E3F6A] px-3 py-2 rounded-lg text-sm transition-all',
}
const BTN_SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-base',
}
export function Button({ children, variant = 'primary', size = 'md', loading, icon, className, disabled, ...props }: ButtonProps) {
  return (
    <button
      className={cn(BTN_VARIANTS[variant], BTN_SIZES[size], 'flex items-center gap-2', className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <div className="spinner" /> : icon}
      {children}
    </button>
  )
}

// ---------- CARD ----------
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('card', className)}>{children}</div>
}
export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="text-white font-semibold text-sm">{title}</h3>
        {subtitle && <p className="text-[#8BAAC8] text-xs mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

// ---------- STAT CARD ----------
interface StatCardProps {
  label: string
  value: string | number
  sub?: string
  subColor?: string
  icon?: ReactNode
}
export function StatCard({ label, value, sub, subColor = 'text-[#8BAAC8]', icon }: StatCardProps) {
  return (
    <div className="card flex items-start justify-between">
      <div>
        <p className="text-[11px] uppercase tracking-wide text-[#8BAAC8] font-semibold mb-2">{label}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
        {sub && <p className={cn('text-xs mt-1', subColor)}>{sub}</p>}
      </div>
      {icon && (
        <div className="w-9 h-9 bg-[rgba(44,123,229,0.12)] rounded-lg flex items-center justify-center text-[#5B9FED]">
          {icon}
        </div>
      )}
    </div>
  )
}

// ---------- PROGRESS BAR ----------
export function ProgressBar({ value, color = 'bg-[#2C7BE5]', label, sublabel }: {
  value: number; color?: string; label?: string; sublabel?: string
}) {
  return (
    <div>
      {(label || sublabel) && (
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-[#8BAAC8]">{label}</span>
          <span className="text-white font-semibold">{sublabel}</span>
        </div>
      )}
      <div className="h-1.5 bg-[rgba(44,123,229,0.1)] rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  )
}

// ---------- TABLE ----------
interface Column<T> {
  key: string
  header: string
  render?: (row: T) => ReactNode
  className?: string
}
interface TableProps<T> {
  data: T[]
  columns: Column<T>[]
  loading?: boolean
  emptyText?: string
  onRowClick?: (row: T) => void
}
export function Table<T extends Record<string, any>>({ data, columns, loading, emptyText = 'Tidak ada data', onRowClick }: TableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col.key} className={cn('text-left text-[10px] uppercase tracking-wide text-[#8BAAC8] font-semibold py-2 px-3 border-b border-[rgba(44,123,229,0.12)]', col.className)}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={columns.length} className="text-center py-10 text-[#8BAAC8] text-sm">Memuat...</td></tr>
          ) : data.length === 0 ? (
            <tr><td colSpan={columns.length} className="text-center py-10 text-[#8BAAC8] text-sm">{emptyText}</td></tr>
          ) : data.map((row, i) => (
            <tr
              key={i}
              onClick={() => onRowClick?.(row)}
              className={cn('table-row-hover', onRowClick && 'cursor-pointer')}
            >
              {columns.map(col => (
                <td key={col.key} className={cn('py-3 px-3 text-sm text-[#C8DCEF] border-b border-[rgba(44,123,229,0.06)]', col.className)}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---------- EMPTY STATE ----------
export function EmptyState({ icon, title, description, action }: {
  icon?: ReactNode; title: string; description?: string; action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      {icon && <div className="text-[#8BAAC8] mb-4">{icon}</div>}
      <h3 className="text-white font-semibold mb-1">{title}</h3>
      {description && <p className="text-[#8BAAC8] text-sm mb-4">{description}</p>}
      {action}
    </div>
  )
}

// ---------- PAGE HEADER ----------
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold text-white">{title}</h1>
        {subtitle && <p className="text-[#8BAAC8] text-sm mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
