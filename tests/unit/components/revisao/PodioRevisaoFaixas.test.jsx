import React from 'react';
import {it,expect,afterEach} from 'vitest';
import {render,screen,cleanup} from '@testing-library/react';
import {PodioRevisao} from '@/components/revisao/PodioRevisao';

afterEach(cleanup);

const rankingComEmpateNoTopo = [
  {participanteId:'a',nomeExibicao:'Ana',pontos:2000,posicao:1},
  {participanteId:'b',nomeExibicao:'Bia',pontos:2000,posicao:1},
  {participanteId:'c',nomeExibicao:'Caio',pontos:2000,posicao:1},
  {participanteId:'d',nomeExibicao:'Davi',pontos:1000,posicao:4},
  {participanteId:'e',nomeExibicao:'Eva',pontos:0,posicao:5},
];

it('faixas exibem as três melhores pontuações distintas mesmo com posição oficial pulando',()=>{
  render(<PodioRevisao ranking={rankingComEmpateNoTopo} modo="faixas"/>);
  const faixas = screen.getAllByTestId('faixa-podio');
  expect(faixas).toHaveLength(3);
  expect(faixas[0]).toHaveAttribute('data-posicao-oficial','1');
  expect(faixas[1]).toHaveAttribute('data-posicao-oficial','4');
  expect(faixas[2]).toHaveAttribute('data-posicao-oficial','5');
  expect(screen.getByText('Faixa 1')).toBeInTheDocument();
  expect(screen.getByText('Faixa 2')).toBeInTheDocument();
  expect(screen.getByText('Faixa 3')).toBeInTheDocument();
  for (const nome of ['Ana','Bia','Caio','Davi','Eva']) {
    expect(screen.getByText(nome)).toBeInTheDocument();
  }
  expect(screen.getByText('4º na classificação')).toBeInTheDocument();
  expect(screen.getByText('5º na classificação')).toBeInTheDocument();
});

it('faixa única aparece sozinha sem inventar segundo ou terceiro classificados',()=>{
  render(<PodioRevisao ranking={[
    {participanteId:'a',nomeExibicao:'Ana',pontos:3000,posicao:1},
    {participanteId:'b',nomeExibicao:'Bia',pontos:3000,posicao:1},
  ]} modo="faixas"/>);
  expect(screen.getAllByTestId('faixa-podio')).toHaveLength(1);
  expect(screen.queryByText('Faixa 2')).toBeNull();
  expect(screen.queryByText('Sem participante nesta faixa')).toBeNull();
  expect(screen.getByText('Ana')).toBeInTheDocument();
  expect(screen.getByText('Bia')).toBeInTheDocument();
});

it('nomes longos de vários empatados permanecem completos e sem truncamento',()=>{
  const nomes = [
    'Ana Beatriz Ferreira de Albuquerque',
    'Bernardo Lima da Costa e Silva',
    'Catarina Montenegro Vasconcelos',
    'Davi Nascimento dos Santos Filho',
    'Eduarda Campos de Oliveira Souza',
    'Felipe Augusto Ribeiro de Andrade',
    'Gabriela Nunes de Almeida Castro',
    'Henrique Pessoa de Vasconcelos',
  ];
  render(<PodioRevisao ranking={nomes.map((nome, indice) => ({
    participanteId:`p${indice}`,nomeExibicao:nome,pontos:5000,posicao:1,
  }))} modo="faixas"/>);
  expect(screen.getAllByTestId('faixa-podio')).toHaveLength(1);
  for (const nome of nomes) {
    const item = screen.getByText(nome);
    expect(item).toBeInTheDocument();
    expect(item.className).not.toContain('truncate');
  }
});
