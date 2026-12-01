import {it,expect,vi} from 'vitest';
import {ArquivosVisuais} from '@/infraestrutura/recursos-visuais/ArquivosVisuais';
it('verifica decodificação raster antes de salvar',async()=>{const save=vi.fn();const a=new ArquivosVisuais({file:()=>({save})});await expect(a.salvar('p1','r1',{elements:[],files:{a:{mimeType:'image/png',dataURL:'data:image/png;base64,aGVsbG8='}}})).rejects.toMatchObject({status:422});expect(save).not.toHaveBeenCalled();});
it('impede ler ou excluir caminho de outra conta',async()=>{const file=vi.fn();const a=new ArquivosVisuais({file});for(const fn of [()=>a.ler('professores/p2/recursos-visuais/r1/x.json','p1'),()=>a.excluir('professores/p2/recursos-visuais/r1/x.json','p1')])await expect(fn()).rejects.toMatchObject({status:403});expect(file).not.toHaveBeenCalled();});
