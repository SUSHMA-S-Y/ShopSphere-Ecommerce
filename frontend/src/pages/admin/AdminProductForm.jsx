import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Trash2, Upload } from 'lucide-react'
import {
  createAdminProduct,
  deleteProductImage,
  fetchAdminCategories,
  fetchAdminProduct,
  updateAdminProduct,
  uploadProductImage,
} from '../../api/admin'
import { extractApiError, extractFieldErrors } from '../../api/errors'
import { useStore } from '../../context/store'
import AdminLayout from '../../components/admin/AdminLayout'

function AdminProductForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const { showToast } = useStore()

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [errors, setErrors] = useState({})
  const [images, setImages] = useState([])

  const [form, setForm] = useState({
    name: '',
    brand: '',
    sku: '',
    category_id: '',
    price: '',
    discount_price: '',
    stock_quantity: '0',
    is_available: true,
    is_featured: false,
    description: '',
  })

  useEffect(() => {
    let active = true
    fetchAdminCategories({ page_size: 50 }).then((data) => {
      if (active) setCategories(data.results || [])
    })

    if (isEdit) {
      fetchAdminProduct(id)
        .then((p) => {
          if (!active) return
          setForm({
            name: p.name || '',
            brand: p.brand || '',
            sku: p.sku || '',
            category_id: p.category_id || '',
            price: p.price || '',
            discount_price: p.discount_price || '',
            stock_quantity: String(p.stock_quantity ?? 0),
            is_available: Boolean(p.is_available),
            is_featured: Boolean(p.is_featured),
            description: p.description || '',
          })
          setImages(p.images || [])
          // Match category slug to id when API returns slug
          if (!p.category_id && p.category) {
            fetchAdminCategories({ page_size: 50 }).then((cData) => {
              const matched = (cData.results || []).find((c) => c.slug === p.category)
              if (active && matched) {
                setForm((prev) => ({ ...prev, category_id: String(matched.id) }))
              }
            })
          }
        })
        .catch((err) => {
          if (active) showToast(extractApiError(err, 'Product not found.'))
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }

    return () => {
      active = false
    }
  }, [id, isEdit, showToast])

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      const payload = {
        name: form.name.trim(),
        brand: form.brand.trim(),
        sku: form.sku.trim(),
        category_id: Number(form.category_id),
        price: form.price,
        discount_price: form.discount_price === '' ? null : form.discount_price,
        stock_quantity: Number(form.stock_quantity),
        is_available: form.is_available,
        is_featured: form.is_featured,
        description: form.description,
      }

      if (isEdit) {
        await updateAdminProduct(id, payload)
        showToast('Product updated successfully', 'success')
      } else {
        const created = await createAdminProduct(payload)
        showToast('Product created! You can now upload images.', 'success')
        navigate(`/admin/products/${created.id}/edit`, { replace: true })
      }
    } catch (err) {
      setErrors(extractFieldErrors(err))
      showToast(extractApiError(err, 'Please fix validation errors and retry.'))
    } finally {
      setSaving(false)
    }
  }

  async function handleImageUpload(event) {
    const file = event.target.files?.[0]
    if (!file || !isEdit) return
    setUploading(true)
    try {
      const uploaded = await uploadProductImage(id, file, images.length === 0, form.name)
      setImages((prev) => [...prev, uploaded])
      showToast('Image uploaded', 'success')
    } catch (err) {
      showToast(extractApiError(err, 'Image upload failed.'))
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  async function handleDeleteImage(imageId) {
    try {
      await deleteProductImage(id, imageId)
      setImages((prev) => prev.filter((img) => img.id !== imageId))
      showToast('Image removed')
    } catch (err) {
      showToast(extractApiError(err, 'Could not remove image.'))
    }
  }

  const inputCls = (field) =>
    `h-10 w-full rounded-xl border bg-white px-3 text-sm focus:outline-none focus:ring-2 ${
      errors[field]
        ? 'border-rose-400 focus:ring-rose-100'
        : 'border-slate-200 focus:border-blue-600 focus:ring-blue-100'
    }`

  return (
    <AdminLayout
      title={isEdit ? 'Edit Product' : 'Add Product'}
      subtitle={isEdit ? 'Update details, stock, and gallery images.' : 'Create a new catalog product.'}
      actions={
        <Link
          to="/admin/products"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
          Loading product...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Product Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  className={inputCls('name')}
                />
                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Brand</label>
                <input
                  value={form.brand}
                  onChange={(e) => setField('brand', e.target.value)}
                  className={inputCls('brand')}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">SKU *</label>
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setField('sku', e.target.value)}
                  className={inputCls('sku')}
                />
                {errors.sku && <p className="mt-1 text-xs text-rose-600">{errors.sku}</p>}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Category *
                </label>
                <select
                  required
                  value={form.category_id}
                  onChange={(e) => setField('category_id', e.target.value)}
                  className={inputCls('category_id')}
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.category_id && (
                  <p className="mt-1 text-xs text-rose-600">{errors.category_id}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Stock Quantity *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  value={form.stock_quantity}
                  onChange={(e) => setField('stock_quantity', e.target.value)}
                  className={inputCls('stock_quantity')}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Price ($) *
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={form.price}
                  onChange={(e) => setField('price', e.target.value)}
                  className={inputCls('price')}
                />
                {errors.price && <p className="mt-1 text-xs text-rose-600">{errors.price}</p>}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Discount Price ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.discount_price}
                  onChange={(e) => setField('discount_price', e.target.value)}
                  placeholder="Optional"
                  className={inputCls('discount_price')}
                />
                {errors.discount_price && (
                  <p className="mt-1 text-xs text-rose-600">{errors.discount_price}</p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_available}
                  onChange={(e) => setField('is_available', e.target.checked)}
                  className="h-4 w-4 rounded accent-blue-700"
                />
                Available for sale
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setField('is_featured', e.target.checked)}
                  className="h-4 w-4 rounded accent-blue-700"
                />
                Featured on homepage
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Create Product'}
            </button>
          </form>

          {/* Image Upload Panel */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4">
            <h2 className="font-display text-base font-bold text-slate-900">Product Images</h2>
            {!isEdit ? (
              <p className="mt-2 text-xs text-slate-500">
                Save the product first, then upload gallery images directly here.
              </p>
            ) : (
              <>
                <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40">
                  {uploading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
                  ) : (
                    <Upload className="h-6 w-6 text-slate-400" />
                  )}
                  <span className="mt-2 text-xs font-semibold text-slate-700">
                    {uploading ? 'Uploading...' : 'Click to upload image'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploading}
                    className="sr-only"
                  />
                </label>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {images.map((img) => (
                    <div
                      key={img.id}
                      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                    >
                      <img src={img.image} alt={img.alt_text} className="aspect-square w-full object-cover" />
                      {img.is_primary && (
                        <span className="absolute left-1.5 top-1.5 rounded bg-blue-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Primary
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteImage(img.id)}
                        aria-label="Delete image"
                        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-white/95 text-rose-600 shadow-sm hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </AdminLayout>
  )
}

export default AdminProductForm
