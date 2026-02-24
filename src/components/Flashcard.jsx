import { useState, useRef } from 'react'
import { supabase } from '../lib/supabase'

function speakChinese(text) {
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'zh-CN'
  window.speechSynthesis.speak(utterance)
}

export default function Flashcard({ phrase }) {
  const [flipped, setFlipped] = useState(false)
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef(null)

  async function playAudio() {
    if (playing) return
    setPlaying(true)
    try {
      if (phrase.audio_path) {
        const { data } = supabase.storage.from('audio').getPublicUrl(phrase.audio_path)
        audioRef.current.src = data.publicUrl
        audioRef.current.onended = () => setPlaying(false)
        await audioRef.current.play()
        return
      }
      speakChinese(phrase.chinese)
    } finally {
      if (!phrase.audio_path) setPlaying(false)
    }
  }

  function handleFlip() {
    const nowFlipped = !flipped
    setFlipped(nowFlipped)
    if (nowFlipped) playAudio()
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
          {phrase.pinyin && <p className="pinyin">{phrase.pinyin}</p>}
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
