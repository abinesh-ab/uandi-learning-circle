// Dreamscape — Editable Starter Templates (real JSON canvas element layouts)
// Canvas coordinate system: 1200 x 800

function uid(prefix, n) {
  return `${prefix}-${n}-${Math.random().toString(36).slice(2, 6)}`
}

export const DREAMSCAPE_TEMPLATES = [
  {
    id: 'tpl-year-in-pictures',
    name: 'My Year in Pictures',
    category: 'All-round',
    description: 'Classic Polaroid scrapbook spread with taped corners, a center title, and sticky note.',
    accent: '#F5E6A8',
    background_config: { type: 'paper', color: '#F8F5ED', pattern: 'dots' },
    elements: () => [
      {
        id: uid('el', 1),
        element_type: 'text',
        position_x: 340, position_y: 42, width: 520, height: 80, rotation: -1, z_index: 5,
        content: { text: 'My Year in Pictures ✨', fontSize: 48, fontFamily: 'Fraunces', color: '#213D62', align: 'center', fontStyle: 'bold', bgColor: 'transparent', opacity: 1 },
      },
      {
        id: uid('el', 2),
        element_type: 'image',
        position_x: 78, position_y: 160, width: 280, height: 310, rotation: -5, z_index: 2,
        content: { source: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', frame: 'polaroid', caption: 'Places to wander', opacity: 1 },
      },
      {
        id: uid('el', 3),
        element_type: 'image',
        position_x: 455, position_y: 170, width: 290, height: 320, rotation: 2, z_index: 3,
        content: { source: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80', frame: 'taped', caption: 'People & warmth', opacity: 1 },
      },
      {
        id: uid('el', 4),
        element_type: 'image',
        position_x: 840, position_y: 155, width: 280, height: 310, rotation: 4, z_index: 2,
        content: { source: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80', frame: 'polaroid', caption: 'Books that stay', opacity: 1 },
      },
      {
        id: uid('el', 5),
        element_type: 'note',
        position_x: 150, position_y: 530, width: 320, height: 170, rotation: -2, z_index: 6,
        content: { text: 'This year, I want to...\nSay yes to joy, learning, and brave little steps.', fontSize: 24, fontFamily: 'Caveat', color: '#213D62', bgColor: '#F5E6A8', align: 'left', opacity: 1 },
      },
      {
        id: uid('el', 6),
        element_type: 'note',
        position_x: 720, position_y: 525, width: 320, height: 170, rotation: 3, z_index: 6,
        content: { text: 'A reminder to myself:\nYou don’t need it all figured out to begin.', fontSize: 24, fontFamily: 'Caveat', color: '#30343B', bgColor: '#DCD5EF', align: 'left', opacity: 1 },
      },
      {
        id: uid('el', 7),
        element_type: 'sticker',
        position_x: 560, position_y: 570, width: 88, height: 88, rotation: -8, z_index: 7,
        content: { glyph: '🌻', kind: 'emoji', color: '#213D62', opacity: 1 },
      },
      {
        id: uid('el', 8),
        element_type: 'sticker',
        position_x: 165, position_y: 138, width: 110, height: 32, rotation: -12, z_index: 8,
        content: { glyph: '', kind: 'tape', color: '#EBCFD4', opacity: 0.85 },
      },
    ],
  },
  {
    id: 'tpl-life-building',
    name: "The Life I'm Building",
    category: 'Well-being',
    description: 'Warm journal layout focused on calm routines, growth, and everyday balance.',
    accent: '#E3F0DC',
    background_config: { type: 'paper', color: '#FFFDF7', pattern: 'grid' },
    elements: () => [
      {
        id: uid('el', 1),
        element_type: 'text',
        position_x: 90, position_y: 65, width: 520, height: 120, rotation: 0, z_index: 4,
        content: { text: "The Life\nI'm Building", fontSize: 56, fontFamily: 'Fraunces', color: '#213D62', align: 'left', fontStyle: 'bold', bgColor: 'transparent', opacity: 1 },
      },
      {
        id: uid('el', 2),
        element_type: 'note',
        position_x: 90, position_y: 230, width: 340, height: 180, rotation: -2, z_index: 5,
        content: { text: 'Slow mornings.\nCurious mind.\nKind boundaries.\nMeaningful work.', fontSize: 28, fontFamily: 'Patrick Hand', color: '#213D62', bgColor: '#E3F0DC', align: 'left', opacity: 1 },
      },
      {
        id: uid('el', 3),
        element_type: 'image',
        position_x: 560, position_y: 80, width: 300, height: 340, rotation: 3, z_index: 2,
        content: { source: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80', frame: 'classic', caption: 'Energy & peace', opacity: 1 },
      },
      {
        id: uid('el', 4),
        element_type: 'image',
        position_x: 840, position_y: 350, width: 280, height: 310, rotation: -4, z_index: 3,
        content: { source: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=800&q=80', frame: 'polaroid', caption: 'Daily reflection', opacity: 1 },
      },
      {
        id: uid('el', 5),
        element_type: 'text',
        position_x: 90, position_y: 500, width: 420, height: 100, rotation: 0, z_index: 4,
        content: { text: '“I am becoming calmer, braver, and more myself every season.”', fontSize: 26, fontFamily: 'Caveat', color: '#30343B', align: 'left', fontStyle: 'italic', bgColor: 'transparent', opacity: 1 },
      },
      {
        id: uid('el', 6),
        element_type: 'sticker',
        position_x: 490, position_y: 520, width: 80, height: 80, rotation: 6, z_index: 7,
        content: { glyph: '🌱', kind: 'emoji', color: '#6FBE4B', opacity: 1 },
      },
    ],
  },
  {
    id: 'tpl-year-of-adventures',
    name: 'A Year of Adventures',
    category: 'Travel',
    description: 'Wanderlust collage with mountain views, camera stickers, and bucket-list notes.',
    accent: '#DCE8F5',
    background_config: { type: 'pastel', color: '#DCE8F5', pattern: 'none' },
    elements: () => [
      {
        id: uid('el', 1),
        element_type: 'text',
        position_x: 260, position_y: 48, width: 680, height: 75, rotation: 0, z_index: 5,
        content: { text: 'A Year of Adventures ✈️', fontSize: 48, fontFamily: 'Fraunces', color: '#213D62', align: 'center', fontStyle: 'bold', bgColor: 'transparent', opacity: 1 },
      },
      {
        id: uid('el', 2),
        element_type: 'image',
        position_x: 110, position_y: 165, width: 340, height: 370, rotation: -4, z_index: 2,
        content: { source: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80', frame: 'polaroid', caption: 'Summit sunrise', opacity: 1 },
      },
      {
        id: uid('el', 3),
        element_type: 'image',
        position_x: 520, position_y: 230, width: 310, height: 340, rotation: 5, z_index: 3,
        content: { source: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80', frame: 'taped', caption: 'New horizons', opacity: 1 },
      },
      {
        id: uid('el', 4),
        element_type: 'note',
        position_x: 880, position_y: 180, width: 250, height: 240, rotation: -2, z_index: 6,
        content: { text: 'Bucket list:\n• Watch a sunrise\n• Solo café day\n• Road trip with friends\n• Try local food', fontSize: 22, fontFamily: 'Patrick Hand', color: '#213D62', bgColor: '#F5E6A8', align: 'left', opacity: 1 },
      },
      {
        id: uid('el', 5),
        element_type: 'sticker',
        position_x: 890, position_y: 500, width: 92, height: 92, rotation: -10, z_index: 7,
        content: { glyph: '🧭', kind: 'emoji', color: '#213D62', opacity: 1 },
      },
    ],
  },
  {
    id: 'tpl-growth-becoming',
    name: 'Growth & Becoming',
    category: 'Learning',
    description: 'Lavender-toned studio layout for big ideas, books, and personal courage.',
    accent: '#DCD5EF',
    background_config: { type: 'pastel', color: '#DCD5EF', pattern: 'dots' },
    elements: () => [
      {
        id: uid('el', 1),
        element_type: 'text',
        position_x: 300, position_y: 50, width: 600, height: 80, rotation: 0, z_index: 5,
        content: { text: 'Growth & Becoming', fontSize: 48, fontFamily: 'Fraunces', color: '#213D62', align: 'center', fontStyle: 'bold', bgColor: 'transparent', opacity: 1 },
      },
      {
        id: uid('el', 2),
        element_type: 'note',
        position_x: 110, position_y: 180, width: 320, height: 200, rotation: -3, z_index: 5,
        content: { text: 'Skills to explore:\n1. Storytelling\n2. Deep focus\n3. Courageous speaking', fontSize: 24, fontFamily: 'Patrick Hand', color: '#213D62', bgColor: '#FFFDF7', align: 'left', opacity: 1 },
      },
      {
        id: uid('el', 3),
        element_type: 'image',
        position_x: 470, position_y: 160, width: 290, height: 320, rotation: 1, z_index: 2,
        content: { source: 'https://images.unsplash.com/photo-1519834785169-98be25ec3f84?auto=format&fit=crop&w=800&q=80', frame: 'polaroid', caption: 'Be brave to try', opacity: 1 },
      },
      {
        id: uid('el', 4),
        element_type: 'image',
        position_x: 820, position_y: 260, width: 290, height: 320, rotation: -4, z_index: 3,
        content: { source: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=800&q=80', frame: 'rounded', caption: '12 books, zero rush', opacity: 1 },
      },
      {
        id: uid('el', 5),
        element_type: 'note',
        position_x: 180, position_y: 470, width: 380, height: 150, rotation: 2, z_index: 6,
        content: { text: '“Curiosity will take me further than perfection.”', fontSize: 26, fontFamily: 'Caveat', color: '#213D62', bgColor: '#EBCFD4', align: 'center', opacity: 1 },
      },
    ],
  },
  {
    id: 'tpl-dream-career',
    name: 'My Dream Career',
    category: 'Career',
    description: 'Editorial layout for meaningful projects, mentorship, and bold milestones.',
    accent: '#213D62',
    background_config: { type: 'paper', color: '#FFFDF7', pattern: 'lines' },
    elements: () => [
      {
        id: uid('el', 1),
        element_type: 'text',
        position_x: 90, position_y: 55, width: 700, height: 75, rotation: 0, z_index: 4,
        content: { text: 'My Dream Career & Craft', fontSize: 44, fontFamily: 'Fraunces', color: '#213D62', align: 'left', fontStyle: 'bold', bgColor: 'transparent', opacity: 1 },
      },
      {
        id: uid('el', 2),
        element_type: 'image',
        position_x: 90, position_y: 165, width: 340, height: 340, rotation: -2, z_index: 2,
        content: { source: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80', frame: 'classic', caption: 'Work I’m proud of', opacity: 1 },
      },
      {
        id: uid('el', 3),
        element_type: 'note',
        position_x: 490, position_y: 175, width: 300, height: 190, rotation: 2, z_index: 5,
        content: { text: 'Dream milestone:\nShip one project that helps real people.', fontSize: 25, fontFamily: 'Patrick Hand', color: '#213D62', bgColor: '#F5E6A8', align: 'left', opacity: 1 },
      },
      {
        id: uid('el', 4),
        element_type: 'note',
        position_x: 820, position_y: 230, width: 290, height: 190, rotation: -3, z_index: 5,
        content: { text: 'People to learn from:\nFind 2 mentors & stay curious.', fontSize: 24, fontFamily: 'Patrick Hand', color: '#213D62', bgColor: '#DCD5EF', align: 'left', opacity: 1 },
      },
      {
        id: uid('el', 5),
        element_type: 'sticker',
        position_x: 620, position_y: 470, width: 96, height: 96, rotation: 8, z_index: 7,
        content: { glyph: '🚀', kind: 'emoji', color: '#213D62', opacity: 1 },
      },
    ],
  },
  {
    id: 'tpl-manifesto',
    name: 'My Personal Manifesto',
    category: 'Mindset',
    description: 'Night-sky canvas with bold reminders, affirmations, and golden star accents.',
    accent: '#213D62',
    background_config: { type: 'dark', color: '#213D62', pattern: 'stars' },
    elements: () => [
      {
        id: uid('el', 1),
        element_type: 'text',
        position_x: 200, position_y: 120, width: 800, height: 110, rotation: 0, z_index: 4,
        content: { text: 'Dream it. Visualise it.\nOwn it. Work towards it.', fontSize: 48, fontFamily: 'Fraunces', color: '#FFFDF7', align: 'center', fontStyle: 'bold', bgColor: 'transparent', opacity: 1 },
      },
      {
        id: uid('el', 2),
        element_type: 'note',
        position_x: 160, position_y: 340, width: 380, height: 170, rotation: -3, z_index: 5,
        content: { text: 'I choose curiosity over fear, and progress over perfection.', fontSize: 26, fontFamily: 'Caveat', color: '#213D62', bgColor: '#F5E6A8', align: 'center', opacity: 1 },
      },
      {
        id: uid('el', 3),
        element_type: 'note',
        position_x: 640, position_y: 350, width: 380, height: 170, rotation: 2, z_index: 5,
        content: { text: 'I give myself permission to outgrow old limits.', fontSize: 26, fontFamily: 'Caveat', color: '#213D62', bgColor: '#EBCFD4', align: 'center', opacity: 1 },
      },
      {
        id: uid('el', 4),
        element_type: 'sticker',
        position_x: 550, position_y: 575, width: 92, height: 92, rotation: 0, z_index: 6,
        content: { glyph: '✨', kind: 'emoji', color: '#F5E6A8', opacity: 1 },
      },
    ],
  },
]
