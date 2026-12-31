// El contrato, cargado una vez para el servidor y para el cliente.
import path from 'node:path';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

const archivo = path.join(import.meta.dirname, '../proto/almacen.proto');
const opciones = { keepCase: true, enums: String, defaults: true };
const definicion = protoLoader.loadSync(archivo, opciones);

export const { Almacen } = grpc.loadPackageDefinition(definicion).almacen.v1;
