const I = (d: string) => () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
export const Close = I('M5 5L19 19M19 5L5 19')
export const Ear = I('M4 9V15H8L13 19V5L8 9ZM16.5 9.5V14.5M19.5 7V17')
export const Mute = I('M4 9V15H8L13 19V5L8 9ZM16.5 10L21 14.5M21 10L16.5 14.5')
export const Back = I('M14 5L7 12L14 19')
export const Undo = I('M9 6L4 11L9 16M4 11H15V18')
