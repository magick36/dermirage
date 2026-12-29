/**
 * Las palabras que entiende el buscador, en castellano y en inglés a la vez (da igual el
 * idioma de la web). Sin tildes ni mayúsculas, y en singular: los plurales y las erratas
 * de una letra se entienden solos. Para añadir un sinónimo basta con escribirlo aquí.
 */
import type { Lesion, Sexo, TipoLote, Zona } from '../datos/vocabulario.ts'

export const LESION: Record<Lesion, string[]> = {
  nv: ['nevus', 'nevo', 'nevi', 'naevus', 'naevi', 'nv', 'lunar', 'mole', 'nevus melanocitico', 'nevo melanocitico', 'melanocytic nevus', 'melanocytic naevus', 'melanocytic nevi', 'melanocytic naevi', 'beauty mark'],
  mel: ['melanoma', 'mel', 'melanoma maligno', 'malignant melanoma', 'melanoma in situ', 'lentigo maligno', 'lentigo maligna'],
  bcc: ['carcinoma basocelular', 'basocelular', 'basalioma', 'epitelioma basocelular', 'carcinoma de celulas basales', 'celulas basales', 'basal cell carcinoma', 'basal cell cancer', 'basal cell', 'basal', 'bcc', 'cbc'],
  akiec: ['queratosis actinica', 'keratosis actinica', 'actinica', 'queratosis solar', 'actinic keratosis', 'actinic keratoses', 'actinic', 'solar keratosis', 'solar keratoses', 'enfermedad de bowen', 'bowens disease', 'bowen disease', 'bowen', 'bowens', 'carcinoma intraepitelial', 'intraepithelial carcinoma', 'akiec', 'ak'],
  bkl: ['queratosis benigna', 'queratosis seborreica', 'keratosis seborreica', 'seborreica', 'verruga seborreica', 'benign keratosis', 'benign keratoses', 'seborrheic keratosis', 'seborrheic keratoses', 'seborrhoeic keratosis', 'seborrhoeic keratoses', 'seborrheic', 'seborrhoeic', 'seborrheic wart', 'queratosis liquenoide', 'lichenoid keratosis', 'lichen planus like keratosis', 'lentigo solar', 'solar lentigo', 'lentigo', 'lentigines', 'mancha de la edad', 'mancha de edad', 'age spot', 'liver spot', 'bkl', 'sk'],
  df: ['dermatofibroma', 'df', 'histiocitoma', 'histiocitoma fibroso', 'fibrous histiocytoma', 'histiocytoma'],
  vasc: ['lesion vascular', 'vascular lesion', 'vascular', 'vasc', 'angioma', 'hemangioma', 'haemangioma', 'angioqueratoma', 'angiokeratoma', 'granuloma piogeno', 'granuloma piogenico', 'pyogenic granuloma', 'punto rubi', 'cherry angioma', 'hemorragia', 'hemorrhage', 'haemorrhage'],
}

/** Palabras que pueden ser varias lesiones: se pregunta cuál. */
export const VARIAS: [string[], Lesion[]][] = [
  [['queratosis', 'keratosis', 'keratoses'], ['akiec', 'bkl']],
  [['mancha solar', 'mancha de sol', 'sun spot', 'sunspot'], ['bkl', 'akiec']],
  [['carcinoma'], ['bcc', 'akiec']],
  [['cancer', 'cancer de piel', 'skin cancer', 'maligna', 'maligno', 'malignant'], ['mel', 'bcc', 'akiec']],
  [['benigna', 'benigno', 'benign'], ['nv', 'bkl', 'vasc', 'df']],
]

