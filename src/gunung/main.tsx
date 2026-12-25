import './gunung.css';
import { render } from 'preact';
import { pasangLuring } from '../bersama/halaman';
import { Situs, tempatKini } from './Situs';

// index.html, belajar.html, dan tentang.html memakai kode yang sama: satu gunung, dan alamatnya menentukan layar pertamanya.
pasangLuring('./');
render(<Situs awal={tempatKini()} />, document.getElementById('app')!);
