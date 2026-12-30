import express from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import { crearCargadores } from './cargadores.js';
import { typeDefs } from './esquema.js';
import { maxCoste, maxHondura } from './frenos.js';
import { resolvers } from './resolutores.js';
import { quienEs } from './tablas.js';

export async function crearApp({ db }) {
  const apollo = new ApolloServer({
    typeDefs,
    resolvers,
    includeStacktraceInErrorResponses: false,
    // Lo previsto se cuenta tal cual. Lo inesperado, no: el detalle es para tu consola
    formatError(error, original) {
      // A los errores de las reglas, Apollo les cambia el código. El nuestro sigue dentro, en cause
      if (original?.cause?.extensions?.code) return { ...error, extensions: { code: original.cause.extensions.code } };
      if (error.extensions?.code !== 'INTERNAL_SERVER_ERROR') return error;
      console.error(original?.originalError ?? original);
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
