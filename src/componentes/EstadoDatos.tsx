import { useDatos } from '../datos/almacen.ts'
import { useIdioma } from '../i18n/contexto.ts'

/** Si todavía no hay imágenes, o no se han podido leer, lo dice; el resto de la página sigue igual. */
export function EstadoDatos() {
  const { fase, reintenta } = useDatos()
  const { t } = useIdioma()
  if (fase !== 'sin-datos' && fase !== 'error') return null
  return (
    <section className="px-(--margen) py-16">
      <p role="status" className="max-w-[32ch] font-titular text-subtitulo leading-snug">
        {t(fase === 'error' ? 'datos.error' : 'datos.sinDatos')}
      </p>
      {fase === 'error' && (
        <button type="button" className="boton mt-6" onClick={reintenta}>
          {t('datos.reintentar')}
        </button>
      )}
    </section>
  )
}
