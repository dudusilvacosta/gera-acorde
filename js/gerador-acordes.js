import {
  notas,
  intervalosAcordes,
  acordesComQuintaOpcional,
} from "./dados-musicais.js";

import { analisarErgonomia } from "./analisador-ergonomico.js";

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

// Classificação de inversões
function identificarInversao(tipo, intervaloBaixo) {
  const triades = ["maj", "m", "dim", "aug"];

  const tetrades = ["7", "maj7", "m7", "m(maj7)", "m7b5", "dim7", "7b5", "7#5"];

  if (triades.includes(tipo)) {
    if (intervaloBaixo === 0) {
      return "Posição fundamental";
    }

    if (intervaloBaixo === 3 || intervaloBaixo === 4) {
      return "Primeira inversão";
    }

    if (intervaloBaixo === 6 || intervaloBaixo === 7 || intervaloBaixo === 8) {
      return "Segunda inversão";
    }
  }

  if (tetrades.includes(tipo)) {
    if (intervaloBaixo === 0) {
      return "Posição fundamental";
    }

    if (intervaloBaixo === 3 || intervaloBaixo === 4) {
      return "Primeira inversão";
    }

    if (intervaloBaixo === 6 || intervaloBaixo === 7 || intervaloBaixo === 8) {
      return "Segunda inversão";
    }

    if (
      intervaloBaixo === 9 ||
      intervaloBaixo === 10 ||
      intervaloBaixo === 11
    ) {
      return "Terceira inversão";
    }
  }

  return "Outra disposição";
}

