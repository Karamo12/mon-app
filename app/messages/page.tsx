
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

type Listing = {
  id: string
  title: string
  price: number
  city: string | null
  category: string
  condition: string
  listing_images: { url: string; position: number }[]
}

const conditions: Record<string, string> = {
  new: 'Neuf',
  very_good: 'Très bon état',
  good: 'Bon état',
  worn: 'Usé',
}

const categoryChoices = [
  { value: 'all', label: 'Tout' },
  { value: 'phone', label: 'Téléphones' },
  { value: 'furniture', label: 'Meubles' },
]

export default function Home() {
  const [listings, setListings] = useState<Listing[]>([])
  const [message, setMessage] = useState('Chargement...')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  useEffect(() => {
    let cancelled = false

    const timer = setTimeout(async () => {
      let q = supabase
        .from('listings')
        .select('id,title,price,city,category,condition,listing_images(url,position)')
        .eq('status', 'active')
        .order('created_at', { ascending: false })

      if (category !== 'all') q = q.eq('category', category)
      if (query.trim()) q = q.ilike('title', `%${query.trim()}%`)
      if (minPrice) q = q.gte('price', Number(minPrice))
      if (maxPrice) q = q.lte('price', Number(maxPrice))

      const { data, error } = await q
      if (cancelled) return

      if (error) {
        setMessage('Erreur : ' + error.message)
        return
      }
      setListings((data ?? []) as Listing[])
      setMessage(data && data.length > 0 ? '' : 'Aucune annonce ne correspond.')
    }, 300)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, category, minPrice, maxPrice])

  return (
    <main className="mx-auto max-w-5xl p-6">
      <header className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-green-700">[Nom de l’app]</h1>
        <nav className="flex gap-4 items-center">
          <a href="/messages">Messages</a>
          <a href="/login">Connexion</a>
          <a href="/logout">Déconnexion</a>
          <a href="/vendre" className="rounded-full bg-green-700 text-white px-5 py-2">
            Vendre
          </a>
        </nav>
      </header>

      <input
        className="w-full rounded-xl border p-3 mb-4"
        placeholder="Rechercher un téléphone, un meuble…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        {categoryChoices.map((c) => (
          <button
            key={c.value}
            onClick={() => setCategory(c.value)}
            className={
              'rounded-full px-4 py-2 text-sm ' +
              (category === c.value ? 'bg-green-700 text-white' : 'bg-gray-100')
            }
          >
            {c.label}
          </button>
        ))}
        <input
          className="w-28 rounded-lg border p-2 text-sm"
          type="number"
          placeholder="Prix min"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
        />
        <input
          className="w-28 rounded-lg border p-2 text-sm"
          type="number"
          placeholder="Prix max"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
        />
      </div>

      <h2 className="text-xl font-semibold mb-4">Annonces</h2>
      {message && <p>{message}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {listings.map((l) => {
          const cover = [...l.listing_images].sort((a, b) => a.position - b.position)[0]
          return (
            <a key={l.id} href={`/annonce/${l.id}`} className="block space-y-1">
              {cover ? (
                <img
                  src={cover.url}
                  alt={l.title}
                  className="h-40 w-full rounded-xl object-cover"
                />
              ) : (
                <div className="h-40 rounded-xl bg-gray-200 flex items-center justify-center text-gray-500">
                  Pas de photo
                </div>
              )}
              <p className="font-semibold">{l.title}</p>
              <p className="font-bold text-green-700">{l.price.toLocaleString('fr-FR')}</p>
              <p className="text-sm text-gray-500">
                {l.city ?? 'Ville non précisée'} · {conditions[l.condition]}
              </p>
            </a>
          )
        })}
      </div>
    </main>
  )
}