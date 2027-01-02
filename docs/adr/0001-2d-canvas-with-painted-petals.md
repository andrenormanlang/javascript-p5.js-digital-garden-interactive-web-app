# 2D canvas with painted petals, not WebGL

The garden draws on p5.js's 2D canvas. Each flower, leaf, stem and root is painted once into an off-screen image, in a background worker, then only moved, turned and scaled; light and weather are laid over it in layers (see the update for step 3). WebGL looks like the obvious choice for a garden full of moving shapes, but p5.js rebuilds every curved shape on each frame there, which is far too slow.

Measured on 2 January 2027 with p5.js 2.4.0, 60 flowers of 24 petals, 1400 x 800 pixels, Intel Iris Xe graphics:

| Method | Frames per second |
| --- | --- |
| 2D, petals painted once | 60 |
| 2D, petals painted once, with a shader filter | 60 |
| 2D, petals redrawn each frame | 21 |
| WebGL, petals redrawn each frame | 1 |

## Update, step 2: the pictures are placed in one batch

Painting once stays, but placing the pictures one by one on the 2D canvas turned out to be too slow for a full garden. It needs about 3,700 pictures per frame. The first tests lasted 2.5 seconds and showed about 50 frames per second; over 20 seconds the speed fell to 8. So `batch.js` now collects all pictures of a frame and lets the graphics chip place them in one go, on a WebGL canvas of its own that is laid over the p5.js canvas picture. p5.js and the painted petals stay as they were. Without WebGL 2 the same code draws on the 2D canvas.

Measured over 20 seconds on the same computer, 1440 x 860 points, in frames per second:

| Garden | One by one | In one batch |
| --- | --- | --- |
| 60 plants | 48, falling to 8 | 60 |
| 60 plants, double sharpness | not measured over time | 55 to 60 |
| 24 plants | not measured over time | 60 |

Empty margins are cut off every picture, and `pace.js` lowers the sharpness of the plants when a device stays below 50 frames per second. Measure speed for at least 20 seconds.

## Update, step 3: light without a shader filter

Sky, land and plants are separate layers. Land and plants are multiplied with one colour that follows the hour and the weather, and the sky is painted small and shown large. This gave the wanted look without p5.js's shader filters, and it also works without WebGL. The layers are only painted again when the light has visibly changed, at most 12 times per second. The sun and the moon stay on the left half of the sky, because the petals are painted with light from the left. With 60 plants in a storm at double sharpness it runs at 60 frames per second over 20 seconds.

## Considered Options

- **WebGL with ready-built or instanced shapes**: not measured. It could be fast, but it means building every species as a 3D or flat mesh, and the chosen look is a botanical illustration.
- **Photographs of plants**: rejected, because every plant would look the same and the AI could not invent new species.
