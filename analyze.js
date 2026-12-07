// Emotion analysis: local keyword matching against the Periodic Table dataset.
// Category and state always come from the Periodic Table dataset (emotions.js).
import { EMOTION_LIST, BY_NAME, STATES } from './emotions'
import { AREAS } from './prompt'
export { AREAS }

export const QUICK = ['Frustrated','Anxious','Excited','Happy','Grateful','Lonely','Overwhelmed','Stressed','Disappointed','Hopeful']
export const SHIFT_OPTIONS = ['Good','Proud','Tired','Frustrated','Overwhelmed','Stressed','Other']

// App-layer assumption, NOT from the PDF. Used only for trend colors and insights.
export const VALENCE = { Joy:'pos', Love:'pos', Trust:'pos', Anger:'neg', Fear:'neg', Sadness:'neg', Disgust:'neg', Shame:'neg', Surprise:'neutral', Anticipation:'neutral' }

// Chip / shift labels -> PDF emotion. null = no PDF equivalent.
const LABEL_TO_EMOTION = { Frustrated:'Frustration', Anxious:'Anxiety', Excited:'Excitement', Happy:'Happiness', Grateful:'Gratitude', Lonely:'Loneliness', Disappointed:'Disappointment', Hopeful:'Hope', Overwhelmed:'Anxiety', Stressed:'Anxiety', Good:'Happiness', Proud:null, Tired:null, Other:null }

// Free-text word forms -> PDF emotion (emotion names themselves are matched automatically)
const ALIASES = { happy:'Happiness', sad:'Sadness', angry:'Anger', mad:'Anger', afraid:'Fear', scared:'Fear', worried:'Anxiety', nervous:'Anxiety', anxious:'Anxiety', stressed:'Anxiety', overwhelmed:'Anxiety', lonely:'Loneliness', thankful:'Gratitude', grateful:'Gratitude', excited:'Excitement', hopeful:'Hope', hopeless:'Hopelessness', ashamed:'Shame', embarrassed:'Embarrassment', guilty:'Guilt', annoyed:'Irritation', irritated:'Irritation', furious:'Fury', frustrated:'Frustration', frustrating:'Frustration', disappointed:'Disappointment', disgusted:'Disgust', surprised:'Surprise', shocked:'Shock', curious:'Curiosity', unsure:'Uncertainty', uncertain:'Uncertainty', peaceful:'Peace', heartbroken:'Heartbreak', grieving:'Grief', terrified:'Terror', panicked:'Panic', regretful:'Regret' }

const AREA_WORDS = {
  Work: ['work','job','boss','shift','coworker','colleague','manager','client','office','deadline','meeting','customer'],
  Relationships: ['partner','girlfriend','boyfriend','wife','husband','friend','date','relationship','breakup'],
  Family: ['mom','dad','mother','father','kid','kids','son','daughter','sister','brother','family','parents'],
  Health: ['sleep','sick','pain','doctor','health','workout','gym','diet','headache','injury'],
  Home: ['home','house','apartment','chores','cleaning','kitchen','garden','neighbor','rent'],
  Finances: ['money','bills','debt','pay','salary','budget','afford','finances','loan'],
  'Personal Growth': ['learning','goal','habit','study','growth','course','career','purpose'],
}

export function suggestArea(text) {
  const t = ' ' + (text || '').toLowerCase() + ' '
  let best = 'Other', n = 0
  for (const [area, words] of Object.entries(AREA_WORDS)) {
    const k = words.filter((w) => t.includes(w)).length
    if (k > n) { n = k; best = area }
  }
  return best
}

function findTrigger(text) {
  const m = (text || '').match(/\b(because|about|when|after|before|since|due to)\b\s+(.{3,80}?)([.!?,;]|$)/i)
  return m ? (m[1] + ' ' + m[2]).trim() : ''
}

// ---------- Keyword fallback ----------
const WORD = (w) => new RegExp(`\\b${w}\\b`, 'g')
const MATCHERS = [
  ...EMOTION_LIST.map((e) => ({ name: e.name, re: WORD(e.name.toLowerCase().replace('-', '[- ]') + '(?:s|es)?') })),
  ...Object.entries(ALIASES).map(([w, name]) => ({ name, re: WORD(w) })),
]

function detect(text) {
  const t = (text || '').toLowerCase(), hits = {}
  for (const { name, re } of MATCHERS)
    for (const m of t.matchAll(re)) { const h = (hits[name] ||= { n: 0, at: m.index }); h.n++; h.at = Math.min(h.at, m.index) }
  const best = Object.entries(hits).sort((a, b) => b[1].n - a[1].n || a[1].at - b[1].at)[0]
  return best ? BY_NAME[best[0]] : null
}

const ACTIONS = {
  SOLID: 'Place a hand on your chest, breathe slowly for 1 minute, and say one kind sentence to yourself.',
  LIQUID: 'Let it be here for a minute, then choose one small step that redirects it.',
  GAS: 'Ground first: feet on the floor, 5 slow breaths. Then pick one place to channel the energy.',
  UNKNOWN: 'Take 3 breaths and write one word for what you notice in your body.',
}
const ACTION_BY_NO = { 12: 'Try box breathing: in 4, hold 4, out 4, hold 4. Repeat 4 times.', 19: 'Name one thing about this you can control, and one small step on it.', 81: 'Send a short message to one person you trust: "Thinking of you."', 16: 'Capture one positive moment from today in a sentence.' }

export function analyze(text, label) {
  const mapped = label ? LABEL_TO_EMOTION[label] : null
  const e = (mapped && BY_NAME[mapped]) || detect(text)
  const base = { inputLabel: label || '', trigger: findTrigger(text), area: suggestArea(text) }
  if (!e) return { ...base, emotion_no: null, symbol: '?', emotion: 'Unclear', category: null, state: 'UNKNOWN',
    explain: 'Hard to name right now, and that is okay. Noticing is the first step.', action: ACTIONS.UNKNOWN }
  return { ...base, emotion_no: e.no, symbol: e.symbol, emotion: e.name, category: e.category, state: e.state,
    explain: `${e.name} belongs to the ${e.category} family. ${STATES[e.state].traits}`, action: ACTION_BY_NO[e.no] || ACTIONS[e.state] }
}

// Free version: local keyword matching against the Periodic Table dataset. No AI service, no keys.
export async function analyzeEntry(text, label) {
  return { ...analyze(text, label), source: 'keyword' }
}
