import 'reflect-metadata';
import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

@Entity('personas')
export class Persona {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column('text')
  nombre!: string;

  @Column('text', { unique: true })
  correo!: string;

  @OneToMany(() => Nota, (nota) => nota.persona)
  notas!: Nota[];
}

@Entity('etiquetas')
export class Etiqueta {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column('text', { unique: true })
  nombre!: string;
}

@Entity('notas')
export class Nota {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column('text')
  texto!: string;

  @Column('boolean', { default: false })
  hecha!: boolean;

  @Column('timestamptz', { default: () => 'now()' })
  creada!: Date;

  @ManyToOne(() => Persona, (persona) => persona.notas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'persona_id' })
  persona!: Persona | null;

  @ManyToMany(() => Etiqueta)
  @JoinTable({ name: 'notas_etiquetas', joinColumn: { name: 'nota_id' }, inverseJoinColumn: { name: 'etiqueta_id' } })
  etiquetas!: Etiqueta[];
}
