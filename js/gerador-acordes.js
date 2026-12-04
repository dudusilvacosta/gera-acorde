import { notas, intervalosAcordes } from "./dados-musicais.js";
import { analisarErgonomia } from "./analisador-ergonomico.js";

const modulo12 = n => ((n % 12) + 12) % 12;

function obterIndiceNota(nota) {
  const equivalencias = {
    Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#"
  };
  return notas.indexOf(equivalencias[nota] || nota);
}

function criarChave(trastes) {
  return trastes.map(t => t === null ? "X" : t).join("-");
}

function obterRegiao(traste) {
  if (traste <= 0) return "aberta";
  if (traste <= 4) return "baixa";
  if (traste <= 8) return "media";
  if (traste <= 12) return "alta";
  return "muito-alta";
}

function identificarInversao(tipo, intervaloBaixo) {
  const triades = ["maj", "m", "dim", "aug"];
  const tetrades = ["7", "maj7", "m7", "m(maj7)", "m7b5", "dim7", "7b5", "7#5", "6", "m6"];
  if (intervaloBaixo === 0) return "Posição fundamental";

  if (triades.includes(tipo)) {
    if ([3, 4].includes(intervaloBaixo)) return "Primeira inversão";
    if ([6, 7, 8].includes(intervaloBaixo)) return "Segunda inversão";
  }
  if (tetrades.includes(tipo)) {
    if ([3, 4].includes(intervaloBaixo)) return "Primeira inversão";
    if ([6, 7, 8, 9].includes(intervaloBaixo)) return "Segunda inversão";
    if ([10, 11].includes(intervaloBaixo)) return "Terceira inversão";
  }
  return "Outra disposição";
}

function pontuarMusicalmente(tocadas, intervaloBaixo) {
  const intervalos = tocadas.map(x => x.intervalo);
  const contagem = new Map();
  intervalos.forEach(i => contagem.set(i, (contagem.get(i) || 0) + 1));
  const duplicacoes = [...contagem.values()].reduce((s, n) => s + Math.max(0, n - 1), 0);
  const fundamentais = contagem.get(0) || 0;
  // Duplicar a fundamental é comum; duplicações excessivas de outras notas
  // recebem uma penalidade pequena, não uma proibição.
  const duplicacoesNaoFundamentais = [...contagem.entries()]
    .filter(([i]) => i !== 0)
    .reduce((s, [, n]) => s + Math.max(0, n - 1), 0);
  return duplicacoesNaoFundamentais * 2 +
    Math.max(0, fundamentais - 2) +
    (intervaloBaixo === 0 ? 0 : 0.5);
}

function mascaraDeIntervalo(intervalo, mapa) {
  return mapa.get(intervalo) || 0;
}

function criarAssinaturaDeForma(item) {
  const tocadas = item.trastes.map((t, i) => ({
    traste: t,
    intervalo: item.intervalosNotas[i]
  }));
  const pressionadas = tocadas.filter(x => x.traste !== null && x.traste > 0);
  const menor = pressionadas.length ? Math.min(...pressionadas.map(x => x.traste)) : 0;
  const forma = tocadas.map(x => {
    if (x.traste === null) return "X";
    if (x.traste === 0) return "O";
    return String(x.traste - menor);
  }).join(".");
  const intervalos = tocadas.map(x => x.intervalo === null ? "X" : x.intervalo).join(".");
  return `${item.regiao}|${forma}|${intervalos}`;
}

