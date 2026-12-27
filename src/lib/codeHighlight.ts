export type CodeLanguage = 'sql' | 'java' | 'algebra' | 'text'

interface LanguageSpec {
  keywords: Set<string>
  builtins?: Set<string>
  lineComment: string[]
  blockComment?: [string, string]
  strings: string[]
  caseInsensitive?: boolean
  highlightTypes?: boolean
}

const SQL_KEYWORDS = new Set([
  'ABORT',
  'ADD',
  'AFTER',
  'ALL',
  'ALTER',
  'AND',
  'ANY',
  'AS',
  'ASC',
  'AT',
  'BEFORE',
  'BEGIN',
  'BETWEEN',
  'BOTH',
  'BY',
  'CALL',
  'CASCADE',
  'CASE',
  'CHECK',
  'CLOSE',
  'COLLATE',
  'COLUMN',
  'COMMIT',
  'CONNECT',
  'CONSTRAINT',
  'CREATE',
  'CROSS',
  'CURRENT',
  'CURSOR',
  'CYCLE',
  'DATABASE',
  'DECLARE',
  'DEFAULT',
  'DELETE',
  'DESC',
  'DISTINCT',
  'DO',
  'DROP',
  'EACH',
  'ELSE',
  'ELSIF',
  'END',
  'ESCAPE',
  'EXCEPT',
  'EXCEPTION',
  'EXISTS',
  'EXIT',
  'FALSE',
  'FETCH',
  'FOR',
  'FOREIGN',
  'FOUND',
  'FROM',
  'FULL',
  'FUNCTION',
  'GRANT',
  'GROUP',
  'HAVING',
  'IF',
  'IN',
  'INDEX',
  'INNER',
  'INSERT',
  'INTERSECT',
  'INTO',
  'IS',
  'JOIN',
  'KEY',
  'LATERAL',
  'LEADING',
  'LEFT',
  'LIKE',
  'LIMIT',
  'LOOP',
  'MERGE',
  'NATURAL',
  'NEW',
  'NO',
  'NOT',
  'NOTICE',
  'NULL',
  'NULLS',
  'OF',
  'OFFSET',
  'ON',
  'ONLY',
  'OPEN',
  'OPTION',
  'OR',
  'ORDER',
  'OUT',
  'OUTER',
  'OVER',
  'PARTITION',
  'PRIMARY',
  'PROCEDURE',
  'PUBLIC',
  'RAISE',
  'REFERENCING',
  'REFERENCES',
  'RENAME',
  'REPLACE',
  'RESTRICT',
  'RETURN',
  'RETURNS',
  'REVOKE',
  'RIGHT',
  'ROLE',
  'ROLLBACK',
  'ROW',
  'ROWS',
  'SAVEPOINT',
  'SELECT',
  'SET',
  'SOME',
  'TABLE',
  'THEN',
  'TO',
  'TRAILING',
  'TRANSACTION',
  'TRIGGER',
  'TRUE',
  'TYPE',
  'UNION',
  'UNIQUE',
  'UNKNOWN',
  'UNTIL',
  'UPDATE',
  'USER',
  'USING',
  'VALUES',
  'VIEW',
  'WHEN',
  'WHERE',
  'WHILE',
  'WITH',
  'WORK',
])

const SQL_BUILTINS = new Set([
  'ABS',
  'AVG',
  'BIGINT',
  'BOOLEAN',
  'CAST',
  'CHAR',
  'CHARACTER',
  'COALESCE',
  'CONCAT',
  'COUNT',
  'DATE',
  'DAY',
  'DECIMAL',
  'FLOAT',
  'FLOOR',
  'GREATEST',
  'INT',
  'INTEGER',
  'LEAST',
  'LENGTH',
  'LOWER',
  'MAX',
  'MIN',
  'MONTH',
  'NOW',
  'NUMERIC',
  'NVARCHAR',
  'REAL',
  'ROUND',
  'SMALLINT',
  'SQL',
  'SQRT',
  'STRING',
  'SUBSTR',
  'SUBSTRING',
  'SUM',
  'TIME',
  'TIMESTAMP',
  'TRIM',
  'UPPER',
  'VARCHAR',
  'YEAR',
])

const JAVA_KEYWORDS = new Set([
  'abstract',
  'assert',
  'boolean',
  'break',
  'byte',
  'case',
  'catch',
  'char',
  'class',
  'continue',
  'default',
  'do',
  'double',
  'else',
  'enum',
  'extends',
  'final',
  'finally',
  'float',
  'for',
  'if',
  'implements',
  'import',
  'instanceof',
  'int',
  'interface',
  'long',
  'native',
  'new',
  'package',
  'private',
  'protected',
  'public',
  'return',
  'short',
  'static',
  'strictfp',
  'super',
  'switch',
  'synchronized',
  'this',
  'throw',
  'throws',
  'transient',
  'try',
  'void',
  'volatile',
  'while',
  'true',
  'false',
  'null',
])

const ALGEBRA_KEYWORDS = new Set(['TRUE', 'FALSE', 'NULL', 'AND', 'OR', 'NOT'])

const SQL: LanguageSpec = {
  keywords: SQL_KEYWORDS,
  builtins: SQL_BUILTINS,
  lineComment: ['--'],
  blockComment: ['/*', '*/'],
  strings: ["'", '"'],
  caseInsensitive: true,
  highlightTypes: true,
}

const JAVA: LanguageSpec = {
  keywords: JAVA_KEYWORDS,
  lineComment: ['//'],
  blockComment: ['/*', '*/'],
  strings: ['"', "'"],
}

