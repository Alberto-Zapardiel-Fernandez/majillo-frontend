import { Link, useParams } from 'react-router-dom'

const documents = {
  'aviso-legal': {
    label: 'Información legal',
    title: 'Aviso legal',
    sections: [
      ['Titularidad', 'Titular: [NOMBRE COMPLETO O DENOMINACIÓN SOCIAL]. Domicilio: [DOMICILIO LEGAL]. NIF/CIF: [IDENTIFICACIÓN FISCAL]. Correo de contacto: [EMAIL LEGAL]. Estos datos deben completarse antes de publicar la web con finalidad comercial.'],
      ['Objeto', 'Este sitio presenta la marca Majillo, sus proyectos y la información disponible sobre sus productos y servicios. El acceso y uso de la web implica la aceptación de este aviso legal y del resto de políticas enlazadas.'],
      ['Condiciones de acceso', 'El acceso a la web es gratuito, salvo el coste de la conexión contratado por cada usuario. La persona visitante se compromete a utilizar los contenidos de forma lícita, diligente y respetuosa con los derechos de terceros.'],
      ['Propiedad intelectual', 'Los textos, diseños, elementos gráficos, logotipo, código y demás contenidos de esta web pertenecen a Majillo o se utilizan con autorización. No podrán reproducirse, distribuirse o transformarse sin autorización previa, salvo los usos permitidos por la ley.'],
      ['Responsabilidad', 'Majillo trabaja para mantener la información actualizada, aunque puede haber cambios, errores o interrupciones puntuales. No se garantiza la disponibilidad permanente ni la ausencia absoluta de elementos dañinos, sin perjuicio de las obligaciones legales aplicables.'],
      ['Contacto', 'Para cualquier consulta relacionada con este aviso legal, utiliza [EMAIL LEGAL]. Los datos entre corchetes son campos de publicación que deben sustituirse antes del lanzamiento comercial.'],
    ],
  },
  privacidad: {
    label: 'Tus datos',
    title: 'Política de privacidad',
    sections: [
      ['Responsable', 'Responsable: [NOMBRE COMPLETO O DENOMINACIÓN SOCIAL]. NIF/CIF: [IDENTIFICACIÓN FISCAL]. Domicilio: [DOMICILIO LEGAL]. Contacto para privacidad: [EMAIL LEGAL].'],
      ['Qué datos tratamos', 'Podemos tratar los datos que facilites al contactar, crear una cuenta, utilizar el área privada o solicitar información: datos identificativos, contacto, credenciales protegidas, preferencias y datos necesarios para prestar el servicio. No solicitaremos datos especialmente protegidos salvo que exista una base legal y una necesidad concreta.'],
      ['Finalidades y bases legales', 'Usaremos los datos para responder solicitudes, gestionar cuentas, prestar servicios y cumplir obligaciones legales, sobre la base de la ejecución de una relación, el consentimiento, el cumplimiento de obligaciones legales o el interés legítimo cuando corresponda. La analítica y comunicaciones comerciales opcionales requerirán consentimiento.'],
      ['Conservación', 'Conservaremos los datos durante el tiempo necesario para cada finalidad y, después, bloqueados durante los plazos legales de posibles responsabilidades. Los plazos concretos se definirán junto con el servicio y la obligación aplicable.'],
      ['Destinatarios y proveedores', 'Podrán acceder a los datos proveedores tecnológicos que actúen siguiendo instrucciones de Majillo, como hosting, correo, autenticación o pagos cuando se incorporen. Se documentarán los proveedores definitivos, sus ubicaciones y las garantías aplicables antes de activar cada servicio.'],
      ['Transferencias internacionales', 'Si algún proveedor trata datos fuera del Espacio Económico Europeo, se aplicarán las garantías exigidas por la normativa, como una decisión de adecuación o cláusulas contractuales tipo cuando corresponda.'],
      ['Tus derechos', 'Puedes solicitar acceso, rectificación, supresión, oposición, limitación o portabilidad, y retirar consentimientos cuando proceda, escribiendo a [EMAIL LEGAL]. También puedes reclamar ante la Agencia Española de Protección de Datos.'],
    ],
  },
  cookies: {
    label: 'Transparencia',
    title: 'Política de cookies',
    sections: [
      ['Qué son', 'Las cookies y tecnologías similares son pequeños archivos o identificadores que permiten recordar preferencias, mantener sesiones y medir el uso de una web. Esta política también cubre el almacenamiento local cuando se utiliza con una finalidad equivalente.'],
      ['Tecnologías necesarias', 'Majillo utiliza almacenamiento local para recordar el tema visual, guardar la elección de consentimiento y mantener funciones de sesión del área privada. Estas tecnologías son necesarias para las funciones solicitadas y no se utilizan para publicidad personalizada.'],
      ['Analítica y terceros', 'La analítica, publicidad, remarketing y otros servicios no esenciales solo se activarán después de obtener un consentimiento explícito. Actualmente no hay un proveedor analítico activo. Cuando se incorpore uno, se identificará aquí junto con su finalidad, duración y proveedor.'],
      ['Cómo gestionar tu elección', 'Puedes aceptar solo las tecnologías necesarias, configurar las categorías opcionales o aceptar todas las disponibles mediante el panel de preferencias. Puedes cambiar la elección desde “Preferencias de cookies” en el footer.'],
      ['Configuración del navegador', 'También puedes borrar o bloquear datos desde la configuración de tu navegador. El bloqueo de tecnologías necesarias puede impedir el acceso o funcionamiento de algunas partes de la web.'],
      ['Actualizaciones', 'Esta política se actualizará cuando cambien las tecnologías utilizadas, los proveedores o la normativa aplicable.'],
    ],
  },
  condiciones: {
    label: 'Uso de la web',
    title: 'Condiciones de uso',
    sections: [
      ['Aceptación', 'El acceso y uso de esta web implica la lectura y aceptación de estas condiciones. Si no estás de acuerdo, debes abstenerte de utilizar las funcionalidades que no puedas aceptar.'],
      ['Uso correcto', 'La web debe utilizarse de forma lícita, respetuosa y sin intentar alterar su funcionamiento, acceder a zonas no autorizadas, introducir código dañino o perjudicar a otros usuarios.'],
      ['Área privada', 'Las credenciales son personales y deben mantenerse protegidas. La persona usuaria debe comunicar cualquier acceso no autorizado y no puede compartir ni utilizar cuentas ajenas.'],
      ['Propiedad intelectual', 'Los textos, diseños, elementos gráficos, código y la identidad de Majillo están protegidos por la normativa aplicable. No se permite su reproducción o distribución sin autorización.'],
      ['Servicios y compras', 'Las condiciones específicas de productos, pedidos, precios, envíos, devoluciones y pagos se mostrarán de forma separada antes de activar la tienda online. Estas condiciones generales no sustituyen la información precontractual exigible.'],
      ['Cambios y vigencia', 'Estas condiciones podrán actualizarse cuando evolucione el proyecto, se incorporen nuevos servicios o cambien las obligaciones legales aplicables. La versión publicada será la vigente para cada acceso.'],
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
        Esta información explica de forma clara cómo funciona actualmente Majillo.
        Los campos entre corchetes deben sustituirse por los datos definitivos antes
        del lanzamiento comercial.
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
