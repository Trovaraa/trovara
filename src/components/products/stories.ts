export const stories = {
  plantain: {
    name: 'Plantain', first: 'Choose ripeness', next: 'In the kitchen',
    chapters: [
      { label: 'The bunch', kicker: 'Trovara plantain', title: 'Plantain,', accent: 'two ways.',
        body: 'Mill green plantains from our farm in Ogun State into flour, or let them ripen for sweet, golden dodo.' },
      { label: 'Ripeness', kicker: 'Ripeness guide', title: 'Green or', accent: 'ripe?',
        body: 'Sweet and soft under a spotted skin. Slice it thick for golden, caramelised dodo.' },
    ],
    label: 'Dodo & flour', group: 'Preview plantain products',
    options: [
      { name: 'Dodo', image: 'dodo', kicker: 'In the kitchen', title: 'Time for', accent: 'dodo.',
        body: 'Fry ripe slices until the edges turn deep gold. Serve them hot with rice and beans.' },
      { name: 'Plantain flour', image: 'flour', kicker: 'Planned after harvest', title: 'Plantain', accent: 'flour.',
        body: 'Slice green plantains, dry them and mill them into fine flour for amala, porridge or baking.' },
    ],
  },
  eggs: {
    name: 'Eggs', first: 'Meet the egg', next: 'Fill a crate',
    chapters: [
      { label: 'The hen', kicker: 'Pasture-raised eggs', title: 'It starts', accent: 'with a hen.',
        body: 'Fresh grass, room to roam and a quiet place to lay on our farm in Ogun State.' },
      { label: 'The egg', kicker: 'Morning rounds', title: 'Up with', accent: 'the sun.',
        body: 'At dawn we collect the eggs by hand. We grade them on the farm and mark each crate with the collection date.' },
    ],
    label: 'The crate', group: 'Preview crate size',
    options: [
      { name: '30 eggs', image: '', kicker: 'Packing day', title: 'Fill your', accent: 'crate.',
        body: 'Thirty eggs for a busy kitchen or breakfast for a crowd.' },
      { name: '15 eggs', image: '', kicker: 'Packing day', title: 'Fill your', accent: 'crate.',
        body: 'Cooking for one or two? Ask for a half-crate of fifteen eggs.' },
    ],
  },
  coconut: {
    name: 'Coconut', first: 'Crack it open',
    chapters: [
      { label: 'The shell', kicker: 'Trovara coconut', title: 'Inside a', accent: 'coconut.',
        body: 'One coconut from Ogun State, four ways to use it. Explore coconut flour, cold-pressed oil, milk and toasted chips.' },
      { label: 'The flesh', kicker: 'Freshly cracked', title: 'Flour or', accent: 'oil?',
        body: 'Lift the white flesh from the shell. Press it for oil, or dry the pulp left after making coconut milk and mill it into flour.' },
    ],
    label: 'Four ways', group: 'Preview coconut products',
    options: [
      { name: 'Flour', image: 'coconut-flour', action: 'Mill flour', kicker: 'Planned after harvest', title: 'Coconut', accent: 'flour.',
        body: 'We plan to mill dried coconut pulp into a fine flour. Try it in pancakes or banana bread for a hint of coconut.' },
      { name: 'Oil', image: 'coconut-oil', action: 'Press oil', kicker: 'Planned after harvest', title: 'Coconut', accent: 'oil.',
        body: 'We plan to cold-press mature coconut flesh for a fragrant oil to use in cooking and baking.' },
      { name: 'Milk', image: 'milk', kicker: 'Planned after harvest', title: 'Coconut', accent: 'milk.',
        body: 'Grate the flesh and squeeze out the creamy milk. Stir it into a pot of coconut rice.' },
      { name: 'Chips', image: 'chips', kicker: 'Planned after harvest', title: 'Toasted', accent: 'chips.',
        body: 'Thin ribbons of coconut turn crisp as they toast. Scatter a handful over oats or eat them straight.' },
    ],
  },
  'palm-oil': {
    name: 'Palm oil', first: 'See the oil', next: 'Compare packs',
    chapters: [
      { label: 'The fruit', kicker: 'Trovara palm oil', title: 'A bunch', accent: 'of colour.',
        body: 'Look closely at an oil palm bunch. Each glossy fruit holds a little of the oil we plan to press in Ogun State.' },
      { label: 'The press', kicker: 'From the mill', title: 'Deep red', accent: 'palm oil.',
        body: 'The fleshy part around the kernel gives us this rich red oil. We plan to trace each batch back to its harvest.' },
    ],
    label: 'The packs', group: 'Preview palm oil formats',
    options: [
      { name: 'Bottle', image: 'bottle', kicker: 'Planned formats', title: 'For the', accent: 'kitchen.',
        body: 'A bottle for home cooking, from a pot of beans to a Sunday stew. Final sizes will follow at harvest.' },
      { name: 'Bulk', image: 'bulk', kicker: 'Planned formats', title: 'For busy', accent: 'kitchens.',
        body: 'Larger packs for restaurants, caterers and trade buyers. We’ll confirm volumes before supply opens.' },
    ],
  },
}

export type StoryId = keyof typeof stories
export function isStory(id?: string): id is StoryId {
  return !!id && Object.prototype.hasOwnProperty.call(stories, id)
}
