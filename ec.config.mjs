// The blocks of code. A file of its own, because the component <Code> reads it too.
import { codeTheme } from './code-theme.ts'

export default {
  themes: [codeTheme('dark'), codeTheme('light')],
  styleOverrides: { borderRadius: '0', borderWidth: '0', frames: { shadowColor: 'transparent' } },
  // Its limit of half a second for a line leaves the line with wrong colors on a slow machine.
  shiki: { transformers: [{ name: 'no-limit', preprocess: (code, options) => void (options.tokenizeTimeLimit = 0) }] },
}
