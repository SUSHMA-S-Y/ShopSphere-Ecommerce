import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Dumbbell,
  Home,
  Laptop,
  Shirt,
  Smartphone,
  Sparkles,
  Watch,
} from 'lucide-react'
import { useStore } from '../context/store'

const ICON_MAP = {
  Laptop,
  Shirt,
  Smartphone,
  Home,
  Sparkles,
  Dumbbell,
  BookOpen,
  Watch,
}

function CategorySection() {
  const { categories } = useStore()

  return (
    <section id="categories" className="border-t border-slate-100 bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Departments
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Shop by Category
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 transition-colors hover:text-blue-800"
          >
            View All Categories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((category) => {
            const Icon = ICON_MAP[category.icon] || Laptop
            return (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                className="group flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-3.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
              >
                <div
                  className={`relative mb-3 flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl ${
                    category.tileBg || 'bg-slate-100'
                  }`}
                >
                  {category.image ? (
                    <>
                      <img
                        src={category.image}
                        alt={category.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-white/95 text-slate-700 shadow-sm transition-colors group-hover:border-blue-700 group-hover:bg-blue-700 group-hover:text-white">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                    </>
                  ) : (
                    <span className="flex flex-col items-center justify-center transition-transform duration-300 group-hover:scale-110">
                      <Icon className="h-9 w-9" strokeWidth={1.6} />
                    </span>
                  )}
                </div>
                <h3 className="text-xs font-semibold leading-tight text-slate-900 group-hover:text-blue-700 sm:text-[13px]">
                  {category.name}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">{category.itemCount}</p>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default CategorySection
