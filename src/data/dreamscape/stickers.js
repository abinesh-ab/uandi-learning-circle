// Dreamscape — Searchable Sticker, Doodle & Decorative Tape Catalog
export const STICKER_CATEGORIES = [
  'All',
  'Stars & Sparkles',
  'Hearts',
  'Arrows',
  'Flowers',
  'Travel',
  'Books',
  'Sports',
  'Creativity',
  'Nature',
  'Celebration',
  'Stamps',
  'Tape',
]

export const DREAMSCAPE_STICKERS = [
  // Stars & Sparkles
  { id: 'stk-sparkle', label: 'Sparkles', category: 'Stars & Sparkles', glyph: '✨', kind: 'emoji', keywords: 'shine magic glow' },
  { id: 'stk-star', label: 'Gold Star', category: 'Stars & Sparkles', glyph: '⭐', kind: 'emoji', keywords: 'goal win bright' },
  { id: 'stk-shooting-star', label: 'Wish Star', category: 'Stars & Sparkles', glyph: '🌠', kind: 'emoji', keywords: 'dream wish night' },
  { id: 'stk-glow-star', label: 'Glow Star', category: 'Stars & Sparkles', glyph: '🌟', kind: 'emoji', keywords: 'sparkle favorite' },

  // Hearts
  { id: 'stk-yellow-heart', label: 'Warm Heart', category: 'Hearts', glyph: '💛', kind: 'emoji', keywords: 'love kindness' },
  { id: 'stk-pink-heart', label: 'Soft Heart', category: 'Hearts', glyph: '🩷', kind: 'emoji', keywords: 'love care cute' },
  { id: 'stk-green-heart', label: 'Growth Heart', category: 'Hearts', glyph: '💚', kind: 'emoji', keywords: 'nature calm' },
  { id: 'stk-ribbon-heart', label: 'Gift Heart', category: 'Hearts', glyph: '💝', kind: 'emoji', keywords: 'gratitude love' },

  // Arrows & Doodles
  { id: 'stk-arrow-ne', label: 'Upward Arrow', category: 'Arrows', glyph: '↗', kind: 'doodle', color: '#213D62', keywords: 'growth progress direction' },
  { id: 'stk-arrow-curved', label: 'Curved Arrow', category: 'Arrows', glyph: '↪', kind: 'doodle', color: '#6FBE4B', keywords: 'pointer note doodle' },
  { id: 'stk-target', label: 'Focus Target', category: 'Arrows', glyph: '🎯', kind: 'emoji', keywords: 'goal aim focus' },
  { id: 'stk-compass', label: 'Compass', category: 'Arrows', glyph: '🧭', kind: 'emoji', keywords: 'direction journey' },

  // Flowers
  { id: 'stk-sunflower', label: 'Sunflower', category: 'Flowers', glyph: '🌻', kind: 'emoji', keywords: 'joy bright bloom' },
  { id: 'stk-blossom', label: 'Blossom', category: 'Flowers', glyph: '🌸', kind: 'emoji', keywords: 'spring soft pink' },
  { id: 'stk-tulip', label: 'Tulip', category: 'Flowers', glyph: '🌷', kind: 'emoji', keywords: 'garden fresh' },
  { id: 'stk-bouquet', label: 'Bouquet', category: 'Flowers', glyph: '💐', kind: 'emoji', keywords: 'celebrate flowers' },

  // Travel
  { id: 'stk-plane', label: 'Flight', category: 'Travel', glyph: '✈️', kind: 'emoji', keywords: 'trip adventure sky' },
  { id: 'stk-globe', label: 'Explore Globe', category: 'Travel', glyph: '🌍', kind: 'emoji', keywords: 'world travel' },
  { id: 'stk-camera', label: 'Polaroid Cam', category: 'Travel', glyph: '📸', kind: 'emoji', keywords: 'memories photo' },
  { id: 'stk-luggage', label: 'Adventure Bag', category: 'Travel', glyph: '🧳', kind: 'emoji', keywords: 'journey trip' },

  // Books & Learning
  { id: 'stk-books', label: 'Stack of Books', category: 'Books', glyph: '📚', kind: 'emoji', keywords: 'read study learn' },
  { id: 'stk-bulb', label: 'Big Idea', category: 'Books', glyph: '💡', kind: 'emoji', keywords: 'idea insight spark' },
  { id: 'stk-notebook', label: 'Journal', category: 'Books', glyph: '📓', kind: 'emoji', keywords: 'write notes diary' },
  { id: 'stk-grad', label: 'Milestone Cap', category: 'Books', glyph: '🎓', kind: 'emoji', keywords: 'study achieve' },

  // Sports & Well-being
  { id: 'stk-runner', label: 'Keep Moving', category: 'Sports', glyph: '🏃', kind: 'emoji', keywords: 'run fitness health' },
  { id: 'stk-yoga', label: 'Calm Balance', category: 'Sports', glyph: '🧘', kind: 'emoji', keywords: 'mindful peace' },
  { id: 'stk-bike', label: 'Cycle Ride', category: 'Sports', glyph: '🚴', kind: 'emoji', keywords: 'outdoor fitness' },
  { id: 'stk-medal', label: 'Personal Win', category: 'Sports', glyph: '🏅', kind: 'emoji', keywords: 'pride achievement' },

  // Creativity
  { id: 'stk-palette', label: 'Paint Palette', category: 'Creativity', glyph: '🎨', kind: 'emoji', keywords: 'art create design' },
  { id: 'stk-music', label: 'Music Note', category: 'Creativity', glyph: '🎵', kind: 'emoji', keywords: 'song rhythm play' },
  { id: 'stk-guitar', label: 'Guitar', category: 'Creativity', glyph: '🎸', kind: 'emoji', keywords: 'hobby music' },
  { id: 'stk-film', label: 'Story Reel', category: 'Creativity', glyph: '🎬', kind: 'emoji', keywords: 'cinema project' },

  // Nature
  { id: 'stk-sprout', label: 'New Roots', category: 'Nature', glyph: '🌱', kind: 'emoji', keywords: 'grow bamboo start' },
  { id: 'stk-mountain', label: 'Summit', category: 'Nature', glyph: '🏔️', kind: 'emoji', keywords: 'peak adventure climb' },
  { id: 'stk-sunrise', label: 'Sunrise', category: 'Nature', glyph: '🌅', kind: 'emoji', keywords: 'morning fresh hope' },
  { id: 'stk-rainbow', label: 'Rainbow', category: 'Nature', glyph: '🌈', kind: 'emoji', keywords: 'color optimism' },

  // Celebration
  { id: 'stk-party', label: 'Celebrate', category: 'Celebration', glyph: '🎉', kind: 'emoji', keywords: 'confetti milestone win' },
  { id: 'stk-crown', label: 'Own It', category: 'Celebration', glyph: '👑', kind: 'emoji', keywords: 'confidence proud' },
  { id: 'stk-rocket', label: 'Launch', category: 'Celebration', glyph: '🚀', kind: 'emoji', keywords: 'bold ambition start' },
  { id: 'stk-trophy', label: 'Trophy', category: 'Celebration', glyph: '🏆', kind: 'emoji', keywords: 'goal done proud' },

  // Decorative Washi Tape
  { id: 'tape-yellow', label: 'Sunbeam Tape', category: 'Tape', kind: 'tape', color: '#F5E6A8', keywords: 'washi strip pastel yellow' },
  { id: 'tape-pink', label: 'Rose Tape', category: 'Tape', kind: 'tape', color: '#EBCFD4', keywords: 'washi strip blush pink' },
  { id: 'tape-lavender', label: 'Lavender Tape', category: 'Tape', kind: 'tape', color: '#DCD5EF', keywords: 'washi strip purple' },
  { id: 'tape-green', label: 'Sage Tape', category: 'Tape', kind: 'tape', color: '#C6E4B8', keywords: 'washi strip green' },
  { id: 'tape-navy', label: 'Navy Tape', category: 'Tape', kind: 'tape', color: '#213D62', keywords: 'washi strip blue' },

  // Stamps
  { id: 'stamp-first', label: 'First time!', category: 'Stamps', glyph: '🌟 First time!', kind: 'doodle', color: '#213D62', keywords: 'stamp first new' },
  { id: 'stamp-scared', label: 'Scared, did it', category: 'Stamps', glyph: '🦁 Scared, did it', kind: 'doodle', color: '#D97706', keywords: 'stamp brave courage' },
  { id: 'stamp-level', label: 'Level up', category: 'Stamps', glyph: '🚀 Level up', kind: 'doodle', color: '#6FBE4B', keywords: 'stamp growth level' },
  { id: 'stamp-ask', label: 'Ask me how', category: 'Stamps', glyph: '💬 Ask me how', kind: 'doodle', color: '#2563EB', keywords: 'stamp story' },
  { id: 'stamp-going', label: 'Still going', category: 'Stamps', glyph: '🌱 Still going', kind: 'doodle', color: '#6FBE4B', keywords: 'stamp progress' },
  { id: 'stamp-done', label: 'Dream done', category: 'Stamps', glyph: '✅ Dream done', kind: 'doodle', color: '#E11D48', keywords: 'stamp done complete' },
]
