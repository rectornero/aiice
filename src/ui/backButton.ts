import { useEffect, useRef } from 'react'

/*
 * The Android back button (and the browser's Back) inside a one-page app.
 *
 * The app switches screens with React state, so there is no history to go back through: the Android
 * wrapper would close the app, and a browser would leave the site. While any screen other than the
 * menu is open we keep one extra history entry; Back pops it, we put it straight back and ask the
 * newest handler what to do (go to the menu, or ask before leaving a game).
 */

type Handler = () => void
const handlers: Handler[] = []
let armed = false

function onPop() {
  if (!handlers.length) {
    armed = false
    return
  }
  history.pushState({ cc: 'back' }, '')
  handlers[handlers.length - 1]()
}

if (typeof window !== 'undefined') window.addEventListener('popstate', onPop)

/** While `active`, Back calls `onBack` instead of leaving the app. The newest active handler wins. */
export function useBackHandler(onBack: Handler, active = true) {
  const ref = useRef(onBack)
  useEffect(() => { ref.current = onBack })
  useEffect(() => {
    if (!active || typeof window === 'undefined') return
    const h: Handler = () => ref.current()
    handlers.push(h)
    if (!armed) {
      history.pushState({ cc: 'back' }, '')
      armed = true
    }
    return () => {
      const i = handlers.lastIndexOf(h)
      if (i >= 0) handlers.splice(i, 1)
      // back on the menu: drop our extra entry so the next Back leaves as usual
      // (deferred, so a screen that mounts right after, or React's dev double-mount, keeps it)
      setTimeout(() => {
        if (!handlers.length && armed && history.state?.cc === 'back') {
          armed = false
          history.back()
        }
      }, 0)
    }
  }, [active])
}
