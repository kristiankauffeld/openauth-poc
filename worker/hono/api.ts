import { Hono } from 'hono'
import { jwk } from 'hono/jwk'

export const app = new Hono<{Bindings: Env}>();

app.use('/api/*', jwk({
    jwks_uri: "http://127.0.0.1:8787/.well-known/jwks.json",
  })
)

app.get('/api/', (c) => {
    console.log("API request received")
    return c.json({
        name: "Cloudflare (with Hono)",
    })
})

