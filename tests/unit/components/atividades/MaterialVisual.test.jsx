vi.mock('@/infraestrutura/ai/sessaoClienteIA',()=>({obterContaAtualIA:()=> 'firebase:prof-1'}));
vi.mock('@/aplicacao/ai/orquestradorOCRRevisado',async()=>{
 const {concluirMaterialTeste}=await import('../../../fixtures/consumidoresOCRB31');
 return {enviarPaginasRevisadasParaOCR:vi.fn(async sessao=>concluirMaterialTeste(sessao))};
});
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import AtividadeForm from '@/components/atividades/AtividadeForm';
import { prepararArquivoLocalParaRevisao } from '@/infraestrutura/documentos/preparacaoLocalArquivo';
vi.mock('@/infraestrutura/documentos/preparacaoLocalArquivo',async()=>{
 const {prepararMaterialTeste}=await import('../../../fixtures/consumidoresOCRB31');
 return {prepararArquivoLocalParaRevisao:vi.fn(async(file,options)=>prepararMaterialTeste(file,options,{texto:'Conteúdo extraído do livro.'})),liberarRecursosPreparacao:vi.fn(),regerarBitmapAchatadoPagina:vi.fn()};
});
afterEach(() => {cleanup();vi.restoreAllMocks();});
it('material aceita fotografia, extrai e permite revisar o texto', async () => {
 render(<AtividadeForm turmas={[]} onCreate={()=>{}} onUpdate={()=>{}} onClose={()=>{}}
  initialData={{id:'a',titulo:'Teste',bimestre:'1',turmas:[],questoes:[],textosBase:[],materiais:[]}} />);
 const create = document.createElement.bind(document);
 let input;
 vi.spyOn(document,'createElement').mockImplementation((tag,...args) => {
  const element = create(tag,...args);
  if(tag==='input') {input=element;vi.spyOn(element,'click').mockImplementation(()=>{});}
  return element;
 });
 fireEvent.click(screen.getByRole('button',{name:/^PDF \/ imagem$/}));
 expect(input.accept).toContain('.png');
 const file = new File(['imagem'],'livro.png',{type:'image/png'});
 fireEvent.change(input,{target:{files:[file]}});
 await screen.findByRole('region',{name:/Revisão local de arquivo antes do OCR/i});
 fireEvent.click(screen.getByRole('checkbox',{name:/Confirmo a imagem achatada desta página/i}));
 fireEvent.click(screen.getByRole('button',{name:/Confirmar e extrair texto/i}));
 const editor = await screen.findByRole('textbox',{name:'Texto extraído de livro.png'});
 expect(prepararArquivoLocalParaRevisao).toHaveBeenCalledWith(file,expect.objectContaining({finalidade:'documento'}));
 expect(editor).toHaveValue('Conteúdo extraído do livro.');
 fireEvent.change(editor,{target:{value:'Texto revisado pelo professor.'}});
 expect(editor).toHaveValue('Texto revisado pelo professor.');
});
