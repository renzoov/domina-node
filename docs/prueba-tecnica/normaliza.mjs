export function normaliza(t) { // quita lo que cambia de un equipo a otro: rutas y pilas
  return t.replace(/\r\n/g, '\n').replace(/'(?:[A-Z]:)?[\\/][^'\n]*[\\/](?:casos|run-[\w-]+|app)[\\/]([^'\n]*)'/g, (_, r) => `'${r.replace(/\\/g, '/')}'`).split('\n').filter((l) => !/^\s+at /.test(l)).join('\n');
}
export function error(t) { return (normaliza(t).match(/^(\w*Error.*|Uncaught.*|a stderr)$/gm) ?? []).join('\n'); }
