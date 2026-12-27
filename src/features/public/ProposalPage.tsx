import { Link } from 'react-router-dom'

export function ProposalPage() {
  return (
    <main className="proposal-page">
      <section className="proposal-hero">
        <span className="eyebrow">La propuesta</span>
        <h1>Empezar sencillo. Hacerlo especial.</h1>
        <p>
          Majillo nace para crear productos con personalidad, seleccionados con criterio
          y preparados para acompañarte en algo que sientas realmente tuyo.
        </p>
      </section>

      <section className="proposal-section">
        <div>
          <span className="eyebrow">Cómo pensamos</span>
          <h2>Menos ruido. Más intención.</h2>
        </div>
        <div className="proposal-copy">
          <p>
            No queremos llenar una tienda de cosas sin más. Queremos construir una
            selección reconocible, explicar por qué está ahí y cuidar la experiencia
            desde el primer vistazo hasta el último detalle.
          </p>
          <p>
            Empezamos con una base pequeña y flexible para aprender qué funciona,
            escuchar a quienes confían en Majillo y crecer sin perder la cercanía.
          </p>
        </div>
      </section>

      <section className="proposal-steps" aria-label="La experiencia Majillo">
        <article className="feature-card">
          <span className="eyebrow">01 / Descubrir</span>
          <h2>Una selección con criterio</h2>
          <p>Productos y propuestas elegidos por su diseño, utilidad y capacidad de aportar algo.</p>
        </article>
        <article className="feature-card">
          <span className="eyebrow">02 / Elegir</span>
          <h2>Información clara</h2>
          <p>Queremos que decidir sea fácil: sin letra pequeña innecesaria y con respuestas honestas.</p>
        </article>
        <article className="feature-card">
          <span className="eyebrow">03 / Disfrutar</span>
          <h2>Un resultado cuidado</h2>
          <p>Cada pedido y cada interacción deben sentirse coherentes con la marca.</p>
        </article>
      </section>

      <section className="proposal-promise">
        <span className="eyebrow">Nuestro compromiso</span>
        <h2>La confianza se construye en los detalles pequeños.</h2>
        <div className="promise-list">
          <p><strong>Claridad.</strong> Decimos qué ofrecemos, cómo funciona y qué está por llegar.</p>
          <p><strong>Cercanía.</strong> Detrás de Majillo hay personas, no respuestas automáticas sin contexto.</p>
          <p><strong>Evolución.</strong> Escuchamos, medimos y mejoramos sin perder nuestra identidad.</p>
        </div>
      </section>

      <section className="proposal-cta">
        <h2>Estamos construyendo el primer capítulo.</h2>
        <p>Conoce el origen de Majillo y acompáñanos mientras crece.</p>
        <Link className="button" to="/conocenos">Conócenos</Link>
      </section>
    </main>
  )
}
