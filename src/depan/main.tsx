import './depan.css';
import { render } from 'preact';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { pasangLuring } from '../bersama/halaman';
import { warnaJam } from '../bersama/layar';
import { Depan } from './Depan';

if (Capacitor.isNativePlatform()) void App.addListener('backButton', () => void App.minimizeApp());
warnaJam('gelap');   // padangnya hijau tua di tema mana pun
pasangLuring('./');
render(<Depan />, document.getElementById('app')!);
