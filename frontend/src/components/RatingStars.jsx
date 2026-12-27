import { Star } from 'lucide-react'

const SIZE_CLASSES = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
}

function RatingStars({ rating = 0, reviewCount, showValue = false, size = 'sm' }) {
  const starSize = SIZE_CLASSES[size] || SIZE_CLASSES.sm
  const roundedRating = Math.round(rating * 2) / 2

  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={`Rated ${rating.toFixed(1)} out of 5 stars`}
    >
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((index) => {
          const isFilled = roundedRating >= index
          const isHalf = !isFilled && roundedRating >= index - 0.5

          return (
            <span key={index} className="relative inline-flex">
              <Star className={`${starSize} text-slate-200 fill-slate-200`} />
              {(isFilled || isHalf) && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: isHalf ? '50%' : '100%' }}
                >
                  <Star className={`${starSize} text-amber-400 fill-amber-400`} />
                </span>
              )}
            </span>
          )
        })}
      </div>

      {showValue && (
        <span className="ml-0.5 text-xs font-semibold text-slate-800 tabular-nums">
          {rating.toFixed(1)}
        </span>
      )}

      {typeof reviewCount === 'number' && (
        <span className="text-xs text-slate-500 tabular-nums">
          ({reviewCount.toLocaleString()})
        </span>
      )}
    </div>
  )
}

export default RatingStars
