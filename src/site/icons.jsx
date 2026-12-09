// Relevant icons picked from the text itself, so tiles and points edited in the CMS still get a fitting icon.
import {
  Award,
  BadgeDollarSign,
  CalendarCheck,
  ClipboardCheck,
  ClipboardList,
  FlaskConical,
  Gift,
  HandCoins,
  HeartHandshake,
  HeartPulse,
  Hash,
  MapPin,
  MapPinned,
  PhoneCall,
  Pill,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserPlus,
  UsersRound,
} from "lucide-react"

const RULES = [
  [/\$|paid|pay|compensat|million|earn|money/i, BadgeDollarSign],
  [/refer|friend/i, UserPlus],
  [/people|participants?|volunteers?|participated/i, UsersRound],
  [/states?\b|nationwide|across/i, MapPinned],
  [/surgeon|certified|investigator|doctor|physician/i, Award],
  [/health check|screening|exam|check-?up/i, Stethoscope],
  [/vegas|entertain|sports|city/i, Sparkles],
  [/clinic|location|address/i, MapPin],
  [/safe|privacy|consent|secure/i, ShieldCheck],
  [/research|study|science|lab/i, FlaskConical],
]

/** Lucide icon component that best matches the text (falls back to a heartbeat). */
export function iconFor(text, fallback = HeartPulse) {
  const s = String(text || "")
  for (const [re, I] of RULES) if (re.test(s)) return I
  return fallback
}

/** Icons for the participation steps, matched on the step title. */
const STEP_RULES = [
  [/explore|browse|find|current stud/i, Search],
  [/register|sign ?up|interest|apply|form/i, ClipboardList],
  [/initial|phone|call|questions/i, PhoneCall],
  [/visit|screening/i, Stethoscope],
  [/take part|participate|study day|join/i, HeartHandshake],
  [/consent/i, ClipboardCheck],
  [/schedule|date/i, CalendarCheck],
]
export function stepIcon(title, i = 0) {
  const s = String(title || "")
  for (const [re, I] of STEP_RULES) if (re.test(s)) return I
  return [Search, ClipboardList, PhoneCall, Stethoscope, HeartHandshake][i % 5]
}

export { Gift, Hash, Pill, HandCoins, CalendarCheck, Stethoscope, MapPin, BadgeDollarSign, UsersRound, ShieldCheck, Sparkles }
