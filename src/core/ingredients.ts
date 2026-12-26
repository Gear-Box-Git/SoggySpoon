export type IngredientId =
  | 'tomato' | 'apple' | 'mushroom' | 'lemon' | 'peas' | 'potato' | 'carrot' | 'beetroot' | 'egg'
  | 'onion' | 'turnip' | 'pear' | 'aubergine' | 'garlic' | 'plum' | 'pepper' | 'sweetcorn' | 'radish'
  | 'broccoli' | 'leek' | 'lime' | 'parsnip' | 'sprout' | 'pumpkin';

/** A collision ball in the ingredient's own frame. x is the long axis, y is "best side up". */
export type Ball = readonly [x: number, y: number, z: number, r: number];

export interface Ingredient {
  id: IngredientId;
  name: string;
  plural: string;
  floats: boolean;
  /** Stop (0 to 5) where it first appears. */
  stop: number;
  balls: readonly Ball[];
  like?: IngredientId;
}

/** Overall size of food in the tub. Bigger food is easier to recognise and hides more of what is under it. */
export const SCALE = 1.18;
const I = (id: IngredientId, name: string, plural: string, floats: boolean, stop: number, balls: Ball[], like?: IngredientId): Ingredient =>
  ({ id, name, plural, floats, stop, balls: balls.map((b) => b.map((v) => v * SCALE) as unknown as Ball), like });

export const INGREDIENTS: readonly Ingredient[] = [
  I('tomato', 'tomato', 'tomatoes', true, 0, [[0, 0, 0, 0.46]]),
  I('apple', 'apple', 'apples', true, 0, [[0, 0, 0, 0.45]]),
  I('mushroom', 'mushroom', 'mushrooms', true, 0, [[0, 0.02, 0, 0.45]]),
  I('lemon', 'lemon', 'lemons', true, 0, [[-0.13, 0, 0, 0.37], [0.13, 0, 0, 0.37]]),
  I('peas', 'pea pod', 'pea pods', true, 0, [[-0.42, 0, 0, 0.2], [0, 0, 0, 0.24], [0.42, 0, 0, 0.2]]),
  I('potato', 'potato', 'potatoes', false, 0, [[-0.15, 0, 0, 0.38], [0.15, 0, 0, 0.37]]),
  I('carrot', 'carrot', 'carrots', false, 0, [[-0.46, 0, 0, 0.13], [-0.12, 0, 0, 0.21], [0.24, 0, 0, 0.26], [0.68, 0.04, 0, 0.12]]),
  I('beetroot', 'beetroot', 'beetroots', false, 0, [[0, 0, 0, 0.42]]),
  I('egg', 'egg', 'eggs', false, 0, [[-0.05, 0, 0, 0.36], [0.1, 0, 0, 0.31]]),
  I('onion', 'onion', 'onions', true, 1, [[0, 0, 0, 0.44]], 'turnip'),
  I('turnip', 'turnip', 'turnips', false, 1, [[0, 0, 0, 0.45]], 'onion'),
  I('pear', 'pear', 'pears', false, 1, [[-0.16, 0, 0, 0.38], [0.27, 0, 0, 0.24]], 'apple'),
  I('aubergine', 'aubergine', 'aubergines', true, 2, [[-0.32, 0, 0, 0.31], [0.06, 0, 0, 0.26], [0.36, 0, 0, 0.21]]),
  I('garlic', 'garlic', 'garlic bulbs', false, 2, [[0, 0, 0, 0.39]], 'mushroom'),
  I('plum', 'plum', 'plums', false, 2, [[-0.05, 0, 0, 0.36], [0.06, 0, 0, 0.36]], 'beetroot'),
  I('pepper', 'red pepper', 'red peppers', true, 3, [[0, 0, 0, 0.47]], 'tomato'),
  I('sweetcorn', 'sweetcorn', 'sweetcorn cobs', true, 3, [[-0.4, 0, 0, 0.21], [-0.04, 0, 0, 0.27], [0.32, 0, 0, 0.27]]),
  I('radish', 'radish', 'radishes', false, 3, [[0, 0, 0, 0.36]], 'beetroot'),
  I('broccoli', 'broccoli', 'broccoli heads', true, 4, [[0, 0, 0, 0.46]]),
  I('leek', 'leek', 'leeks', false, 4, [[-0.52, 0, 0, 0.17], [-0.18, 0, 0, 0.18], [0.16, 0, 0, 0.2], [0.5, 0, 0, 0.22]]),
  I('lime', 'lime', 'limes', true, 4, [[-0.08, 0, 0, 0.36], [0.08, 0, 0, 0.36]], 'lemon'),
  I('parsnip', 'parsnip', 'parsnips', false, 5, [[-0.48, 0, 0, 0.12], [-0.12, 0, 0, 0.21], [0.24, 0, 0, 0.29]], 'carrot'),
  I('sprout', 'sprout', 'sprouts', false, 5, [[0, 0, 0, 0.36]], 'lime'),
  I('pumpkin', 'pumpkin', 'pumpkins', true, 5, [[0, 0, 0, 0.5]]),
];
export const ING: Record<IngredientId, Ingredient> = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i])) as Record<IngredientId, Ingredient>;
export const ING_IDS = INGREDIENTS.map((i) => i.id);
