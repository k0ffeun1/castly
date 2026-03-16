import { FastifyRequest, FastifyReply } from 'fastify'

export async function authenticate(req: FastifyRequest, reply: FastifyReply) {
  try {
    await req.jwtVerify()
  } catch {
    return reply.code(401).send({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Invalid or expired token',
    })
  }
}

export async function optionalAuth(req: FastifyRequest) {
  try {
    await req.jwtVerify()
  } catch {
    // ok — user just not logged in
  }
}
