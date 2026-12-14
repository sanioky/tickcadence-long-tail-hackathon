import { Fragment, type ReactNode } from "react";

/**
 * Owner text from data pipeline (event `description`): plain text plus only `<br>` and `<strong>`. Built as React nodes
 * (never dangerouslySetInnerHTML): any other markup is shown as literal text, so nothing else can reach the page.
 */
export function RichText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let bold = false;
  let i = 0;
  for (const part of text.split(/(<br\s*\/?>|<\/?strong>)/i)) {
    const tag = part.toLowerCase().replace(/\s+/g, "");
    if (tag === "<br>" || tag === "<br/>") out.push(<br key={i++} />);
    else if (tag === "<strong>") bold = true;
    else if (tag === "</strong>") bold = false;
    else if (part) out.push(bold ? <strong key={i++} className="font-semibold text-fg">{part}</strong> : <Fragment key={i++}>{part}</Fragment>);
  }
  return <>{out}</>;
}
