-- Dos reservas activas de la misma mesa no pueden pisarse. Lo impide la base, pase lo que pase en el programa.
-- El rango incluye el inicio y no el fin: a las 22:30 sale una y puede entrar otra.
ALTER TABLE reservas ADD CONSTRAINT sin_choques EXCLUDE USING gist (
  int4range(mesa, mesa, '[]') WITH &&,
  tsrange(inicio, fin) WITH &&
) WHERE (estado = 'activa');