const ALGEBRA: LanguageSpec = {
  keywords: ALGEBRA_KEYWORDS,
  lineComment: ['--'],
  strings: ["'"],
  caseInsensitive: true,
}

const SQL_HINT =
  /\b(?:SELECT|INSERT|UPDATE|DELETE|CREATE|GRANT|REVOKE|DECLARE|BEGIN|FETCH|OPEN|CALL)\b/i
const JAVA_HINT = /\b(?:Class\.forName|String|DriverManager|PreparedStatement|Connection)\b/

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function detectCodeLanguage(text: string): CodeLanguage {
  const trimmed = text.trim()
  if (!trimmed) return 'text'
  if (JAVA_HINT.test(trimmed)) return 'java'
  if (SQL_HINT.test(trimmed)) return 'sql'
  if (/[πσρ⋈÷−∪∩]|^π_|_SNO/.test(trimmed)) return 'algebra'
  return 'text'
}

function tokenize(text: string, spec: LanguageSpec): string {
  const out: string[] = []
  const upper = (s: string) => (spec.caseInsensitive ? s.toUpperCase() : s)
  let i = 0
  let prevWord = ''

  while (i < text.length) {
    const rest = text.slice(i)

    if (spec.blockComment && rest.startsWith(spec.blockComment[0])) {
      const end = text.indexOf(spec.blockComment[1], i + spec.blockComment[0].length)
      const stop = end === -1 ? text.length : end + spec.blockComment[1].length
      out.push(`<span class="tok-c">${escapeHtml(text.slice(i, stop))}</span>`)
      i = stop
      continue
    }

    const commentPrefix = spec.lineComment.find((marker) => rest.startsWith(marker))
    if (commentPrefix) {
      const end = text.indexOf('\n', i)
      const stop = end === -1 ? text.length : end
      out.push(`<span class="tok-c">${escapeHtml(text.slice(i, stop))}</span>`)
      i = stop
      continue
    }

    const ch = text[i]

    if (ch === '<') {
      const gt = text.indexOf('>', i)
      const candidate = gt > i && gt - i < 40 ? text.slice(i, gt + 1) : ''
      if (candidate && /^<[A-Za-z一-鿿][^<>\n]*>$/.test(candidate) && !/^<=/.test(candidate)) {
        out.push(`<span class="tok-v">${escapeHtml(candidate)}</span>`)
        i = gt + 1
        continue
      }
    }

    if (spec.strings.includes(ch)) {
      let end = i + 1
      while (end < text.length) {
        if (text[end] === '\\' && end + 1 < text.length) {
          end += 2
          continue
        }
        if (text[end] === ch) {
          if (text[end + 1] === ch && ch === "'") {
            end += 2
            continue
          }
          end += 1
          break
        }
        end += 1
      }
      out.push(`<span class="tok-s">${escapeHtml(text.slice(i, end))}</span>`)
      i = end
      continue
    }

    if (ch === '[') {
      const close = text.indexOf(']', i)
      if (close > i && close - i < 40 && !text.slice(i + 1, close).includes(' ')) {
        out.push(`<span class="tok-v">${escapeHtml(text.slice(i, close + 1))}</span>`)
        i = close + 1
        continue
      }
    }

    if (/\d/.test(ch)) {
      const m = rest.match(/^\d+(?:\.\d+)?/)
      if (m) {
        out.push(`<span class="tok-n">${escapeHtml(m[0])}</span>`)
        i += m[0].length
        prevWord = ''
        continue
      }
    }

    if (/[A-Za-z_一-鿿]/.test(ch) || ch.charCodeAt(0) >= 128) {
      const m = rest.match(/^[A-Za-z_\u4e00-\u9fff][\w$#%]*|^[\u0080-\uffff]+/)
      if (m) {
        const word = m[0]
        const normalized = upper(word)
        const after = text.slice(i + word.length).trimStart()
        if (spec.keywords.has(normalized)) {
          out.push(`<span class="tok-k">${escapeHtml(word)}</span>`)
        } else if (spec.builtins?.has(normalized)) {
          out.push(`<span class="tok-t">${escapeHtml(word)}</span>`)
        } else if (after.startsWith('(') && /[A-Za-z_]/.test(ch)) {
          out.push(`<span class="tok-f">${escapeHtml(word)}</span>`)
        } else {
          out.push(escapeHtml(word))
        }
        prevWord = normalized
        i += word.length
        continue
      }
    }

    if (/[πσρ⋈÷∩∪]/u.test(ch)) {
      out.push(`<span class="tok-op">${escapeHtml(ch)}</span>`)
      i += 1
      continue
    }

    if (/[=<>!+\-*/%∧∨¬≡]/.test(ch)) {
      const m = rest.match(/^(?:<>|!=|<=|>=|:=|\|\||[=\-<>!+*/%])/)
      if (m) {
        out.push(`<span class="tok-o">${escapeHtml(m[0])}</span>`)
        i += m[0].length
        prevWord = ''
        continue
      }
    }

    if (/[πσρ⋈÷∩∪]/u.test(ch)) {
      out.push(`<span class="tok-op">${escapeHtml(ch)}</span>`)
    } else {
      out.push(escapeHtml(ch))
    }
    if (/\S/.test(ch)) prevWord = ''
    i += 1
  }

  void prevWord
  return out.join('')
}

export function highlightCode(text: string, language = detectCodeLanguage(text)): string {
  switch (language) {
    case 'sql':
      return tokenize(text, SQL)
    case 'java':
      return tokenize(text, JAVA)
    case 'algebra':
      return tokenize(text, ALGEBRA)
    default:
      return escapeHtml(text)
  }
}
