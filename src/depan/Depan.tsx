import { useEffect, useState } from 'preact/hooks';
import { BAHASA, TERAKHIR, baca, type Bahasa } from '../bahasa';
import { angka } from './angka';
import { Cadangan } from './Cadangan';
import { Kambing } from './Kambing';

/** 羊 dari data goresan Make Me a Hanzi, supaya halaman depan tidak perlu memuat huruf hanzi. */
const YANG = 'M 366 769 Q 391 745 419 716 Q 432 703 448 703 Q 458 703 465 717 Q 469 732 462 761 Q 453 791 362 818 Q 346 822 340 819 Q 336 815 336 802 Q 339 792 366 769 Z M 637 819 Q 624 797 551 711 Q 541 693 558 697 Q 609 724 637 743 Q 707 791 726 798 Q 748 808 738 827 Q 725 846 697 861 Q 672 876 659 874 Q 646 873 649 858 Q 653 839 637 819 Z M 539 604 Q 731 640 737 645 Q 747 654 743 663 Q 736 676 705 685 Q 671 692 583 665 Q 441 632 316 623 Q 276 619 304 599 Q 349 572 409 583 Q 445 589 482 595 L 539 604 Z M 539 445 Q 584 455 631 463 Q 679 473 686 479 Q 696 486 691 496 Q 684 508 654 516 Q 623 523 593 512 Q 565 503 539 495 L 480 481 Q 414 468 339 461 Q 302 457 328 438 Q 364 416 444 428 Q 460 431 479 434 L 539 445 Z M 539 289 Q 746 313 903 296 Q 936 296 941 300 Q 941 301 942 301 Q 949 314 937 327 Q 864 393 799 371 Q 715 356 539 336 L 478 329 Q 354 317 290 309 Q 217 299 109 298 Q 96 298 94 286 Q 93 273 112 258 Q 130 245 162 233 Q 174 229 192 237 Q 210 243 286 255 Q 373 274 478 285 L 539 289 Z M 478 285 Q 478 -40 499 -62 Q 511 -74 522 -49 Q 538 -10 539 195 Q 539 243 539 289 L 539 336 Q 539 391 539 445 L 539 495 Q 539 550 539 604 C 539 634 483 625 482 595 Q 481 540 480 481 L 479 434 Q 478 382 478 329 L 478 285 Z';
/** Kata "kambing" dalam bahasa itu, dengan aturan warna ruangnya: tinta hijau untuk nada 2, balok merah untuk "die". */
const TANDA: Record<string, () => preact.JSX.Element> = {
  mandarin: () => <span class="tanda petak"><svg viewBox="0 0 1024 1024" role="img" aria-label="羊, kambing"><path class="bantu" d="M512 0v1024M0 512h1024" /><path transform="translate(0 900) scale(1 -1)" d={YANG} /></svg><i lang="zh-Latn">yáng</i></span>,
  jerman: () => <span class="tanda balok" lang="de" role="img" aria-label="die Ziege, kambing"><i>die</i><b>Ziege</b></span>,
};

function Kartu({ b, kambing }: { b: Bahasa; kambing: boolean }) {
  const { kata, tempo } = b.ringkas(baca(b.kunci)), T = TANDA[b.id];
  return <li class={`kartu ${b.id}`}>
    {kambing && <Kambing />}
    <a href={b.href}>
      {T && <T />}
      <span class="ket"><b class="nama">{b.nama}</b><span>{b.buku}, {b.level.replace(/ /g, '\u00a0')}</span><span class="isi">{b.isi}</span></span>
      <span class="prog">{kata ? <>{angka(kata)} kata dipelajari{tempo > 0 && <>, <b>{angka(tempo)} perlu diulang</b></>}</> : 'Mulai dari kata pertama'}</span>
    </a>
  </li>;
}
export function Depan() {
  const [, segar] = useState(0);
  useEffect(() => { const f = () => segar(n => n + 1); addEventListener('pageshow', f); return () => removeEventListener('pageshow', f); }, []);
  const akhir = (() => { try { return localStorage.getItem(TERAKHIR); } catch { return null; } })();
  const urut = [...BAHASA].sort((a, b) => +(b.id === akhir) - +(a.id === akhir));   // yang terakhir dibuka di atas
  return <main>
    <header><h1>Polikambing</h1><p>Pilih bahasa yang mau dipelajari.</p></header>
    <ul class="daftar">{urut.map((b, i) => <Kartu key={b.id} b={b} kambing={!i} />)}</ul>
    <Cadangan berubah={() => segar(n => n + 1)} />
    <footer><a href="./privasi.html">Kebijakan privasi</a><a href="./lisensi/index.html">Lisensi dan sumber</a></footer>
  </main>;
}
