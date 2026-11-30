import { notas, intervalosAcordes } from "./dados-musicais.js";

import { analisarErgonomia } from "./analisador-ergonomico.js";

// ========================================
// CONFIGURAÇÕES
// ========================================

const MAX_RESULTADOS = 100;

// ========================================
// UTILITÁRIOS
// ========================================

function obterIndiceNota(nota) {
  const equivalencias = {
    Db: "C#",
    Eb: "D#",
    Gb: "F#",
    Ab: "G#",
    Bb: "A#",
  };

  return notas.indexOf(equivalencias[nota] || nota);
}

function modulo12(valor) {
  return ((valor % 12) + 12) % 12;
}

// ========================================
// CLASSIFICAÇÃO DAS NOTAS DO ACORDE
// ========================================

function obterPrioridadeIntervalo(intervalo, tipo) {
  if (intervalo === 0) return 1000;

  // Terças e notas que definem acordes suspensos.
  if ([2, 3, 4, 5].includes(intervalo)) {
    return 100;
  }

  // Sextas e sétimas.
  if ([9, 10, 11].includes(intervalo)) {
    return 80;
  }

  // Notas características de acordes diminutos.
  if ([6, 8].includes(intervalo)) {
    return 75;
  }

  // Quinta justa: primeira candidata à omissão.
  if (intervalo === 7) {
    return 10;
  }

  return 50;
}

// ========================================
// IDENTIFICA A NOTA CARACTERÍSTICA
// ========================================

function obterIntervalosCaracteristicos(tipo, intervalos) {
  if (tipo === "5") {
    return [0, 7];
  }

  if (tipo === "sus2") {
    return [0, 2];
  }

  if (tipo === "sus4" || tipo === "7sus4") {
    return [0, 5];
  }

  if (intervalos.includes(3)) {
    return [0, 3];
  }

  if (intervalos.includes(4)) {
    return [0, 4];
  }

  if (intervalos.includes(2)) {
    return [0, 2];
  }

  if (intervalos.includes(5)) {
    return [0, 5];
  }

  return [0];
}

// ========================================
// IDENTIFICAÇÃO DAS INVERSÕES
// ========================================

function identificarInversao(tipo, intervaloBaixo) {
  const triades = ["maj", "m", "dim", "aug"];

  const tetrades = ["7", "maj7", "m7", "m(maj7)", "m7b5", "dim7", "7b5", "7#5"];

  if (intervaloBaixo === 0) {
    return "Posição fundamental";
  }

  if (triades.includes(tipo)) {
    if ([3, 4].includes(intervaloBaixo)) {
      return "Primeira inversão";
    }

    if ([6, 7, 8].includes(intervaloBaixo)) {
      return "Segunda inversão";
    }
  }

  if (tetrades.includes(tipo)) {
    if ([3, 4].includes(intervaloBaixo)) {
      return "Primeira inversão";
    }

    if ([6, 7, 8].includes(intervaloBaixo)) {
      return "Segunda inversão";
    }

    if ([9, 10, 11].includes(intervaloBaixo)) {
      return "Terceira inversão";
    }
  }

  return "Outra disposição";
}

// ========================================
// VALIDAÇÃO MUSICAL
// ========================================

function avaliarNotas(tocadas, intervalos, tipo, raiz) {
  const presentes = new Set(
    tocadas.map((item) => modulo12(item.indiceNota - raiz)),
  );

  // A fundamental é indispensável.
  if (!presentes.has(0)) {
    return null;
  }

  const caracteristicos = obterIntervalosCaracteristicos(tipo, intervalos);

  // A característica principal do acorde
  // também precisa estar presente.
  for (const intervalo of caracteristicos) {
    if (!presentes.has(intervalo)) {
      return null;
    }
  }

  let penalidade = 0;

  const intervalosUnicos = [...new Set(intervalos)];

  for (const intervalo of intervalosUnicos) {
    if (presentes.has(intervalo)) {
      continue;
    }

    if (intervalo === 0) continue;

    // Quinta opcional.
    if (intervalo === 7) {
      penalidade += 3;
      continue;
    }

    // Demais notas recebem penalidades
    // conforme sua importância musical.
    penalidade += obterPrioridadeIntervalo(intervalo, tipo) === 80 ? 14 : 22;
  }

  return {
    presentes,
    penalidade,
    quintaOmitida: intervalos.includes(7) && !presentes.has(7),
  };
}

// ========================================
// PONTUAÇÃO MUSICAL
// ========================================

