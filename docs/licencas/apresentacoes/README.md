# Componentes do Estúdio de Apresentações

Consulta e integração em 26/11/2026. Os textos integrais dos avisos instalados estão nesta pasta. Permissões permissivas não substituem a auditoria transitiva do produto nem autorizam imagens, marcas ou conteúdos de terceiros.

| Pacote | Versão | Licença adotada | Uso |
|---|---|---|---|
| [Three.js](https://github.com/mrdoob/three.js) | 0.187.0 | MIT | Geometrias didáticas locais; carregamento sob demanda |
| [PptxGenJS](https://github.com/gitbrent/PptxGenJS) | 4.0.1 | MIT | Arquivos PPTX editáveis; sem executar apresentações importadas |
| [docx](https://github.com/dolanmiu/docx) | 9.16.0 | MIT | Roteiro Word editável com imagens locais |
| [JSZip](https://github.com/Stuk/jszip) | 3.10.1 | MIT, opção da licença dupla | Remoção das partes de notas do PPTX gerado |
| [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB) | 6.2.8 | Apache-2.0 | Somente desenvolvimento: concorrência e isolamento de IndexedDB |

`pptxgenjs → image-size` fixado por override em 2.1.0 para evitar as versões afetadas pelos avisos [GHSA-5p2g-fcmc-qvqq](https://github.com/advisories/GHSA-5p2g-fcmc-qvqq) e [GHSA-w3rx-r6r6-pgpr](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr). Exportação usa somente raster local permitido; não utiliza caminhos remotos nem arquivos HEIF/JXL/ICNS. Revalidar os avisos antes de cada publicação.

Licenças/fontes do Excalidraw e dependências anteriores permanecem nos locais existentes. GSAP, Theatre Studio, Remotion, PPTist, acervos de simulações e componentes premium não foram incorporados nesta entrega.
