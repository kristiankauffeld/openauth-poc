import { Hono } from 'hono'
import { jwk } from 'hono/jwk'
import type { JwtVariables } from 'hono/jwt'

type Variables = JwtVariables

export const app = new Hono<{Bindings: Env; Variables: Variables}>();

app.use('/api/*', jwk({
    jwks_uri: "http://127.0.0.1:8787/.well-known/jwks.json",
  })
)

app.get('/api/', (c) => {
    const payload = c.get('jwtPayload')
    console.log("API request received", { userId: payload })
    return c.json({
        name: "Cloudflare (with Hono)",
    })
})

app.get('/api/user/', (c) => {
    const payload = c.get('jwtPayload')
    const userId = payload?.sub
    
    console.log("endpoint /api/user/ request received", { userId })
    return c.json({
        name: "userid: 123",
    })
})

