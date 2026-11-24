import { Recycle } from 'lucide-react'

export default function PlaceholderImage({ name, compact = false }) {
  return (
    <div className={`flex items-center justify-center rounded-lg border border-gray-200 bg-paper text-forest ${compact ? 'h-20 w-20' : 'h-52 w-full'}`}>
      <div className="text-center">
        <Recycle className={compact ? 'mx-auto h-7 w-7' : 'mx-auto h-14 w-14'} />
        {!compact && name && <p className="mt-2 text-sm font-semibold">{name}</p>}
      </div>
    </div>
  )
}
