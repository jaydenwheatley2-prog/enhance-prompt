import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const BAND = {
  plugin: 'enhance-prompt',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isFocused: false, isWorking: false, maxRows: 10, bodyColumns: 80, scroll: { offset: 0, bodyRows: 5 }, view: {} },
} as const

const fake = (on: On, start: string, reply: () => string | undefined) => {
  const box = { text: start, asked: 0, toasts: 0 }
  on('prompt.read', () => ({ value: { text: box.text, cursor: 0 } }))
  on('prompt.fill', (_, e) => {
    box.text = e.text
    return { isFilled: true, text: e.text, cursor: 0 }
  })
  on('session.messages', () => ({ value: [] }))
  on('ui.toast', () => {
    box.toasts += 1
    return { value: undefined }
  })
  on('model.complete', () => {
    box.asked += 1
    const text = reply()
    const usage = { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }
    return { value: text === undefined ? { isAnswered: false, reason: 'empty-reply', usage } : { isAnswered: true, text, usage } }
  })
  return box
}

const APPS = ['desktop', 'vscode', 'mobile'] as const
const press = { ...BAND, surface: 'terminal' } as const

test('terminal: enhances in the box, keeps attachments, and undoes', async ($, on) => {
  const box = fake(on, 'make a game [Image #1]', () => 'Make a great game')
  const ui = await $.ui.mount(press)
  await ui.press({ key: 'enhance' })
  expect(box.text).toBe('Make a great game\n\n[Image #1]')
  await ui.press({ key: 'undo' })
  expect(box.text).toBe('make a game [Image #1]')
  await ui.unmount()
})

test('terminal: an empty draft or a command asks no model', async ($, on) => {
  const box = fake(on, '  ', () => 'x')
  const ui = await $.ui.mount(press)
  await ui.press({ key: 'enhance' })
  box.text = '/clear'
  await ui.press({ key: 'enhance' })
  expect(box.asked).toBe(0)
  expect(box.toasts).toBe(2)
  await ui.unmount()
})

test('terminal: typing on meanwhile is never overwritten', async ($, on) => {
  const box = fake(on, 'fix it', () => {
    box.text = 'fix it now'
    return 'Fix it well'
  })
  const ui = await $.ui.mount(press)
  await ui.press({ key: 'enhance' })
  expect(box.text).toBe('fix it now')
  await ui.unmount()
})

for (const surface of APPS) {
  test(`${surface}: a box the app shares is enhanced to copy or use`, async ($, on) => {
    const box = fake(on, 'make a game', () => 'Make a great game')
    const copied: string[] = []
    on('ui.copy', (_, e) => {
      copied.push(e.text)
      return { value: { isCopied: true } }
    })
    const ui = await $.ui.mount({ ...BAND, surface })
    await ui.press({ key: 'enhance' })
    expect(box.text).toBe('make a game')
    await ui.press({ key: 'copy' })
    expect(copied).toEqual(['Make a great game'])
    await ui.press({ key: 'use' })
    expect(box.text).toBe('Make a great game')
    await ui.press({ key: 'undo' })
    expect(box.text).toBe('make a game')
    await ui.unmount()
  })

  test(`${surface}: a box it cannot read opens a field, and sends nothing`, async ($, on) => {
    const box = fake(on, '', () => 'Make a great game')
    let sent = 0
    on('prompt.submit', (_, e) => {
      sent += 1
      return { text: e.text }
    })
    on('ui.copy', () => ({ value: { isCopied: false, reason: 'no-clipboard' } }))
    const ui = await $.ui.mount({ ...BAND, surface })
    await ui.press({ key: 'enhance' })
    await ui.press({ key: 'go' })
    expect(box.asked).toBe(0)
    await ui.input({ key: 'draft', text: 'make a game' })
    if ((await ui.find({ key: 'go' })) !== undefined) await ui.press({ key: 'go' })
    expect(await ui.find({ key: 'result' })).toBeDefined()
    expect(box.asked).toBe(1)
    await ui.press({ key: 'copy' })
    expect(box.toasts).toBe(2)
    expect(sent).toBe(0)
    await ui.press({ key: 'close' })
    expect(await ui.find({ key: 'enhance' })).toBeDefined()
    await ui.unmount()
  })
}

test('a failed call keeps what was typed in the field', async ($, on) => {
  const box = fake(on, '', () => undefined)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'enhance' })
  await ui.input({ key: 'draft', text: 'make a game' })
  if (box.asked === 0) await ui.press({ key: 'go' })
  const field = await ui.find({ key: 'draft' })
  expect(JSON.stringify(field?.props)).toContain('make a game')
  await ui.unmount()
})
