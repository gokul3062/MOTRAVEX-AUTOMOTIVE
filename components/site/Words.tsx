import { type CSSProperties, Fragment } from "react";
import { cn } from "@/lib/cn";

/**
 * A title whose letters rise one after another when its chapter of the homepage's opening comes on screen (see .letters in
 * globals.css), or straight away with `now`. Words never break in the middle; screen readers hear the line once, whole.
 */
export function Letters({ text, now, className }: { text: string; now?: boolean; className?: string }) {
  let n = 0;
  return (
    <span className={cn("letters", now && "now", className)}>
      <span className="sr-only">{text}</span>
      {text.split(" ").map((word, w) => (
        <Fragment key={w}>
          <span aria-hidden className="word">{[...word].map((ch, i) => <span key={i} className="letter" style={{ "--i": n++ } as CSSProperties}>{ch}</span>)}</span>{" "}
        </Fragment>
      ))}
    </span>
  );
}

/** A line that is lit word by word as it is scrolled through (see .lit in globals.css). Without that support it simply shows. */
export function Lit({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <p className={cn("lit", className)} style={{ "--n": words.length } as CSSProperties}>
      {words.map((w, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{w} </span>)}
    </p>
  );
}
