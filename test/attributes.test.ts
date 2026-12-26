import { describe, expect, test } from 'vitest'
import { runMarkdownTests } from './utils'
import { astToMarkdown, markdownToAST } from './utils/markdown'

describe('Attributes', () => {
  runMarkdownTests({
    'id-suger': {
      markdown: ':test{#id} text',
    },
    'class-suger': {
      markdown: ':test{.class .another-class key="value"} text',
      expected: ':test{.class.another-class key="value"} text',
    },
    'boolean': {
      markdown: ':test{prop} text',
      expected: ':test{prop="true"} text',
    },
    'html-characters': {
      markdown: ':test{icon="&copy;"} text',
      expected: ':test{icon="©"} text',
    },
    'html-characters-unquoted': {
      markdown: ':test{icon=&copy;} text',
      expected: ':test{icon="©"} text',
    },
    'value-with-space': {
      markdown: ':test{attr= value} text',
      expected: ':test{attr="value"} text',
    },
    'invalid-binding': {
      markdown: ':test{:} text',
      expected: ':test{:} text',
    },
    'fragment-attribute': {
      markdown: '[![Nuxt](https://nuxtjs.org/design-kit/colored-logo.svg){.nest}](https:test){.cls}',
      expected: '[![Nuxt](https://nuxtjs.org/design-kit/colored-logo.svg){.nest}](https\\:test){.cls}',
    },
    'image': {
      markdown: '![Nuxt](https://nuxtjs.org/design-kit/colored-logo.svg){#id .class}',
    },
    'nested': {
      markdown: '[Hello [World]{.x}](/world){style="color: green"}',
    },
    'nested2': {
      markdown: '[Hello [World](/world){.x}]{style="color: green"}',
    },
    'nested3': {
      markdown: '_**[Nuxt](https://nuxtjs.org){#id .class} strong**{#id2 .class2} emphasis_{#id3 .class3}',
    },
    'code': {
      markdown: '`code`{#id .class}',
    },
    '# in class': {
      markdown: '`code`{#id .bg-[#E74249]}',
    },
    'strong': {
      markdown: '**strong**{#id .class}',
    },
    'link': {
      markdown: '[Nuxt](https://nuxtjs.org){#id .class}',
    },
    'linkReference': {
      markdown: '[Nuxt][nuxt]{#id .class}\n\n[nuxt]: https://nuxt.com',
    },
    'emphasis': {
      markdown: '_emphasis_{#id .class}',
    },
    'nested-in-table': {
      markdown: [
        '| Col1 |      Col2      |',
        '|  --  |      -----     |',
        '|  aa  | [a](/a){a="a"} |',
      ].join('\n'),
      expected: [
        '| Col1 | Col2           |',
        '| ---- | -------------- |',
        '| aa   | [a](/a){a="a"} |',
      ].join('\n'),
    },
    'ignoreEscapeCharacterInNormalAttribute': {
      markdown: ':copy{code="D:\\Software\\"}',
      expected: ':copy{code="D:\\Software\\"}',
      extra: (_md, ast) => {
        expect(ast.children[0].type).toBe('textComponent')
        expect(ast.children[0].attributes.code).toBe('D:\\Software\\')
      },
    },
    'ignoreEscapeCharacterInNormalAttributeYaml': {
      markdown: '::copy\n---\ncode: D:\\Software\\\n---\n::',
      expected: '::copy\n---\ncode: D:\\Software\\\n---\n::',
      extra: (_md, ast) => {
        expect(ast.children[0].type).toBe('containerComponent')
        expect(ast.children[0].fmAttributes.code).toBe('D:\\Software\\')
      },
    },
    'sort-attributes': {
      markdown: ':test{a="a" c="c" b="b"} text',
      expected: ':test{a="a" b="b" c="c"} text',
    },
    'preserveOrder': {
      markdown: ':test{a="a" c="c" b="b"} text',
      expected: ':test{a="a" c="c" b="b"} text',
      mdcOptions: {
        attributes: {
          preserveOrder: true,
        },
      },
    },
  })

  describe('array and object values', () => {
    const stringify = async (type: string, attributes: Record<string, any>) => {
      const node = type === 'inlineCode'
        ? { type, value: 'code', attributes }
        : { type, name: 'comp', attributes, children: [] }
      const markdown = await astToMarkdown({ ast: { type: 'root', children: [{ type: 'paragraph', children: [node] }] }, frontmatter: {} })
      return markdown.trim()
    }

    test.each(['class', 'className'])('writes each item of a `%s` array as its own class', async (key) => {
      expect(await stringify('textComponent', { [key]: ['a', 'b'] })).toBe(':comp{.a.b}')
      expect(await stringify('inlineCode', { [key]: ['a', 'b'] })).toBe('`code`{.a.b}')
    })

    test('writes objects and arrays as bound JSON', async () => {
      expect(await stringify('textComponent', { meta: { x: 1 }, list: [1, 2] })).toBe(':comp{:list=\'[1,2]\' :meta=\'{"x":1}\'}')
    })

    test('does not add a second colon to a key that is already bound', async () => {
      expect(await stringify('textComponent', { ':meta': { x: 1 } })).toBe(':comp{:meta=\'{"x":1}\'}')
      expect(await stringify('textComponent', { ':list': [1] })).toBe(':comp{:list=\'[1]\'}')
    })

    test('keeps the value when the markdown is parsed again', async () => {
      const meta = { text: 'I\'d love to', nested: { list: ['a', 1, null] } }
      const { ast } = await markdownToAST(await stringify('textComponent', { meta })) as any
      expect(JSON.parse(ast.children[0].attributes[':meta'])).toEqual(meta)
    })
  })
})
