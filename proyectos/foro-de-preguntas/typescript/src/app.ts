import express, { type Express } from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import { GraphQLError } from 'graphql';
import type { Pool } from 'pg';
import { crearCargadores, type Cargadores } from './cargadores.ts';
import { typeDefs } from './esquema.ts';
import { maxCoste, maxHondura } from './frenos.ts';
import { resolvers } from './resolutores.ts';
import { quienEs, type Persona } from './tablas.ts';

/** Lo que recibe cada resolutor en su tercer parámetro. Sin token, `persona` es null. */
export interface Contexto { db: Pool; persona: Persona | null; cargadores: Cargadores }

export async function crearApp({ db }: { db: Pool }): Promise<Express> {
  const apollo = new ApolloServer<Contexto>({
    typeDefs,
    resolvers,
    includeStacktraceInErrorResponses: false,
    // Lo previsto se cuenta tal cual. Lo inesperado, no: el detalle es para tu consola
    formatError(error, original) {
      // A los errores de las reglas, Apollo les cambia el código. El nuestro sigue dentro, en cause
      const nuestro = original instanceof Error && original.cause instanceof GraphQLError ? original.cause : null;
      if (nuestro?.extensions.code) return { ...error, extensions: { code: nuestro.extensions.code } };
      if (error.extensions?.code !== 'INTERNAL_SERVER_ERROR') return error;
      console.error(original instanceof GraphQLError ? original.originalError ?? original : original);
      return { message: 'Algo falló', extensions: { code: 'INTERNO' } };
    },
    validationRules: [maxHondura(6), maxCoste(1500)],
  });
  await apollo.start();

  const app = express();
  app.use('/graphql', express.json({ limit: '50kb' }), expressMiddleware(apollo, {
    context: async ({ req }) => {
      const persona = await quienEs(db, req.get('Authorization'));
      return { db, persona, cargadores: crearCargadores(db, persona) };
    },
  }));
  return app;
}
