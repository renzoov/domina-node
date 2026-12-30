// Una clase por cambio, en orden. El número del nombre es la fecha. Las que ya se aplicaron no se tocan.
class Lectores1772445600000 {
  up(q) { return q.query('CREATE TABLE lectores (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, nombre text NOT NULL, correo text NOT NULL UNIQUE)'); }
  down(q) { return q.query('DROP TABLE lectores'); }
}
export const migraciones = [Lectores1772445600000];
