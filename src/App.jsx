import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import Flashcard from './components/Flashcard'
import CategoryFilter from './components/CategoryFilter'
import ManualInput from './components/ManualInput'
import './App.css'

export default function App() {
  const [phrases, setPhrases] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('flashcard') // 'flashcard' | 'log'

  useEffect(() => {
    async function loadPhrases() {
      const { data, error } = await supabase.from('phrases').select('*').order('id')
      if (!error && data) {
        setPhrases(data)
        const cats = [...new Set(data.map((p) => p.category).filter(Boolean))]
        setCategories(cats.sort())
      }
      setLoading(false)
    }
    loadPhrases()
  }, [])

  const filtered = selectedCategory
    ? phrases.filter((p) => p.category === selectedCategory)
    : phrases

  const current = filtered[currentIndex] || null

  function handleCategoryChange(cat) {
    setSelectedCategory(cat)
    setCurrentIndex(0)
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
          <button className={view === 'log' ? 'active' : ''} onClick={() => setView('log')}>
            Log
          </button>
        </nav>
      </header>

      {view === 'flashcard' && (
        <>
          <CategoryFilter
            categories={categories}
            selected={selectedCategory}
            onChange={handleCategoryChange}
          />

          {loading && <p className="status">Loading phrases...</p>}

          {!loading && current && (
            <div className="flashcard-area">
              <Flashcard key={current.id} phrase={current} />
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

      {view === 'log' && <ManualInput />}
    </div>
  )
}
