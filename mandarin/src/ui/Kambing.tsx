import './kambing.css';
import { createContext } from 'preact';
import { KepalaKambing } from '../../../src/bersama/Pulang';

/** Kambing pemandu: selalu berarti "begini caranya". Berkedip dan bergoyang pelan; `senang` = melompat kecil. */
export const Kambing = ({ lebar = 56, senang }: { lebar?: number; senang?: boolean }) => <span class={`kmb ${senang ? 'senang' : ''}`} aria-hidden="true"><KepalaKambing lebar={lebar} /></span>;

/** Diisi layar yang punya peragaan. Bilah atas lalu menampilkan tombol kambing untuk membukanya lagi. */
export const TutorCtx = createContext<(() => void) | null>(null);
/** Tombol kambing bertanda tanya: lihat peragaannya lagi. */
export const TombolTutor = ({ saat, label = 'Lihat caranya' }: { saat: () => void; label?: string }) => <button type="button" class="tkb" onClick={saat} aria-label={label} title={label}><Kambing lebar={30} /><b aria-hidden="true">?</b></button>;
