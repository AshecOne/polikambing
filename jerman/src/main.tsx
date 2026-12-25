import { render } from 'preact'
import './style/fonts.css'
import './style/base.css'
import './style/stadt.css'
import './style/spiel.css'
import { App } from './app'
import { masuk } from '../../src/bersama/halaman'
masuk('jerman')
render(<App />, document.getElementById('app')!)
