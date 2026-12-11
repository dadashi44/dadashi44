const SNOW_KEY = 'dadashi-snow'

/** The holiday dress is on from December 1 to January 14, then goes away by itself. */
export const isFestiveDate = (date = new Date()) =>
  date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 14)

/**
 * Seasonal decorations: `festive` switches the hat, garland, snow, snowy peaks
 * and the holiday favicon on; `snow` is the visitor's own on/off for the
 * falling snow, kept in localStorage. `?festive` forces the season on for
 * previews out of season.
 */
export const useSeason = () => {
  const route = useRoute()
  const festive = computed(() => isFestiveDate() || 'festive' in route.query)
  const snow = useState('snow', () => true)

  const setSnow = (value: boolean) => {
    snow.value = value
    if (import.meta.client) localStorage.setItem(SNOW_KEY, value ? 'on' : 'off')
  }

  const init = () => {
    if (import.meta.server) return
    snow.value = localStorage.getItem(SNOW_KEY) !== 'off'
  }

  return {festive, snow, setSnow, init}
}
