import React from 'react';
import { FormularioAluno } from '@/components/formularios/FormularioAluno';

export const metadata = {
  title: 'Avaliação / Formulário | Portal do Aluno | RotinaDocente',
};

export default async function PaginaFormularioAluno({ params }) {
  const { aplicacaoId } = await params;
  return <FormularioAluno aplicacaoId={aplicacaoId} />;
}
