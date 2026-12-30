// El cliente. Lee el contrato generado: si cambias contract.prisma, genera otra vez.
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contrato from './contract.json' with { type: 'json' };

export const abrir = (url) => postgres({ contract: contractFromJson(contrato), url });
