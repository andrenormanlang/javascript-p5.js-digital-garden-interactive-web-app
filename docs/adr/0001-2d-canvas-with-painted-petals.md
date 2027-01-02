# 2D canvas with painted petals, not WebGL

The garden draws on p5.js's 2D canvas. Each flower, leaf, stem and root is painted once into an off-screen image, in a background worker, then only moved, turned and scaled; light and weather are added with a shader filter over the finished picture. WebGL looks like the obvious choice for a garden full of moving shapes, but p5.js rebuilds every curved shape on each frame there, which is far too slow.

Measured on 2 January 2027 with p5.js 2.4.0, 60 flowers of 24 petals, 1400 x 800 pixels, Intel Iris Xe graphics:

| Method | Frames per second |
| --- | --- |
| 2D, petals painted once | 60 |
| 2D, petals painted once, with a shader filter | 60 |
| 2D, petals redrawn each frame | 21 |
| WebGL, petals redrawn each frame | 1 |

The finished garden confirmed it on the same computer. With 60 plants it ran at 16 frames per second while the stems were still drawn as shapes, although about 2,600 images per frame cost almost nothing. With the stems painted once and bent in short pieces it runs at 50, and the normal garden of 19 plants at 60.

## Considered Options

- **WebGL with ready-built or instanced shapes**: not measured. It could be fast, but it means building every species as a 3D or flat mesh, and the chosen look is a botanical illustration.
- **Photographs of plants**: rejected, because every plant would look the same and the AI could not invent new species.
