import {it,expect} from 'vitest';
import {janelaCota,alertaCota,moduloDoCaminho,somarPontosMetricas} from '@/dominio/consumo/metricas';
it('cota usa meia-noite Pacífico, inclusive mudança DST',()=>{
 expect(janelaCota(new Date('2026-11-30T15:00:00Z')).inicio).toBe('2026-11-30T08:00:00.000Z');
 expect(janelaCota(new Date('2026-03-08T15:00:00Z')).inicio).toBe('2026-03-08T08:00:00.000Z');
 expect(janelaCota(new Date('2026-03-09T15:00:00Z')).inicio).toBe('2026-03-09T07:00:00.000Z');
 expect(janelaCota(new Date('2026-11-30T04:00:00Z')).dia).toBe('2026-11-29');
});
it('não apresenta desconhecido como zero e alerta sem bloquear atividades',()=>{expect(alertaCota(null,50000)).toBe('indisponivel');expect(alertaCota(34999,50000)).toBe('normal');expect(alertaCota(35000,50000)).toBe('atencao');expect(alertaCota(42500,50000)).toBe('alto');expect(alertaCota(47500,50000)).toBe('critico');expect(alertaCota(50000,50000)).toBe('limite');});
it('classifica módulo sem guardar caminho/identidade',()=>{expect(moduloDoCaminho('aulaGamificadaSalas/SEGREDO/respostas/ALUNO')).toBe('jogos');expect(moduloDoCaminho('professores/UID/notasAluno/a')).toBe('diario');expect(moduloDoCaminho('alunoLogin/LOGIN/vinculos/p')).toBe('acessos');expect(moduloDoCaminho('qualquercoisa/segredo')).toBe('sistema');});
it('soma inteiros de monitoramento e rejeita valores inválidos',()=>{expect(somarPontosMetricas([{points:[{value:{int64Value:'3'}},{value:{int64Value:'7'}}]}])).toBe(10);expect(()=>somarPontosMetricas([{points:[{value:{int64Value:'invalido'}}]}])).toThrow();});

it('atribui coleções reais de adaptação, calendário e horário aos módulos próprios',()=>{for(const c of ['alunos_adaptados','atividades_adaptadas','questoes_adaptadas','provas_adaptadas'])expect(moduloDoCaminho(`professores/uid/${c}/id`)).toBe('adaptacoes');expect(moduloDoCaminho('horario_escolar/uid')).toBe('horario');expect(moduloDoCaminho('professores/uid/aulas_agendadas/id')).toBe('calendario');});
