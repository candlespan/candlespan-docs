// The colors of code: those of src/styles/site.css, which has them for the rest of the page.
const COLORS = {
  dark: { background: '#17191e', text: '#f2f3f6', comment: '#969ba9', string: '#83c1ff', word: '#c2b3ff', number: '#f9b851' },
  light: { background: '#f7f8fa', text: '#181b22', comment: '#626876', string: '#175bb6', word: '#624ab3', number: '#995300' },
}

export function codeTheme(type: 'dark' | 'light') {
  const { background, text, comment, string, word, number } = COLORS[type]
  const rule = (foreground: string, ...scope: string[]) => ({ scope, settings: { foreground } })
  return {
    name: `candlespan-${type}`,
    type,
    colors: { 'editor.background': background, 'editor.foreground': text },
    tokenColors: [
      rule(comment, 'comment'),
      rule(string, 'string'),
      rule(word, 'keyword', 'storage', 'entity.name.tag'),
      rule(text, 'keyword.operator', 'storage.type.function.arrow'),
      rule(number, 'constant'),
    ],
  }
}
