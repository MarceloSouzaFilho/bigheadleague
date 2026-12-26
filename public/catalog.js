const styles = ['body', 'head', 'uniform', 'hair', 'beard', 'eyes']
const colors = ['skinColor', 'eyeColor', 'hairColor', 'beardColor', 'primaryColor',
  'secondaryColor', 'shortsColor', 'socksColor', 'bootsColor']
const scores = ['speed', 'kick', 'jump']
const identifier = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/

function check(valid, field) {
  if (!valid) throw new Error('Invalid ' + field)
}

function record(value, keys, path) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key)), path)
}

export function validateCatalog(data, components) {
  record(components, styles, 'components')
  for (const key of styles) {
    const options = components[key]
    check(Array.isArray(options) && options.length && options.every(id =>
      typeof id === 'string' && identifier.test(id)) && new Set(options).size === options.length, key)
  }
  record(data, ['schemaVersion', 'characters'], 'catalog')
  check(data.schemaVersion === 1, 'schemaVersion')
  check(Array.isArray(data.characters), 'characters')
  const seen = new Set()
  for (const [index, item] of data.characters.entries()) {
    const path = 'character ' + (index + 1)
    record(item, ['id', 'name', 'active', 'appearance', 'attributes'], path)
    const { id, name, active, appearance, attributes } = item
    check(typeof id === 'string' && identifier.test(id), path + ' id')
    if (seen.has(id)) throw new Error('Duplicate character id ' + id)
    seen.add(id)
    check(typeof name === 'string' && name.length <= 24 && name === name.trim() &&
      /^[\p{L}\p{M}\p{N} .'’_-]+$/u.test(name) && /[\p{L}\p{N}]/u.test(name), path + ' name')
    check(typeof active === 'boolean', path + ' active')
    record(appearance, [...styles, ...colors], path + ' appearance')
    for (const key of styles) check(components[key].includes(appearance[key]), path + ' ' + key)
    for (const key of colors) {
      check(typeof appearance[key] === 'string' && /^#[a-f0-9]{6}$/i.test(appearance[key]), path + ' ' + key)
    }
    record(attributes, scores, path + ' attributes')
    for (const key of scores) {
      const value = attributes[key]
      check(Number.isInteger(value) && value >= 1 && value <= 10, path + ' ' + key)
    }
  }
  return data
}

export function resolvePair(data, ids) {
  check(Array.isArray(ids) && ids.length === 2, 'selection')
  const pair = Array.from(ids, id => {
    const item = data.characters.find(c => c.id === id && c.active === true)
    if (!item) throw new Error('Character missing or inactive')
    return { ...item, appearance: { ...item.appearance }, attributes: { ...item.attributes } }
  })
  if (ids[0] === ids[1]) {
    const kit = pair[1].appearance
    const [r, g, b] = kit.primaryColor.slice(1).match(/../g).map(hex => parseInt(hex, 16))
    // Escolha um uniforme claro ou escuro em função do brilho do original.
    const bright = .299 * r + .587 * g + .114 * b > 128
    kit.primaryColor = bright ? '#201840' : '#fff373'
    kit.secondaryColor = bright ? '#ffc238' : '#301b52'
    kit.shortsColor = kit.secondaryColor
    kit.socksColor = kit.primaryColor
  }
  return pair
}
