import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,waitFor,cleanup} from '@testing-library/react';
import {UrlCopyPanel} from '../../../frontend/src/components/atividades/UrlCopyPanel';
import {URL_PORTAL_ALUNO,ORIGEM_PUBLICA} from '../../../frontend/src/dominio/linksPublicos';
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('copia link individual e lote no domínio canônico com token codificado',async()=>{
 const writeText=vi.fn().mockResolvedValue();Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});vi.spyOn(window,'alert').mockImplementation(()=>{});
 render(<UrlCopyPanel activityId="atividade-1" alunosInfo={{a:{nome:'Aluno A',token:'a/b?c'}}} onClose={()=>{}}/>);
 fireEvent.click(screen.getByText('Copiar'));await waitFor(()=>expect(writeText).toHaveBeenCalledWith('https://rotinadocente.com.br/aluno/atividade/atividade-1?token=a%2Fb%3Fc'));
 fireEvent.click(screen.getByText('Copiar Todas as URLs'));await waitFor(()=>expect(writeText).toHaveBeenCalledWith('Aluno A → https://rotinadocente.com.br/aluno/atividade/atividade-1?token=a%2Fb%3Fc'));
 expect(URL_PORTAL_ALUNO).toBe('https://rotinadocente.com.br/aluno');expect(ORIGEM_PUBLICA).toBe('https://rotinadocente.com.br');
});
