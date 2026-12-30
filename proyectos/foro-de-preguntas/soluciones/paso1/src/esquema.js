// Lo que se puede pedir y lo que se puede hacer.
export const typeDefs = /* GraphQL */ `
  type Pregunta {
    id: ID!
    titulo: String!
    texto: String!
    votos: Int!
  }
  type Preguntas {
    nodos: [Pregunta!]!
  }

  type Query {
    pregunta(id: ID!): Pregunta
    preguntas(primeras: Int = 10): Preguntas!
  }
`;
