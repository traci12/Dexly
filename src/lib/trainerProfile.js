import { useSyncExternalStore } from 'react'

import throwFemale from '../assets/throw-female.png'
import throwMale from '../assets/throw-male.png'
import throwNeutral from '../assets/throw-neutral.png'
import { readPref, writePref } from './prefs.js'

// You, the Trainer: your name and how you look (male, female or neutral). Asked before your first
// Adventure; changed from the Trainer card or by tapping yourself on the field.
export const GENDERS = [
  { id: 'male', label: 'Male', symbol: '♂' },
  { id: 'female', label: 'Female', symbol: '♀' },
  { id: 'neutral', label: 'Neutral', symbol: '✦' },
]

// The 5-frame Poké Ball throw for each look (256 × 216 per frame; the first frame is you waiting)
const THROWS = { male: throwMale, female: throwFemale, neutral: throwNeutral }
export const throwSprite = (gender) => THROWS[gender] ?? throwMale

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
