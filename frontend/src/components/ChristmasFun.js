/* Christmas decorations for the public display. They never take clicks and move with CSS only. */

const BULBS = ["#FF5252", "#FFD54F", "#4CAF50", "#42A5F5"];

/** A row of blinking bulbs hanging under the title. */
export function StringLights() {
  return (
    <div className="string-lights" aria-hidden="true" data-testid="string-lights">
      {Array.from({ length: 32 }, (_, i) => (
        <span key={i} style={{ "--bulb": BULBS[i % 4], animationDelay: `${(i % 4) * -0.6}s` }} />
      ))}
    </div>
  );
}
