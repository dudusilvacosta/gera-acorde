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
    if (intervaloBaixo === 0) return "Posição fundamental";

    if (intervaloBaixo === 3 || intervaloBaixo === 4) {
      return "Primeira inversão";
    }

    if ([6, 7, 8].includes(intervaloBaixo)) {
      return "Segunda inversão";
    }
  }

  if (tetrades.includes(tipo)) {
    if (intervaloBaixo === 0) return "Posição fundamental";

    if (intervaloBaixo === 3 || intervaloBaixo === 4) {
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

  // Notas possíveis nas cordas restantes.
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
    if (indice === quantidadeCordas) {
      const tocadas = combinacao.filter(Boolean);

      if (!tocadas.length) return;

      // ====================================
      // VALIDAÇÃO DAS CORDAS TOCADAS
      // ====================================

      const primeiraTocada = combinacao.findIndex((item) => item !== null);

      let ultimaTocada = -1;

      for (let i = combinacao.length - 1; i >= 0; i--) {
        if (combinacao[i] !== null) {
          ultimaTocada = i;
          break;
        }
      }

      // Não permite cordas abafadas entre notas tocadas.
      for (let i = primeiraTocada; i <= ultimaTocada; i++) {
        if (combinacao[i] === null) {
          return;
        }
      }

      // Fundamental obrigatória.
      if (!notasPresentes.has(raiz)) return;

      // ... CONTINUA TODO O RESTANTE DO SEU CÓDIGO ORIGINAL

      // Fundamental obrigatória.
      if (!notasPresentes.has(raiz)) return;

      // Notas obrigatórias.
      for (const nota of notasObrigatorias) {
        if (!notasPresentes.has(nota)) return;
      }

      // Identificação única da posição.
      const chave = combinacao
        .map((item) => (item ? item.traste : "x"))
        .join("-");

      if (resultadosUnicos.has(chave)) return;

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

      // Identifica a nota mais grave pelo MIDI.
      const notaBaixo = tocadas.reduce((menor, atual) => {
        return atual.midi < menor.midi ? atual : menor;
      });

      const intervaloBaixo = (notaBaixo.indiceNota - raiz + 12) % 12;

      const inversao = identificarInversao(tipo, intervaloBaixo);

      // Análise ergonômica.
      const ergonomia = analisarErgonomia(
        combinacao.map((item) => (item ? item.traste : null)),
      );

      // ====================================
      // PONTUAÇÃO MUSICAL
      // ====================================

      let pontuacao = 0;

      // Omissão da quinta.
      if (quintaOmitida) {
        pontuacao += 8;
      }

      // Excesso de terças.
      if (quantidadeTercas > 1) {
        pontuacao += (quantidadeTercas - 1) * 10;
      }

      // Duplicação da fundamental.
      if (quantidadeFundamentais > 1) {
        pontuacao -= (quantidadeFundamentais - 1) * 4;
      }

      // Duplicação da quinta.
      if (quantidadeQuintas > 1) {
        pontuacao += (quantidadeQuintas - 1) * 2;
      }

      // Cordas abafadas.
      pontuacao += quantidadeAbafadas * 10;

      // Cordas soltas.
      pontuacao -= quantidadeSoltas * 3;

      // Preferência por fundamental no baixo.
      if (intervaloBaixo === 0) {
        pontuacao -= 5;
      } else {
        pontuacao += 2;
      }

      // ====================================
      // PONTUAÇÃO ERGONÔMICA
      // ====================================

      const abertura = ergonomia.abertura;

      // A abertura é uma preferência, não uma
      // condição para descartar a combinação.
      const penalidadeAbertura = Math.max(0, abertura - maxSpan) * 8;

      const pontuacaoErgonomica =
        ergonomia.pontuacaoErgonomica + penalidadeAbertura;

      // ====================================
      // DIAGRAMA
      // ====================================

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
          if (!item) return "X";

          if (item.traste === 0) return "0";

          const dedo = ergonomia.digitacao[index]?.[item.traste];

          return dedo || "?";
        })
        .join(" - ");

      // ====================================
      // CLASSIFICAÇÃO
      // ====================================

      const recomendavel =
        ergonomia.executavel &&
        ergonomia.totalDedos <= 4 &&
        abertura <= 7 &&
        ergonomia.pestanas <= 2 &&
        quantidadeAbafadas <= 1;

      // ====================================
      // RESULTADO
      // ====================================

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

        pontuacaoErgonomica,

        pontuacaoDiversidade: 0,

        menorTraste: ergonomia.menorTraste,

        maiorTraste: ergonomia.maiorTraste,
      };

      resultadosUnicos.set(chave, resultado);

      return;
    }

    // ====================================
    // PODA MUSICAL
    // ====================================

    for (const nota of notasObrigatorias) {
      if (
        !notasPresentes.has(nota) &&
        !notasPossiveisRestantes[indice].has(nota)
      ) {
        return;
      }
    }

    // ====================================
    // BUSCA DAS COMBINAÇÕES
    // ====================================

    for (const opcao of cordas[indice]) {
      let novoMenor = menor;
      let novoMaior = maior;

      if (opcao && opcao.traste > 0) {
        novoMenor = Math.min(menor, opcao.traste);
        novoMaior = Math.max(maior, opcao.traste);
      }

      // IMPORTANTE:
      // Não descartamos mais posições pela abertura.
      // Ela será avaliada na pontuação ergonômica.

      combinacao.push(opcao);

      if (opcao) {
        notasPresentes.add(opcao.indiceNota);
      }

      buscar(indice + 1, novoMenor, novoMaior);

      combinacao.pop();

      // Recalcula as notas presentes.
      notasPresentes.clear();

      combinacao.forEach((item) => {
        if (item) {
          notasPresentes.add(item.indiceNota);
        }
      });
    }
  }

  buscar(0, Infinity, 0);

  resultados.push(...resultadosUnicos.values());

  // ====================================
  // ORDENAÇÃO MUSICAL E ERGONÔMICA
  // ====================================

  resultados.sort((a, b) => {
    return (
      a.pontuacao +
      a.pontuacaoErgonomica -
      (b.pontuacao + b.pontuacaoErgonomica)
    );
  });

  // ====================================
  // DIVERSIDADE DOS RESULTADOS
  // ====================================

  const anteriores = [];

  for (const resultado of resultados) {
    let penalidade = 0;

    for (const anterior of anteriores) {
      let iguais = 0;
      let comparaveis = 0;

      for (let i = 0; i < resultado.trastes.length; i++) {
        const trasteAtual = resultado.trastes[i];
        const trasteAnterior = anterior.trastes[i];

        if (trasteAtual !== null && trasteAnterior !== null) {
          comparaveis++;

          if (trasteAtual === trasteAnterior) {
            iguais++;
          }
        }
      }

      if (comparaveis === 0) continue;

      const similaridade = iguais / comparaveis;

      if (similaridade >= 0.85) {
        penalidade += 25;
      } else if (similaridade >= 0.7) {
        penalidade += 12;
      }
    }

    resultado.pontuacaoDiversidade = Math.min(penalidade, 50);

    anteriores.push(resultado);
  }

  // ====================================
  // ORDENAÇÃO FINAL
  // ====================================
  resultados.sort((a, b) => {
    const pontuacaoA =
      a.pontuacao + a.pontuacaoErgonomica + a.pontuacaoDiversidade;

    const pontuacaoB =
      b.pontuacao + b.pontuacaoErgonomica + b.pontuacaoDiversidade;

    return (
      pontuacaoA - pontuacaoB ||
      a.menorTraste - b.menorTraste ||
      a.maiorTraste - b.maiorTraste
    );
  });
  return resultados;
}
