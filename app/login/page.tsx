'use client'

import { useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  async function signUp() {
    const { error } = await supabase.auth.signUp({ email, password })
    setMessage(error ? 'Erreur : ' + error.message : 'Compte créé ! Tu peux maintenant te connecter.')
  }

  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setMessage('Erreur : ' + error.message)
    } else {
      window.location.href = '/'
    }
  }

  return (
    <main className="mx-auto max-w-sm p-8 space-y-4">
      <a href="/" className="text-green-700">← Retour aux annonces</a>
      <h1 className="text-2xl font-bold">Connexion</h1>
      <input
        className="w-full border rounded p-3"
        type="email"
        placeholder="Adresse e-mail"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        className="w-full border rounded p-3"
        type="password"
        placeholder="Mot de passe (6 caractères minimum)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <div className="flex gap-3">
        <button className="flex-1 rounded bg-green-700 text-white p-3" onClick={signIn}>
          Se connecter
        </button>
        <button className="flex-1 rounded border p-3" onClick={signUp}>
          Créer un compte
        </button>
      </div>
      <p>{message}</p>
    </main>
  )
}