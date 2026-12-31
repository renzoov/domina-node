// pdfmake trae este archivo, pero nadie escribió sus tipos. Aquí se dice qué hay dentro.
declare module 'pdfmake/fonts/Roboto.js' {
  import type { TFontDictionary } from 'pdfmake/interfaces.js';

  const letras: TFontDictionary;
  export default letras;
}
