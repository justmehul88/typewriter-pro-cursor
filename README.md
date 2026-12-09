# Typewriter Pro Cursor

A mechanical typewriter text effect for Framer with a gold key-style cursor that shows the next letter and "hits" as each character is typed or erased.

By Mehul Chauhan. Free and open source (MIT).

## Use it in Framer

1. In your Framer project, open **Assets > Code** and create a new code file named `TypewriterProCursor`.
2. Paste the contents of [`TypewriterProCursor.tsx`](./TypewriterProCursor.tsx) into it and save.
3. Drag the component from the Assets panel onto the canvas.

No extra dependencies. It uses only `react` and `framer`.

## Features

- Typewriter typing with loop modes: erase, restart, or once
- Gold key cursor that shows the next letter, with hit and erase impact animations (sharp, premium, soft feel)
- Custom cursor image support, with a built-in gold fallback
- Optional text glow, cursor glow and cursor shadow
- Optional panel background (premium gradient or solid) with padding and radius
- Alignment controls, plus canvas states (complete, typing, start) for designing
- Respects reduced motion and only animates in preview and published sites

## Property controls

| Control | What it does |
| --- | --- |
| Text | The text to type (supports line breaks) |
| Font | Font, size and alignment |
| Animate / Loop / Speed | Turn animation on or off, pick the loop mode, set speed 1 to 10 |
| Canvas State | What the canvas shows while editing |
| Text Color, Text Glow | Text color and optional glow |
| Cursor Image, Cursor Feel | Your own cursor image, and how the impact animation feels |
| Next Letter, Cursor W/H/Gap/Y | Show the next letter on the key, and size and position the cursor |
| Letter Color, Scale, X, Y | Style and nudge the letter on the key |
| Shadow, Gold Glow | Cursor shadow and glow |
| Background, BG Color, Accent, Padding, Radius | Optional panel behind the text |
| Align X / Align Y | Position of the text in the frame |

## Follow / Connect

- X (Twitter): [@just_minal](https://x.com/just_minal) and [@justmehul](https://x.com/justmehul)
- Store: [justminal.getly.page](https://justminal.getly.page)

## License

MIT © 2026 Mehul Chauhan. See [LICENSE](./LICENSE).
