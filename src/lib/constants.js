// Behavior categories. "Big Brother" gets its own distinct gold/crown styling
// so Richard's role feels special. Each entry drives the small colored tag.
export const CATEGORIES = {
  Kindness: {
    label: 'Kindness',
    icon: '💗',
    tag: 'bg-rose-100 text-rose-700 ring-rose-200',
    solid: 'bg-rose-500',
    button: 'from-rose-400 to-pink-500',
  },
  Respect: {
    label: 'Respect',
    icon: '🤝',
    tag: 'bg-violet-100 text-violet-700 ring-violet-200',
    solid: 'bg-violet-500',
    button: 'from-violet-400 to-purple-500',
  },
  Listening: {
    label: 'Listening',
    icon: '👂',
    tag: 'bg-sky-100 text-sky-700 ring-sky-200',
    solid: 'bg-sky-500',
    button: 'from-sky-400 to-blue-500',
  },
  Responsibility: {
    label: 'Responsibility',
    icon: '✅',
    tag: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
    solid: 'bg-emerald-500',
    button: 'from-emerald-400 to-green-500',
  },
  'Big Brother': {
    label: 'Big Brother',
    icon: '🦸',
    tag: 'bg-amber-100 text-amber-800 ring-amber-300',
    solid: 'bg-amber-500',
    button: 'from-amber-400 to-yellow-500',
  },
  Chores: {
    label: 'Chores',
    icon: '🧹',
    tag: 'bg-orange-100 text-orange-700 ring-orange-200',
    solid: 'bg-orange-500',
    button: 'from-orange-400 to-amber-500',
  },
}

export const CATEGORY_NAMES = Object.keys(CATEGORIES)

export function categoryStyle(name) {
  return CATEGORIES[name] || CATEGORIES.Responsibility
}

// Each kid card gets its own warm-but-distinct color theme.
export const KID_THEMES = [
  {
    card: 'from-indigo-500 to-blue-600',
    bar: 'bg-gradient-to-r from-sky-300 to-indigo-300',
    ring: 'ring-indigo-300',
    chip: 'bg-indigo-100 text-indigo-700',
    accent: 'text-indigo-600',
  },
  {
    card: 'from-emerald-500 to-teal-600',
    bar: 'bg-gradient-to-r from-emerald-300 to-teal-300',
    ring: 'ring-emerald-300',
    chip: 'bg-emerald-100 text-emerald-700',
    accent: 'text-emerald-600',
  },
  {
    card: 'from-fuchsia-500 to-purple-600',
    bar: 'bg-gradient-to-r from-fuchsia-300 to-purple-300',
    ring: 'ring-fuchsia-300',
    chip: 'bg-fuchsia-100 text-fuchsia-700',
    accent: 'text-fuchsia-600',
  },
]

export function kidTheme(index) {
  return KID_THEMES[index % KID_THEMES.length]
}

export const REWARD_ICONS = ['📺', '🍽️', '🌙', '🎉', '🍦', '🎮', '🏞️', '🎬', '⭐']

export function rewardIcon(index) {
  return REWARD_ICONS[index % REWARD_ICONS.length]
}
