import { Component } from 'react'

/**
 * If a screen crashes, Rotom says so (with a way back) instead of leaving a blank page.
 * `resetKey`: change it (e.g. the route) to try the screen again.
 */
export default class ScreenErrorBoundary extends Component {
  state = { error: null, key: this.props.resetKey }

  static getDerivedStateFromError(error) {
    return { error }
  }

  static getDerivedStateFromProps(props, state) {
    return props.resetKey !== state.key ? { error: null, key: props.resetKey } : null
  }

  componentDidCatch(error, info) {
    console.error('Dexly screen error', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="screen-error" role="alert">
        <b>Bzzt?! Something went wrong on this screen.</b>
        <p>Rotom got scrambled. Your progress is safe — try again, or go back to the Pokédex.</p>
        <small>{String(this.state.error?.message ?? this.state.error)}</small>
        <div>
          <button type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
          <a href="#/dex">Pokédex</a>
        </div>
      </main>
    )
  }
}
