import './gaya.css';
import { useState } from 'preact/hooks';
import { sfx } from '../../inti/bunyi';
import { Tanda, Tetes } from '../../ui/Dasar';
import { Panggung } from '../../ui/Peraga';

/* 两本书 "dua buku": penggolong 本 terlupa. Pertama salah pilih (tintanya berkurang), lalu benar. */
const KATA = ['的', '本', '了'], KALIMAT = ['我', '有', '两', '书'], LUBANG = 3;

export default function Contoh() {
  const [pegang, setP] = useState(-1), [isi, setI] = useState(''), [ok, setOk] = useState<boolean | null>(null), [tetes, setT] = useState(5);
  return <Panggung class="ss" naskah={async p => {
    const awal = () => { setP(-1); setI(''); setOk(null); };
    awal(); setT(5); await p.tunggu(800);
    for (const [i, tepat] of [[0, false], [1, true]] as const) {
      await p.ketuk(`k${i}`); setP(i); p.bunyi(sfx.klik); await p.tunggu(350);
      await p.ketuk('celah'); setP(-1); setI(KATA[i]); setOk(tepat); p.bunyi(tepat ? sfx.benar : sfx.salah);
      if (tepat) p.sembunyi(); else setT(4);
      await p.tunggu(tepat ? 1500 : 1300);
      if (!tepat) { awal(); await p.tunggu(300); }
    }
  }}>
    <div style={{ display: 'flex', justifyContent: 'flex-end', height: 'var(--u)', alignItems: 'center' }}><Tetes sisa={tetes} /></div>
    <div class="ss-baris" lang="zh-CN" style={{ justifyContent: 'center' }}>{KALIMAT.map((h, i) => <span key={h} class="ss-unit">
      {i === LUBANG && <span data-p="celah" style={{ width: 'var(--c)', height: 'var(--c)', position: 'relative', background: ok === null ? 'var(--stabilo)' : undefined }}>
        {isi && <span class="ss-isi" style={ok ? {} : { color: 'var(--merah)' }}>{isi}</span>}
        {ok !== null && <Tanda jenis={ok ? 'centang' : 'silang'} class="ss-nilai" />}
        {ok === null && <svg class="ss-caret" viewBox="0 0 20 12"><path pathLength={1} d="M2 11L10 2L18 11" /></svg>}</span>}
      <span class="ss-kata"><span>{h}</span></span></span>)}</div>
    <div class="ss-pilih" style={{ marginTop: 'calc(var(--u)*2)' }}>{KATA.map((h, i) => <button key={h} data-p={`k${i}`} aria-pressed={pegang === i}><span lang="zh-CN">{h}</span></button>)}</div>
  </Panggung>;
}
