// Una clase por cambio, en orden. El número del nombre es la fecha. Las que ya se aplicaron no se tocan.
import type { MigrationInterface, QueryRunner } from 'typeorm';

class Lectores1772445600000 implements MigrationInterface {
  up(q: QueryRunner): Promise<void> { return q.query('CREATE TABLE lectores (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, nombre text NOT NULL, correo text NOT NULL UNIQUE)'); }
  down(q: QueryRunner): Promise<void> { return q.query('DROP TABLE lectores'); }
}
class Libros1772532000000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query('CREATE TABLE libros (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, titulo text NOT NULL, autor text NOT NULL, isbn text NOT NULL UNIQUE)');
    await q.query('CREATE TABLE ejemplares (id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, codigo text NOT NULL UNIQUE, libro_id int NOT NULL REFERENCES libros ON DELETE CASCADE)');
    await q.query('CREATE INDEX ON ejemplares (libro_id)');
  }
  async down(q: QueryRunner): Promise<void> { await q.query('DROP TABLE ejemplares'); await q.query('DROP TABLE libros'); }
}
class Prestamos1772618400000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE prestamos (
      id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      ejemplar_id int NOT NULL REFERENCES ejemplares, lector_id int NOT NULL REFERENCES lectores,
      desde timestamptz NOT NULL, hasta timestamptz NOT NULL, devuelto timestamptz)`);
    await q.query('CREATE UNIQUE INDEX un_prestamo_abierto ON prestamos (ejemplar_id) WHERE devuelto IS NULL');
    await q.query('CREATE INDEX ON prestamos (lector_id)');
  }
  down(q: QueryRunner): Promise<void> { return q.query('DROP TABLE prestamos'); }
}
class Renovaciones1772704800000 implements MigrationInterface {
  up(q: QueryRunner): Promise<void> { return q.query('ALTER TABLE prestamos ADD renovaciones int NOT NULL DEFAULT 0'); }
  down(q: QueryRunner): Promise<void> { return q.query('ALTER TABLE prestamos DROP COLUMN renovaciones'); }
}
class Reservas1772791200000 implements MigrationInterface {
  up(q: QueryRunner): Promise<void> {
    return q.query(`CREATE TABLE reservas (
      id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, creada timestamptz NOT NULL,
      libro_id int NOT NULL REFERENCES libros ON DELETE CASCADE, lector_id int NOT NULL REFERENCES lectores ON DELETE CASCADE,
      CONSTRAINT una_por_lector UNIQUE (libro_id, lector_id))`);
  }
  down(q: QueryRunner): Promise<void> { return q.query('DROP TABLE reservas'); }
}
export const migraciones = [Lectores1772445600000, Libros1772532000000, Prestamos1772618400000, Renovaciones1772704800000, Reservas1772791200000];
