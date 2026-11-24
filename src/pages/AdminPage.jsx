import { useEffect, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Copy, Download, LogOut, Pencil, Search, Trash2 } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { formatNumber, slugify } from '../lib/format'
import Loading from '../components/Loading'
import PlaceholderImage from '../components/PlaceholderImage'

const emptyCategory = {
  name: '', slug: '', price_band: 20, weight_gr: 0, water_lt: 0,
  co2_kg: 0, description: '', image_url: '', is_active: true,
}

function SearchField({ value, onChange, placeholder }) {
  return (
    <div className="flex h-11 min-w-0 items-center gap-2 rounded-md border border-gray-300 bg-white px-3 focus-within:border-forest focus-within:ring-2 focus-within:ring-forest/10">
      <Search className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
      <input
        className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-charcoal outline-none placeholder:text-gray-400"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type="search"
      />
    </div>
  )
}

export default function AdminPage() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    if (!supabase) {
      setSession(null)
      return
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!isSupabaseConfigured) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4">
        <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-6">
          <h1 className="text-xl font-bold">Yönetim paneli yapılandırılmadı</h1>
          <p className="mt-2 text-sm text-gray-600">Supabase ortam değişkenlerini ekleyip uygulamayı yeniden başlatın.</p>
        </div>
      </main>
    )
  }

  if (session === undefined) return <Loading label="Oturum kontrol ediliyor..." />
  if (!session) return <LoginPanel />
  return <AdminPanel onLogout={() => supabase.auth.signOut()} />
}

function LoginPanel() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    supabase.auth.signInWithPassword({ email, password }).then(({ error: authError }) => {
      if (authError) setError(authError.message)
      setBusy(false)
    })
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-6 sm:p-8">
        <h1 className="text-2xl font-bold">Yönetici Girişi</h1>
        <p className="mt-1 text-sm text-gray-500">GTÜ Döngü Pazarı yönetim paneli</p>
        <label className="mt-6 block text-sm font-semibold">E-posta
          <input className="field mt-2" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="mt-4 block text-sm font-semibold">Şifre
          <input className="field mt-2" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button className="button-primary mt-6 w-full" disabled={busy}>{busy ? 'Giriş yapılıyor...' : 'Giriş Yap'}</button>
      </form>
    </main>
  )
}

