// Una clase por cambio, en orden. El número del nombre es la fecha. Las que ya se aplicaron no se tocan.
class Lectores1772445600000 {
  up(q) { return q.query('CREATE TABLE lectores (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, nombre text NOT NULL, correo text NOT NULL UNIQUE)'); }
  down(q) { return q.query('DROP TABLE lectores'); }
}
class Libros1772532000000 {
  async up(q) {
    await q.query('CREATE TABLE libros (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, titulo text NOT NULL, autor text NOT NULL, isbn text NOT NULL UNIQUE)');
    await q.query('CREATE TABLE ejemplares (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, codigo text NOT NULL UNIQUE, libro_id int NOT NULL REFERENCES libros ON DELETE CASCADE)');
    await q.query('CREATE INDEX ON ejemplares (libro_id)');
  }
  async down(q) { await q.query('DROP TABLE ejemplares'); await q.query('DROP TABLE libros'); }
}
export const migraciones = [Lectores1772445600000, Libros1772532000000];
