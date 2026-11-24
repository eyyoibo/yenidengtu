export default function Loading({ label = 'Yükleniyor...' }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4">
      <p className="text-sm font-medium text-gray-600">{label}</p>
    </main>
  )
}
