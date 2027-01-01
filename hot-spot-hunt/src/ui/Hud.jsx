import { HOT_SPOTS, TRAVELLERS } from '../board/data.js'
import { focusTraveller } from '../pieces/Travellers.jsx'
import { goHome, zoomBy } from '../scene/view.js'
import { useStore } from '../state/useStore.js'

const ICONS = {
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', home: 'M4 12l8-7 8 7M7 10v9h10v-9',
  pause: 'M9 6v12M15 6v12', play: 'M8 5l11 7-11 7z',
}
function RoundButton({ icon, label, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="toy-button size-12 rounded-full bg-cream text-cocoa [--edge:#e0bd88]">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[icon]} /></svg>
    </button>
  )
}

export function Hud() {
  const { ready, autoSpin, selected, toggleSpin, clearSelection } = useStore()
  const spot = selected?.type === 'hotSpot' && HOT_SPOTS.find((s) => s.id === selected.id)
  return (
    <div className={`pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 transition-opacity duration-700 sm:p-6 ${ready ? 'opacity-100' : 'opacity-0'}`}>
      <header className="flex items-start justify-between">
        <h1 className="title text-[1.7rem] leading-[0.95] sm:text-5xl">Hot Spot<br />Hunt</h1>
        <div className="pointer-events-auto flex flex-col gap-3">
          <RoundButton icon="plus" label="Zoom in" onClick={() => zoomBy(0.25)} />
          <RoundButton icon="minus" label="Zoom out" onClick={() => zoomBy(-0.25)} />
          <RoundButton icon="home" label="Whole globe" onClick={() => { clearSelection(); goHome() }} />
          <RoundButton icon={autoSpin ? 'pause' : 'play'} label={autoSpin ? 'Stop turning' : 'Keep turning'} onClick={toggleSpin} />
        </div>
      </header>
      <footer className="flex flex-col items-center gap-3">
        <p aria-live="polite" className={`rounded-full bg-coral px-6 py-2 font-display text-xl text-white shadow-[0_4px_0_#c9503f] transition duration-300 ${spot ? '' : 'translate-y-4 opacity-0'}`}>{spot ? spot.name : '\u00a0'}</p>
        <ul className="pointer-events-auto flex gap-2 sm:gap-4">
          {TRAVELLERS.map((t) => {
            const on = selected?.id === t.id
            return (
              <li key={t.id}>
                <button type="button" aria-pressed={on} onClick={() => focusTraveller(t.id)} style={{ '--edge': t.dark, backgroundColor: t.color }}
                  className={`toy-button h-12 rounded-2xl px-3.5 font-display text-base text-white sm:px-6 sm:text-lg ${on ? 'outline-4 outline-offset-4 outline-white' : ''}`}>
                  <span className="[text-shadow:0_2px_0_rgb(0_0_0/0.28)]">{t.name}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </footer>
    </div>
  )
}