function calcularPontuacaoMusical(tocadas, avaliacao, raiz) {
  let pontuacao = avaliacao.penalidade;

  const fundamentais = tocadas.filter(
    (item) => item.indiceNota === raiz,
  ).length;

  const quantidadeQuintas = tocadas.filter(
    (item) => modulo12(item.indiceNota - raiz) === 7,
  ).length;

  const quantidadeSoltas = tocadas.filter((item) => item.traste === 0).length;

  // Valoriza cordas soltas.
  pontuacao -= quantidadeSoltas * 3;

  // Evita duplicação excessiva.
  pontuacao += Math.max(0, fundamentais - 1) * 2;

  pontuacao += Math.max(0, quantidadeQuintas - 1) * 2;

  return pontuacao;
}

// ========================================
// PONTUAÇÃO ERGONÔMICA
// ========================================

function calcularPontuacaoErgonomica(ergonomia, quantidadeAbafadas, maxSpan) {
  let pontuacao = ergonomia.pontuacaoErgonomica;

  pontuacao += quantidadeAbafadas * 12;

  pontuacao += Math.max(0, ergonomia.abertura - maxSpan) * 10;

  return pontuacao;
}

// ========================================
// ASSINATURA DA POSIÇÃO
// ========================================

function criarChave(trastes) {
  // Não utiliza região do braço.
  // Apenas elimina posições exatamente iguais.

  return trastes.map((traste) => (traste === null ? "X" : traste)).join("-");
}

// ========================================
// GERADOR PRINCIPAL
// ========================================

