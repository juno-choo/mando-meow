export default function CategoryFilter({ categories, selected, onChange }) {
  return (
    <nav className="category-sidebar">
      <p className="sidebar-label">Category</p>
      <button
        className={selected === null ? 'active' : ''}
        onClick={() => onChange(null)}
      >
        All
      </button>
      {categories.map((cat) => (
        <button
          key={cat}
          className={selected === cat ? 'active' : ''}
          onClick={() => onChange(cat)}
        >
          {cat}
        </button>
      ))}
    </nav>
  )
}
