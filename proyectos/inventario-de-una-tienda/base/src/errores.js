// Lo que puede salir mal, con el estado HTTP que le toca.
export class NoExiste extends Error { estado = 404; }
export class SinExistencias extends Error { estado = 409; }
export class NoVale extends Error { estado = 400; }
