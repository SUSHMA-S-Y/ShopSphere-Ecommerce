import { Link } from 'react-router-dom'

function Logo({ dark = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl'

  return (
    <Link to="/" className="group inline-flex items-center gap-2.5 shrink-0 focus:outline-none">
      <span
        className={`flex ${iconSize} items-center justify-center rounded-xl bg-blue-700 text-white transition-transform duration-200 group-hover:scale-105`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 8h12l-1 11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 8Z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          <circle cx="12" cy="14" r="2.2" />
        </svg>
      </span>
      <span
        className={`font-display ${textSize} font-extrabold tracking-tight ${
          dark ? 'text-white' : 'text-slate-900'
        }`}
      >
        Shop<span className={dark ? 'text-blue-400' : 'text-blue-700'}>Sphere</span>
      </span>
    </Link>
  )
}

export default Logo
