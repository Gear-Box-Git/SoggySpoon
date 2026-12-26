export interface Step { text: string; until: string; times?: number; hand?: 'item' | 'rim' | 'swipe' | 'middle' | 'plug' | 'ladle' | 'saucer' | 'rinse'; /** Moves on by itself after this long. */ secs?: number; }
export interface Lesson { id: string; steps: Step[]; }
const L: Record<string, Step[]> = {
  '1': [{ text: 'Tap food that a customer wants', until: 'pick', times: 2, hand: 'item' }, { text: 'Fill a whole order and Dabs cooks it', until: 'serve', hand: 'item' }, { text: 'Serve everyone to empty the tub', until: 'pick', times: 3 }],
  '2': [{ text: 'Your board has six spaces', until: 'pick', times: 2 }, { text: 'Finish one order before you start the next', until: 'serve' }],
  '3': [{ text: 'Some food floats. Potatoes and carrots sink.', until: 'pick', times: 2 }, { text: 'You can only pick what isn’t covered', until: 'pick', times: 3 }],
  '4': [{ text: 'Drag the rim to tilt the tub', until: 'tilt', hand: 'rim' }, { text: 'Heavy food rolls down, floating food drifts up', until: 'pick', times: 2 }, { text: 'Tap the rim to set the tub level', until: 'pick', times: 3 }],
  '5': [{ text: 'Can’t find it? The ladle can', until: 'ladle', hand: 'ladle' }, { text: 'It’s ready again after a few orders', until: 'pick', times: 3 }],
  '8': [{ text: 'Pull the plug to see everything on the bottom', until: 'plug', hand: 'plug' }],
  '21': [{ text: 'Swipe the leaves aside', until: 'brush', times: 3, hand: 'swipe' }],
  '41': [{ text: 'Touch the dark water to move your lantern', until: 'light', hand: 'middle' }, { text: 'Then tap the food you can see', until: 'pick' }],
  '61': [{ text: 'Numbered orders go from left to right', until: 'serve' }],
  '81': [{ text: 'Boats will rock the tub. It’s good for finding things.', until: 'pick', times: 6 }],
  '101': [{ text: 'Tap the ice to crack it', until: 'crack', times: 2, hand: 'middle' }],
};
export function lessonFor(key: string, seen: Record<string, 1>): Lesson | null {
  const s = L[key]; if (!s || seen['l' + key]) return null;
  return { id: 'l' + key, steps: s.map((x) => ({ ...x })) };
}
