import Link from 'next/link';
import {EstudioPedagogico} from '@/components/recursos-visuais/EstudioPedagogico';
export const metadata={title:'Estúdio Pedagógico | RotinaDocente'};
export const dynamic='force-dynamic';
export default function Page(){if(process.env.ESTUDIO_PEDAGOGICO_DESATIVADO==='1')return <main className="p-8"><h1>Estúdio temporariamente indisponível</h1><p>Seus quadros permanecem guardados.</p><Link href="/planejamento">Voltar ao Planejamento</Link></main>;return <EstudioPedagogico/>;}
