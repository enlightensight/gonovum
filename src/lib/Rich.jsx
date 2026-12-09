// Renders the small markdown subset used in CMS text fields:
// blank line = paragraph, "- " = bullet list, "### " = sub-heading, **bold**. No raw HTML.

function inline(text, key) {
  return String(text)
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) => (part.startsWith("**") && part.endsWith("**") ? <strong key={`${key}-${i}`}>{part.slice(2, -2)}</strong> : part))
}

export default function Rich({ text, className }) {
  if (!text) return null
  const blocks = String(text).replace(/\r/g, "").split(/\n{2,}/)
  return (
    <div className={className}>
      {blocks.map((block, b) => {
        const lines = block.split("\n").filter((l) => l.trim())
        const out = []
        let list = []
        const flush = () => {
          if (list.length) out.push(<ul key={`ul-${out.length}`}>{list.map((l, i) => <li key={i}>{inline(l, i)}</li>)}</ul>)
          list = []
        }
        lines.forEach((line, i) => {
          if (/^\s*[-•]\s+/.test(line)) list.push(line.replace(/^\s*[-•]\s+/, ""))
          else if (line.startsWith("### ")) {
            flush()
            out.push(<h4 key={`h-${i}`}>{inline(line.slice(4), i)}</h4>)
          } else {
            flush()
            out.push(<p key={`p-${i}`}>{inline(line, i)}</p>)
          }
        })
        flush()
        return <div key={b} className="rich-block">{out}</div>
      })}
    </div>
  )
}

export const Lines = ({ text }) =>
  String(text || "")
    .split("\n")
    .map((l, i, a) => (
      <span key={i}>
        {l}
        {i < a.length - 1 && <br />}
      </span>
    ))
