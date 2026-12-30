# duracion

Convierte duraciones que lee una persona en milisegundos, y al revés.

```js
import { aMs, aTexto } from '@tu-usuario/duracion';

aMs('1h 30m');      // 5400000
aTexto(5_400_000);  // '1h 30m'
aTexto(5_400_000, { largo: true });  // '1 hora 30 minutos'
```

Unidades: `d`, `h`, `m`, `s` y `ms`.
