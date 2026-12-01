import { it, expect } from 'vitest';
import { projetarBimestresAluno } from '@/dominio/diario/notasIndividuais';
it('projeta todos os períodos sem alterar diário, preservando zero, atividades e configuração', () => {
 const dados = { 1: { atividades: [{ id: 'x' }], config: { peso: 2 }, notas: { a: { x: 0 }, b: { x: 9 } } }, 2: { notas: { b: { x: 4 } } } };
 const antes = JSON.stringify(dados);
 expect(projetarBimestresAluno(dados, 'a')).toEqual({ 1: { atividades: [{ id: 'x' }], config: { peso: 2 }, notas: { a: { x: 0 } } }, 2: { notas: {} } });
 expect(JSON.stringify(dados)).toBe(antes);
});
it('não seleciona propriedades herdadas nem dados de colegas quando ausente', () => {
 expect(projetarBimestresAluno({ 1: { notas: { b: { x: 5 } } } }, 'a')).toEqual({ 1: { notas: {} } });
 expect(projetarBimestresAluno(undefined, 'a')).toEqual({});
 expect(projetarBimestresAluno({ 1: { notas: {} } }, '__proto__')).toEqual({ 1: { notas: {} } });
});
