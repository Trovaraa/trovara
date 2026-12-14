const artwork = new Map([
  ['coconut', 'open-coconut'],
  ['plantain', 'green'],
  ['palm-oil', 'palm'],
  ['poultry', 'hen'],
  ['eggs', 'nesting'],
])

export function productArt(id: string) {
  return artwork.get(id)
}
