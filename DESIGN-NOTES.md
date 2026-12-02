# Design notes — Laptop layout pass

## Goal
Keep the supplied continuous path as the visual centre of the game. Remove the permanent right sidebar and place all game controls on compact rails directly above and below the board.

## Gameplay layout
- Target desktop viewport: 1366 × 768 CSS pixels.
- Active gameplay uses a fixed-height viewport with no page scrolling.
- The game topbar and game toolbar are compact; the board gets the largest remaining area.
- Current team / inventory summary and turn controls sit on one integrated command rail above the path.
- Team ranking and a collapsible event journal sit on a compact status rail below the path.
- The right sidebar is hidden in the active game layout.
- At widths below 1100px, the layout becomes naturally scrollable and stacks controls for usability rather than compressing the board into unreadable dimensions.
- For laptop viewports shorter than 740px, the command and status rails compact further.

## Typography
- The 101 board numerals are vector outlines based on the supplied Zenter SP Demo Black accent font and are enlarged 18% for projection readability.
- The wordmark and short card headings use vector outlines based on the supplied Widock and Bulbasaur specimens.
- No font binaries are included. Long instructions, mathematics and answer text remain live HTML text in the system sans-serif stack.

## Interaction
- Board hotspots remain aligned to the original SVG path layout.
- Tokens remain positioned by path index and animate along the sequence of path cells.
- No game-state logic or card data is intentionally changed in this layout pass.

## Laptop command rail refinement

The active gameplay header above the board is slightly taller and more readable at laptop sizes. At 1366×768 and wider laptop viewports it uses an 84px command rail, larger team avatar and score, larger inventory chips, a 50px die, and slightly taller action buttons. The board remains the central focus and keeps the fixed-height no-scroll layout. Narrower laptop widths use a balanced two-column rail; shorter laptop heights use a compact 76px rail to preserve the board viewport.
