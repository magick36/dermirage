import { useDatos } from '../datos/almacen.ts'
import { useIdioma } from '../i18n/contexto.ts'

/** Solo en el portátil y mientras no haya datos reales: que nadie confunda el ejemplo con el TFG. */
export function BandaEjemplo() {
  const { ejemplo } = useDatos()
  const { t } = useIdioma()
  return ejemplo ? (
    <p className="banda-ejemplo">
      {t('datos.ejemplo')}
    </p>
  ) : null
}
