CREATE TABLE personas (
  id     integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre text NOT NULL,
  correo text NOT NULL UNIQUE
);
CREATE TABLE notas (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  texto      text NOT NULL,
  hecha      boolean NOT NULL DEFAULT false,
  creada     timestamptz(3) NOT NULL DEFAULT now(),
  persona_id integer REFERENCES personas (id) ON DELETE CASCADE
);
CREATE TABLE etiquetas (
  id     integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre text NOT NULL UNIQUE
);
CREATE TABLE notas_etiquetas (
  nota_id     integer REFERENCES notas (id) ON DELETE CASCADE,
  etiqueta_id integer REFERENCES etiquetas (id) ON DELETE CASCADE,
  PRIMARY KEY (nota_id, etiqueta_id)
);

INSERT INTO personas (nombre, correo) VALUES
  ('Ana', 'ana@correo.dev'), ('Luis', 'luis@correo.dev'), ('Marta', 'marta@correo.dev');
INSERT INTO notas (texto, hecha, creada, persona_id) VALUES
  ('Comprar pan',      true,  '2026-03-01T10:00:00Z', 1),
  ('Llamar al banco',  false, '2026-03-02T10:00:00Z', 1),
  ('Regar las plantas', false, '2026-03-03T10:00:00Z', 2),
  ('Leer un capítulo', false, '2026-03-04T10:00:00Z', 1);
INSERT INTO etiquetas (nombre) VALUES ('casa'), ('urgente'), ('ocio');
INSERT INTO notas_etiquetas VALUES (1, 1), (2, 2), (3, 1), (4, 3), (2, 1);

-- Lo que `prisma db init` añade: los índices de las relaciones y la firma del contrato
CREATE INDEX notas_persona_id_idx_840c67e2 ON notas (persona_id);
CREATE INDEX notas_etiquetas_nota_id_idx_b5d808d3 ON notas_etiquetas (nota_id);
CREATE INDEX notas_etiquetas_etiqueta_id_idx_5810777b ON notas_etiquetas (etiqueta_id);
CREATE SCHEMA prisma;
CREATE TABLE prisma.signatures (
  space text PRIMARY KEY, core_hash text NOT NULL, profile_hash text NOT NULL,
  invariants text[] NOT NULL DEFAULT '{}', signed_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO prisma.signatures (space, core_hash, profile_hash) VALUES ('app',
  '4fcea07f3db7d19fbb461232dd5e2fc1c186b5a8a9f219bb038174cdbb1c59f1',
  '920532fde7341fbe4f5288c999ab3fa01252b7c83634ff4234ad3e8c751e2cc7');
