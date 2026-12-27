import { Link } from 'react-router-dom'

export function HomePage() {
  return (
    <main>
      <section className="hero">
        <div>
          <span className="eyebrow">Hecho para crecer contigo</span>
          <h1>Ideas que se convierten en algo muy tuyo.</h1>
          <p>
            Estamos preparando Majillo: una marca cercana para crear productos con
            personalidad, cuidar cada detalle y construir algo que dure.
          </p>
          <div className="hero-actions">
            <a className="button" href="#propuesta">Conócenos</a>
            <Link className="button secondary" to="/admin/login">Área privada</Link>
          </div>
        </div>
        <div className="hero-card" aria-label="Presentación de Majillo">
          <div className="hero-card-content">
            <span className="eyebrow">Desde la familia</span>
            <strong>majillo</strong>
            <span>Una identidad propia.</span>
          </div>
        </div>
      </section>
      <section className="section-grid" id="propuesta">
        <article className="feature-card">
          <span className="eyebrow">01</span>
          <h2>Cuidadoso</h2>
          <p>Seleccionamos cada producto y cada acabado pensando en el resultado final.</p>
        </article>
        <article className="feature-card">
          <span className="eyebrow">02</span>
          <h2>Cercano</h2>
          <p>Hablamos claro, escuchamos lo que necesitas y buscamos la solución adecuada.</p>
        </article>
        <article className="feature-card">
          <span className="eyebrow">03</span>
          <h2>Con futuro</h2>
          <p>Empezamos sencillo, pero con una base preparada para crecer contigo.</p>
        </article>
      </section>
    </main>
  )
}