export function gerarAcordes({
  fundamental,
  tipo,
  afinacao,
  maxFret = 17,
  maxSpan = 4,
}) {
  const raiz = obterIndiceNota(fundamental);
  const intervalos = intervalosAcordes[tipo];

  if (raiz < 0 || !intervalos || !afinacao || !Array.isArray(afinacao.cordas)) {
    return [];
  }

  const notasPermitidas = [
    ...new Set(intervalos.map((intervalo) => (raiz + intervalo) % 12)),
  ];

  const quinta = (raiz + 7) % 12;

  const quintaOpcional = acordesComQuintaOpcional.includes(tipo);

  const notasObrigatorias = notasPermitidas.filter(
    (nota) => !(quintaOpcional && nota === quinta),
  );

  // Cordas da mais aguda para a mais grave.
  // A ordem física é preservada; o MIDI será usado
  // somente para identificar a nota mais grave.

  const cordas = [...afinacao.cordas].reverse().map((corda) => {
    const indiceNotaBase = obterIndiceNota(corda.nota);

    const opcoes = [null];

    for (let traste = 0; traste <= maxFret; traste++) {
      const indiceNota = (indiceNotaBase + traste) % 12;

      if (notasPermitidas.includes(indiceNota)) {
        opcoes.push({
          traste,
          nota: notas[indiceNota],
          indiceNota,
          midi: corda.midi + traste,
        });
      }
    }

    return opcoes;
  });

  const resultados = [];
  const resultadosUnicos = new Map();

  const combinacao = [];
  const quantidadeCordas = cordas.length;

  // Notas possíveis nas cordas restantes
  const notasPossiveisRestantes = Array.from(
    { length: quantidadeCordas + 1 },
    () => new Set(),
  );

  for (let i = quantidadeCordas - 1; i >= 0; i--) {
    notasPossiveisRestantes[i] = new Set(notasPossiveisRestantes[i + 1]);

    cordas[i].forEach((opcao) => {
      if (opcao) {
        notasPossiveisRestantes[i].add(opcao.indiceNota);
      }
    });
  }

  const notasPresentes = new Set();

  function buscar(indice, menor, maior) {
    // Todas as cordas foram analisadas
    if (indice === quantidadeCordas) {
      const tocadas = combinacao.filter(Boolean);

      if (!tocadas.length) {
        return;
      }

      // Fundamental obrigatória
      if (!notasPresentes.has(raiz)) {
        return;
      }

      // Verifica notas obrigatórias
      for (const nota of notasObrigatorias) {
        if (!notasPresentes.has(nota)) {
          return;
        }
      }

      const chave = combinacao
        .map((item) => (item ? item.traste : "x"))
        .join("-");

      // Evita combinações exatamente repetidas
      if (resultadosUnicos.has(chave)) {
        return;
      }

      const quantidadeFundamentais = tocadas.filter(
        (item) => item.indiceNota === raiz,
      ).length;

      const quantidadeTercas = tocadas.filter((item) => {
        const intervalo = (item.indiceNota - raiz + 12) % 12;

        return intervalo === 3 || intervalo === 4;
      }).length;

      const quantidadeQuintas = tocadas.filter(
        (item) => item.indiceNota === quinta,
      ).length;

      const quintaOmitida = quintaOpcional && quantidadeQuintas === 0;

      const quantidadeSoltas = combinacao.filter(
        (item) => item && item.traste === 0,
      ).length;

      const quantidadeAbafadas = combinacao.filter(
        (item) => item === null,
      ).length;

      // Identifica a nota mais grave pela altura MIDI
      const notaBaixo = tocadas.reduce((menor, atual) => {
        return atual.midi < menor.midi ? atual : menor;
      });

      const intervaloBaixo = (notaBaixo.indiceNota - raiz + 12) % 12;

      const inversao = identificarInversao(tipo, intervaloBaixo);

      // Análise ergonômica
      const ergonomia = analisarErgonomia(
        combinacao.map((item) => (item ? item.traste : null)),
      );

      // Pontuação musical e ergonômica
      let pontuacao = 0;

      if (quintaOmitida) {
        pontuacao += 12;
      }

      // Evita excesso de terças duplicadas
      if (quantidadeTercas > 1) {
        pontuacao += (quantidadeTercas - 1) * 12;
      }

      // Duplicação da fundamental pode ser útil
      if (quantidadeFundamentais > 1) {
        pontuacao -= (quantidadeFundamentais - 1) * 3;
      }

      // Duplicação de quinta não é tão penalizada
      if (quantidadeQuintas > 1) {
        pontuacao += (quantidadeQuintas - 1) * 1;
      }

      // Penaliza cordas abafadas
      pontuacao += quantidadeAbafadas * 15;

      // Pequena preferência por cordas soltas
      pontuacao -= quantidadeSoltas * 2;

      // Valor ergonômico já considera a região do braço
      pontuacao += ergonomia.pontuacaoErgonomica;

      // Preferência por baixo na fundamental
      if (intervaloBaixo === 0) {
        pontuacao -= 4;
      } else {
        pontuacao += 3;
      }

      // Montagem dos diagramas
      const cordasDiagrama = cordas.map((opcoes, cordaIndex) => {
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
          if (!item) {
            return "X";
          }

          if (item.traste === 0) {
            return "0";
          }

          const dedo = ergonomia.digitacao[index]?.[item.traste];

          return dedo || "?";
        })
        .join(" - ");

      // Critério de recomendação
      const recomendavel =
        ergonomia.executavel &&
        quantidadeAbafadas === 0 &&
        ergonomia.totalDedos <= 3 &&
        (ergonomia.dificuldade === "Fácil" ||
          ergonomia.dificuldade === "Intermediária");

      const resultado = {
        chave,

        trastes: combinacao.map((item) => (item ? item.traste : null)),

        notas: combinacao.map((item) => (item ? item.nota : null)),

        cordas: cordasDiagrama,

        digitacao: ergonomia.digitacao,

        digitacaoTexto,

        notaBaixo: `${notaBaixo.nota} (MIDI ${notaBaixo.midi})`,

        inversao,

        quantidadeFundamentais,

        quantidadeTercas,

        quantidadeQuintas,

        quintaOmitida,

        cordasSoltas: quantidadeSoltas,

        cordasAbafadas: quantidadeAbafadas,

        dedos: ergonomia.totalDedos,

        abertura: ergonomia.abertura,

        pestanas: ergonomia.pestanas,

        executavel: ergonomia.executavel,

        recomendavel,

        dificuldade: ergonomia.dificuldade,

        pontuacao,

        pontuacaoErgonomica: ergonomia.pontuacaoErgonomica,

        menorTraste: ergonomia.menorTraste,

        maiorTraste: ergonomia.maiorTraste,
      };

      resultadosUnicos.set(chave, resultado);

      return;
    }

    // Poda da busca
    for (const nota of notasObrigatorias) {
      if (
        !notasPresentes.has(nota) &&
        !notasPossiveisRestantes[indice].has(nota)
      ) {
        return;
      }
    }

    // Percorre as possibilidades da corda
    for (const opcao of cordas[indice]) {
      let novoMenor = menor;
      let novoMaior = maior;

      if (opcao && opcao.traste > 0) {
        novoMenor = Math.min(menor, opcao.traste);

        novoMaior = Math.max(maior, opcao.traste);

        if (novoMaior - novoMenor > maxSpan) {
          continue;
        }
      }

      combinacao.push(opcao);

      if (opcao) {
        notasPresentes.add(opcao.indiceNota);
      }

      buscar(indice + 1, novoMenor, novoMaior);

      combinacao.pop();

      // Recalcula as notas presentes
      notasPresentes.clear();

      combinacao.forEach((item) => {
        if (item) {
          notasPresentes.add(item.indiceNota);
        }
      });
    }
  }

  buscar(0, Infinity, 0);

  // Ordenação final
  resultados.push(...resultadosUnicos.values());

  resultados.sort((a, b) => {
    return (
      a.pontuacao - b.pontuacao ||
      a.pontuacaoErgonomica - b.pontuacaoErgonomica ||
      a.menorTraste - b.menorTraste
    );
  });

  return resultados;
}
