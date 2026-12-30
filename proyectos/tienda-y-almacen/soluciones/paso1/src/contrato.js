// El contrato, cargado una vez para el servidor y para el cliente.
import path from 'node:path';
import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

const archivo = path.join(import.meta.dirname, '../proto/almacen.proto');
export const { Almacen } = grpc.loadPackageDefinition(protoLoader.loadSync(archivo, { keepCase: true, enums: String, defaults: true })).almacen.v1;
