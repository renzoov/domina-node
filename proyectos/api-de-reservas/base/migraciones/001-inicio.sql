CREATE TABLE personas (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre text NOT NULL UNIQUE,
  rol text NOT NULL CHECK (rol IN ('cliente', 'sala')),
  huella text NOT NULL UNIQUE
);
CREATE TABLE mesas (
  id int PRIMARY KEY,
  sillas int NOT NULL CHECK (sillas > 0)
);
INSERT INTO mesas VALUES (1, 2), (2, 2), (3, 4), (4, 6);

-- Las horas son las del reloj del restaurante: por eso, timestamp sin zona
CREATE TABLE reservas (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  mesa int NOT NULL REFERENCES mesas,
  persona int NOT NULL REFERENCES personas,
  personas int NOT NULL CHECK (personas > 0),
  inicio timestamp NOT NULL,
  fin timestamp NOT NULL CHECK (fin > inicio),
  estado text NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'cancelada'))
);
