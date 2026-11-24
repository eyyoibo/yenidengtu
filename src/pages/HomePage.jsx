import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { formatNumber } from '../lib/format'
import Loading from '../components/Loading'

export default function HomePage() {
  const [settings, setSettings] = useState({
    event_title: 'GTÜ Döngü Pazarı',
    active_term: '2026 Kış Pazarı',
    monthly_scholarship_tl: 3000,
  })
  const [metrics, setMetrics] = useState({
    donated: 0, water: 0, co2: 0, waste: 0,
  })
  const [loading, setLoading] = useState(true)

  async function loadMetrics() {
    if (!supabase) return
    const { data: settingRows } = await supabase
      .from('settings')
      .select('*')
      .eq('id', 1)
      .limit(1)
    if (settingRows?.[0]) setSettings(settingRows[0])

    const activeTerm = settingRows?.[0]?.active_term || settings.active_term
    const { data: sales } = await supabase
      .from('sales')
      .select('total_price, quantity, categories(weight_gr, water_lt, co2_kg)')
      .eq('term_name', activeTerm)

    const totals = (sales || []).reduce((acc, sale) => {
      const category = sale.categories
      const quantity = Number(sale.quantity || 0)
      acc.donated += Number(sale.total_price || 0)
      acc.water += Number(category?.water_lt || 0) * quantity
      acc.co2 += Number(category?.co2_kg || 0) * quantity
      acc.waste += Number(category?.weight_gr || 0) * quantity
      return acc
    }, { donated: 0, water: 0, co2: 0, waste: 0 })
    setMetrics(totals)
  }

  useEffect(() => {
    let channel
    async function start() {
      await loadMetrics()
      setLoading(false)
      if (supabase) {
        channel = supabase
          .channel('public-sales-live')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, loadMetrics)
          .subscribe()
      }
    }
    start()
    return () => {
      if (channel) supabase.removeChannel(channel)
    }
  }, [])

  if (loading) return <Loading label="Canlı sayaç hazırlanıyor..." />

  const scholarshipCount = settings.monthly_scholarship_tl > 0
    ? metrics.donated / Number(settings.monthly_scholarship_tl)
    : 0

  const cards = [
    { label: 'Toplanan Toplam Bağış', value: `${formatNumber(metrics.donated)} TL` },
    { label: 'Karşılanan Öğrenci Bursu', value: `${formatNumber(scholarshipCount, scholarshipCount % 1 === 0 ? 0 : 1)} ay` },
    { label: 'Kurtarılan Su', value: `${formatNumber(metrics.water)} L` },
    { label: 'Önlenen Karbon Ayak İzi', value: `${formatNumber(metrics.co2, 1)} kg CO₂e` },
    { label: 'Çöpe Gitmeyen Eşya', value: `${formatNumber(metrics.waste / 1000, 1)} kg` },
  ]

  return (
    <main className="relative min-h-screen bg-paper px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <Link
        to="/admin"
        aria-label="Yönetim"
        className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 hover:text-forest"
      >
        <Settings className="h-5 w-5" />
      </Link>

      <header className="mx-auto max-w-[1600px] pr-14">
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-forest">
          {settings.active_term}
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-charcoal sm:text-4xl lg:text-5xl">
          {settings.event_title}
        </h1>
      </header>

      {!isSupabaseConfigured && (
        <div className="mx-auto mt-6 max-w-[1600px] rounded-md border border-earth/30 bg-white px-4 py-3 text-sm text-charcoal">
          Supabase yapılandırılmadı. <code>.env</code> dosyasını <code>.env.example</code> dosyasına göre doldurun.
        </div>
      )}

      <section className="mx-auto mt-8 grid max-w-[1600px] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <article key={card.label} className="min-h-44 rounded-lg border border-gray-200 bg-white p-5 sm:p-6 lg:flex lg:min-h-64 lg:flex-col lg:justify-between">
            <p className="text-sm font-semibold leading-snug text-gray-600">{card.label}</p>
            <p className="mt-5 break-words text-3xl font-bold tracking-tight text-forest lg:text-4xl">
              {card.value}
            </p>
          </article>
        ))}
      </section>
    </main>
  )
}
