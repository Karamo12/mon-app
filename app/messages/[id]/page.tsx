'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '../../../lib/supabase'

type Message = {
  id: string
  sender_id: string
  body: string
  created_at: string
}

export default function Conversation() {
  const { id } = useParams<{ id: string }>()
  const [userId, setUserId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [info, setInfo] = useState('Chargement...')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    let channel: ReturnType<typeof supabase.channel> | null = null

    async function init() {
      const { data: auth } = await supabase.auth.getUser()
      if (cancelled) return
      if (!auth.user) {
        setInfo('Connecte-toi d’abord sur /login')
        return
      }
      setUserId(auth.user.id)

      const { data, error } = await supabase
        .from('messages')
        .select('id,sender_id,body,created_at')
        .eq('conversation_id', id)
        .order('created_at', { ascending: true })
      if (cancelled) return

      if (error) {
        setInfo('Erreur : ' + error.message)
        return
      }
      setMessages(data ?? [])
      setInfo('')

      channel = supabase
        .channel('conv-' + id + '-' + Math.random().toString(36).slice(2))
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${id}`,
          },
          (payload) => {
            const m = payload.new as Message
            setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, m]))
          }
        )
        .subscribe()
    }

    init()
    return () => {
      cancelled = true
      if (channel) supabase.removeChannel(channel)
    }
  }, [id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send() {
    const body = text.trim()
    if (!body || !userId) return
    setText('')
    const { data, error } = await supabase
      .from('messages')
      .insert({ conversation_id: id, sender_id: userId, body })
      .select('id,sender_id,body,created_at')
      .single()
    if (error) {
      setInfo('Erreur : ' + error.message)
      return
    }
    setMessages((prev) => (prev.some((p) => p.id === data.id) ? prev : [...prev, data]))
  }

  return (
    <main className="mx-auto flex h-screen max-w-xl flex-col p-4">
      <a href="/" className="mb-3 text-green-700">← Retour aux annonces</a>
      <h1 className="mb-3 text-xl font-bold">Discussion</h1>

      <div className="flex-1 space-y-2 overflow-y-auto rounded-xl bg-gray-50 p-3">
        {info && <p>{info}</p>}
        {!info && messages.length === 0 && (
          <p className="text-gray-500">Écris ton premier message ci-dessous.</p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={'flex ' + (m.sender_id === userId ? 'justify-end' : 'justify-start')}
          >
            <p
              className={
                'max-w-[80%] rounded-2xl px-4 py-2 ' +
                (m.sender_id === userId ? 'bg-green-700 text-white' : 'bg-white border')
              }
            >
              {m.body}
            </p>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="mt-3 flex gap-2">
        <input
          className="flex-1 rounded-xl border p-3"
          placeholder="Ton message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') send()
          }}
        />
        <button className="rounded-xl bg-green-700 px-5 text-white" onClick={send}>
          Envoyer
        </button>
      </div>
    </main>
  )
}