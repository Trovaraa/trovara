import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import test from 'node:test'
import { createPinia, setActivePinia } from 'pinia'
import { useProductsStore } from '../src/stores/products.ts'
import { productArt } from '../src/components/products/productArt.ts'
import { buildCataloguePageSchema, buildProductInformationSchema } from '../src/lib/catalogue-schema.ts'

setActivePinia(createPinia())
const products = useProductsStore().allProducts
const published = products.filter((product) => product.available && product.id !== 'coming-soon')
const root = new URL('../', import.meta.url)

test('OS publishes and withdraws distinct months on the same product cards, specs and summaries', async t => {
  const { refreshAvailability, supplySummary } = await import('../src/data/forecasts.ts')
  const months = { coconut: '2098-06', plantain: '2097-03', 'palm-oil': '2097-03', poultry: '2097-04', eggs: '2097-05' }
  const periods = { coconut: 'June 2098', plantain: 'March 2097', 'palm-oil': 'March 2097', poultry: 'April 2097', eggs: 'May 2097' }
  const fetchMock = t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(path, '/availability-api')
    assert.equal(options.cache, 'no-store')
    assert.equal(options.credentials, 'omit')
    return Response.json({ availabilityMonths: months })
  })
  for (const product of published) assert.equal(product.availabilityNote, 'Date to be confirmed')
  await refreshAvailability()
  for (const [id, period] of Object.entries(periods)) {
    const product = published.find(item => item.id === id)
    assert.ok(product?.waitlist, id)
    assert.equal(product.availabilityNote, 'Expected ' + period, id)
    assert.equal(product.specs.find(row => row.label === 'Expected availability')?.value, period, id)
  }
  assert.match(supplySummary.value, /plantain and palm oil in March 2097/)
  assert.match(supplySummary.value, /chicken in April 2097/)
  assert.match(supplySummary.value, /eggs in May 2097/)
  fetchMock.mock.mockImplementation(async () => Response.json({ availabilityMonths: { eggs: '2097-13', plantain: '2098-11' } }))
  await refreshAvailability()
  assert.equal(supplySummary.value, 'We expect plantain in November 2098.')
  assert.equal(published.find(item => item.id === 'eggs').availabilityNote, 'Date to be confirmed')
  fetchMock.mock.mockImplementation(async () => { throw new Error('offline') })
  await refreshAvailability()
  for (const product of published) assert.equal(product.availabilityNote, 'Date to be confirmed')
  assert.doesNotMatch(supplySummary.value, /209[78]/)
})

test('all published products have local catalogue artwork, including the non-story chicken page', async () => {
  for (const product of published) {
    const art = productArt(product.id)
    assert.ok(art, product.id)
    await access(new URL(`public/images/products/story-${art}.webp`, root))
  }
  assert.equal(productArt('coming-soon'), undefined)
  assert.equal(productArt('constructor'), undefined)
})

test('catalogue describes the five published information pages, not incomplete products', () => {
  const schema = buildCataloguePageSchema(products)
  assert.equal(schema['@type'], 'CollectionPage')
  assert.equal(schema.url, 'https://www.trovara.farm/products/')
  assert.equal(schema.mainEntity['@type'], 'ItemList')
  assert.equal(schema.mainEntity.itemListElement.length, 5)
  assert.deepEqual(schema.mainEntity.itemListElement.map((item) => item.position), [1, 2, 3, 4, 5])
  assert.deepEqual(schema.mainEntity.itemListElement.map((item) => item.url),
    published.map((product) => `https://www.trovara.farm/products/${product.id}/`))
})

test('every information page has its real description, canonical URL and existing image', async () => {
  for (const product of published) {
    const schema = buildProductInformationSchema(product)
    assert.equal(schema['@type'], 'WebPage')
    assert.equal(schema.name, `Trovara ${product.name}`)
    assert.equal(schema.description, product.description)
    assert.equal(schema.url, `https://www.trovara.farm/products/${product.id}/`)
    assert.equal(schema.primaryImageOfPage.contentUrl, `https://www.trovara.farm${product.image}`)
    await access(new URL(`public${product.image}`, root))
  }
})

test('waitlists and enquiries never invent offers, prices, availability, reviews or terms', () => {
  const schemas = [buildCataloguePageSchema(products),
    ...published.flatMap((product) => [buildProductInformationSchema(product),
      buildProductInformationSchema({ ...product, waitlist: false })])]
  const serialized = JSON.stringify(schemas)
  assert.doesNotMatch(serialized, /"@type":"(?:Product|Offer|AggregateOffer|Review|AggregateRating)"/)
  assert.doesNotMatch(serialized, /"(?:offers|price|priceCurrency|availability|review|aggregateRating|shippingDetails|hasMerchantReturnPolicy)":/)
})

test('unpublished and unknown products do not emit structured data', () => {
  assert.equal(buildProductInformationSchema(), undefined)
  assert.equal(buildProductInformationSchema(products.find((p) => p.id === 'coming-soon')), undefined)
  assert.equal(buildProductInformationSchema({ ...published[0], available: false }), undefined)
  const schema = buildProductInformationSchema({ ...published[0], image: undefined })
  assert.ok(!('primaryImageOfPage' in schema))
})

test('both Vue views use the tested schema builders without inline Product or Offer markup', async () => {
  for (const [file, builder] of [['ProductsView.vue', 'buildCataloguePageSchema'],
    ['ProductDetailView.vue', 'buildProductInformationSchema']]) {
    const source = await readFile(new URL(`src/views/${file}`, root), 'utf8')
    assert.ok(source.includes(`computed(() => ${builder}(`))
    assert.doesNotMatch(source, /'@type':\s*'(?:Product|Offer)'/)
  }
})
