import { Search, X } from 'lucide-react'

function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search products by name or brand...',
  className = '',
  id = 'catalog-search',
}) {
  function handleFormSubmit(event) {
    event.preventDefault()
    if (onSubmit) onSubmit(value)
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className={`relative flex h-11 items-center overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 ${className}`}
    >
      <Search className="ml-3.5 h-4 w-4 shrink-0 text-slate-400" />
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-full flex-1 bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="mr-1.5 inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      )}
      {onSubmit && (
        <button
          type="submit"
          className="h-full shrink-0 bg-blue-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
        >
          Search
        </button>
      )}
    </form>
  )
}

export default SearchBar
