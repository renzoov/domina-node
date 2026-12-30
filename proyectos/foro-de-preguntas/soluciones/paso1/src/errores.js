import { GraphQLError } from 'graphql';

/** Un error que se puede contar, con un código para los programas. */
export const falla = (code, mensaje) => new GraphQLError(mensaje, { extensions: { code } });
