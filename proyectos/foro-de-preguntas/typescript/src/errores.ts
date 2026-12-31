import { GraphQLError } from 'graphql';

/** Los códigos que puede ver un programa. Son estos y ninguno más. */
export type Codigo = 'SIN_SESION' | 'DATOS_INCORRECTOS' | 'NO_EXISTE' | 'NO_PUEDES' | 'MUY_HONDA' | 'MUY_CARA';

/** Un error que se puede contar, con un código para los programas. */
export const falla = (code: Codigo, mensaje: string) => new GraphQLError(mensaje, { extensions: { code } });
