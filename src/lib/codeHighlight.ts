import Prism from 'prismjs'
import 'prismjs/components/prism-sql'
import 'prismjs/components/prism-java'
import 'prismjs/components/prism-c'
import 'prismjs/components/prism-cpp'

export type CodeLanguage = 'sql' | 'java' | 'c' | 'algebra' | 'text'

const C_HINT =
  /(?:#include\s*[<"]|\b(?:int|void|double|float|char|struct|return|for|while)\s+(?:[A-Za-z_]\w*\s*\(|main\b))/
const JAVA_HINT =
  /\b(?:Class\.forName|String\s+[A-Za-z_]|DriverManager|PreparedStatement|Connection\s+[A-Za-z_]|ResultSet)\b/
const SQL_HINT = /\b(?:SELECT|INSERT|UPDATE|DELETE|CREATE|GRANT|REVOKE|DECLARE|FETCH)\b/i

export function detectCodeLanguage(text: string): CodeLanguage {
  const trimmed = text.trim()
  if (!trimmed) return 'text'
  if (JAVA_HINT.test(trimmed)) return 'java'
  if (
    SQL_HINT.test(trimmed) ||
    (/^\s*--/.test(trimmed) && /\b(?:SELECT|INSERT|UPDATE|DELETE|BEGIN|END)\b/i.test(trimmed))
  )
    return 'sql'
  if (C_HINT.test(trimmed)) return 'c'
  if (/[πσρ⋈÷]/.test(trimmed)) return 'algebra'
  return 'text'
}

if (!Prism.languages.relationalalgebra) {
  Prism.languages.relationalalgebra = {
    comment: { pattern: /--.*$/m, greedy: true },
    string: { pattern: /'(?:[^']|'')*'/, greedy: true },
    operator: /[πσρ⋈÷∩∪]/u,
    punctuation: /[()_,{}=]/,
  }
}

export function highlightCode(
  text: string,
  language: CodeLanguage = detectCodeLanguage(text),
): string {
  const langKey =
    language === 'sql'
      ? 'sql'
      : language === 'java'
        ? 'java'
        : language === 'c'
          ? 'c'
          : language === 'algebra'
            ? 'relationalalgebra'
            : null
  if (!langKey) return Prism.highlight(text, { plain: /[\s\S]+/ }, 'plain')
  return Prism.highlight(text, Prism.languages[langKey], langKey)
}
