-- Quien quiere mesa a una hora en que no queda. El id dice quién llegó antes.
CREATE TABLE espera (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  persona int NOT NULL REFERENCES personas,
  personas int NOT NULL CHECK (personas > 0),
  inicio timestamp NOT NULL
);
CREATE INDEX ON espera (inicio, id);