export const ZONA: Partial<Record<Zona, string[]>> = {
  head: ['cabeza', 'cabeza y cuello', 'head', 'head and neck'],
  face: ['cara', 'rostro', 'facial', 'frente', 'mejilla', 'nariz', 'labio', 'parpado', 'barbilla', 'menton', 'sien', 'pomulo', 'ceja', 'face', 'forehead', 'cheek', 'nose', 'lip', 'eyelid', 'chin', 'temple', 'eyebrow'],
  scalp: ['cuero cabelludo', 'coronilla', 'calva', 'scalp'],
  ear: ['oreja', 'lobulo', 'ear', 'earlobe'],
  neck: ['cuello', 'nuca', 'garganta', 'neck', 'nape', 'throat'],
  trunk: ['tronco', 'torso', 'costado', 'nalga', 'gluteo', 'culo', 'trunk', 'flank', 'buttock', 'bottom'],
  back: ['espalda', 'lumbar', 'lumbares', 'omoplato', 'omoplatos', 'back', 'shoulder blade'],
  chest: ['pecho', 'torax', 'seno', 'mama', 'escote', 'chest', 'breast', 'thorax'],
  abdomen: ['abdomen', 'barriga', 'vientre', 'tripa', 'ombligo', 'abdominal', 'belly', 'stomach', 'tummy', 'navel'],
  extremities: ['extremidad', 'extremity', 'extremities', 'limb'],
  'upper extremity': ['brazo', 'antebrazo', 'hombro', 'codo', 'axila', 'muneca', 'extremidad superior', 'extremidades superiores', 'miembro superior', 'arm', 'forearm', 'shoulder', 'elbow', 'armpit', 'wrist', 'upper extremity', 'upper extremities', 'upper limb'],
  'lower extremity': ['pierna', 'muslo', 'rodilla', 'pantorrilla', 'gemelo', 'espinilla', 'tobillo', 'cadera', 'extremidad inferior', 'extremidades inferiores', 'miembro inferior', 'leg', 'thigh', 'knee', 'calf', 'calves', 'shin', 'ankle', 'hip', 'lower extremity', 'lower extremities', 'lower limb'],
  acral: ['acral', 'palmas y plantas', 'palma y planta', 'palms and soles'],
  hand: ['mano', 'dedo', 'palma', 'hand', 'finger', 'palm', 'thumb'],
  foot: ['pie', 'planta', 'talon', 'dedo del pie', 'planta del pie', 'foot', 'feet', 'toe', 'sole', 'heel'],
  genital: ['genital', 'zona genital', 'pene', 'vulva', 'escroto', 'ingle', 'penis', 'scrotum', 'groin'],
}

export const SEXO: Record<Sexo, string[]> = {
  male: ['hombre', 'varon', 'masculino', 'senor', 'caballero', 'chico', 'nino', 'male', 'man', 'men', 'boy', 'gentleman'],
  female: ['mujer', 'femenino', 'femenina', 'senora', 'chica', 'nina', 'female', 'woman', 'women', 'girl', 'lady'],
}

/** Edad aproximada, solo si la frase no da un número. */
export const EDAD: [number, string[]][] = [
  [0, ['bebe', 'baby', 'recien nacido', 'newborn']],
  [10, ['nino', 'nina', 'boy', 'girl', 'child', 'children', 'kid', 'infantil']],
  [15, ['adolescente', 'teenager', 'teen']],
  [25, ['joven', 'young']],
  [75, ['mayor', 'anciano', 'anciana', 'viejo', 'vieja', 'old', 'older', 'elderly']],
]

export const TIPO: Record<TipoLote, string[]> = {
  real: ['real', 'autentica', 'de verdad'],
  sintetica: ['sintetica', 'sintetico', 'synthetic', 'generada', 'generated', 'artificial', 'ia', 'ai', 'fake', 'falsa'],
}

/** Palabras que acompañan y no cambian la búsqueda. */
export const RELLENO = `
  a al ante con de del desde e el ella en entre es esta este ha la las lo los me mi mis o para por que se segun su sus tiene tipo un una uno unos unas y
  an and any are as at by for from have her his in is it its my of on or some that the their this to with who
  ano anos edad age aged year years yo yr yrs old
  imagen foto fotografia dermatoscopia dermatoscopica image picture photo photograph dermoscopy dermoscopic dermatoscopy dermatoscopic
  lesion piel skin cuerpo body zona region parte lugar area part place site localizacion location
  paciente persona patient person people alguien someone humano human
  busca buscar buscame dame ensename muestra muestrame quiero ver find give me search show want see look looking
  izquierda izquierdo derecha derecho left right alta alto baja bajo superior inferior upper lower encima debajo
  posible sospechoso sospechosa possible suspicious
`

/** Palabras corrientes que se parecen a otra de las de arriba: no son una errata. */
export const NO_ES_ERRATA = `scale scaly heart hecho negro marca cuerda fuerte`

const NUMEROS: Record<string, number> = {}
const numera = (texto: string, desde: number, paso = 1) => texto.split(' ').forEach((p, i) => (NUMEROS[p] = desde + i * paso))
numera('diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve treinta', 10)
numera('cuarenta cincuenta sesenta setenta ochenta noventa', 40, 10)
numera('ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty', 10)
numera('thirty forty fifty sixty seventy eighty ninety', 30, 10)
/** «Sixties», «60s»: la mitad de la década. */
numera('twenties thirties forties fifties sixties seventies eighties nineties', 25, 10)
export { NUMEROS }

export const UNIDADES: Record<string, number> = Object.fromEntries(
  ['un|uno|one', 'dos|two', 'tres|three', 'cuatro|four', 'cinco|five', 'seis|six', 'siete|seven', 'ocho|eight', 'nueve|nine'].flatMap((p, i) =>
    p.split('|').map((u) => [u, i + 1]),
  ),
)
