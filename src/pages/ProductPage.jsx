import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Droplets, Package, Scale, Cloud } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { formatNumber } from '../lib/format'
import PlaceholderImage from '../components/PlaceholderImage'
import Loading from '../components/Loading'

export default function ProductPage() {
  const { slug } = useParams()
  const [category, setCategory] = useState(null)
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      if (!supabase) {
        setLoading(false)
        return
      }
      const [categoryResult, settingsResult] = await Promise.all([
        supabase.from('categories').select('*').eq('slug', slug).limit(1),
        supabase.from('settings').select('methodology_note').eq('id', 1).limit(1),
      ])
      setCategory(categoryResult.data?.[0] || null)
      setSettings(settingsResult.data?.[0] || null)
      setLoading(false)
    }
    load()
  }, [slug])

  if (loading) return <Loading label="Ürün bilgisi yükleniyor..." />

  if (!category) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4">
        <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-6 text-center">
          <h1 className="text-xl font-bold">Ürün bulunamadı</h1>
          <Link className="button-primary mt-5 inline-flex items-center justify-center" to="/">Ana sayfaya dön</Link>
        </div>
      </main>
    )
  }

  const metrics = [
    { icon: Scale, label: 'Ağırlık', value: `${formatNumber(category.weight_gr)} gr`, color: 'text-forest' },
    { icon: Droplets, label: 'Su tasarrufu', value: `${formatNumber(category.water_lt)} L`, color: 'text-sky-700' },
    { icon: Cloud, label: 'Karbon tasarrufu', value: `${formatNumber(category.co2_kg, 1)} kg CO₂e`, color: 'text-earth' },
  ]

  return (
    <main className="min-h-screen bg-paper px-4 py-6">
      <article className="mx-auto w-full max-w-md overflow-hidden rounded-lg border border-gray-200 bg-white">
        {category.image_url
          ? <img src={category.image_url} alt={category.name} className="h-52 w-full object-cover" />
          : <PlaceholderImage name={category.name} />}

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-2xl font-bold text-charcoal">{category.name}</h1>
            <span className="shrink-0 rounded-full bg-forest px-3 py-1.5 text-sm font-bold text-white">
              {category.price_band} TL
            </span>
          </div>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            {category.description || 'Bu ürünü yeniden kullanarak kaynakların tüketilmesini önlüyorsunuz.'}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-3">
            {metrics.map(({ icon: Icon, label, value, color }) => (
              <div key={label} className="flex min-h-20 items-center gap-4 rounded-md border border-gray-200 p-4">
                <Icon className={`h-6 w-6 shrink-0 ${color}`} />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
                  <p className="mt-1 text-lg font-bold text-charcoal">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-6 border-t border-gray-200 pt-4 text-xs leading-5 text-gray-500">
            {settings?.methodology_note || 'Çevresel tasarruf değerleri ortalama literatür verilerine göre yaklaşık hesaplanmıştır.'}
          </p>

          <Link to="/" className="button-primary mt-5 flex w-full items-center justify-center gap-2">
            <Package className="h-4 w-4" />
            Canlı Etki Sayacını Gör
          </Link>
        </div>
      </article>
    </main>
  )
}