export function gerarAcordes({
  fundamental,
  tipo,
  afinacao,
  maxFret = 16,
  maxSpan = 7,
}) {
  const raiz = obterIndiceNota(fundamental);

  const intervalos = intervalosAcordes[tipo];

  if (raiz < 0 || !intervalos || !afinacao || !Array.isArray(afinacao.cordas)) {
    return [];
  }

  const quantidadeCordas = afinacao.cordas.length;

  const notasPermitidas = [
    ...new Set(intervalos.map((intervalo) => modulo12(raiz + intervalo))),
  ];

  const caracteristicos = obterIntervalosCaracteristicos(tipo, intervalos);

  const quinta = modulo12(raiz + 7);

  // ========================================
  // PREPARAÇÃO DAS CORDAS
  // ========================================

  const cordas = [...afinacao.cordas].reverse().map((corda) => {
    const indiceBase = obterIndiceNota(corda.nota);

    const opcoes = [null];

    for (let traste = 0; traste <= maxFret; traste++) {
      const indiceNota = modulo12(indiceBase + traste);

      if (!notasPermitidas.includes(indiceNota)) {
        continue;
      }

      opcoes.push({
        traste,
        nota: notas[indiceNota],
        indiceNota,
      });
    }

    return opcoes;
  });

  // ========================================
  // BUSCA
  // ========================================

  const resultadosUnicos = new Map();

  const combinacao = [];

  const notasPresentes = new Set();

  function buscar(indice) {
    if (indice === quantidadeCordas) {
      const tocadas = combinacao.filter(Boolean);

      if (!tocadas.length) return;

      // Não permite cordas abafadas entre
      // duas cordas que estão sendo tocadas.
      const primeira = combinacao.findIndex((item) => item !== null);

      let ultima = -1;

      for (let i = combinacao.length - 1; i >= 0; i--) {
        if (combinacao[i] !== null) {
          ultima = i;
          break;
        }
      }

      for (let i = primeira; i <= ultima; i++) {
        if (combinacao[i] === null) {
          return;
        }
      }

      // ====================================
      // VALIDAÇÃO MUSICAL
      // ====================================

      const avaliacao = avaliarNotas(tocadas, intervalos, tipo, raiz);

      if (!avaliacao) return;

      // ====================================
      // DEDUPLICAÇÃO
      // ====================================

      const trastes = combinacao.map((item) => (item ? item.traste : null));

      const chave = criarChave(trastes);

      if (resultadosUnicos.has(chave)) {
        return;
      }

      // ====================================
      // NOTAS E INTERVALOS
      // ====================================

      const intervalosNotas = combinacao.map((item) =>
        item ? modulo12(item.indiceNota - raiz) : null,
      );

      const quantidadeFundamentais = tocadas.filter(
        (item) => item.indiceNota === raiz,
      ).length;

      const quantidadeTercas = tocadas.filter((item) =>
        [3, 4].includes(modulo12(item.indiceNota - raiz)),
      ).length;

      const quantidadeQuintas = tocadas.filter(
        (item) => item.indiceNota === quinta,
      ).length;

      const quantidadeSoltas = tocadas.filter(
        (item) => item.traste === 0,
      ).length;

      const quantidadeAbafadas = combinacao.filter(
        (item) => item === null,
      ).length;

     const inversao = null;

      // ====================================
      // ERGONOMIA
      // ====================================

      const ergonomia = analisarErgonomia(trastes);

      const pontuacao = calcularPontuacaoMusical(tocadas, avaliacao, raiz);

      const pontuacaoErgonomica = calcularPontuacaoErgonomica(
        ergonomia,
        quantidadeAbafadas,
        maxSpan,
      );

      // ====================================
      // CLASSIFICAÇÃO
      // ====================================

      const executavel = ergonomia.executavel;

      // Limite de cordas abafadas por instrumento.
      const quantidadeCordas = afinacao.cordas.length;

      const limiteAbafadas = quantidadeCordas === 6 ? 2 : 0;

      // Classificação das posições.
      const recomendavel =
        executavel &&
        ergonomia.totalDedos <= 4 &&
        ergonomia.abertura <= 5 &&
        ergonomia.pestanas <= 1 &&
        quantidadeAbafadas <= limiteAbafadas;

      // Classificação da dificuldade.
      let dificuldade = "Avançada";

      if (
        ergonomia.totalDedos <= 2 &&
        ergonomia.abertura <= 2 &&
        ergonomia.pestanas === 0
      ) {
        dificuldade = "Fácil";
      } else if (
        ergonomia.totalDedos <= 4 &&
        ergonomia.abertura <= 4 &&
        ergonomia.pestanas <= 1
      ) {
        dificuldade = "Intermediária";
      }

      // ====================================
      // DIAGRAMA
      // ====================================

      const cordasDiagrama = cordas.map((_, cordaIndex) => {
        const selecionada = combinacao[cordaIndex];

        return Array.from({ length: maxFret + 1 }, (_, traste) => {
          if (selecionada && selecionada.traste === traste) {
            return selecionada.nota;
          }

          return "";
        });
      });

      const digitacaoTexto = combinacao
        .map((item, index) => {
          if (!item) return "X";

          if (item.traste === 0) return "0";

          return ergonomia.digitacao[index]?.[item.traste] || "?";
        })
        .join(" - ");

      // ====================================
      // RESULTADO
      // ====================================

      const resultado = {
        chave,

        trastes,

        notas: combinacao.map((item) => (item ? item.nota : null)),

        intervalosNotas,

        cordas: cordasDiagrama,

        digitacao: ergonomia.digitacao,

        digitacaoTexto,

        inversao,

        quantidadeFundamentais,

        quantidadeTercas,

        quantidadeQuintas,

        quintaOmitida: avaliacao.quintaOmitida,

        cordasSoltas: quantidadeSoltas,

        cordasAbafadas: quantidadeAbafadas,

        dedos: ergonomia.totalDedos,

        abertura: ergonomia.abertura,

        pestanas: ergonomia.pestanas,

        executavel,

        recomendavel,

        dificuldade,

        pontuacao,

        pontuacaoErgonomica,

        pontuacaoDiversidade: 0,

        menorTraste: ergonomia.menorTraste,

        maiorTraste: ergonomia.maiorTraste,
      };

      resultadosUnicos.set(chave, resultado);

      return;
    }

    // ====================================
    // PODA
    // ====================================

    for (const intervalo of caracteristicos) {
      const nota = modulo12(raiz + intervalo);

      if (notasPresentes.has(nota)) {
        continue;
      }

      let possivel = false;

      for (let i = indice; i < quantidadeCordas; i++) {
        if (cordas[i].some((opcao) => opcao && opcao.indiceNota === nota)) {
          possivel = true;
          break;
        }
      }

      if (!possivel) return;
    }

    // ====================================
    // PRÓXIMA CORDA
    // ====================================

    for (const opcao of cordas[indice]) {
      combinacao.push(opcao);

      if (opcao) {
        notasPresentes.add(opcao.indiceNota);
      }

      buscar(indice + 1);

      combinacao.pop();

      // Atualiza as notas presentes.
      notasPresentes.clear();

      combinacao.forEach((item) => {
        if (item) {
          notasPresentes.add(item.indiceNota);
        }
      });
    }
  }

  buscar(0);

  // ========================================
  // ORDENAÇÃO POR QUALIDADE
  // ========================================

  const resultados = [...resultadosUnicos.values()];

  resultados.sort((a, b) => {
    const pontuacaoA = a.pontuacao + a.pontuacaoErgonomica;

    const pontuacaoB = b.pontuacao + b.pontuacaoErgonomica;

    return (
      pontuacaoA - pontuacaoB ||
      a.menorTraste - b.menorTraste ||
      a.maiorTraste - b.maiorTraste
    );
  });

  // ========================================
  // SELEÇÃO FINAL
  // ========================================

  // Não existe divisão por região.
  // Não existe limite de posições por casa.
  // Não descartamos desenhos por serem parecidos.
  //
  // Apenas mantemos os melhores resultados
  // conforme a pontuação calculada.

  return resultados.slice(0, MAX_RESULTADOS);
}
