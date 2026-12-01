vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=> 'firebase:prof-1'}));
vi.mock('@/aplicacao/ai/orquestradorOCRRevisado',async()=>{
 const {concluirMaterialTeste}=await import('../../../fixtures/consumidoresOCRB31');
 return {enviarPaginasRevisadasParaOCR:vi.fn(async sessao=>concluirMaterialTeste(sessao))};
});
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {expect,it,vi,afterEach} from 'vitest';
vi.mock('@/infraestrutura/documentos/preparacaoLocalArquivo',async()=>{
 const {prepararMaterialTeste}=await import('../../../fixtures/consumidoresOCRB31');
 return {prepararArquivoLocalParaRevisao:vi.fn().mockRejectedValueOnce(new Error('Rede indisponível')).mockImplementation(async(file,options)=>prepararMaterialTeste(file,options,{texto:'Texto recuperado'})), liberarRecursosPreparacao:vi.fn(), regerarBitmapAchatadoPagina:vi.fn()};
});
vi.mock('@/components/ui/RichTextEditor',()=>({RichTextEditor:()=>null}));
import AtividadeForm from '@/components/atividades/AtividadeForm';
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('falha conserva arquivo selecionado e permite repetir leitura sem novo upload',async()=>{
 render(<AtividadeForm turmas={[]} onCreate={vi.fn()}/>);
 const create=document.createElement.bind(document);let input;
 vi.spyOn(document,'createElement').mockImplementation((tag,...args)=>{const el=create(tag,...args);if(tag==='input'){input=el;vi.spyOn(el,'click').mockImplementation(()=>{});}return el;});
 fireEvent.click(screen.getByRole('button',{name:'PDF / imagem'}));fireEvent.change(input,{target:{files:[new File(['a'],'livro.png',{type:'image/png'})]}});
 expect(await screen.findByRole('button',{name:'Tentar ler livro.png novamente'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Tentar ler livro.png novamente'}));
 await screen.findByRole('region',{name:/Revisão local de arquivo antes do OCR/i});
 fireEvent.click(screen.getByRole('checkbox',{name:/Confirmo a imagem achatada desta página/i}));
 fireEvent.click(screen.getByRole('button',{name:/Confirmar e extrair texto/i}));
 expect(await screen.findByRole('textbox',{name:'Texto extraído de livro.png'})).toHaveValue('Texto recuperado');
});
