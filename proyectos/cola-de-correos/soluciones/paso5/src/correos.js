/** Envía un correo, y se niega a enviar dos veces el mismo. */
export const enviador = ({ redis, proveedor }) => async ({ envio, para, asunto, texto }) => {
  const clave = `enviado:${envio}:${para}`;
  // Quien consigue poner la marca, envía. Caduca pronto por si muere a mitad
  if (!(await redis.set(clave, 'enviando', { NX: true, EX: 60 }))) {
    if ((await redis.get(clave)) === 'hecho') return;
    throw new Error('Otro obrero lo está enviando');            // se volverá a mirar más tarde
  }
  try {
    await proveedor.envia({ para, asunto, texto, clave });       // la clave también va al proveedor
  } catch (error) {
    await redis.del(clave);
    throw error;
  }
  await redis.set(clave, 'hecho', { EX: 7 * 24 * 3600 });
};
