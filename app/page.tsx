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

export default function Home() {
  const [listings, setListings] = useState<Listing[]>([])
  const [message, setMessage] = useState('Chargement...')

  useEffect(() => {
    supabase
      .from('listings')
      .select('id,title,price,city,category,condition,listing_images(url,position)')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          setMessage('Erreur : ' + error.message)
        } else {
          setListings((data ?? []) as Listing[])
          setMessage(data && data.length > 0 ? '' : 'Aucune annonce pour le moment.')
        }
      })
  }, [])

  return (
    <main className="mx-auto max-w-5xl p-6">
      <header className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-green-700">[Nom de l’app]</h1>
        <nav className="flex gap-4 items-center">
          <a href="/login">Connexion</a>
          <a href="/vendre" className="rounded-full bg-green-700 text-white px-5 py-2">
            Vendre
          </a>
        </nav>
      </header>

      <h2 className="text-xl font-semibold mb-4">Annonces récentes</h2>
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