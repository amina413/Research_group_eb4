import { createCn } from 'cn/config'

/**
 * Class merger that knows the design system's font-size tokens (src/index.css).
 * Without this, `text-helper` etc. are read as text colours and a button's
 * `text-primary-foreground` gets dropped when a size class is added.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [{ text: ['hero', 'banner', 'section', 'subsection', 'body', 'helper', 'number', 'progress'] }],
    },
  },
})
