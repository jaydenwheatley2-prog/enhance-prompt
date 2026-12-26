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

test('enhances the draft, keeps attachments, and undoes', async ($, on) => {
  const box = fake(on, 'make a game [Image #1]', () => 'Make a great game')
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'enhance' })
  expect(box.text).toBe('Make a great game\n\n[Image #1]')
  await ui.press({ key: 'undo' })
  expect(box.text).toBe('make a game [Image #1]')
  expect(await ui.find({ key: 'undo' })).toBeUndefined()
  await ui.unmount()
})

for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
  test(`draws and works on ${surface}`, async ($, on) => {
    const box = fake(on, 'fix it', () => 'Fix it well')
    const ui = await $.ui.mount({ ...BAND, surface })
    await ui.press({ key: 'enhance' })
    expect(box.text).toBe('Fix it well')
    await ui.unmount()
  })
}

test('an empty draft or a command asks no model', async ($, on) => {
  const box = fake(on, '  ', () => 'x')
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'enhance' })
  box.text = '/clear'
  await ui.press({ key: 'enhance' })
  expect(box.asked).toBe(0)
  expect(box.toasts).toBe(2)
  expect(box.text).toBe('/clear')
  await ui.unmount()
})

test('typing on meanwhile is never overwritten', async ($, on) => {
  const box = fake(on, 'fix it', () => {
    box.text = 'fix it now'
    return 'Fix it well'
  })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'enhance' })
  expect(box.text).toBe('fix it now')
  expect(await ui.find({ key: 'enhance' })).toBeDefined()
  await ui.unmount()
})

test('a failed call leaves the draft and the button', async ($, on) => {
  const box = fake(on, 'fix it', () => undefined)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'enhance' })
  expect(box.text).toBe('fix it')
  expect(box.toasts).toBe(1)
  expect(await ui.find({ key: 'enhance' })).toBeDefined()
  await ui.unmount()
})
