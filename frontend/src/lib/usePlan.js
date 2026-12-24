import { useEffect, useState } from 'react'
import { vigenciaDelPlan } from './planPhishguard.js'
import { supabase } from './supabase.js'

export function usePlan(organizacionId) {
  const [plan, setPlan] = useState(null)

  useEffect(() => {
    if (!organizacionId) return undefined
    let activo = true
    supabase
      .from('organizaciones')
      .select('*')
      .eq('id', organizacionId)
      .maybeSingle()
      .then(({ data }) => {
        if (activo) setPlan({ id: organizacionId, vigencia: vigenciaDelPlan(data) })
      })
    return () => {
      activo = false
    }
  }, [organizacionId])

  return plan && plan.id === organizacionId ? plan.vigencia : null
}
