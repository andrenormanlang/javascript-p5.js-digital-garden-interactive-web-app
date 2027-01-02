# Plan: a more realistic and playful garden

Decided on 2 January 2027. Words in **bold** on first use are defined in [GLOSSARY.md](../GLOSSARY.md).

## Goal

A living botanical illustration that is calm and fun to touch. No score, no losing. It works equally well on phones and computers, and it is complete without the AI.

## What changes for the visitor

### Plants

- 12 **species**, each with its own petals, leaves, stem and flower head: rose, lily, tulip, daisy, dandelion, marigold, poppy, lavender, sunflower, foxglove, fern and tall grass.
- Removed: orchid, lotus and the eight houseplants. No pond in this version.
- Every plant has a real **Base**: bare soil, a crown that suits the species, and roots that dip into the earth. No stem ends on top of the grass.
- Curved stems, veins, soft shading, and smaller, paler plants further back.
- **Plants** never die. A dry plant **droops** and recovers with water or rain. Old blooms drop their petals and flower again.
- Up to 60 plants, fewer on phones.
- The garden is saved in the visitor's own browser.

### Sky and weather

- **Garden Time** follows the visitor's clock, with a slider to choose another time: dawn, noon, sunset, night.
- **Weather** changes gently by itself, or the visitor chooses it: sun, wind, rain, storm, fog. Each one looks different.
- **Sky Events** look natural: a rainbow when the sun returns after rain, an aurora on some clear nights.
- None of this needs the AI.

### Tools and controls

- A small bar at the bottom with four **tools**: hand, seeds, watering can, shears (with undo). Sky and sound buttons at the side. No dark panels.
- Seeds open the **Seed Tray**, with a picture of every species.
- A plant's name appears beside it when touched. Messages appear in the garden, not in browser pop-ups.
- Everything works by keyboard, and there is less movement for visitors whose device asks for that.
- First visit: a garden in bloom, with the hint "Brush the flowers".

### Sound

- Each **brush** plays one soft note, louder when faster. Taller plants sound lower. Left and right match the speakers.
- Every **Voice** uses the same calm scale, which changes with Garden Time.
- **Nature Sounds** are recordings: rain, wind, thunder, birds, crickets, bees, water. About 10 loops, under 3 MB in total, loaded after the first touch.
- Sources: BigSoundBank first, then Freesound files marked CC0. Both allow the files in a public repository. Pixabay and Sonniss do not. Every source goes in `CREDITS.md`.

### Wildlife and discoveries

- **Wildlife**: bees and butterflies by day, fireflies at night, birds that are only heard. Bees and butterflies choose open flowers and flee from fast movement.
- Five **discoveries**:
  1. Blown dandelion seeds grow into new dandelions.
  2. Flowers brushed in a certain order make the garden bloom in a wave.
  3. Keeping still at night brings fireflies to the pointer.
  4. Watering in sunshine makes a small rainbow in the spray.
  5. Very rarely, a rainbow or aurora turns psychedelic.

### AI species

- The AI only invents species. Its petal shape, flower type, stem style and leaf pattern are finally drawn.
- A new **AI Species** joins the Seed Tray and is saved. The 12 newest are kept.
- If the AI fails, the garden offers a **Cross** of two of its own species.

## Technical choices

- p5.js 2.4.0 on a 2D canvas, with petals painted once, placed in one batch by the graphics chip, and layers of colour for light and weather. The reasons are in [ADR 0001](adr/0001-2d-canvas-with-painted-petals.md).
- Tone.js stays for sound. ml5 (never used) goes.
- p5.js and Tone.js are served from this project at fixed versions, replacing the old unused copies in `public/assets/libs`.
- The drawing code is rewritten as small files by subject: species, plants, sky, weather, sound, tools, wildlife, saving. No build step.
- Plain CSS replaces the Tailwind script.
- The AI requests for weather, rainbow and aurora are removed from the server. The plant request and its limits stay.
- Text from the AI is shown as plain text, never as HTML.
- Positions are saved as a share of the screen, so a garden fits after the window is resized.
- Rules without drawing (drying, saving, crossing, scales, weather changes) get automatic tests.

### Faults that the rewrite removes

- Particles are created on touch but never drawn.
- The rainbow's hover sound can never play.
- Storm, fog and sun all show the same falling dots.
- The canvas keeps its old size when the window changes.
- `generateExoticPlant` exists twice.

## Order of work

All on one branch with a Vercel preview. The live site stays as it is until the end.

1. New base and 3 finished species: rose, poppy, lavender, each with its Base. Done; André approved the look.
2. The other 9 species, drooping, saving. Done.
3. Light, Garden Time, weather, rainbow, aurora. The sky button and its panel came with this step. Rain waters the plants. Done.
4. Tools and controls. Small screens have room for 20 plants, large ones for 60. The sound button comes with the sound. Done.
5. Voices and recordings. All recordings come from BigSoundBank and were downloaded by hand, as the site asks. The bees come with the wildlife. Done.
6. Wildlife, AI species, discoveries. Five rising notes start the bloom wave. Done, except a test with the real AI, which needs its key on the previews.
7. Tests on phone and computer, then the live site.

## How we know it is good

- 60 frames per second with 60 plants on André's computer, measured over at least 20 seconds.
- At least 30 frames per second on André's phone. Not measured yet, so the number of plants on phones is set after this test.
- Every action works by touch, mouse and keyboard.
- With the AI switched off, everything works except inventing species.

## Needed from André

- After step 1: a judgement of the look.
- Step 5: downloads from Freesound, only if BigSoundBank lacks a sound.
- Step 6: `GEMINI_API_KEY` for Vercel previews, if it is only set for the live site.
- Step 7: a test on a real phone.

## Not in this version

Pond, 3D, photographs, accounts, sharing a garden by link, scores.
