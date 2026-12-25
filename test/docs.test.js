import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

const read = path => readFileSync(path, 'utf8')
const pages = [
  'README.md', 'README.zh-CN.md', 'docs/setup.md', 'docs/setup.zh-CN.md',
  'docs/protocol.md', 'CONTRIBUTING.md', 'CHANGELOG.md', 'SECURITY.md',
  '.github/pull_request_template.md'
]

test('project documentation links to existing files and section headings', () => {
  for (const page of pages) {
    for (const [, link] of read(page).matchAll(/\]\(([^)]+)\)/g)) {
      if (link.startsWith('https://') || link.startsWith('http://')) continue
      const [target, fragment] = link.split('#')
      const file = target ? join(dirname(page), target) : page
      assert.ok(existsSync(file), page + ' links to missing file ' + link)
      if (!fragment) continue
      const ids = [...read(file).matchAll(/^#+ (.+)$/gm)].map(([, title]) =>
        title.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-'))
      assert.ok(ids.includes(fragment), page + ' links to missing heading ' + link)
    }
  }
})

test('both introductions link to their browser demo before setup and show the desk layout', () => {
  for (const [file, lang] of [['README.md', 'en'], ['README.zh-CN.md', 'zh']]) {
    const text = read(file)
    assert.ok(text.split('## ')[0].includes('https://pansalegrand.github.io/OpenPhoneRig/#lang=' + lang))
    assert.ok(text.includes('(docs/desk.svg)'))
    assert.ok(text.includes('(docs/preview-' + lang + '.png)'))
  }
})
