import { REGION_DE, type Region, type Zona } from '../datos/vocabulario.ts'
import { useIdioma } from '../i18n/contexto.ts'

/** «Cara» o, si es una región entera, «Cabeza y cuello». */
export function useNombreZona() {
  const { t } = useIdioma()
  return (z: Zona) => (z in REGION_DE && z !== 'trunk' && z !== 'acral' ? t(`zona.${z as keyof typeof REGION_DE}`) : t(`region.${z as Region}`))
}
