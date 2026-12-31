# Cakelely

A cozy, guided 3D cake decorating studio for everyone.

Choose a cake, customize icing, add toppings, write messages, and share your design. Drag the cake to look around. Drag individual toppings or messages to reposition them. Custom objects can be made manually with the shape builder or described to the Groq-powered AI assistant.

## Run locally

```sh
npm ci
cp .env.example .env.local
npm run dev
```

## Enable the AI studio

Set `GROQ_API_KEY` in `.env.local` or in the server-side environment variables of your deployment. Never prefix the key with `NEXT_PUBLIC_` or commit it to Git.

`GROQ_MODEL` is optional (defaults to `openai/gpt-oss-120b`). The Next.js server calls Groq's chat completions endpoint, requests JSON, and validates the generated design or custom geometry before returning it. AI is optional; the manual editor and shape creator work without a key.

Users can ask for a complete cake, revisions to their current design, or suggestions. In Toppings, choose **Create a custom topping** to describe an object or build one manually. Preview and accept before changing the saved cake. Generated decorations use bounded 3D primitives, not executable code or external assets. They are stylized approximations, not photorealistic models.

The AI route includes input limits, timeouts, same-origin checks, and best-effort per-instance rate limiting. Add authenticated or managed distributed rate limiting and usage monitoring before opening a paid API key to high-volume public traffic.

## Test

```sh
npm test
npm run build
```

Tests exercise the API handler with a mocked Groq response. For live generation, provide a working Groq API key.

Designs are saved locally. Share links encode editor state in the URL fragment and PNG export downloads the rendered scene. Complex designs create long links. No vendor integration or database is required.
