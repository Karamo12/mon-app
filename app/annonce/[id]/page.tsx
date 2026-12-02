'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '../../../lib/supabase'

type Listing = {
  id: string
  seller_id: string
  title: string
  description: string | null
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

const categories: Record<string, string> = {
  phone: 'Téléphone',
  furniture: 'Meuble',
}

export default function Annonce() {
  const { id } = useParams<{ id: string }>()
  const [listing, setListing] = useState<Listing | null>(null)
  const [current, setCurrent] = useState(0)
  const [message, setMessage] = useState('Chargement...')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    supabase
      .from('listings')
      .select('id,seller_id,title,description,price,city,category,condition,listing_images(url,position)')
      .eq('id', id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setMessage('Annonce introuvable.')
        } else {
          setListing(data as Listing)
          setMessage('')
        }
      })
  }, [id])

  if (!listing) {
    return <main className="p-8">{message}</main>
  }

  const images = [...listing.listing_images].sort((a, b) => a.position - b.position)

  const contactSeller = async () => {
    setNotice('')
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) {
      window.location.href = '/login'
      return
    }
    if (auth.user.id === listing.seller_id) {
      setNotice('C’est ton annonce : tu ne peux pas t’écrire à toi-même.')
      return
    }

    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', listing.id)
      .eq('buyer_id', auth.user.id)
      .maybeSingle()

    let conversationId = existing?.id as string | undefined

    if (!conversationId) {
      const { data: created, error } = await supabase
        .from('conversations')
        .insert({
          listing_id: listing.id,
          buyer_id: auth.user.id,
          seller_id: listing.seller_id,
        })
        .select('id')
        .single()
      if (error || !created) {
        setNotice('Erreur : ' + (error?.message ?? 'inconnue'))
        return
      }
      conversationId = created.id
    }

    window.location.href = `/messages/${conversationId}`
  }

  return (
    <main className="mx-auto max-w-5xl p-6">
      <a href="/" className="text-green-700">← Retour aux annonces</a>

      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div className="space-y-3">
          {images.length > 0 ? (
            <>
              <img
                src={images[current].url}
                alt={listing.title}
                className="h-96 w-full rounded-2xl object-cover"
              />
              <div className="flex gap-2">
                {images.map((img, i) => (
                  <img
                    key={img.url}
                    src={img.url}
                    alt=""
                    onClick={() => setCurrent(i)}
                    className={
                      'h-16 w-16 cursor-pointer rounded-lg object-cover ' +
                      (i === current ? 'ring-2 ring-green-700' : '')
                    }
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-96 items-center justify-center rounded-2xl bg-gray-200 text-gray-500">
              Pas de photo
            </div>
          )}
        </div>

        <div className="space-y-4">
          <p className="text-3xl font-bold text-green-700">
            {listing.price.toLocaleString('fr-FR')}
          </p>
          <h1 className="text-2xl font-semibold">{listing.title}</h1>
          <div className="flex gap-2 text-sm">
            <span className="rounded-lg bg-gray-100 px-3 py-1">
              {categories[listing.category]}
            </span>
            <span className="rounded-lg bg-gray-100 px-3 py-1">
              {conditions[listing.condition]}
            </span>
          </div>
          <p className="text-gray-500">{listing.city ?? 'Ville non précisée'}</p>
          <p className="whitespace-pre-line">{listing.description}</p>
          <button
            className="w-full rounded-xl bg-green-700 p-3 text-white"
            onClick={contactSeller}
          >
            Envoyer un message
          </button>
          {notice && <p>{notice}</p>}
        </div>
      </div>
    </main>
  )
}