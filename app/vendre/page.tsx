'use client'

import { useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Vendre() {
  const [category, setCategory] = useState('phone')
  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [condition, setCondition] = useState('very_good')
  const [city, setCity] = useState('')
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function publish() {
    setLoading(true)
    setMessage('')

    const { data } = await supabase.auth.getUser()
    const user = data.user
    if (!user) {
      setMessage('Connecte-toi d’abord sur /login')
      setLoading(false)
      return
    }

    const { data: listing, error } = await supabase
      .from('listings')
      .insert({
        seller_id: user.id,
        category,
        title,
        description,
        price: Number(price),
        condition,
        city,
      })
      .select('id')
      .single()

    if (error || !listing) {
      setMessage('Erreur : ' + (error?.message ?? 'inconnue'))
      setLoading(false)
      return
    }

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const ext = file.name.split('.').pop() ?? 'jpg'
      const path = `${user.id}/${listing.id}-${i}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('listing-photos')
        .upload(path, file)
      if (uploadError) {
        setMessage('Annonce publiée, mais erreur photo : ' + uploadError.message)
        setLoading(false)
        return
      }

      const { data: pub } = supabase.storage.from('listing-photos').getPublicUrl(path)
      await supabase
        .from('listing_images')
        .insert({ listing_id: listing.id, url: pub.publicUrl, position: i })
    }

    setMessage('Annonce publiée !')
    setLoading(false)
  }

  return (
    <main className="mx-auto max-w-md p-8 space-y-4">
      <h1 className="text-2xl font-bold">Vendre un article</h1>

      <select className="w-full border rounded p-3" value={category}
        onChange={(e) => setCategory(e.target.value)}>
        <option value="phone">Téléphone</option>
        <option value="furniture">Meuble</option>
      </select>
      <input className="w-full border rounded p-3" placeholder="Titre"
        value={title} onChange={(e) => setTitle(e.target.value)} />
      <input className="w-full border rounded p-3" type="number" placeholder="Prix"
        value={price} onChange={(e) => setPrice(e.target.value)} />
      <select className="w-full border rounded p-3" value={condition}
        onChange={(e) => setCondition(e.target.value)}>
        <option value="new">Neuf</option>
        <option value="very_good">Très bon état</option>
        <option value="good">Bon état</option>
        <option value="worn">Usé</option>
      </select>
      <input className="w-full border rounded p-3" placeholder="Ville"
        value={city} onChange={(e) => setCity(e.target.value)} />
      <textarea className="w-full border rounded p-3" rows={4} placeholder="Description"
        value={description} onChange={(e) => setDescription(e.target.value)} />

      <div className="space-y-2">
        <label className="font-semibold">Photos (5 maximum)</label>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 5))}
        />
        <p className="text-sm text-gray-500">{files.length} photo(s) choisie(s)</p>
      </div>

      <button className="w-full rounded bg-green-700 text-white p-3 disabled:opacity-50"
        onClick={publish} disabled={loading}>
        {loading ? 'Publication...' : 'Publier l’annonce'}
      </button>
      <p>{message}</p>
    </main>
  )
}