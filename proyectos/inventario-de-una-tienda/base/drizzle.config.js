// Para «npm run migracion -- --name lo-que-sea»: compara src/esquema.js con la última migración y escribe la diferencia.
export default { dialect: 'postgresql', schema: './src/esquema.js', out: './migraciones' };
