import { Link, useParams } from 'react-router-dom'

const documents = {
  'aviso-legal': {
    label: 'Información legal',
    title: 'Aviso legal',
    sections: [
      ['Titularidad', 'El titular actual y los datos identificativos, domicilio y número de identificación fiscal deberán completarse en la versión publicada antes del inicio de la actividad comercial.'],
      ['Objeto', 'Este sitio presenta la marca Majillo, sus proyectos y la información disponible sobre sus productos y servicios. El acceso y uso de la web implica la aceptación de estas condiciones.'],
      ['Responsabilidad', 'Majillo trabaja para mantener la información actualizada, aunque puede contener cambios, errores o interrupciones puntuales. El uso de los contenidos se realiza bajo la responsabilidad de cada visitante.'],
    ],
  },
  privacidad: {
    label: 'Tus datos',
    title: 'Política de privacidad',
    sections: [
      ['Qué datos tratamos', 'Solo trataremos los datos que nos facilites al contactar, registrarte o utilizar una funcionalidad de la plataforma, y únicamente cuando exista una finalidad legítima para hacerlo.'],
      ['Para qué los usamos', 'Usaremos los datos para responder a tus solicitudes, gestionar tu cuenta, prestar los servicios solicitados y mejorar la experiencia de Majillo. No venderemos tus datos.'],
      ['Tus derechos', 'Puedes solicitar acceso, rectificación, supresión, oposición, limitación o portabilidad de tus datos cuando corresponda. Los canales de contacto definitivos se publicarán junto con los datos legales del titular.'],
    ],
  },
  cookies: {
    label: 'Transparencia',
    title: 'Política de cookies',
    sections: [
      ['Qué son', 'Las cookies son pequeños archivos que ayudan a recordar preferencias y a que una web funcione correctamente.'],
      ['Cookies actuales', 'En esta primera versión utilizamos almacenamiento local del navegador para recordar la preferencia de tema, guardar el consentimiento de cookies y, cuando accedes al área privada, mantener la sesión de la aplicación.'],
      ['Control', 'Puedes borrar o bloquear estos datos desde la configuración de tu navegador. Si incorporamos cookies analíticas, publicitarias o de terceros, actualizaremos esta política y solicitaremos el consentimiento necesario.'],
    ],
  },
  condiciones: {
    label: 'Uso de la web',
    title: 'Condiciones de uso',
    sections: [
      ['Uso correcto', 'La web debe utilizarse de forma lícita, respetuosa y sin intentar alterar su funcionamiento, acceder a zonas no autorizadas o perjudicar a otros usuarios.'],
      ['Propiedad intelectual', 'Los textos, diseños, elementos gráficos y la identidad de Majillo están protegidos por la normativa aplicable. No se permite su reproducción o distribución sin autorización.'],
      ['Cambios', 'Estas condiciones podrán actualizarse cuando evolucione el proyecto, se incorporen nuevos servicios o cambien las obligaciones legales aplicables.'],
    ],
  },
} as const

export function LegalPage() {
  const { document } = useParams()
  const content = document && document in documents
    ? documents[document as keyof typeof documents]
    : documents['aviso-legal']

  return (
    <main className="legal-page">
      <Link className="auth-back legal-back" to="/">
        <span aria-hidden="true">←</span>
        Volver a Majillo
      </Link>
      <span className="eyebrow">{content.label}</span>
      <h1>{content.title}</h1>
      <p className="legal-notice">
        Documento informativo en preparación. Los datos legales definitivos se completarán
        antes del lanzamiento comercial.
      </p>
      <div className="legal-sections">
        {content.sections.map(([heading, text]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </section>
        ))}
      </div>
    </main>
  )
}
