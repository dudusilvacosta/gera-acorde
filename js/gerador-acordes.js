import { notas, intervalosAcordes } from "./dados-musicais.js";
import { analisarErgonomia } from "./analisador-ergonomico.js";

const modulo12 = n => ((n % 12) + 12) % 12;
function obterIndiceNota(nota) {
  const equivalencias = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" };
  return notas.indexOf(equivalencias[nota] || nota);
}
function criarChave(trastes) { return trastes.map(t => t === null ? "X" : t).join("-"); }
function obterRegiao(traste) {
  if (traste <= 0) return "aberta";
  if (traste <= 4) return "baixa";
  if (traste <= 8) return "media";
  if (traste <= 12) return "alta";
  return "muito-alta";
}
function pontuarMusicalmente(tocadas) {
  const intervalos = tocadas.map(x => x.intervalo);
  const duplicadas = intervalos.length - new Set(intervalos).size;
  const fundamentais = intervalos.filter(x => x === 0).length;
  const quintas = intervalos.filter(x => x === 7).length;
  const soltas = tocadas.filter(x => x.traste === 0).length;
  return duplicadas * 2 + Math.max(0, fundamentais - 1) * 2 + Math.max(0, quintas - 1) * 2 - soltas * 2;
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
function prioridadeDedos(dedos) { return ({ 4: 4, 3: 3, 2: 2, 1: 1 })[dedos] || 0; }

export function gerarAcordes({ fundamental, tipo, afinacao, maxFret = 16, maxSpan = 5 }) {
  const raiz = obterIndiceNota(fundamental);
  const formula = intervalosAcordes[tipo];
  if (raiz < 0 || !formula || !afinacao || !Array.isArray(afinacao.cordas)) return [];

  const quantidadeCordas = afinacao.cordas.length;
  const intervalosObrigatorios = [...new Set(formula)];
  const notasPermitidas = new Set(intervalosObrigatorios.map(i => modulo12(raiz + i)));
  const bitPorIntervalo = new Map(intervalosObrigatorios.map((i, n) => [i, 1 << n]));
  const mascaraCompleta = (1 << intervalosObrigatorios.length) - 1;

  // A ordem invertida mantém a corda mais aguda na parte superior do diagrama.
  const cordas = [...afinacao.cordas].reverse().map(corda => {
    const base = obterIndiceNota(corda.nota);
    if (base < 0) return [];
    const opcoes = [null];
    for (let traste = 0; traste <= maxFret; traste++) {
      const indiceNota = modulo12(base + traste);
      if (!notasPermitidas.has(indiceNota)) continue;
      const intervalo = modulo12(indiceNota - raiz);
      opcoes.push({ traste, nota: notas[indiceNota], indiceNota, intervalo });
    }
    return opcoes;
  });
  if (cordas.some(c => c.length === 0)) return [];

  // Pré-calcula quais intervalos ainda podem aparecer nas cordas restantes.
  const mascaraSufixo = Array(quantidadeCordas + 1).fill(0);
  for (let i = quantidadeCordas - 1; i >= 0; i--) {
    let mascara = mascaraSufixo[i + 1];
    for (const opcao of cordas[i]) if (opcao) mascara |= bitPorIntervalo.get(opcao.intervalo);
    mascaraSufixo[i] = mascara;
  }

  const combinacao = [];
  const unicos = new Map();

  function visitar(indice, mascaraNotas) {
    if ((mascaraNotas | mascaraSufixo[indice]) !== mascaraCompleta) return;
    if (indice === quantidadeCordas) {
      // Regra rígida: todos os intervalos da fórmula devem estar presentes.
      if (mascaraNotas !== mascaraCompleta) return;
      const primeira = combinacao.findIndex(x => x !== null);
      if (primeira < 0) return;
      let ultima = combinacao.length - 1;
      while (ultima >= 0 && combinacao[ultima] === null) ultima--;
      for (let i = primeira; i <= ultima; i++) if (combinacao[i] === null) return;

      const tocadas = combinacao.filter(Boolean);
      const trastes = combinacao.map(x => x ? x.traste : null);
      const chave = criarChave(trastes);
      if (unicos.has(chave)) return;

      const ergonomia = analisarErgonomia(trastes);
      const abafadas = trastes.filter(x => x === null).length;
      const limiteAbafadas = quantidadeCordas === 6 ? 2 : 0;
      const pontuacao = pontuarMusicalmente(tocadas);
      const executavel = ergonomia.executavel && ergonomia.abertura <= Math.max(5, maxSpan);
      const recomendavel = executavel && ergonomia.abertura <= 4 && ergonomia.pestanas === 0 && abafadas <= limiteAbafadas;
      const intervalosNotas = combinacao.map(x => x ? x.intervalo : null);
      const presentes = new Set(intervalosNotas.filter(x => x !== null));
      const cordasDiagrama = cordas.map((_, i) => Array.from({ length: maxFret + 1 }, (_, casa) =>
        combinacao[i] && combinacao[i].traste === casa ? combinacao[i].nota : ""));
      const digitacaoTexto = combinacao.map((item, i) => !item ? "X" : item.traste === 0 ? "0" : (ergonomia.digitacao[i]?.[item.traste] || "?")).join(" - ");
      const resultado = {
        chave, trastes, notas: combinacao.map(x => x ? x.nota : null), intervalosNotas,
        cordas: cordasDiagrama, digitacao: ergonomia.digitacao, digitacaoTexto,
        inversao: identificarInversao(tipo, intervalosNotas.find(x => x !== null)),
        quantidadeFundamentais: tocadas.filter(x => x.intervalo === 0).length,
        quantidadeTercas: tocadas.filter(x => [3, 4].includes(x.intervalo)).length,
        quantidadeQuintas: tocadas.filter(x => x.intervalo === 7).length,
        quintaOmitida: formula.includes(7) && !presentes.has(7),
        cordasSoltas: tocadas.filter(x => x.traste === 0).length,
        cordasAbafadas: abafadas, dedos: ergonomia.totalDedos,
        abertura: ergonomia.abertura, pestanas: ergonomia.pestanas,
        executavel, recomendavel, dificuldade: ergonomia.dificuldade,
        pontuacao, pontuacaoErgonomica: ergonomia.pontuacaoErgonomica + abafadas * 10,
        pontuacaoDiversidade: 0, menorTraste: ergonomia.menorTraste,
        maiorTraste: ergonomia.maiorTraste, regiao: obterRegiao(ergonomia.menorTraste),
        estrategia: ergonomia.estrategia
      };
      unicos.set(chave, resultado);
      return;
    }

    for (const opcao of cordas[indice]) {
      combinacao.push(opcao);
      const novaMascara = opcao ? mascaraNotas | bitPorIntervalo.get(opcao.intervalo) : mascaraNotas;
      visitar(indice + 1, novaMascara);
      combinacao.pop();
    }
  }

  visitar(0, 0);
  const lista = [...unicos.values()];
  const porRegiao = new Map();
  const porDesenho = new Map();
  for (const item of lista) {
    const desenho = item.trastes.map(t => t === null ? "X" : t === 0 ? "O" : t - item.menorTraste).join("-");
    const chaveDesenho = item.regiao + "|" + desenho;
    porRegiao.set(item.regiao, (porRegiao.get(item.regiao) || 0) + 1);
    porDesenho.set(chaveDesenho, (porDesenho.get(chaveDesenho) || 0) + 1);
  }
  for (const item of lista) {
    const desenho = item.trastes.map(t => t === null ? "X" : t === 0 ? "O" : t - item.menorTraste).join("-");
    item.pontuacaoDiversidade = (porRegiao.get(item.regiao) || 0) * 0.03 + (porDesenho.get(item.regiao + "|" + desenho) || 0) * 4;
  }

  // Primeiro posições sem pestana; dentro delas, ordem solicitada: 4, 3, 2 e 1 dedo.
  lista.sort((a, b) =>
    Number(a.pestanas > 0) - Number(b.pestanas > 0) ||
    prioridadeDedos(b.dedos) - prioridadeDedos(a.dedos) ||
    Number(b.recomendavel) - Number(a.recomendavel) ||
    a.pontuacaoErgonomica - b.pontuacaoErgonomica ||
    a.pontuacao - b.pontuacao ||
    a.pontuacaoDiversidade - b.pontuacaoDiversidade ||
    a.menorTraste - b.menorTraste
  );
  return lista;
}
