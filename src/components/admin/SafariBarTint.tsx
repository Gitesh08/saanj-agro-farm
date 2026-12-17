/**
 * iPhone Safari (iOS 26 and later) colours its bottom toolbar from whatever fixed element sits
 * at the bottom edge of the screen. With a sheet open, that can be a coloured button near the
 * sheet's foot, which turns the whole toolbar orange. This thin strip, flush with the bottom
 * edge and drawn above the sheet in the sheet's own footer colour, is what Safari picks up
 * instead. It is 4px tall on screen, matches the footer behind it, and never takes taps.
 * Phones only: tablets and desktops have no bottom toolbar.
 */
export default function SafariBarTint({ color }: { color: string }) {
  return (
    <div
      aria-hidden
      className="sm:hidden fixed inset-x-0 -bottom-2 h-3 z-[60] pointer-events-none"
      style={{ backgroundColor: color }}
    />
  );
}
