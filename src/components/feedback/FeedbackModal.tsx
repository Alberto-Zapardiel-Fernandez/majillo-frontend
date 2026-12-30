import { useEffect, useState } from 'react'

export type FeedbackKind = 'success' | 'error' | 'info'

type FeedbackState = {
  kind: FeedbackKind
  message: string
}

const feedbackEvent = 'majillo:feedback'

export function showFeedback(kind: FeedbackKind, message: string) {
  window.dispatchEvent(new CustomEvent<FeedbackState>(feedbackEvent, { detail: { kind, message } }))
}

export function FeedbackModal() {
  const [feedback, setFeedback] = useState<FeedbackState | null>(null)

  useEffect(() => {
    const handleFeedback = (event: Event) => {
      setFeedback((event as CustomEvent<FeedbackState>).detail)
    }
    const handleApiError = (event: Event) => {
      const detail = (event as CustomEvent<{ status: number; message: string }>).detail
      window.setTimeout(() => {
        setFeedback({
          kind: 'error',
          message: `Error ${detail.status}: ${detail.message}`,
        })
      }, 0)
    }
    window.addEventListener(feedbackEvent, handleFeedback)
    window.addEventListener('majillo:api-error', handleApiError)
    return () => {
      window.removeEventListener(feedbackEvent, handleFeedback)
      window.removeEventListener('majillo:api-error', handleApiError)
    }
  }, [])

  if (!feedback) return null

  return (
    <div className="feedback-backdrop" role="presentation">
      <section className={`feedback-modal feedback-${feedback.kind}`} role="alertdialog" aria-modal="true" aria-labelledby="feedback-title">
        <span className="eyebrow">{feedback.kind === 'success' ? 'Correcto' : feedback.kind === 'error' ? 'Atención' : 'Información'}</span>
        <h2 id="feedback-title">{feedback.message}</h2>
        <button className="button" type="button" onClick={() => setFeedback(null)}>Confirmar</button>
      </section>
    </div>
  )
}
