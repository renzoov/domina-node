// Lo que puede salir mal, con el estado HTTP que le toca.
export abstract class ErrorTienda extends Error { abstract estado: number; }
export class NoExiste extends ErrorTienda { estado = 404; }
export class SinExistencias extends ErrorTienda { estado = 409; }
export class NoVale extends ErrorTienda { estado = 400; }
