CREATE TABLE personas (
  id     integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre text NOT NULL,
  correo text NOT NULL UNIQUE
);
CREATE TABLE notas (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  texto      text NOT NULL,
  hecha      boolean NOT NULL DEFAULT false,
  creada     timestamptz NOT NULL DEFAULT now(),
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
