import { dayKey, monthMatrix } from '../lib/format'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface Props {
  year: number
  month: number
  selectedKey: string
  markedKeys: Set<string>
  counts?: Map<string, number>
  onSelect: (key: string) => void
  onPrevMonth: () => void
  onNextMonth: () => void
}

export function MonthCalendar({
  year,
  month,
  selectedKey,
  markedKeys,
  counts,
  onSelect,
  onPrevMonth,
  onNextMonth,
}: Props) {
  const rows = monthMatrix(year, month)
  const title = new Date(year, month, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
  const today = dayKey(new Date())

  return (
    <div className="cal">
      <div className="cal-header">
        <button type="button" className="cal-nav" onClick={onPrevMonth} aria-label="Previous month">
          ‹
        </button>
        <div className="cal-title">{title}</div>
        <button type="button" className="cal-nav" onClick={onNextMonth} aria-label="Next month">
          ›
        </button>
      </div>
      <div className="cal-dow">
        {DOW.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="cal-grid">
        {rows.flat().map((cell, i) => {
          if (!cell) return <div key={`e-${i}`} className="cal-cell empty" />
          const key = dayKey(cell)
          const marked = markedKeys.has(key)
          const count = counts?.get(key) ?? 0
          const selected = key === selectedKey
          const isToday = key === today
          return (
            <button
              key={key}
              type="button"
              className={[
                'cal-cell',
                marked ? 'has-event' : '',
                selected ? 'selected' : '',
                isToday ? 'today' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onSelect(key)}
            >
              <span className="cal-daynum">{cell.getDate()}</span>
              {marked ? <span className="cal-dot" aria-hidden /> : null}
              {count > 1 ? <span className="cal-count">{count}</span> : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}
