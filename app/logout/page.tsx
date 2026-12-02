'use client'

import { useEffect } from 'react'
import { supabase } from '../../lib/supabase'

export default function Logout() {
  useEffect(() => {
    supabase.auth.signOut().then(() => {
      window.location.href = '/login'
    })
  }, [])

  return <main className="p-8">Déconnexion...</main>
}