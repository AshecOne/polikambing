import type { PropsMain } from '../../inti/tipe';
import { Bilah } from '../../ui/Dasar';
export default function Permainan({ onKeluar }: PropsMain) { return <><Bilah keluar={onKeluar} /><p class="muat">Segera</p></>; }
