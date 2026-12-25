import { assert, mockEditorHost, test } from 'orca/testing'
import { start, applyText } from './sync'
test('viewing a file and receiving an external update never writes to disk', async () => {
  const host = mockEditorHost({text: '# Mở'})
  const doc = await start()
  assert.equal(doc.value, '# Mở')
  let last = ''
  doc.onReplace(value => { last = value })
  host.replace('# Đổi')
  await host.flush()
  assert.equal(last, '# Đổi')
  assert.equal(host.edits.length, 0)
  doc.dispose()
  host.dispose()
})
test('split editor saves literal Markdown with Windows line endings', async () => {
  const host = mockEditorHost({text: 'A\r\nB'})
  const doc = await start()
  doc.change(applyText('A\n**B**\n', doc.value))
  await doc.flush()
  assert.equal(host.text, 'A\r\n**B**\r\n')
  doc.dispose()
  host.dispose()
})
