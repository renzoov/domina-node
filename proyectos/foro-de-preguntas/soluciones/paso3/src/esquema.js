// Lo que se puede pedir y lo que se puede hacer.
export const typeDefs = /* GraphQL */ `
  type Persona {
    id: ID!
    nombre: String!
  }
  type Respuesta {
    id: ID!
    texto: String!
    autor: Persona!
  }
  type Pregunta {
    id: ID!
    titulo: String!
    texto: String!
    votos: Int!
    autor: Persona!
    etiquetas: [String!]!
    respuestas: [Respuesta!]!
  }
  type Preguntas {
    nodos: [Pregunta!]!
  }

  type Query {
    pregunta(id: ID!): Pregunta
    preguntas(primeras: Int = 10): Preguntas!
  }

  type Mutation {
    preguntar(titulo: String!, texto: String!, etiquetas: [String!] = []): Pregunta!
    responder(pregunta: ID!, texto: String!): Respuesta!
  }
`;
