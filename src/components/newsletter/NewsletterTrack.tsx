'use client'
import { useEffect, useRef } from 'react'
import { track } from '@/lib/track'

/**
 * Sends the GA4 event `newsletter_signup` (action only, plus where on the site the form was) when its form is
 * submitted. Never sends the address. Only fires when analytics is loaded and consented (see track()).
 */
export default function NewsletterTrack({ placement }: { placement: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const onSubmit = () => track('newsletter_signup', { placement })
    form.addEventListener('submit', onSubmit)
    return () => form.removeEventListener('submit', onSubmit)
  }, [placement])
  return <span ref={ref} hidden />
}
