export const CATEGORIES = [
  { value: 'CONCERT', label: 'Concerts', emoji: '🎤', accent: 'from-fuchsia-500 to-purple-600' },
  { value: 'CONFERENCE', label: 'Conferences', emoji: '💼', accent: 'from-sky-500 to-blue-600' },
  { value: 'SPORTS', label: 'Sports', emoji: '🏏', accent: 'from-emerald-500 to-teal-600' },
  { value: 'THEATRE', label: 'Theatre', emoji: '🎭', accent: 'from-amber-500 to-orange-600' },
  { value: 'COMEDY', label: 'Comedy', emoji: '😂', accent: 'from-yellow-400 to-amber-500' },
  { value: 'FESTIVAL', label: 'Festivals', emoji: '🎉', accent: 'from-rose-500 to-pink-600' },
  { value: 'WORKSHOP', label: 'Workshops', emoji: '🛠️', accent: 'from-indigo-500 to-violet-600' },
];

const FALLBACK = { label: 'Event', emoji: '🎫', accent: 'from-slate-500 to-slate-700' };

export const getCategory = (value) =>
  CATEGORIES.find((c) => c.value === value) ?? { value, ...FALLBACK };
