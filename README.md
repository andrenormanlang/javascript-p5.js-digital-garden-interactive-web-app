# Interactive Sound Garden 🌸

An interactive digital garden that combines visual art, procedural animation, and generative sound.

> The garden is being renewed on this branch. See the [plan](docs/garden-renewal-plan.md),
> the [glossary](GLOSSARY.md) and the [decision records](docs/adr).
> Sound, tools, weather and AI species come back in the next steps.

## Features

- Roses, poppies and lavender, drawn by code as a living botanical illustration
- Every plant is different and grows out of real soil, with its own roots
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
│   ├── js/meadow.js      # Sky, hills, ground and grass
│   ├── js/plant.js       # One plant: place, movement and drawing
│   ├── js/stem.js        # How a stem bends
│   ├── js/paint/         # Paints petals, leaves, soil and roots, once each
│   ├── js/species/       # The shape of every species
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

Add `?plants=60` to the address to test a full garden. Run the tests with `bun test`.

## Deployment

The project runs on Vercel. It needs one environment variable, `GEMINI_API_KEY`.
`GEMINI_MODEL` is optional and replaces the default model, `gemini-3.5-flash-lite`.

## API Endpoints

- **POST /api/generate-plant**: new plants; `{ "quantity": 1 }` to `5`
- **POST /api/generate-weather**
- **POST /api/generate-rainbow**
- **POST /api/generate-aurora**

Each visitor can ask for 8 AI creations per minute, and all visitors together for 30.
The count is kept in memory, so it is per running server.

## License

This project is open source and available under the MIT License.

## Acknowledgments

- Built with Bun and modern web technologies
- Powered by Google Gemini
- Special thanks to the p5.js community
