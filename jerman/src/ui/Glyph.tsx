import type { LangkahId } from '../lib/types'
/** Gambar mekanik tiap permainan, dari balok yang sama. */
const D: Record<LangkahId, [string, string][]> = {
  kenal: [['w', 'M5 9H39V35H5Z'], ['b', 'M10 14H20V24H10Z'], ['i', 'M24 15H34V18H24ZM24 21H34V24H24ZM10 28H34V31H10Z']],
  artikel: [['b', 'M4 22H14V38H4Z'], ['r', 'M17 22H27V38H17Z'], ['g', 'M30 22H40V38H30Z'], ['h', 'M17 26H27V27.4H17ZM17 31H27V32.4H17ZM32.2 26h2v2h-2ZM36 26h2v2h-2ZM32.2 31h2v2h-2ZM36 31h2v2h-2Z'], ['w', 'M15 5H29V16H15Z']],
  jamak: [['w', 'M4 16H18V32H4Z'], ['y', 'M22 5H36V21H22ZM22 25H36V41H22Z'], ['i', 'M36 11H40V15H36ZM36 31H40V35H36Z']],
  regel: [['w', 'M7 5H37V39H7Z'], ['i', 'M12 12H26V15H12ZM12 20H32V22H12ZM12 26H32V28H12ZM12 32H24V34H12Z']],
  satz: [['i', 'M2 33H42V37H2Z'], ['w', 'M4 20H14V33H4Z'], ['i', 'M16 14H26V33H16Z'], ['w', 'M28 20H40V33H28Z']],
  endung: [['i', 'M12 3H32V41H12Z'], ['w', 'M15 15H29V29H15Z'], ['s', 'M18 6H26V11H18ZM18 33H26V38H18Z']],
  hoeren: [['w', 'M4 14H40V38H4Z'], ['i', 'M8 19H22V33H8ZM26 20H36V23H26ZM26 27H36V30H26Z'], ['i', 'M32 4H34V14H32Z']],
  werk: [['w', 'M3 15H20V31H3Z'], ['b', 'M20 15H41V31H20V27H25V19H20Z']],
  fehler: [['w', 'M3 14H19L15 22L20 31H3Z'], ['w', 'M23 14H41V31H24L19 22Z']],
  gespraech: [['i', 'M3 6H27V21H12L7 27V21H3Z'], ['w', 'M17 24H41V37H37V42L31 37H17Z']],
  lesen: [['w', 'M4 5H40V39H4Z'], ['s', 'M9 11H35V14H9ZM9 29H35V32H9Z'], ['i', 'M9 18H35V25H9Z']],
  schreiben: [['w', 'M5 8H31V39H5Z'], ['s', 'M10 15H26V17H10ZM10 22H26V24H10Z'], ['i', 'M36 4L41 9L23 29L17 31L19 25Z']],
}
export const Glyph = ({ g, on }: { g: LangkahId; on: boolean }) => <svg class={'glyph' + (on ? ' on' : '')} viewBox="0 0 44 44" aria-hidden="true">{D[g].map(([c, d], i) => <path key={i} class={'g-' + c} d={d} />)}</svg>
