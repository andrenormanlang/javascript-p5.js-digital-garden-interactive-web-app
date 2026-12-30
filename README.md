# Interactive Sound Garden 🌸

An interactive digital garden that combines visual art, procedural animation, and generative sound.

## Features

- **AI-Generated Plants**:
  - Unique visual characteristics for each plant
  - Procedurally generated shapes and colors
  - Various growth patterns and behaviors
  - Dynamic stem and petal configurations

- **Interactive Elements**:
  - Mouse proximity affects plant behavior
  - Click interaction with individual plants
  - Each plant has unique sound patterns
  - Real-time sound synthesis
  - Dynamic visual responses

- **Generative Sound**:
  - Unique musical scales per plant
  - Multiple oscillator types
  - Dynamic audio parameters
  - Responsive sound design
  - Layered sound composition

- **AI Integration**:
  - Plants, weather, rainbows and auroras made by Google Gemini
  - Intelligent plant characteristic mapping
  - Dynamic behavior patterns
  - Unique plant personalities

## Technologies Used

- **Frontend**: p5.js (drawing and animation), Tone.js (sound), ml5.js
- **Backend**: Express 5, Google Gemini (`@google/genai`)
- **Hosting**: Vercel

## Project Structure

```text
.
├── api/index.js          # Sends the API requests on Vercel to the Express app
├── public/               # The website
│   ├── index.html
│   ├── js/sketch.js      # The garden
│   └── styles/
├── src/server/
│   ├── app.js            # Express app: API and request limits
│   └── services/         # What the AI is asked for, and the checks on its answers
└── vercel.json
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

## Performance Notes

- Initial audio context requires user interaction
- Rate limiting applies to plant generation
- Batch processing implemented for multiple plant generation
- Error handling and validation for all plant generation

## Future Enhancements

- Enhanced plant variety and behaviors
- Advanced sound synthesis patterns
- Collaborative garden features
- Weather and environmental effects
- Extended AI capabilities
- Plant lifecycle simulation

## License

This project is open source and available under the MIT License.

## Acknowledgments

- Built with Bun and modern web technologies
- Powered by Google Gemini
- Special thanks to the P5.js and Tone.js communities
