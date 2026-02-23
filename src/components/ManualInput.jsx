import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function ManualInput() {
  const [chinese, setChinese] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!chinese.trim()) return
    setSaving(true)
    const { error } = await supabase.from('learned_phrases').insert({
      chinese: chinese.trim(),
      notes: notes.trim() || null,
      learned_at: new Date().toISOString(),
    })
    setSaving(false)
    if (!error) {
      setSaved(true)
      setChinese('')
      setNotes('')
      setTimeout(() => setSaved(false), 2000)
    }
  }

  return (
    <form className="manual-input" onSubmit={handleSubmit}>
      <h3>Log what you've learned</h3>
      <input
        type="text"
        placeholder="Chinese phrase you practiced..."
        value={chinese}
        onChange={(e) => setChinese(e.target.value)}
      />
      <input
        type="text"
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <button type="submit" disabled={saving || !chinese.trim()}>
        {saving ? 'Saving...' : saved ? 'Saved!' : 'Log Phrase'}
      </button>
    </form>
  )
}
