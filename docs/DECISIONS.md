# Decisions the design left open

**Seeing the food**
- Food is drawn 18% larger than its first models and the tub fills most of the screen's width, so the smallest item is still about 23 dp wide on a 360 x 640 phone.
- Water tints the food only slightly. The tub floor takes the strong tint, so sunken food stands out from it.
- Round food leans back in the tub so its side, stem and point show, because that is what the order card shows.
- Phones stay upright and tablets turn freely, because the tub is too small on a phone held sideways.

**Playing**
- Tapping food always means the food. Tapping dark water moves the lantern, tapping ice cracks it, and tapping the rim sets the tub level again.
- Dragging tilts the tub, except on leaves (it brushes them) and in the dark (it moves the lantern). Dragging the rim always tilts.
- Leaves do not follow the tilt, and there are fewer of them as the tub empties. Otherwise they pile up on the last floating food.
- Numbered orders refuse food whose turn has not come. Nothing is lost.
- If no waiting order fits the free spaces, a customer who can be served nips to the front.
- "Go back" returns to the last order served. Pressing it again goes back one more.
- The plug keeps the water out for two orders, and clears the ice.
- Boats rock the tub every 16 to 23 seconds in The Long Tunnel. Holes in the ice freeze over again in later Frost Fair tubs.

- Food can be picked once half of it shows. It was two fifths at first, but the game was too easy.
- Version 1.0.1 was too easy to play, so tubs from level 2 on are fuller and hold more kinds of food, customers waiting together want different things, and each stop has seven calm levels instead of nine. The board still has six spaces.
- Harder levels borrow earlier tricks. In the second half of The Long Tunnel, levels 91, 95, 98 and 100 go dark and need the lantern.
- Food resting on top of the ice can be picked straight away.
- An old level played again while a new one waits half full keeps its own place.

**Buttons and the boat**
- The first refit is open from the start. Each later one waits until its stop is finished, so it arrives where the design places it and the boat is finished at the end of the canal, not at level 80.
- An extra can be bought only if the rest of the boat stays affordable, so nobody can spend their way out of finishing it.
- Daily, festival and Rush tubs pay no buttons. Nothing on the boat depends on them.
- Daily tubs, festivals and Rush open after level 5. Each stop's Rush opens after its tenth level.
- Festivals begin with three tubs each and gain one a year. Old ones stay open. More in [Outings](OUTINGS.md) and [Audio](AUDIO.md).

**Checking levels**
- "Can be finished" means a bot that uses no helpers, never goes back and only picks what is showing empties the tub, three times over with different timing for main levels.
- Levels are built from fixed seeds. They were once different in Chrome and Node because of random numbers drawn inside a sort, so `npm run verify` now compares both.
