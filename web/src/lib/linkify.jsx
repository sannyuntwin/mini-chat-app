// http(s) only; the last character can't be trailing punctuation
const URL_RE = /(https?:\/\/[^\s<]*[^\s<.,;:!?)"'\]])/g

// Turns URLs in plain text into links. Everything else stays a text node,
// so React escapes it and nothing user-supplied is ever rendered as HTML.
export function linkify(text) {
  return text.split(URL_RE).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer">
        {part}
      </a>
    ) : (
      part
    ),
  )
}
