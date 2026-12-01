import { prepararUploadSintetico, concluirOCRSintetico } from './arquivoRevisadoIA';

/** Converte respostas das fixtures antigas para preparação local/visual explícita. */
export function prepararMaterialTeste(file, options, saida) {
  const texto = saida.texto;
  if (!saida.visual && !file.type.startsWith('image/')) {
    return { tipoResultado: 'texto_local', textoLocal: texto,
      fonte: { nome: file.name, tipo: file.type, tamanhoBytes: file.size, totalCaracteres: texto.length } };
  }
  const prep = prepararUploadSintetico({ name: `${file.name}.png` }, options);
  prep.sessao.nomeExibicaoLocal = file.name;
  prep.sessao.textoOCRSintetico = texto;
  return prep;
}

export function concluirMaterialTeste(sessao) {
  return concluirOCRSintetico(sessao, sessao.textoOCRSintetico);
}
