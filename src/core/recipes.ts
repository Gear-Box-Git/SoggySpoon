import type { IngredientId } from './ingredients.ts';
/** How a finished dish is drawn: what it is served in and what it looks like. */
export type DishKind = 'soup' | 'pie' | 'plate' | 'skewer' | 'jar' | 'pan';
export interface Recipe { id: number; stop: number; from: number; name: string; note: string; items: IngredientId[]; kind: DishKind; color: string; }

let n = 0;
/** from = the level within its stop (1 to 20) where the dish first turns up. */
const R = (stop: number, from: number, name: string, items: string, kind: DishKind, color: string, note: string): Recipe =>
  ({ id: n++, stop, from, name, note, items: items.split(' ') as IngredientId[], kind, color });

export const RECIPES: readonly Recipe[] = [
  R(0, 2, 'Towpath Tomato Soup', 'tomato tomato carrot', 'soup', '#e2512f', 'Dabs stirs it with her eyes shut. It makes no difference to her.'),
  R(0, 4, 'Mole’s Breakfast', 'egg mushroom', 'pan', '#f7d24a', 'Best eaten before the ducks wake up.'),
  R(0, 7, 'Bram’s Green Bowl', 'peas peas apple', 'soup', '#8cc63f', 'Bram says it matches. Everyone agrees that it does.'),
  R(0, 10, 'Wharf Hash', 'potato potato egg', 'pan', '#e0ac58', 'Crisp at the edges, soft in the middle, like Burdock.'),
  R(0, 13, 'Beetroot Fizz', 'beetroot lemon', 'jar', '#b3245e', 'Stains everything it touches. Mrs Stilt wears a bib.'),
  R(0, 16, 'Mooring Pie', 'potato carrot mushroom', 'pie', '#dfa04f', 'Heavy enough to hold the boat in a breeze.'),

  R(1, 1, 'Brown Onion Broth', 'onion onion', 'soup', '#b8742f', 'The secret is to cry early and get it over with.'),
  R(1, 4, 'Turnip Mash', 'turnip turnip egg', 'plate', '#eee0b4', 'Teasel eats it with no hands. It is a prickly matter.'),
  R(1, 7, 'Pear and Lemon Pot', 'pear lemon', 'jar', '#efd873', 'Tastes like the last warm day of the year.'),
  R(1, 10, 'Leaf-Fall Crumble', 'apple pear', 'pie', '#d99a4a', 'There is always one real leaf in it. Nobody minds.'),
  R(1, 13, 'Willow Pickle', 'onion turnip beetroot', 'jar', '#c2447a', 'Kept in the bilge until it stops fizzing.'),
  R(1, 17, 'Bend Bake', 'potato onion mushroom', 'pan', '#cf9645', 'Named after the bend, not the shape. The shape is an accident.'),

  R(2, 1, 'Midnight Stew', 'aubergine tomato', 'soup', '#7b3a5e', 'Nobody has seen its true colour. It is always dark out.'),
  R(2, 4, 'Garlic Toadstools', 'garlic mushroom', 'pan', '#d8b98a', 'Keeps vampires away, and most conversations.'),
  R(2, 7, 'Plum Lantern Jam', 'plum plum lemon', 'jar', '#7a2f86', 'Hold it up to a lamp and it glows.'),
  R(2, 10, 'Lock-keeper’s Slice', 'aubergine egg garlic', 'pie', '#c98b4e', 'It takes exactly as long to eat as the lock takes to fill.'),
  R(2, 13, 'Moonlit Mash', 'potato garlic', 'plate', '#f3e8c8', 'Smooth and pale, with a crater for the gravy.'),
  R(2, 16, 'Owl’s Supper', 'plum pear onion', 'plate', '#9d5a6e', 'No owl has ever ordered it. We live in hope.'),

  R(3, 1, 'Kiln Pepper', 'pepper pepper', 'pan', '#df3a26', 'Blistered on a warm brick, as the potters like it.'),
  R(3, 4, 'Brickie’s Corn', 'sweetcorn tomato', 'skewer', '#f6c332', 'One end for holding, one end for eating.'),
  R(3, 7, 'Radish Roses', 'radish radish lemon', 'plate', '#e8487a', 'Dabs carves them by feel. They are mostly roses.'),
  R(3, 10, 'Clay Pot Hotpot', 'pepper onion potato', 'soup', '#c8512b', 'The lid was meant for a bigger pot.'),
  R(3, 13, 'Firebox Skewer', 'pepper sweetcorn aubergine', 'skewer', '#d9702c', 'Turn it three times. Four is showing off.'),
  R(3, 16, 'Glaze Salad', 'radish apple peas', 'plate', '#a9cf5a', 'Shiny as a new teapot.'),

  R(4, 1, 'Tunnel Greens', 'broccoli broccoli', 'plate', '#4d9a3d', 'Tiny trees for passengers who miss the view.'),
  R(4, 4, 'Leek and Potato', 'leek potato', 'soup', '#cfdc9a', 'Echoes nicely if you slurp.'),
  R(4, 7, 'Lime Slosh', 'lime lime pear', 'jar', '#b4d83c', 'Fill the glass halfway. The tunnel spills the rest.'),
  R(4, 10, 'Legger’s Lunch', 'leek egg broccoli', 'pie', '#d3a356', 'For anyone who has walked a boat along the ceiling.'),
  R(4, 13, 'Dripstone Dip', 'lime garlic aubergine', 'plate', '#b0a368', 'Grey, but in a cheerful way.'),
  R(4, 16, 'Light at the End', 'sweetcorn leek carrot', 'soup', '#f2ad38', 'You can see it from a long way off.'),

  R(5, 1, 'Parsnip Steamers', 'parsnip parsnip', 'pan', '#efd9a0', 'Warm your paws first, then your middle.'),
  R(5, 4, 'Snowdrift Sprouts', 'sprout sprout garlic', 'plate', '#86b049', 'Dawdle has asked for seconds. It is a winter miracle.'),
  R(5, 7, 'Pumpkin Bowl', 'pumpkin onion', 'soup', '#f08a24', 'Served in itself, which saves on washing up.'),
  R(5, 10, 'Skater’s Roast', 'parsnip potato carrot', 'pan', '#dca14b', 'Hold it under your coat and it doubles as a stove.'),
  R(5, 13, 'Frost Fair Pie', 'pumpkin apple plum', 'pie', '#d98a3e', 'Sold by the slice, fought over by the whole.'),
  R(5, 17, 'The Whole Canal', 'sprout tomato leek', 'soup', '#cf5b33', 'One thing from every stop, near enough. Dabs calls it home.'),
];
