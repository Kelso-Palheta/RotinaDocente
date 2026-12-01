import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AdaptacoesPage from '@/app/adaptacoes/page';
import { prepararArquivoLocalParaRevisao } from '@/infraestrutura/documentos/preparacaoLocalArquivo';
vi.mock('@/lib/auth-context', () => ({ useAuth: () => ({ user: { uid: 'teste' } }) }));
vi.mock('../../../../frontend/node_modules/next/navigation.js', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/hooks/useAIConfig', () => ({ useAIConfig: () => ({ temChave: true, provider: 'gemini', getAIHeaders: () => ({}) }) }));
vi.mock('@/utils/atividades/documentExtractor', () => ({ extractTextFromDocument: vi.fn(async () => ({ texto: 'Texto da página fotografada.', nomeArquivo: 'livro.png', tamanhoBytes: 6, tipo: 'imagem', totalCaracteres: 27 })) }));
vi.mock('@/infraestrutura/documentos/preparacaoLocalArquivo', async () => {
 const { prepararUploadSintetico } = await import('../../../fixtures/arquivoRevisadoIA');
 return { prepararArquivoLocalParaRevisao: vi.fn(async (file, options) => prepararUploadSintetico(file, options)), liberarRecursosPreparacao: vi.fn(), regerarBitmapAchatadoPagina: vi.fn() };
});
vi.mock('@/aplicacao/ai/orquestradorOCRRevisado', async () => {
 const { concluirOCRSintetico } = await import('../../../fixtures/arquivoRevisadoIA');
 return { enviarPaginasRevisadasParaOCR: vi.fn(async sessao => concluirOCRSintetico(sessao, 'Texto da página fotografada.')) };
});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it('gerador adaptado aceita fotografia e preenche conteúdo revisável', async () => {
 vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
 const { container } = render(<AdaptacoesPage />);
 const input = container.querySelector('#upload-documento-atividade');
 expect(input.accept).toContain('.png');
 const file = new File(['imagem'], 'livro.png', { type: 'image/png' });
 fireEvent.change(input, { target: { files: [file] } });
 await screen.findByRole('region',{name:/Revisão local de arquivo antes do OCR/i});
 fireEvent.click(screen.getByRole('checkbox',{name:/Confirmo a imagem achatada desta página/i}));
 fireEvent.click(screen.getByRole('button',{name:/Confirmar e extrair texto/i}));
 const editor = await screen.findByDisplayValue('Texto da página fotografada.');
 expect(prepararArquivoLocalParaRevisao).toHaveBeenCalledWith(file, { finalidade: 'documento' });
 fireEvent.change(editor, { target: { value: 'Conteúdo revisado.' } });
 expect(editor).toHaveValue('Conteúdo revisado.');
});
