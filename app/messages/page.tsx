'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

type Conversation = {
  id: string
  buyer_id: string
  seller_id: string
  created_at: string
  listings: { title: string } | null
}

type Last = {
  conversation_id: string
  body: string
  created_at: string
}

export default function Inbox() {
  const [userId, setUserId] = useState<string | null>(null)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [last, setLast] = useState<Record<string, Last>>({})
  const [info, setInfo] = useState('Chargement...')

  useEffect(() => {
    async function load() {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) {
        setInfo('Connecte-toi d’abord sur /login')
        return
      }
      setUserId(auth.user.id)

      const { data, error } = await supabase
        .from('conversations')
        .select('id,buyer_id,seller_id,created_at,listings(title)')
      if (error) {
        setInfo('Erreur : ' + error.message)
        return
      }

      const convs = (data ?? []) as unknown as Conversation[]
      setConversations(convs)
      if (convs.length === 0) {
        setInfo('Aucune conversation pour le moment.')
        return
      }
      setInfo('')

      const { data: msgs } = await supabase
        .from('messages')
        .select('conversation_id,body,created_at')
        .in('conversation_id', convs.map((c) => c.id))
        .order('created_at', { ascending: false })
        .limit(500)

      const map: Record<string, Last> = {}
      for (const m of (msgs ?? []) as Last[]) {
        if (!map[m.conversation_id]) map[m.conversation_id] = m
      }
      setLast(map)
    }
    load()
  }, [])

  const sorted = [...conversations].sort((a, b) => {
    const da = last[a.id]?.created_at ?? a.created_at
    const db = last[b.id]?.created_at ?? b.created_at
    return db.localeCompare(da)
  })

  return (
    <main className="mx-auto max-w-xl p-6">
      <a href="/" className="text-green-700">← Retour aux annonces</a>
      <h1 className="mt-3 mb-4 text-2xl font-bold">Mes messages</h1>

      {info && <p>{info}</p>}

      <div className="space-y-3">
        {sorted.map((c) => {
          const l = last[c.id]
          return (
            <a
              key={c.id}
              href={`/messages/${c.id}`}
              className="block rounded-xl border bg-white p-4 hover:bg-gray-50"
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold">{c.listings?.title ?? 'Annonce'}</p>
                <span className="rounded-lg bg-gray-100 px-2 py-1 text-xs">
                  {c.seller_id === userId ? 'Tu es le vendeur' : 'Tu es l’acheteur'}
                </span>
              </div>
              <p className="mt-1 truncate text-gray-600">
                {l ? l.body : 'Aucun message pour le moment'}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                {new Date(l?.created_at ?? c.created_at).toLocaleString('fr-FR', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </p>
            </a>
          )
        })}
      </div>
    </main>
  )
}