import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { RecuperacaoPublicadaResumo } from '@/components/aluno/RecuperacaoPublicadaResumo';
afterEach(cleanup);
test('mostra nota e efeito real, mantendo o semestre correto',()=>{
 render(<RecuperacaoPublicadaResumo numero={1} notas={[3.9,5.7]} recuperacao={10}/>);
 expect(screen.getByText('Recuperação publicada: 10,00 / 10,00')).toBeInTheDocument();
 expect(screen.getByText('Total do semestre: 24,90 → 37,10')).toBeInTheDocument();
 expect(screen.getByText(/1º bimestre: 3,90 → 10,00/)).toBeInTheDocument();
});
test('zero publicado não vira ausência e não reduz o total',()=>{
 render(<RecuperacaoPublicadaResumo numero={2} notas={[4,5]} recuperacao={0}/>);
 expect(screen.getByText('Recuperação publicada: 0,00 / 10,00')).toBeInTheDocument();
 expect(screen.getByText('Total do semestre: 23,00 → 23,00')).toBeInTheDocument();
 expect(screen.getByText(/não melhorou/)).toBeInTheDocument();
});
test.each([undefined,null,''])('sem recuperação publicada %s',recuperacao=>{
 render(<RecuperacaoPublicadaResumo numero={1} notas={[4,5]} recuperacao={recuperacao}/>);
 expect(screen.getByText('Sem nota de recuperação publicada.')).toBeInTheDocument();
 expect(screen.queryByText(/Total do semestre:/)).not.toBeInTheDocument();
});
test('não inventa efeito com semestre incompleto',()=>{
 render(<RecuperacaoPublicadaResumo numero={2} notas={[4,null]} recuperacao={8}/>);
 expect(screen.getByText(/aguarda as notas dos dois bimestres/)).toBeInTheDocument();
 expect(screen.queryByText(/Total do semestre:/)).not.toBeInTheDocument();
});
test('empate substitui segundo bimestre conforme fórmula existente',()=>{
 render(<RecuperacaoPublicadaResumo numero={2} notas={[4,4]} recuperacao={6}/>);
 expect(screen.getByText('Total do semestre: 20,00 → 26,00')).toBeInTheDocument();
 expect(screen.getByText(/4º bimestre: 4,00 → 6,00/)).toBeInTheDocument();
});
