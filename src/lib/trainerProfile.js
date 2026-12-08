import { useSyncExternalStore } from 'react'

import throwFemale from '../assets/throw-female.png'
import throwMale from '../assets/throw-male.png'
import artFemale from '../assets/trainer-female.png'
import artMale from '../assets/trainer-male.png'
import { readPref, writePref } from './prefs.js'

// You, the Trainer: your name and whether you're male or female. Asked before your first Adventure
// (and again if you haven't picked male or female yet — the old "neutral" look is gone). Your name
// is set once and locked; your gender can be changed on the Trainer card, never in the Adventure.
export const GENDERS = [
  { id: 'male', label: 'Male', symbol: '♂' },
  { id: 'female', label: 'Female', symbol: '♀' },
]
export const hasGender = (gender) => GENDERS.some((g) => g.id === gender)

// The 5-frame Poké Ball throw for each (256 × 216 per frame; the first frame is you waiting):
// the FireRed / LeafGreen hero and heroine from behind
const THROWS = { male: throwMale, female: throwFemale }
export const throwSprite = (gender) => THROWS[gender] ?? throwMale
// …and their artwork, to choose from
const ART = { male: artMale, female: artFemale }
export const trainerArt = (gender) => ART[gender] ?? artMale

let state = { name: readPref('trainerName', ''), gender: readPref('trainerGender', '') }
const listeners = new Set()

export function saveTrainerProfile({ name, gender }) {
  writePref('trainerName', name)
  writePref('trainerGender', gender)
  state = { name, gender }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const snapshot = () => state

/** { name, gender } — '' until you've chosen. */
export function useTrainerProfile() {
  return useSyncExternalStore(subscribe, snapshot)
}
