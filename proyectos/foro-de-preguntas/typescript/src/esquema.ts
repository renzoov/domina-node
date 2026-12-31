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
    aceptada: Respuesta
    miVoto: Int!
  }
  type Preguntas {
    nodos: [Pregunta!]!
    "Dáselo a «despues» para seguir. Si es null, no hay más"
    siguiente: String
  }
  enum Orden { RECIENTES VOTADAS }

  type Query {
    pregunta(id: ID!): Pregunta
    preguntas(primeras: Int = 10, despues: String, etiqueta: String, orden: Orden = RECIENTES): Preguntas!
  }

  type Mutation {
    preguntar(titulo: String!, texto: String!, etiquetas: [String!] = []): Pregunta!
    responder(pregunta: ID!, texto: String!): Respuesta!
    "1 a favor, -1 en contra, 0 para quitarlo"
    votar(pregunta: ID!, valor: Int!): Pregunta!
    aceptar(respuesta: ID!): Pregunta!
  }
`;

// Los mismos argumentos, para TypeScript. GraphQL ya los comprobó con el esquema de arriba: aquí solo se cuentan
type Quizas<T> = T | null | undefined;
export interface Argumentos {
  pregunta: { id: string };
  preguntas: { primeras: number; despues?: Quizas<string>; etiqueta?: Quizas<string>; orden: 'RECIENTES' | 'VOTADAS' };
  preguntar: { titulo: string; texto: string; etiquetas: string[] };
  responder: { pregunta: string; texto: string };
  votar: { pregunta: string; valor: number };
  aceptar: { respuesta: string };
}
