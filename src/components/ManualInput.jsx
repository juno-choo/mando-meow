import { useState } from 'react'
import { supabase } from '../lib/supabase'

const TTS_SERVER = 'http://localhost:8000'

export default function ManualInput({ onAdded, existingCategories = [] }) {
  const [chinese, setChinese] = useState('')
  const [english, setEnglish] = useState('')
  const [pinyin, setPinyin] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState(null)
  const [error, setError] = useState(null)
  const [blankFields, setBlankFields] = useState(null) // null = no confirm showing

  async function doSave() {
    setBlankFields(null)
    setStatus('saving')
    setError(null)

    const { data, error: insertErr } = await supabase
      .from('learned_phrases')
      .insert({
        chinese: chinese.trim(),
        english: english.trim() || chinese.trim(),
        pinyin: pinyin.trim() || null,
        category: category || 'My Phrases',
        learned_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (insertErr) {
      setError(insertErr.message)
      setStatus('error')
      return
    }

    setStatus('audio')

    try {
      const res = await fetch(`${TTS_SERVER}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phrase_id: data.id, text: data.chinese }),
      })
      if (res.ok) {
        const { audio_path } = await res.json()
        data.audio_path = audio_path
      }
    } catch {
      // TTS server not running — phrase saved, audio falls back to Speech API
    }

    setChinese('')
    setEnglish('')
    setPinyin('')
    setCategory('')
    setStatus(null)
    onAdded({ ...data, category: data.category || 'My Phrases' })
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!chinese.trim()) return

    const blank = []
    if (!english.trim()) blank.push('English')
    if (!pinyin.trim()) blank.push('Pinyin')
    if (!category) blank.push('Category')

    if (blank.length > 0) {
      setBlankFields(blank)
      return
    }

    doSave()
  }

  const saving = status === 'saving' || status === 'audio'

  return (
    <form className="manual-input" onSubmit={handleSubmit}>
      <h3>Log a phrase</h3>

      <label>
        Chinese <span className="required">*</span>
        <input
          type="text"
          placeholder="e.g. 我想喝咖啡"
          value={chinese}
          onChange={(e) => { setChinese(e.target.value); setBlankFields(null) }}
          autoFocus
        />
      </label>

      <label>
        English
        <input
          type="text"
          placeholder="e.g. I want coffee"
          value={english}
          onChange={(e) => { setEnglish(e.target.value); setBlankFields(null) }}
        />
      </label>

      <label>
        Pinyin
        <input
          type="text"
          placeholder="e.g. Wǒ xiǎng hē kāfēi"
          value={pinyin}
          onChange={(e) => { setPinyin(e.target.value); setBlankFields(null) }}
        />
      </label>

      <label>
        Category
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setBlankFields(null) }}
        >
          <option value="">— select a category —</option>
          {existingCategories.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </label>

      {blankFields && (
        <div className="confirm-bubble">
          <p>
            You left <strong>{blankFields.join(', ')}</strong> blank. Log anyway?
          </p>
          <div className="confirm-actions">
            <button type="button" className="confirm-back" onClick={() => setBlankFields(null)}>
              Go back
            </button>
            <button type="button" className="confirm-go" onClick={doSave}>
              Yes, log it
            </button>
          </div>
        </div>
      )}

      {error && <p className="input-error">{error}</p>}

      <button type="submit" disabled={saving || !chinese.trim()}>
        {status === 'saving' ? 'Saving...' : status === 'audio' ? 'Generating audio...' : 'Log Phrase'}
      </button>
    </form>
  )
}
