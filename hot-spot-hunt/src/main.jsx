import '@fontsource/titan-one'
import '@fontsource-variable/nunito'
import './index.css'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { goal, view } from './scene/view.js'

if (import.meta.env.DEV) window.__view = { goal, view } // lets screenshots pick an angle
createRoot(document.getElementById('root')).render(<App />)