function AdminPanel({ onLogout }) {
  const [tab, setTab] = useState('cash')
  const tabs = [
    ['cash', 'Hızlı Kasa'],
    ['categories', 'Kategori & QR'],
    ['settings', 'Dönem & Rapor'],
  ]
  return (
    <main className="min-h-screen bg-paper px-3 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold sm:text-2xl">Yönetim Paneli</h1>
          <button onClick={onLogout} className="button-secondary flex items-center gap-2" title="Çıkış Yap">
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Çıkış Yap</span>
          </button>
        </header>
        <nav className="mt-5 grid grid-cols-3 gap-2 rounded-lg border border-gray-200 bg-white p-1" aria-label="Yönetim sekmeleri">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`min-h-11 rounded-md px-2 text-sm font-semibold ${tab === id ? 'bg-forest text-white' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-5">
          {tab === 'cash' && <CashTab />}
          {tab === 'categories' && <CategoriesTab />}
          {tab === 'settings' && <SettingsTab />}
        </div>
      </div>
    </main>
  )
}

function CashTab() {
  const [categories, setCategories] = useState([])
  const [sales, setSales] = useState([])
  const [settings, setSettings] = useState(null)
  const [search, setSearch] = useState('')
  const [band, setBand] = useState('all')
  const [quantities, setQuantities] = useState({})
  const [busyId, setBusyId] = useState(null)
  const [message, setMessage] = useState('')

  async function load() {
    const [categoryResult, settingsResult, salesResult] = await Promise.all([
      supabase.from('categories').select('*').eq('is_active', true).order('name'),
      supabase.from('settings').select('*').eq('id', 1).limit(1),
      supabase.from('sales').select('*, categories(name)').order('created_at', { ascending: false }).limit(10),
    ])
    setCategories(categoryResult.data || [])
    setSettings(settingsResult.data?.[0] || null)
    setSales(salesResult.data || [])
  }

  useEffect(() => { load() }, [])

  async function addSale(category) {
    const quantity = quantities[category.id] || 1
    setBusyId(category.id)
    setMessage('')
    const { error } = await supabase.from('sales').insert({
      term_name: settings?.active_term || '2026 Kış Pazarı',
      category_id: category.id,
      quantity,
      total_price: Number(category.price_band) * quantity,
    })
    if (error) setMessage(error.message)
    else setMessage(`${category.name} için ${quantity} adet satış eklendi.`)
    await load()
    setBusyId(null)
  }

  async function deleteSale(sale) {
    if (!window.confirm('Bu satış kaydını geri almak istediğinizden emin misiniz?')) return
    const { error } = await supabase.from('sales').delete().eq('id', sale.id)
    if (error) setMessage(error.message)
    await load()
  }

  const filtered = categories.filter((category) => {
    const matchesSearch = category.name.toLowerCase().includes(search.toLowerCase())
    const matchesBand = band === 'all' || String(category.price_band) === band
    return matchesSearch && matchesBand
  })

  return (
    <section>
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
          <SearchField value={search} onChange={setSearch} placeholder="Ürün ara..." />
          <input
            className="field"
            type="number"
            min="0"
            value={band === 'all' ? '' : band}
            onChange={(event) => setBand(event.target.value || 'all')}
            placeholder="Fiyat (TL)"
            aria-label="Fiyat bandı"
          />
        </div>

        {message && <p className="mt-3 rounded-md bg-gray-50 px-3 py-2 text-sm">{message}</p>}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((category) => (
            <article key={category.id} className="rounded-lg border border-gray-200 p-4">
              <div className="flex items-start gap-3">
                {category.image_url
                  ? <img className="h-16 w-16 rounded-md object-cover" src={category.image_url} alt="" />
                  : <PlaceholderImage compact />}
                <div className="min-w-0">
                  <h2 className="font-bold text-charcoal">{category.name}</h2>
                  <p className="mt-1 text-sm font-semibold text-forest">{category.price_band} TL</p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <label className="text-sm text-gray-600">Adet</label>
                <input
                  className="field w-20"
                  type="number"
                  min="1"
                  max="999"
                  value={quantities[category.id] || 1}
                  onChange={(e) => {
                    const value = Math.max(1, Math.floor(Number(e.target.value) || 1))
                    setQuantities({ ...quantities, [category.id]: value })
                  }}
                />
                <button
                  className="button-primary ml-auto"
                  onClick={() => addSale(category)}
                  disabled={busyId === category.id}
                >
                  Satış Ekle
                </button>
              </div>
            </article>
          ))}
        </div>
        {filtered.length === 0 && <p className="py-10 text-center text-sm text-gray-500">Eşleşen aktif kategori bulunamadı.</p>}
      </div>

      <div className="mt-5 rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="font-bold">Son 10 Satış</h2>
        <div className="mt-3 divide-y divide-gray-100">
          {sales.map((sale) => (
            <div key={sale.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{sale.categories?.name || 'Silinmiş kategori'}</p>
                <p className="mt-1 text-xs text-gray-500">{sale.quantity} adet · {formatNumber(sale.total_price)} TL · {sale.term_name}</p>
              </div>
              <button onClick={() => deleteSale(sale)} className="button-secondary flex shrink-0 items-center gap-1 px-3" title="Satışı geri al">
                <Trash2 className="h-4 w-4" />
                Geri Al
              </button>
            </div>
          ))}
          {sales.length === 0 && <p className="py-6 text-sm text-gray-500">Henüz satış kaydı yok.</p>}
        </div>
      </div>
    </section>
  )
}

function CategoriesTab() {
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(emptyCategory)
  const [editingId, setEditingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  async function load() {
    const { data } = await supabase.from('categories').select('*').order('created_at', { ascending: false })
    setCategories(data || [])
  }

  useEffect(() => { load() }, [])

  function changeName(value) {
    setForm((current) => ({
      ...current,
      name: value,
      slug: editingId ? current.slug : slugify(value),
    }))
  }

  async function uploadImage(file) {
    if (!file) return
    setBusy(true)
    const safeName = `${Date.now()}-${slugify(file.name)}`
    const { error: uploadError } = await supabase.storage.from('product-images').upload(safeName, file, { upsert: false })
    if (uploadError) {
      setMessage(uploadError.message)
      setBusy(false)
      return
    }
    const { data } = supabase.storage.from('product-images').getPublicUrl(safeName)
    setForm((current) => ({ ...current, image_url: data.publicUrl }))
    setBusy(false)
  }

  async function saveCategory(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const payload = {
      ...form,
      price_band: Number(form.price_band),
      weight_gr: Number(form.weight_gr),
      water_lt: Number(form.water_lt),
      co2_kg: Number(form.co2_kg),
    }
    const response = editingId
      ? await supabase.from('categories').update(payload).eq('id', editingId)
      : await supabase.from('categories').insert(payload)
    if (response.error) setMessage(response.error.message)
    else {
      setMessage(editingId ? 'Kategori güncellendi.' : 'Kategori eklendi.')
      setForm(emptyCategory)
      setEditingId(null)
      await load()
    }
    setBusy(false)
  }

  function editCategory(category) {
    setEditingId(category.id)
    setForm({ ...category })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function toggleActive(category) {
    await supabase.from('categories').update({ is_active: !category.is_active }).eq('id', category.id)
    await load()
  }

  async function deleteCategory(category) {
    if (!window.confirm(`${category.name} kategorisini kalıcı olarak silmek istediğinizden emin misiniz?`)) return
    await supabase.from('categories').delete().eq('id', category.id)
    await load()
  }

  const filtered = categories.filter((category) =>
    category.name.toLowerCase().includes(search.toLowerCase()))

  function downloadQr(category) {
    const canvas = document.querySelector(`[data-qr-id="${category.id}"] canvas`)
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${category.slug}-qr.png`
      link.click()
      URL.revokeObjectURL(url)
    })
  }

  async function copyLink(category) {
    const url = `${window.location.origin}/urun/${category.slug}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(category.id)
      window.setTimeout(() => setCopiedId(null), 1800)
    } catch {
      setMessage('Bağlantı kopyalanamadı. Lütfen tarayıcı izinlerini kontrol edin.')
    }
  }

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
      <form onSubmit={saveCategory} className="h-fit rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        <h2 className="font-bold">{editingId ? 'Kategori Düzenle' : 'Yeni Ürün Grubu'}</h2>
        <div className="mt-4 space-y-3">
          <label className="block text-sm font-semibold">Ürün adı
            <input className="field mt-1" value={form.name} onChange={(e) => changeName(e.target.value)} required />
          </label>
          <label className="block text-sm font-semibold">URL slug
            <input className="field mt-1" value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} required />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-semibold">Fiyat bandı
              <input
                className="field mt-1"
                type="number"
                min="0"
                value={form.price_band}
                onChange={(e) => setForm({ ...form, price_band: e.target.value })}
                required
              />
            </label>
            <label className="text-sm font-semibold">Ağırlık (gr)
              <input className="field mt-1" type="number" min="0" value={form.weight_gr} onChange={(e) => setForm({ ...form, weight_gr: e.target.value })} required />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-semibold">Su (L)
              <input className="field mt-1" type="number" min="0" value={form.water_lt} onChange={(e) => setForm({ ...form, water_lt: e.target.value })} required />
            </label>
            <label className="text-sm font-semibold">Karbon (kg)
              <input className="field mt-1" type="number" step="0.1" min="0" value={form.co2_kg} onChange={(e) => setForm({ ...form, co2_kg: e.target.value })} required />
            </label>
          </div>
          <label className="block text-sm font-semibold">Açıklama
            <textarea className="field min-h-24 resize-y" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <label className="block text-sm font-semibold">Fotoğraf
            <input className="field mt-1 px-2 py-2" type="file" accept="image/*" onChange={(e) => uploadImage(e.target.files?.[0])} />
          </label>
          {form.image_url && <img src={form.image_url} alt="" className="h-24 w-full rounded-md object-cover" />}
        </div>
        {message && <p className="mt-3 rounded-md bg-gray-50 p-3 text-sm">{message}</p>}
        <div className="mt-4 flex gap-2">
          {editingId && (
            <button type="button" className="button-secondary" onClick={() => { setEditingId(null); setForm(emptyCategory) }}>İptal</button>
          )}
          <button className="button-primary flex-1" disabled={busy}>
            {editingId ? 'Değişiklikleri Kaydet' : 'Kategori Ekle'}
          </button>
        </div>
      </form>

      <div className="min-w-0 rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        <SearchField value={search} onChange={setSearch} placeholder="Kategori ara..." />
        <div className="mt-4 space-y-3">
          {filtered.map((category) => {
            const url = `${window.location.origin}/urun/${category.slug}`
            return (
              <article key={category.id} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 rounded-md border border-gray-200 p-3 sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:items-center">
                <div data-qr-id={category.id} className="flex justify-center">
                  <QRCodeCanvas value={url} size={96} level="M" marginSize={1} className="h-16 w-16 sm:h-24 sm:w-24" />
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-bold">{category.name}</h3>
                  <p className="mt-1 text-sm text-gray-500">{category.price_band} TL · {category.is_active ? 'Aktif' : 'Pasif'}</p>
                  <p className="mt-1 truncate text-xs text-gray-400">{url}</p>
                </div>
                <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1 sm:justify-end">
                  <button onClick={() => downloadQr(category)} className="button-secondary flex items-center gap-1 px-3" title="QR indir">
                    <Download className="h-4 w-4" />
                    QR İndir
                  </button>
                  <button onClick={() => copyLink(category)} className="button-secondary flex items-center gap-1 px-3" title="Ürün bağlantısını kopyala">
                    <Copy className="h-4 w-4" />
                    {copiedId === category.id ? 'Kopyalandı' : 'Bağlantı'}
                  </button>
                  <button onClick={() => editCategory(category)} className="button-secondary px-3" title="Düzenle"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => toggleActive(category)} className="button-secondary px-3">{category.is_active ? 'Pasife Al' : 'Aktifleştir'}</button>
                  <button onClick={() => deleteCategory(category)} className="button-secondary px-3 text-red-700" title="Sil"><Trash2 className="h-4 w-4" /></button>
                </div>
              </article>
            )
          })}
          {filtered.length === 0 && <p className="py-8 text-center text-sm text-gray-500">Kategori bulunamadı.</p>}
        </div>
      </div>
    </section>
  )
}

function SettingsTab() {
  const [form, setForm] = useState({
    event_title: '',
    active_term: '',
    monthly_scholarship_tl: 3000,
    methodology_note: '',
  })
  const [terms, setTerms] = useState([])
  const [selectedTerm, setSelectedTerm] = useState('all')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    async function load() {
      const [settingsResult, termsResult] = await Promise.all([
        supabase.from('settings').select('*').eq('id', 1).limit(1),
        supabase.from('sales').select('term_name').order('term_name'),
      ])
      if (settingsResult.data?.[0]) setForm(settingsResult.data[0])
      setTerms([...new Set((termsResult.data || []).map((row) => row.term_name).filter(Boolean))])
    }
    load()
  }, [])

  async function saveSettings(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const { error } = await supabase.from('settings').update({
      event_title: form.event_title,
      active_term: form.active_term,
      monthly_scholarship_tl: Number(form.monthly_scholarship_tl),
      methodology_note: form.methodology_note,
    }).eq('id', 1)
    setMessage(error ? error.message : 'Dönem ayarları kaydedildi.')
    setBusy(false)
  }

  async function downloadCsv() {
    let query = supabase
      .from('sales')
      .select('term_name, quantity, total_price, created_at, categories(name, weight_gr, water_lt, co2_kg)')
      .order('created_at', { ascending: false })
    if (selectedTerm !== 'all') query = query.eq('term_name', selectedTerm)
    const { data, error } = await query
    if (error) {
      setMessage(error.message)
      return
    }

    const rows = data || []
    const totals = rows.reduce((acc, row) => {
      const category = row.categories || {}
      const quantity = Number(row.quantity || 0)
      acc.sales += Number(row.total_price || 0)
      acc.weight += Number(category.weight_gr || 0) * quantity
      acc.water += Number(category.water_lt || 0) * quantity
      acc.co2 += Number(category.co2_kg || 0) * quantity
      return acc
    }, { sales: 0, weight: 0, water: 0, co2: 0 })

    const escapeCsv = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csvRows = [
      ['GreenMetric Raporu', selectedTerm === 'all' ? 'Tüm zamanlar' : selectedTerm],
      [],
      ['Toplam Bagis (TL)', totals.sales],
      ['Etki Kutulanmayan Esya (kg)', totals.weight / 1000],
      ['Su Tasarrufu (L)', totals.water],
      ['Karbon Tasarrufu (kg CO2e)', totals.co2],
      [],
      ['Donem', 'Kategori', 'Adet', 'Toplam Fiyat (TL)', 'Tarih'],
      ...rows.map((row) => [
        row.term_name,
        row.categories?.name || '',
        row.quantity,
        row.total_price,
        row.created_at,
      ]),
    ]
    const csv = csvRows.map((row) => row.map(escapeCsv).join(',')).join('\r\n')
    const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `greenmetric-${selectedTerm === 'all' ? 'tum-donemler' : slugify(selectedTerm)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <form onSubmit={saveSettings} className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        <h2 className="font-bold">Dönem Ayarları</h2>
        <div className="mt-4 space-y-3">
          <label className="block text-sm font-semibold">Etkinlik adı
            <input className="field mt-1" value={form.event_title || ''} onChange={(e) => setForm({ ...form, event_title: e.target.value })} required />
          </label>
          <label className="block text-sm font-semibold">Aktif dönem
            <input className="field mt-1" value={form.active_term || ''} onChange={(e) => setForm({ ...form, active_term: e.target.value })} required />
          </label>
          <label className="block text-sm font-semibold">Aylık burs tutarı (TL)
            <input className="field mt-1" type="number" min="1" value={form.monthly_scholarship_tl || ''} onChange={(e) => setForm({ ...form, monthly_scholarship_tl: e.target.value })} required />
          </label>
          <label className="block text-sm font-semibold">Metodoloji notu
            <textarea className="field min-h-28 resize-y" value={form.methodology_note || ''} onChange={(e) => setForm({ ...form, methodology_note: e.target.value })} required />
          </label>
        </div>
        {message && <p className="mt-3 rounded-md bg-gray-50 p-3 text-sm">{message}</p>}
        <button className="button-primary mt-4 w-full" disabled={busy}>{busy ? 'Kaydediliyor...' : 'Ayarları Kaydet'}</button>
      </form>

      <div className="h-fit rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
        <h2 className="font-bold">GreenMetric Raporu</h2>
        <p className="mt-2 text-sm leading-6 text-gray-500">Dönem satışlarını ve toplam çevresel etki özetini CSV dosyası olarak indirin.</p>
        <label className="mt-4 block text-sm font-semibold">Rapor dönemi
          <input
            className="field mt-1"
            value={selectedTerm === 'all' ? '' : selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value.trim() || 'all')}
            placeholder="Tüm zamanlar"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={selectedTerm === 'all' ? 'button-primary px-3' : 'button-secondary px-3'}
            onClick={() => setSelectedTerm('all')}
          >
            Tüm zamanlar
          </button>
          {terms.map((term) => (
            <button
              type="button"
              key={term}
              className={selectedTerm === term ? 'button-primary px-3' : 'button-secondary px-3'}
              onClick={() => setSelectedTerm(term)}
            >
              {term}
            </button>
          ))}
        </div>
        <button onClick={downloadCsv} className="button-primary mt-4 flex w-full items-center justify-center gap-2">
          <Download className="h-4 w-4" />
          CSV Raporunu İndir
        </button>
      </div>
    </section>
  )
}
