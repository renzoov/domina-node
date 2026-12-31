// Reglas que miran la consulta antes de ejecutarla. GraphQL llama a enter y leave en cada campo.
import type { ASTVisitor, ValidationContext } from 'graphql';
import { falla } from './errores.ts';

type Regla = (contexto: ValidationContext) => ASTVisitor;

export const maxHondura = (maximo: number): Regla => (contexto) => {
  let hondura = 0;
  return {
    Field: {
      enter(campo) {
        if (campo.name.value.startsWith('__')) return false;       // lo que pide el editor para conocer el esquema
        if (++hondura === maximo + 1) contexto.reportError(falla('MUY_HONDA', `Como mucho ${maximo} niveles`));
      },
      leave() { hondura--; },
    },
    // Un fragmento esconde niveles. Se cuentan los suyos al revisarlo, y aquí se limita dónde se puede usar
    FragmentDefinition: {
      enter(f) {
        if (f.typeCondition.name.value.startsWith('__')) return false;
        hondura = Math.floor(maximo / 2);
      },
      leave() { hondura = 0; },
    },
  };
};

/** Cada campo cuesta 1, y lo que hay dentro de una lista se multiplica por lo que pide. */
export const maxCoste = (maximo: number): Regla => (contexto) => {
  let coste = 0, factor = 1;
  const pila: number[] = [];
  return {
    Field: {
      enter(campo) {
        if (campo.name.value.startsWith('__')) return false;
        coste += factor;
        pila.push(factor);
        const definido = contexto.getFieldDef()?.args.find((a) => a.name === 'primeras');
        if (!definido) {
          // «nodos» ya lo contó quien pidió la página
          const lista = String(contexto.getType()).startsWith('[') && campo.selectionSet;
          if (lista && campo.name.value !== 'nodos') factor *= 5;
          return;
        }
        const pide = campo.arguments?.find((a) => a.name.value === 'primeras')?.value;
        // Si viene en una variable no se sabe cuántas: se cuenta el máximo
        if (!pide) factor *= 10;
        else factor *= pide.kind === 'IntValue' ? Math.max(1, Number(pide.value)) : 50;
      },
      leave() { factor = pila.pop() ?? 1; },
    },
    FragmentDefinition: {
      enter(f) { if (f.typeCondition.name.value.startsWith('__')) return false; },
    },
    FragmentSpread: { enter() { coste += factor * 20; } },
    Document: {
      leave() {
        if (coste <= maximo) return;
        contexto.reportError(falla('MUY_CARA', `Cuesta ${coste}, y el máximo es ${maximo}`));
      },
    },
  };
};
