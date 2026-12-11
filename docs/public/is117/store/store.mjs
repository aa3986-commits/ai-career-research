import { calculate, COLORS, DESIGNS, PAYMENTS, readOrders, saveOrder } from './order-model.mjs?v=colors1'
const $ = id => document.getElementById(id)
const money = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'})
const format = cents => money.format(cents / 100)
const layout = new URLSearchParams(window.location.search).get('layout') === 'b' ? 'b' : 'a'
document.body.dataset.layout = layout
$('variant-' + layout).setAttribute('aria-current', 'page')
if (layout === 'b') {
  $('section-label').textContent = 'VERSION B / STICKER STUDIO'
  $('intro-copy').textContent = 'Pick a character or keep it plain. The preview shows your design as you order.'
  $('checkout-heading').textContent = 'Build a sticker tee'
  for (const design of ['cat', 'ghost', 'robot', 'bolt', 'wave']) {
    const option = document.createElement('option')
    option.value = design
    option.textContent = DESIGNS[design]
    $('design').append(option)
  }
  const gallery = document.createElement('fieldset')
  gallery.className = 'sticker-gallery'
  const legend = document.createElement('legend')
  legend.textContent = 'Sticker designs'
  gallery.append(legend)
  for (const [design, icon] of Object.entries({cat:'🐱', ghost:'👻', robot:'🤖', bolt:'⚡', wave:'🌊'})) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.sticker = design
    button.setAttribute('aria-pressed', 'false')
    const art = document.createElement('span')
    art.textContent = icon
    art.setAttribute('aria-hidden','true')
    button.append(art, DESIGNS[design])
    button.addEventListener('click', () => {
      $('design').value = design
      updateDesign()
    })
    gallery.append(button)
  }
  $('design').closest('.design-field').after(gallery)
  const colorField = document.createElement('div')
  colorField.className = 'design-field'
  const colorLabel = document.createElement('label')
  colorLabel.htmlFor = 'shirt-color'
  colorLabel.textContent = 'Shirt color'
  const colorPicker = document.createElement('select')
  colorPicker.id = 'shirt-color'
  for (const [color, item] of Object.entries(COLORS)) {
    const option = document.createElement('option')
    option.value = color
    option.textContent = item.label
    colorPicker.append(option)
  }
  colorField.append(colorLabel, colorPicker)
  gallery.after(colorField)
  $('design').options[0].textContent = 'No print'
  colorPicker.addEventListener('change', updateDesign)
  const product = document.querySelector('.product')
  product.after(product.querySelector('.intro'), document.querySelector('.checkout'), product.querySelector('.product-art'), $('fit-guide'))
  product.remove()
  $('product-name').closest('.intro').classList.add('intro-b')
}

function updateDesign() {
  const design = $('design').value
  for (const graphic of ['stripe','mountain','cat','ghost','robot','bolt','wave']) $('art-'+graphic).style.display = design === graphic ? '' : 'none'
  $('art-fit').style.display = design === 'plain' ? '' : 'none'
  document.querySelectorAll('[data-sticker]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.sticker === design)))
  const color = COLORS[$('shirt-color')?.value ?? 'white']
  $('shirt-fabric').setAttribute('fill', color.fill)
  $('shirt-fabric').setAttribute('stroke', color.label === 'Navy' ? '#141e36' : '#343a39')
  const label = layout === 'b' ? color.label + ' · ' + (design === 'plain' ? 'No print' : DESIGNS[design]) : DESIGNS[design]
  $('art-title').textContent = 'Shirt preview: ' + label
  $('design-caption').textContent = label + ' · shirt preview'
}

function updateTotal() {
  try {
    const bill = calculate($('quantity').valueAsNumber)
    $('subtotal').textContent = format(bill.subtotalCents)
    $('total').value = format(bill.totalCents)
  } catch {
    $('subtotal').textContent = 'Not calculated'
    $('total').value = 'Not calculated'
  }
}

function showHistory() {
  const orders = readOrders(window.localStorage)
  $('orders').replaceChildren(...orders.map(order => {
    const item = document.createElement('li')
    const ref = document.createElement('strong')
    const info = document.createElement('span')
    const total = document.createElement('strong')
    ref.textContent = order.reference
    info.textContent = `${DESIGNS[order.design]} · Size ${order.size} · Quantity ${order.quantity} · Version ${order.layout.toUpperCase()}`
    if (order.layout === 'b') info.textContent = COLORS[order.color].label + ' · ' + (order.design === 'plain' ? info.textContent.replace(DESIGNS.plain, 'No print') : info.textContent)
    if (order.payment) info.textContent += ' · ' + PAYMENTS[order.payment]
    total.textContent = format(order.totalCents)
    item.append(ref, info, total)
    return item
  }))
  $('empty-history').hidden = orders.length !== 0
}

function storageError() {
  $('storage-error').textContent = "This browser wouldn't save or read the demo order. Check that website storage is allowed and try again."
  $('storage-error').hidden = false
}

$('design').addEventListener('change', updateDesign)
updateDesign()
$('quantity').addEventListener('input', updateTotal)
const addressFields = ['street','city','state','zip'].map(part => $('ship-' + part))
function setAddressRequirements() {
  const started = addressFields.some(field => field.value.trim() !== '')
  addressFields.forEach(field => {
    field.required = started
    field.setCustomValidity(started && !field.value.trim() ? 'Enter a sample value or clear all address fields.' : '')
  })
  return started
}
addressFields.forEach(field => {
  field.addEventListener('input', setAddressRequirements)
  field.addEventListener('invalid', () => { $('shipping').open = true })
})
$('use-sample').addEventListener('click', () => {
  const sample = ['123 Demo Lane', 'Newark', 'NJ', '07102']
  addressFields.forEach((field, i) => { field.value = sample[i] })
  setAddressRequirements()
})
$('order-form').addEventListener('submit', event => {
  event.preventDefault()
  const hasAddress = setAddressRequirements()
  if (!$('order-form').reportValidity()) return
  $('order-status').textContent = ''
  $('storage-error').hidden = true
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase()
  const reference = `WT-${Date.now().toString(36).toUpperCase()}-${suffix.padEnd(6, '0')}`
  try {
    const order = saveOrder(window.localStorage, {design: $('design').value, color: $('shirt-color')?.value ?? 'white', payment: $('payment').value, size: $('size').value, quantity: $('quantity').valueAsNumber, layout, reference})
    showHistory()
    $('order-status').textContent = `Demo order ${order.reference} saved. Total: ${format(order.totalCents)}.${hasAddress ? ' Demo address checked, not saved.' : ''} No payment was taken.`
    addressFields.forEach(field => { field.value = '' })
    setAddressRequirements()
  } catch {
    storageError()
  }
})
try { showHistory() } catch { storageError() }