export function gerarAcordes({
  fundamental,
  tipo,
  afinacao,
  maxFret = 16,
  maxSpan = 6
}) {
  const raiz = obterIndiceNota(fundamental);
  const formula = intervalosAcordes[tipo];

  if (raiz < 0 || !formula || !afinacao || !Array.isArray(afinacao.cordas)) {
    return [];
  }

  const quantidadeCordas = afinacao.cordas.length;
  const intervalosObrigatorios = [...new Set(formula)];
  const notasPermitidas = new Set(intervalosObrigatorios.map(i => modulo12(raiz + i)));
  const bitPorIntervalo = new Map(intervalosObrigatorios.map((i, n) => [i, 1 << n]));
  const mascaraCompleta = (1 << intervalosObrigatorios.length) - 1;

  // A ordem é invertida para que a corda aguda apareça no topo do diagrama.
  const cordas = [...afinacao.cordas].reverse().map(corda => {
    const base = obterIndiceNota(corda.nota);
    if (base < 0) return [];

    const opcoes = [];
    for (let traste = 0; traste <= maxFret; traste++) {
      const indiceNota = modulo12(base + traste);
      if (!notasPermitidas.has(indiceNota)) continue;
      const intervalo = modulo12(indiceNota - raiz);
      opcoes.push({
        traste,
        nota: notas[indiceNota],
        indiceNota,
        intervalo,
        altura: base + traste
      });
    }
    return opcoes;
  });

  if (cordas.some(c => c.length === 0)) return [];

  // Pré-calcula os intervalos que ainda podem aparecer nas cordas restantes.
  const mascaraSufixo = Array(quantidadeCordas + 1).fill(0);
  for (let i = quantidadeCordas - 1; i >= 0; i--) {
    let mascara = mascaraSufixo[i + 1];
    for (const opcao of cordas[i]) {
      mascara |= mascaraDeIntervalo(opcao.intervalo, bitPorIntervalo);
    }
    mascaraSufixo[i] = mascara;
  }

  const combinacao = [];
  const unicos = new Map();

  function visitar(indice, mascaraNotas) {
    if ((mascaraNotas | mascaraSufixo[indice]) !== mascaraCompleta) return;

    if (indice === quantidadeCordas) {
      // Todas as notas da fórmula são obrigatórias.
      if (mascaraNotas !== mascaraCompleta) return;

      const primeira = combinacao.findIndex(x => x !== null);
      if (primeira < 0) return;
      let ultima = combinacao.length - 1;
      while (ultima >= 0 && combinacao[ultima] === null) ultima--;

      // X só pode aparecer nas extremidades; nunca entre cordas tocadas.
      for (let i = primeira; i <= ultima; i++) {
        if (combinacao[i] === null) return;
      }

      const tocadas = combinacao.filter(Boolean);
      const trastes = combinacao.map(x => x ? x.traste : null);
      const chave = criarChave(trastes);
      if (unicos.has(chave)) return;

      const ergonomia = analisarErgonomia(trastes, { maxSpan });
      if (!ergonomia.executavel) return;

      const abafadas = trastes.filter(x => x === null).length;
      const todasCordasTocadas = abafadas === 0;

      // Se houver abafamento, a validação acima garante que ele está apenas
      // nas pontas do conjunto de cordas tocadas.
      // A lista original de afinação é grave -> aguda; como o diagrama foi
      // invertido, a última corda tocada é a referência prática do baixo.
      let indiceBaixo = combinacao.length - 1;
      while (indiceBaixo >= 0 && combinacao[indiceBaixo] === null) indiceBaixo--;
      const intervaloBaixo = combinacao[indiceBaixo].intervalo;

      const intervalosNotas = combinacao.map(x => x ? x.intervalo : null);
      const presentes = new Set(intervalosNotas.filter(x => x !== null));
      const pontuacao = pontuarMusicalmente(tocadas, intervaloBaixo);

      const aberturaMaxima = ergonomia.menorTraste > 9 ? 5 : 4;
      const recomendavel =
        todasCordasTocadas &&
        ergonomia.totalDedos <= 4 &&
        ergonomia.abertura <= aberturaMaxima &&
        ergonomia.distribuicaoValida &&
        !ergonomia.excepcional;

      const cordasDiagrama = cordas.map((_, i) =>
        Array.from({ length: maxFret + 1 }, (_, casa) =>
          combinacao[i] && combinacao[i].traste === casa
            ? combinacao[i].nota
            : ""
        )
      );

      const digitacaoTexto = combinacao.map((item, i) => {
        if (!item) return "X";
        if (item.traste === 0) return "0";
        return ergonomia.digitacao[i]?.[item.traste] || "?";
      }).join(" - ");

      const resultado = {
        chave,
        trastes,
        notas: combinacao.map(x => x ? x.nota : null),
        intervalosNotas,
        cordas: cordasDiagrama,
        digitacao: ergonomia.digitacao,
        digitacaoTexto,
        inversao: identificarInversao(tipo, intervaloBaixo),
        quantidadeFundamentais: tocadas.filter(x => x.intervalo === 0).length,
        quantidadeTercas: tocadas.filter(x => [3, 4].includes(x.intervalo)).length,
        quantidadeQuintas: tocadas.filter(x => x.intervalo === 7).length,
        quintaOmitida: formula.includes(7) && !presentes.has(7),
        cordasSoltas: tocadas.filter(x => x.traste === 0).length,
        cordasAbafadas: abafadas,
        todasCordasTocadas,
        dedos: ergonomia.totalDedos,
        abertura: ergonomia.abertura,
        pestanas: ergonomia.pestanas,
        gruposDedos: ergonomia.gruposDedos,
        cruzamentos: ergonomia.cruzamentos,
        distribuicaoValida: ergonomia.distribuicaoValida,
        executavel: ergonomia.executavel,
        recomendavel,
        excepcional: ergonomia.excepcional,
        dificuldade: ergonomia.dificuldade,
        pontuacao,
        pontuacaoErgonomica: ergonomia.pontuacaoErgonomica + abafadas * 18,
        pontuacaoDiversidade: 0,
        menorTraste: ergonomia.menorTraste,
        maiorTraste: ergonomia.maiorTraste,
        regiao: obterRegiao(ergonomia.menorTraste),
        estrategia: ergonomia.estrategia,
      };

      // O limite de abafamentos é uma proteção adicional; a regra de
      // extremidades continua sendo obrigatória independentemente dele.
      unicos.set(chave, resultado);
      return;
    }

    // Primeiro tenta tocar a corda; X só é considerado nas extremidades
    // ao validar a combinação completa.
    for (const opcao of cordas[indice]) {
      combinacao.push(opcao);
      visitar(
        indice + 1,
        mascaraNotas | mascaraDeIntervalo(opcao.intervalo, bitPorIntervalo)
      );
      combinacao.pop();
    }

    combinacao.push(null);
    visitar(indice + 1, mascaraNotas);
    combinacao.pop();
  }

  visitar(0, 0);

  let lista = [...unicos.values()];

  // Remove apenas equivalentes muito próximos: mesma região, mesma forma
  // relativa e mesma distribuição de intervalos. Mantém formas em regiões
  // diferentes, pois elas podem ser úteis em diferentes partes do braço.
  const formasVistas = new Set();
  lista = lista.filter(item => {
    const assinatura = criarAssinaturaDeForma(item);
    if (formasVistas.has(assinatura)) return false;
    formasVistas.add(assinatura);
    return true;
  });

  // Ordenação por critérios em camadas: primeiro cordas completas,
  // depois ergonomia; posições com X ficam como alternativas.
  lista.sort((a, b) =>
    Number(b.todasCordasTocadas) - Number(a.todasCordasTocadas) ||
    a.cordasAbafadas - b.cordasAbafadas ||
    Number(a.excepcional) - Number(b.excepcional) ||
    a.dedos - b.dedos ||
    Number(b.distribuicaoValida) - Number(a.distribuicaoValida) ||
    a.pontuacaoErgonomica - b.pontuacaoErgonomica ||
    a.pontuacao - b.pontuacao ||
    a.menorTraste - b.menorTraste
  );

  // Pontuação de diversidade informativa para a interface, sem interferir
  // nas regras obrigatórias de validade.
  const regioes = new Map();
  for (const item of lista) {
    regioes.set(item.regiao, (regioes.get(item.regiao) || 0) + 1);
  }
  for (const item of lista) {
    item.pontuacaoDiversidade = (regioes.get(item.regiao) || 0) * 0.03;
  }

  return lista;
}
