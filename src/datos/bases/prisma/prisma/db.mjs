import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import contrato from './contract.json' with { type: 'json' };

// Enseña cada consulta que sale hacia PostgreSQL
const registro = {
  name: 'registro',
  familyId: 'sql',
  beforeEncode(plan) { console.log('SQL:', plan.sql, plan.params?.length ? plan.params : ''); },
};

export const db = postgres({ contract: contractFromJson(contrato), url: process.env.DATABASE_URL, middleware: [registro] });
