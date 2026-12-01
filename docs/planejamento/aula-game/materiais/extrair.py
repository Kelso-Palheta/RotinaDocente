#!/usr/bin/env python3
"""Extrai texto de .docx/.pdf/.xlsx em materiais/ para materiais/extraidos/.

Uso: python3 extrair.py [arquivo...]
Sem argumentos, processa todos os arquivos suportados da pasta atual.
Requer pypdf para PDF (pip install pypdf).
"""
import os
import re
import sys
import zipfile
from xml.etree import ElementTree as ET

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
S = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def docx_text(path):
    with zipfile.ZipFile(path) as z:
        root = ET.fromstring(z.read("word/document.xml"))
    linhas = []

    def texto_paragrafo(p):
        return "".join(t.text or "" for t in p.iter(f"{W}t"))

    def percorrer(el):
        for filho in el:
            tag = filho.tag.split("}")[-1]
            if tag == "p":
                txt = texto_paragrafo(filho)
                if txt.strip():
                    linhas.append(txt.strip())
            elif tag == "tbl":
                for linha in filho.iter(f"{W}tr"):
                    celulas = [
                        texto_paragrafo(c).strip() for c in linha.iter(f"{W}tc")
                    ]
                    if any(celulas):
                        linhas.append(" | ".join(celulas))
            else:
                percorrer(filho)

    percorrer(root.find(f"{W}body"))
    return "\n".join(linhas)


def xlsx_text(path):
    out = []
    with zipfile.ZipFile(path) as z:
        compartilhadas = []
        if "xl/sharedStrings.xml" in z.namelist():
            raiz = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in raiz:
                compartilhadas.append("".join(t.text or "" for t in si.iter(f"{S}t")))
        abas = sorted(n for n in z.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml", n))
        for aba in abas:
            out.append(f"### {aba}")
            raiz = ET.fromstring(z.read(aba))
            for linha in raiz.iter(f"{S}row"):
                valores = []
                for celula in linha:
                    tipo = celula.get("t")
                    v = celula.find(f"{S}v")
                    if v is None:
                        inline = celula.find(f"{S}is")
                        if inline is not None:
                            valores.append("".join(t.text or "" for t in inline.iter(f"{S}t")))
                        continue
                    valor = v.text or ""
                    if tipo == "s":
                        try:
                            valor = compartilhadas[int(valor)]
                        except (ValueError, IndexError):
                            pass
                    valores.append(valor)
                if any(x.strip() for x in valores):
                    out.append(" | ".join(valores))
    return "\n".join(out)


def pdf_text(path):
    from pypdf import PdfReader

    leitor = PdfReader(path)
    return "\n".join((pagina.extract_text() or "") for pagina in leitor.pages)


EXTRATORES = {".docx": docx_text, ".xlsx": xlsx_text, ".pdf": pdf_text}


def main(argumentos):
    pasta = os.path.dirname(os.path.abspath(__file__))
    destino = os.path.join(pasta, "extraidos")
    os.makedirs(destino, exist_ok=True)
    alvos = argumentos or [
        f for f in sorted(os.listdir(pasta)) if os.path.splitext(f)[1].lower() in EXTRATORES
    ]
    for nome in alvos:
        caminho = os.path.join(pasta, nome)
        ext = os.path.splitext(nome)[1].lower()
        if ext not in EXTRATORES:
            print(f"ignorado (formato): {nome}")
            continue
        try:
            texto = EXTRATORES[ext](caminho)
        except Exception as erro:  # noqa: BLE001 - relatório simples de falha
            print(f"ERRO {nome}: {erro}")
            continue
        saida = os.path.join(destino, os.path.splitext(nome)[0] + ".txt")
        with open(saida, "w", encoding="utf-8") as arquivo:
            arquivo.write(texto)
        print(f"{nome} -> {len(texto)} chars")


if __name__ == "__main__":
    main(sys.argv[1:])
