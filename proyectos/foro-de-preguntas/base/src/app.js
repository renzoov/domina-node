import express from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import { typeDefs } from './esquema.js';
import { resolvers } from './resolutores.js';

export async function crearApp({ db }) {
  const apollo = new ApolloServer({
    typeDefs,
    resolvers,
  });
  await apollo.start();

  const app = express();
  app.use('/graphql', express.json({ limit: '50kb' }), expressMiddleware(apollo, {
    context: async () => ({ db }),
  }));
  return app;
}
