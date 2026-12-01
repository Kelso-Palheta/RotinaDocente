import React from 'react';
import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
vi.mock('@/components/recursos-visuais/EditorVisual',()=>({default:()=> <p>Editor carregado</p>}));
vi.mock('@/components/aula-gamificada/api',()=>({listarPlanos:async()=>({planos:[]})}));
import {EstudioConteudo} from '@/components/recursos-visuais/EstudioConteudo';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('reimporta cena editável como novo rascunho sem salvar automaticamente',async()=>{
 const fetch=vi.fn(async()=>({ok:true,json:async()=>({recursos:[]})}));vi.stubGlobal('fetch',fetch);
 render(<EstudioConteudo uid="p1" obterToken={async()=>'token'}/>);
 await screen.findByText('Escolha um modelo acima para criar seu primeiro quadro.');
 const file={size:150,name:'Mapa de água.excalidraw',text:async()=>JSON.stringify({type:'excalidraw',version:2,elements:[],files:{},appState:{}})};
 fireEvent.change(screen.getByLabelText('Importar quadro editável'),{target:{files:[file]}});
 expect(await screen.findByDisplayValue('Mapa de água')).toBeInTheDocument();expect(screen.getByRole('status')).toHaveTextContent('Alterações não salvas');expect(fetch.mock.calls.every(([,i])=>!i.body)).toBe(true);
});
