CREATE TABLE "productos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "productos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"sku" text NOT NULL,
	"nombre" text NOT NULL,
	"precio" integer NOT NULL,
	"minimo" integer DEFAULT 0 NOT NULL,
	"hay" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "productos_sku_unique" UNIQUE("sku"),
	CONSTRAINT "productos_hay_no_negativo" CHECK ("productos"."hay" >= 0),
	CONSTRAINT "productos_precio_no_negativo" CHECK ("productos"."precio" >= 0)
);
