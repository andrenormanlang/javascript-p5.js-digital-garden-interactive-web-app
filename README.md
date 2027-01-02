# Interactive Sound Garden 🌸

An interactive digital garden that combines visual art, procedural animation, and generative sound.

> The garden is being renewed on this branch. See the [plan](docs/garden-renewal-plan.md),
> the [glossary](GLOSSARY.md) and the [decision records](docs/adr).

## Features

- Twelve species, from sunflowers to fern and tall grass, drawn by code as a living botanical illustration
- Every plant is different and grows out of real soil, with its own roots
- Flowers open, drop their petals and bloom again; dandelions send their seeds into the wind
- Four tools: the hand brushes, seeds plant any of the twelve species, the watering can revives dry, drooping plants, and the shears remove a plant (with undo)
- Everything works with a mouse, a finger or the keyboard
- Every species has its own voice: brushing a plant plays a soft note, lower for tall plants, in one calm scale that changes with the time of day
- Recordings of rain, wind, thunder, birds, crickets and owls follow the weather and the time of day (see [CREDITS.md](CREDITS.md))
- The light follows your own clock, from dawn to a night with moon and stars, or the hour you choose
- Sun, wind, rain, storm and fog change by themselves or as you choose; rain waters the plants
- A rainbow when the sun returns after rain, and an aurora on some clear nights
- Bees and butterflies visit the open flowers by day, and fireflies come out at night
- The AI invents new species that join your seeds; without the AI, two of the garden's own species can be crossed
- A few small surprises that are not listed here
- Your garden is saved in your own browser
- Plants and grass move in the wind and bend when you brush them, with a mouse or a finger

## Technologies Used

- **Frontend**: p5.js 2.4 on a 2D canvas, plain JavaScript modules, no build step
- **Backend**: Express 5, Google Gemini (`@google/genai`)
- **Hosting**: Vercel

## Project Structure

```text
.
├── api/index.js          # Sends the API requests on Vercel to the Express app
├── docs/                 # The plan and the decisions
├── public/               # The website
│   ├── index.html
│   ├── js/main.js        # Starts the garden and keeps it moving
│   ├── js/meadow.js      # Hills, ground and grass
│   ├── js/light.js       # The colours of every hour, and Garden Time
│   ├── js/weather.js     # How the weather changes, rainbow and aurora
│   ├── js/sky.js         # Draws sky, sun, moon, clouds and lightning
│   ├── js/air.js         # Rain and fog between the plants
│   ├── js/sky-panel.js   # The panel for time and weather
│   ├── js/plant.js       # One plant: place, movement and drawing
│   ├── js/stem.js        # How a stem bends
│   ├── js/sound.js       # Plays the voices and the nature sounds
│   ├── js/voice.js       # How each species sounds, and the scale
│   ├── js/nature.js      # Which recordings play, and how loud
│   ├── js/tools.js       # Hand, seeds, watering can and shears
│   ├── js/tray.js        # The Seed Tray
│   ├── js/ground.js      # Where plants can stand, and how many
│   ├── js/words.js       # Messages in the sky and for screen readers
│   ├── js/inventor.js    # Asks the AI for a new species
│   ├── js/wildlife.js    # Bees, butterflies and fireflies
│   ├── js/discoveries.js # The small surprises
│   ├── js/life.js        # Drying, drooping and flowering
│   ├── js/save.js        # Remembers the garden in the browser
│   ├── js/drift.js       # Falling petals, seeds and drops
│   ├── js/batch.js       # Draws all pictures of a frame in one go
│   ├── js/pace.js        # Less sharpness on slow devices
│   ├── js/paint/         # Paints petals, leaves, soil and roots, once each
│   ├── js/species/       # The shape of every species, invented ones and crosses
│   └── styles/
├── src/server/           # Express app and the requests to the AI
└── test/                 # bun test
```

## Getting Started

1. Clone the repository

2. Install the dependencies:

   ```bash
   bun install
   ```

3. Copy `.env.example` to `.env` and add a key from [Google AI Studio](https://aistudio.google.com/apikey):

   ```env
   GEMINI_API_KEY=your-api-key-here
   ```

4. Start the development server:

   ```bash
   bun dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

Add `?plants=60` to the address to test a full garden, `?new` to start again, or `?plain` to draw without WebGL.
`?hour=21.5`, `?weather=rain` (sun, wind, rain, storm, fog) and `?event=rainbow` (or `aurora`) choose the sky, and `?wild` makes that event psychedelic. Run the tests with `bun test`.

## Deployment

The project runs on Vercel. It needs one environment variable, `GEMINI_API_KEY`.
`GEMINI_MODEL` is optional and replaces the default model, `gemini-3.5-flash-lite`.

## API Endpoints

- **POST /api/generate-plant**: the recipe of one new species, as `{ "plant": { … } }`. The garden checks it in `public/js/species/recipe.js`.

Each visitor can ask for 8 AI creations per minute, and all visitors together for 30.
The count is kept in memory, so it is per running server.

## License

This project is open source and available under the MIT License.

## Acknowledgments

- Built with Bun and modern web technologies
- Powered by Google Gemini
- Special thanks to the p5.js community
