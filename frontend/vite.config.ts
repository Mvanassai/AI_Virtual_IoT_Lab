import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function extractCodeBlock(text: string): { reply: string; codeBlock?: { language: string; code: string } } {
  const match = text.match(/```(\w+)?\n([\s\S]*?)```/);
  if (!match) return { reply: text };
  const language = match[1] || 'cpp';
  const code = match[2].trim();
  const reply = text.replace(match[0], '').trim() || 'Generated code below:';
  return { reply, codeBlock: { language, code } };
}

function openCodeAiMiddleware(apiKey: string, model: string): Plugin {
  return {
    name: 'opencode-ai-middleware',
    configureServer(server) {
      server.middlewares.use('/api/ai/chat', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        if (!apiKey) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'OPENCODE_API_KEY is not configured in .env.local' }));
          return;
        }

        let rawBody = '';
        for await (const chunk of req) {
          rawBody += chunk;
        }

        try {
          const parsed = JSON.parse(rawBody || '{}');
          const prompt = String(parsed.prompt || '').trim();
          const context = parsed.context ? JSON.stringify(parsed.context) : '';

          const upstream = await fetch('https://opencode.ai/inference/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: model || 'kimi-k3',
              messages: [
                {
                  role: 'system',
                  content:
                    'You are an expert IoT & Embedded Systems Lab Assistant for Arduino Uno, Mega, ESP32, ESP8266, Raspberry Pi, and sensors (HC-SR04, DHT11/22, PIR, MQ-2, LDR). Provide clear wiring, explanations, and clean compilable code.',
                },
                {
                  role: 'user',
                  content: context ? `${prompt}\n\nWorkspace context: ${context}` : prompt,
                },
              ],
            }),
          });

          const data = (await upstream.json()) as {
            choices?: { message?: { content?: string } }[];
            error?: { message?: string };
          };

          if (!upstream.ok) {
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                error: data?.error?.message || `OpenCode API returned HTTP ${upstream.status}`,
              })
            );
            return;
          }

          const content = data?.choices?.[0]?.message?.content || 'No response returned.';
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(extractCodeBlock(content)));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Failed to reach OpenCode API',
            })
          );
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      openCodeAiMiddleware(env.OPENCODE_API_KEY || '', env.OPENCODE_MODEL || 'mimo-v2.6-flash-free'),
    ],
  };
});
