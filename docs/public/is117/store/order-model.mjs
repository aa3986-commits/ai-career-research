export const STORAGE_KEY = 'white-tee-lab.demo.orders.v1'
export const PRICING = Object.freeze({ unitCents: 1900, shippingCents: 500, taxCents: 0 })
export const DESIGNS = Object.freeze({ plain: 'Plain White', stripe: 'Blue Stripe', mountain: 'Mountain Badge', cat: 'Space Cat', ghost: 'Happy Ghost', robot: 'Retro Robot', bolt: 'Neon Bolt', wave: 'Ocean Wave' })
export const COLORS = Object.freeze({ white: { label: 'White', fill: '#fbfbf8' }, navy: { label: 'Navy', fill: '#263957' }, sage: { label: 'Sage Green', fill: '#a6b79a' }, sand: { label: 'Sand', fill: '#dec29a' } })
export const PAYMENTS = Object.freeze({ 'demo-card': 'Demo card', 'demo-delivery': 'Pay on delivery (demo)' })
const SIZES = new Set(['S', 'M', 'L', 'XL'])
const LAYOUTS = new Set(['a', 'b'])

export function calculate(quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    throw new RangeError('Choose a whole quantity from 1 to 10.')
  }
  const subtotalCents = PRICING.unitCents * quantity
  return { subtotalCents, totalCents: subtotalCents + PRICING.shippingCents + PRICING.taxCents }
}

export function buildOrder({design = 'plain', color = 'white', payment = null, size, quantity, layout, reference}) {
  if (!Object.hasOwn(DESIGNS, design)) throw new RangeError('Select a shirt design.')
  if (!Object.hasOwn(COLORS, color)) throw new RangeError('Select a shirt color.')
  if (payment !== null && !Object.hasOwn(PAYMENTS, payment)) throw new RangeError('Select a demo payment method.')
  if (!SIZES.has(size)) throw new RangeError('Select a shirt size.')
  if (!LAYOUTS.has(layout)) throw new RangeError('Invalid layout.')
  if (typeof reference !== 'string' || !/^WT-[A-Z0-9-]{3,40}$/.test(reference)) {
    throw new RangeError('Invalid demo reference.')
  }
  return { reference, layout, design, color, payment, size, quantity, ...calculate(quantity) }
}

export function readOrders(storage) {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return []
  let saved
  try { saved = JSON.parse(raw) } catch { return [] }
  if (!Array.isArray(saved)) return []
  return saved.flatMap(record => {
    try {
      const order = buildOrder(record)
      if (record.totalCents !== order.totalCents || record.subtotalCents !== order.subtotalCents) return []
      return [order]
    } catch { return [] }
  })
}

export function saveOrder(storage, input) {
  const order = buildOrder(input)
  const orders = [order, ...readOrders(storage)].slice(0, 10)
  storage.setItem(STORAGE_KEY, JSON.stringify(orders))
  return order
}
