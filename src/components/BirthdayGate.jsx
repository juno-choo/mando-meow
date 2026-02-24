import { useState, useRef, useEffect, useCallback } from 'react'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)
const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: CURRENT_YEAR - 1970 + 1 }, (_, i) => 1970 + i)

const ITEM_HEIGHT = 44

function ScrollPicker({ items, value, onChange, renderItem }) {
  const listRef = useRef(null)
  const scrollTimeout = useRef(null)

  const selectedIdx = items.indexOf(value)

  useEffect(() => {
    if (listRef.current && selectedIdx >= 0) {
      listRef.current.scrollTop = selectedIdx * ITEM_HEIGHT
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleScroll = useCallback(() => {
    clearTimeout(scrollTimeout.current)
    scrollTimeout.current = setTimeout(() => {
      if (!listRef.current) return
      const idx = Math.round(listRef.current.scrollTop / ITEM_HEIGHT)
      const clamped = Math.max(0, Math.min(idx, items.length - 1))
      listRef.current.scrollTo({ top: clamped * ITEM_HEIGHT, behavior: 'smooth' })
      if (items[clamped] !== value) onChange(items[clamped])
    }, 80)
  }, [items, value, onChange])

  return (
    <div className="scroll-picker">
      <div className="scroll-picker-highlight" />
      <div className="scroll-picker-list" ref={listRef} onScroll={handleScroll}>
        <div style={{ height: ITEM_HEIGHT * 2 }} />
        {items.map((item, i) => (
          <div
            key={i}
            className={`scroll-picker-item ${item === value ? 'selected' : ''}`}
            style={{ height: ITEM_HEIGHT }}
          >
            {renderItem ? renderItem(item) : String(item)}
          </div>
        ))}
        <div style={{ height: ITEM_HEIGHT * 2 }} />
      </div>
    </div>
  )
}

export default function BirthdayGate({ onVerified, onDismiss }) {
  const now = new Date()
  const [month, setMonth] = useState(MONTHS[now.getMonth()])
  const [day, setDay] = useState(now.getDate())
  const [year, setYear] = useState(now.getFullYear())
  const [shake, setShake] = useState(false)
  const [wrong, setWrong] = useState(false)

  function handleVerify() {
    if (month === 'April' && day === 17 && year === 1997) {
      onVerified()
    } else {
      setShake(true)
      setWrong(true)
      setTimeout(() => setShake(false), 500)
    }
  }

  return (
    <div className="birthday-overlay" onClick={onDismiss}>
      <div className={`birthday-modal ${shake ? 'shake' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="birthday-header">
          <span className="birthday-cat">{'=^.^='}</span>
          <h2>Hey there, kitty!</h2>
          <p>Only special humans can log phrases~<br />Scroll to your birthday to prove it's you!</p>
        </div>

        <div className="birthday-pickers">
          <ScrollPicker
            items={MONTHS}
            value={month}
            onChange={setMonth}
            renderItem={(m) => m.slice(0, 3)}
          />
          <ScrollPicker items={DAYS} value={day} onChange={setDay} />
          <ScrollPicker items={YEARS} value={year} onChange={setYear} />
        </div>

        {wrong && (
          <p className="birthday-wrong">Hmm, that's not right~ Try again!</p>
        )}

        <button className="birthday-verify" onClick={handleVerify}>
          Let me in!
        </button>

        <button className="birthday-dismiss" onClick={onDismiss}>
          Just browsing~
        </button>
      </div>
    </div>
  )
}
