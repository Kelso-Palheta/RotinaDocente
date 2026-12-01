import { resolve as original } from '../2026-12-01-jogos-avaliativos-urgente-revisao/node-loader.mjs';
export async function resolve(specifier, context, nextResolve) {
 if (specifier === 'next/server') return {url: new URL('../../../frontend/node_modules/next/server.js',import.meta.url).href, shortCircuit:true};
 return original(specifier,context,nextResolve);
}
