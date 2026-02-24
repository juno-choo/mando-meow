import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import Flashcard from './components/Flashcard'
import CategoryFilter from './components/CategoryFilter'
import ManualInput from './components/ManualInput'
import BirthdayGate from './components/BirthdayGate'
import './App.css'

function deriveCats(data) {
  return [...new Set(data.map((p) => p.category).filter(Boolean))].sort()
}

function mergePhrases(phrases, learned) {
  return [
    ...phrases,
    ...(learned || []).map((p) => ({ ...p, category: p.category || 'My Phrases' })),
  ]
}

export default function App() {
  const [phrases, setPhrases] = useState([])
  const [learned, setLearned] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('flashcard')
  const [authenticated, setAuthenticated] = useState(false)
  const [showGate, setShowGate] = useState(false)

  useEffect(() => {
    async function load() {
      const [{ data: phrasesData }, { data: learnedData }] = await Promise.all([
        supabase.from('phrases').select('*').order('id'),
        supabase.from('learned_phrases').select('*').order('learned_at'),
      ])
      const all = mergePhrases(phrasesData || [], learnedData || [])
      setPhrases(phrasesData || [])
      setLearned(learnedData || [])
      setCategories(deriveCats(all))
      setLoading(false)
    }
    load()
  }, [])

  const all = mergePhrases(phrases, learned)

  const filtered = selectedCategory
    ? all.filter((p) => p.category === selectedCategory)
    : all

  const current = filtered[currentIndex] || null

  function handleCategoryChange(cat) {
    setSelectedCategory(cat)
    setCurrentIndex(0)
    setView('flashcard')
  }

  function handlePhraseAdded(newPhrase) {
    const updatedLearned = [...learned, newPhrase]
    setLearned(updatedLearned)
    const updatedAll = mergePhrases(phrases, updatedLearned)
    setCategories(deriveCats(updatedAll))
    setSelectedCategory(null)
    setCurrentIndex(updatedAll.length - 1)
    setView('flashcard')
  }

  function next() {
    setCurrentIndex((i) => (i + 1) % filtered.length)
  }

  function prev() {
    setCurrentIndex((i) => (i - 1 + filtered.length) % filtered.length)
  }

  return (
    <div className="app">
      <header>
        <h1>MandoMeow</h1>
        <nav>
          <button className={view === 'flashcard' ? 'active' : ''} onClick={() => setView('flashcard')}>
            Flashcards
          </button>
          <button
            className={view === 'log' ? 'active' : ''}
            onClick={() => {
              if (authenticated) {
                setView('log')
              } else {
                setShowGate(true)
              }
            }}
          >
            + Log Phrase
          </button>
        </nav>
      </header>

      <div className="layout">
        <CategoryFilter
          categories={categories}
          selected={selectedCategory}
          onChange={handleCategoryChange}
        />

        <main>
          {view === 'flashcard' && (
            <>
              {loading && <p className="status">Loading phrases...</p>}

              {!loading && current && (
                <div className="flashcard-area">
                  <Flashcard key={current.id + (current.audio_path || '')} phrase={current} />
                  <div className="nav-btns">
                    <button onClick={prev}>Prev</button>
                    <span>{currentIndex + 1} / {filtered.length}</span>
                    <button onClick={next}>Next</button>
                  </div>
                </div>
              )}

              {!loading && filtered.length === 0 && (
                <p className="status">No phrases found.</p>
              )}
            </>
          )}

          {view === 'log' && authenticated && (
            <ManualInput onAdded={handlePhraseAdded} existingCategories={categories} />
          )}
        </main>
      </div>

      {showGate && (
        <BirthdayGate
          onVerified={() => {
            setAuthenticated(true)
            setShowGate(false)
            setView('log')
          }}
          onDismiss={() => setShowGate(false)}
        />
      )}
    </div>
  )
}
