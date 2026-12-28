const I = (d: string) => () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
export const Close = I('M5 5L19 19M19 5L5 19')
export const Ear = I('M4 9V15H8L13 19V5L8 9ZM16.5 9.5V14.5M19.5 7V17')
export const Mute = I('M4 9V15H8L13 19V5L8 9ZM16.5 10L21 14.5M21 10L16.5 14.5')
export const Back = I('M14 5L7 12L14 19')
export const Undo = I('M9 6L4 11L9 16M4 11H15V18')
/** Panah tombol "lanjut". */
export const Maju = I('M4 12H19M13 6L19 12L13 18')
export const Kiri = I('M15 5L8 12L15 19')
export const Kanan = I('M9 5L16 12L9 19')
export const Centang = I('M4 13L10 19L20 6')
export const Rumah = I('M4 11L12 4L20 11V20H14V14H10V20H4Z')
export const Putar = I('M20 12A8 8 0 1 1 17.4 6.1M20 3V8H15')
export const Lembar = I('M6 3H15L19 7V21H6ZM9 12L11 14L15 10M9 18H15')
export const Buku = I('M4 5C7 4 10 4 12 6C14 4 17 4 20 5V19C17 18 14 18 12 20C10 18 7 18 4 19ZM12 6V20')
/** Terkunci. Selalu dibacakan, jadi teks di sampingnya tidak perlu mengulangnya. */
export const Gembok = () => <svg class="gmb" viewBox="0 0 24 24" role="img" aria-label="terkunci"><path d="M7 11V8A5 5 0 0 1 17 8V11" /><rect x="4.5" y="11" width="15" height="10" rx="2" /></svg>
export const Mik = I('M12 3A3 3 0 0 0 9 6V11A3 3 0 0 0 15 11V6A3 3 0 0 0 12 3ZM5.5 11A6.5 6.5 0 0 0 18.5 11M12 17.5V21')
/** Tanya kambing. */
export const Obrol = I('M4 5H20V16H12L7 20V16H4ZM8.5 10.5H15.5')
/** Menu Main: tiga balok. */
export const Mainan = I('M4 13H11V20H4ZM13 13H20V20H13ZM8.5 4H15.5V11H8.5Z')
