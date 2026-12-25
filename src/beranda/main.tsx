import './beranda.css';
import { render } from 'preact';
import { Capacitor } from '@capacitor/core';
import { pasangLuring } from '../bersama/halaman';
import { Beranda } from './Beranda';

// Aplikasi Android mulai dari belajar.html (appStartPath di capacitor.config.json); ini hanya penjaga kalau beranda sempat terbuka di sana
if (Capacitor.isNativePlatform()) location.replace('./belajar.html');
else { pasangLuring('./'); render(<Beranda />, document.getElementById('app')!); }
