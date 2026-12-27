import { Link } from 'react-router-dom'

export function AboutPage() {
  return (
    <main className="about-page">
      <section className="about-hero">
        <div>
          <span className="eyebrow">El comienzo de algo propio</span>
          <h1>No venimos de lejos. Venimos de cerca.</h1>
          <p>
            Majillo nace de una familia, de una forma de hacer las cosas y de las ganas
            de convertir una idea sencilla en una marca con personalidad.
          </p>
        </div>
        <div className="about-mark" aria-label="Identidad de Majillo">
          <span>MA</span>
          <strong>Desde aquí.</strong>
          <small>Con intención.</small>
        </div>
      </section>

      <section className="about-intro">
        <span className="eyebrow">Todavía estamos empezando</span>
        <h2>Y eso también forma parte de la historia.</h2>
        <p>
          No queremos inventar una trayectoria que aún no existe. Queremos construirla
          contigo, paso a paso, cuidando lo que hacemos hoy para que mañana siga
          teniendo sentido.
        </p>
      </section>

      <section className="about-values" aria-label="Valores de Majillo">
        <article className="feature-card">
          <span className="eyebrow">01 / Cercanía</span>
          <h2>Hablar claro</h2>
          <p>Escuchar antes de ofrecer y tratar cada proyecto como algo importante.</p>
        </article>
        <article className="feature-card">
          <span className="eyebrow">02 / Cuidado</span>
          <h2>Hacerlo bien</h2>
          <p>Prestar atención a los detalles que convierten algo correcto en algo especial.</p>
        </article>
        <article className="feature-card">
          <span className="eyebrow">03 / Futuro</span>
          <h2>Crecer con sentido</h2>
          <p>Empezar sencillo, aprender rápido y construir una base preparada para más.</p>
        </article>
      </section>

      <section className="about-cta">
        <span className="eyebrow">Este es el primer capítulo</span>
        <h2>Quédate cerca. Lo mejor todavía se está haciendo.</h2>
        <Link className="button" to="/#contacto">Hablemos</Link>
      </section>
    </main>
  )
}
