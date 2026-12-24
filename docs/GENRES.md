# How to add a genre

A genre is one ES module in `web/js/genres/<id>.js` with a default export. `kaiju.js` is the reference.
The engine owns the rating card, the end card, the sponsor card, cuts, playback and recording.

```js
export default {
  id, name, blurb,                       // name: 1-2 words; blurb: under 5 words
  fonts: ['Bangers'],                    // families used; only those declared in web/style.css
  palette: { card, onCard, accent },     // shared cards; onCard on card needs 7:1 contrast
  music: { style, bpm, root },           // style: kaiju | space | noir | romance (see score.js)
  words(quirk, star, co) -> { title, tagline, lines: [4 strings] },
  scenes: [4 of { dur: 2.4..3.0, draw(g, t, T, S) }],
  title: { dur: 3, draw(g, t, T, S) },   // also used as the still poster, at t = 0.8
}
```

- `quirk` is one of `hungry | zoomies | naps | vacuum | thief`.
- Logical frame is 1080 x 1920. `t` runs 0..1 in the scene, `T` is seconds in the scene.
- Scene order: 1 establish the world, 2 reveal the star, 3 introduce the co-star by name, 4 both together.
- `S.star`, `S.co`: `{id, name, species: 'cat'|'dog', cut: canvas, cutBottom: bool, head: {x, y, w, h}}` (head in fractions of the cut-out). `S.words` is the result of `words()`.

## Toolbox

- `S.layer/draw(g, key, fn, x, y, zoom)` caches anything static. Prefix keys with the genre. Gradients, windows,
  stars, rain textures and clouds belong here; per-frame work is moving layers and a few shapes.
- `S.pet(g, cast, {x, y, h, w, flip, rot, sx, sy, alpha, tint:[colour,0..1], rim:[colour,dx,dy], glow:[colour,0..1,side], flat, ground})`
  places a cut-out: x centre, y feet. Grades are cached by value, so keep tint/rim/glow constant, never animated.
- `S.text(g, string, {x, y, w, size, font, weight, color, align, stroke, strokeW, shadow, maxLines, rot, alpha, track})` always fits.
- `S.face(who, side)` says whether to mirror a pet so its head is on the outside of the frame (-1 left, 1 right). `S.lift(who, {y, h, w}, edge)`
  returns a y that keeps the chin above a foreground edge. Both use the head found in the photo. Check with `node tests/faces.mjs 100`.
- `S.text(..., raw: true)` for a pet's name on its own, so it is never translated.
- `noise(n)`, `seg(t,a,b)`, `lerp`, `ease.out/in/io/back` from `../engine.js`. Never `Math.random` or `Date`: frames must be repeatable.

## Rules that keep it looking good

1. The pet is the star: 45 to 65% of the frame height in scene 2, face never covered by text or props.
2. `cutBottom` pets end in a straight edge. Always cover the lowest 12 to 18% of every pet with a foreground layer or the frame edge.
3. One light direction per genre; give pets a matching tint and rim so they sit in the scene.
4. Text stays inside x 60..1020 and y 120..1840, is readable on a phone (56px or more), and holds at least 1.2 s.
5. Names can be 1 to 20 characters. Use `they` or the name, never he/she. Jokes stay kind: no death, no gore, no real brands or people.
6. No `g.filter` and no `shadowBlur` in per-frame drawing: they stall phones. Under 6 ms per frame at 540 x 960 on a laptop.
7. Every scene moves: camera drift, parallax or a reveal. Nothing just sits there.
8. Layers are exactly 1080 x 1920. If a layer moves, draw it with zoom 1.05 or more and an offset so no edge ever shows.
9. Falling or flying props go behind the cast, never across a face.

## Look at it

`node tools/frames.mjs <genre> out.jpg <star> <co> <quirk> [--time] [--big=seconds]`, run from the project root.
Cast fixtures: ginger, arang (cut at the bottom), samoyed, boxer, mau, longname.
