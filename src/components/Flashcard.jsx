import { useState, useRef } from 'react'
import { supabase } from '../lib/supabase'

export default function Flashcard({ phrase }) {
  const [flipped, setFlipped] = useState(false)
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef(null)

  async function playAudio() {
    if (playing) return
    setPlaying(true)
    try {
      const { data } = supabase.storage
        .from('audio')
        .getPublicUrl(phrase.audio_path)
      if (audioRef.current) {
        audioRef.current.src = data.publicUrl
        await audioRef.current.play()
      }
    } finally {
      setPlaying(false)
    }
  }

  function handleFlip() {
    setFlipped((f) => !f)
    if (!flipped) playAudio()
  }

  return (
    <div className={`flashcard ${flipped ? 'flipped' : ''}`} onClick={handleFlip}>
      <div className="flashcard-inner">
        <div className="flashcard-front">
          <p className="english">{phrase.english}</p>
          <p className="hint">tap to reveal</p>
        </div>
        <div className="flashcard-back">
          <p className="chinese">{phrase.chinese}</p>
          <p className="pinyin">{phrase.pinyin}</p>
          <button
            className="play-btn"
            onClick={(e) => { e.stopPropagation(); playAudio() }}
            disabled={playing}
          >
            {playing ? '▶ ...' : '▶ Play'}
          </button>
        </div>
      </div>
      <audio ref={audioRef} />
    </div>
  )
}
