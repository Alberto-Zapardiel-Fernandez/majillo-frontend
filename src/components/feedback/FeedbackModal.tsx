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
    window.addEventListener(feedbackEvent, handleFeedback)
    return () => window.removeEventListener(feedbackEvent, handleFeedback)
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
