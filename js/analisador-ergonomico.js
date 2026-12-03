// Análise heurística de digitação.
// Considera dedos individuais e pestanas possíveis em cordas consecutivas.
// A análise não substitui a validação prática por um músico.

function listarPestanas(trastes) {
  const candidatos = [];
  const casas = [...new Set(trastes.filter(t => Number.isInteger(t) && t > 0))];

  for (const casa of casas) {
    let inicio = -1;
    for (let i = 0; i <= trastes.length; i++) {
      const pertence = i < trastes.length && trastes[i] === casa;
      if (pertence && inicio < 0) inicio = i;
      if (!pertence && inicio >= 0) {
        const fim = i - 1;
        if (fim - inicio + 1 >= 2) {
          candidatos.push({
            casa,
            cordas: Array.from({ length: fim - inicio + 1 }, (_, n) => inicio + n)
          });
        }
        inicio = -1;
      }
    }
  }
  return candidatos;
}

function avaliarPlano(trastes, pestanasSelecionadas) {
  const cobertas = new Set();
  for (const p of pestanasSelecionadas) {
    for (const corda of p.cordas) {
      if (cobertas.has(corda)) return null;
      cobertas.add(corda);
    }
  }

  const notasIndividuais = [];
  trastes.forEach((traste, corda) => {
    if (Number.isInteger(traste) && traste > 0 && !cobertas.has(corda)) {
      notasIndividuais.push({ corda, traste });
    }
  });

  const totalDedos = pestanasSelecionadas.length + notasIndividuais.length;
  const digitacao = trastes.map(() => []);

  // Cada pestana recebe um dedo. Os dedos restantes seguem da casa mais baixa
  // para a mais alta, mantendo uma atribuição reproduzível.
  let dedo = 1;
  const pestanasOrdenadas = [...pestanasSelecionadas]
    .sort((a, b) => a.casa - b.casa || a.cordas[0] - b.cordas[0]);

  for (const p of pestanasOrdenadas) {
    for (const corda of p.cordas) digitacao[corda][p.casa] = dedo;
    dedo++;
  }

  notasIndividuais
    .sort((a, b) => a.traste - b.traste || a.corda - b.corda)
    .forEach(item => {
      digitacao[item.corda][item.traste] = dedo++;
    });

  return { totalDedos, digitacao, pestanas: pestanasSelecionadas.length };
}

export function analisarErgonomia(trastes, { maxSpan = 6 } = {}) {
  const casas = trastes
    .map((traste, corda) => ({ traste, corda }))
    .filter(x => Number.isInteger(x.traste) && x.traste > 0);

  const digitacaoVazia = trastes.map(() => []);
  if (!casas.length) {
    return {
      totalDedos: 0, abertura: 0, menorTraste: 0, maiorTraste: 0,
      pestanas: 0, executavel: true, recomendavel: true,
      excepcional: false, dificuldade: "Fácil", pontuacaoErgonomica: 0,
      digitacao: digitacaoVazia, usaPestana: false, estrategia: "sem pestana"
    };
  }

  const valores = casas.map(x => x.traste);
  const menorTraste = Math.min(...valores);
  const maiorTraste = Math.max(...valores);
  const abertura = maiorTraste - menorTraste;

  // Primeiro avalia sem pestana.
  let melhor = avaliarPlano(trastes, []);
  let melhorCusto = melhor.totalDedos * 100;

  // Depois avalia todas as pestanas contíguas possíveis, inclusive quando
  // elas podem tornar a execução mais natural mesmo sem serem obrigatórias.
  const candidatas = listarPestanas(trastes);

  function combinar(inicio, escolhidas, ocupadas) {
    const plano = avaliarPlano(trastes, escolhidas);
    if (plano && escolhidas.length) {
      // Pestana tem custo moderado: só é preferida quando reduz dedos
      // ou quando oferece uma solução equivalente com boa distribuição.
      const custo = plano.totalDedos * 100 +
        plano.pestanas * 18 +
        escolhidas.reduce((s, p) => s + Math.max(0, p.cordas.length - 2) * 1.5, 0);
      if (plano.totalDedos <= 4 && custo < melhorCusto) {
        melhor = plano;
        melhorCusto = custo;
      }
    }

    for (let i = inicio; i < candidatas.length; i++) {
      const p = candidatas[i];
      if (p.cordas.some(c => ocupadas.has(c))) continue;
      const novas = new Set(ocupadas);
      p.cordas.forEach(c => novas.add(c));
      combinar(i + 1, [...escolhidas, p], novas);
    }
  }
  combinar(0, [], new Set());

  const limiteNormal = Math.min(menorTraste > 9 ? 5 : 4, maxSpan);
  const limiteExcepcional = menorTraste > 9 ? Math.min(6, maxSpan) : limiteNormal;
  const excepcional = abertura > limiteNormal && abertura <= limiteExcepcional;
  const aberturaAceitavel = abertura <= limiteExcepcional;
  const executavel = melhor.totalDedos <= 4 && aberturaAceitavel;

  const usaPestana = melhor.pestanas > 0;
  const pontuacaoErgonomica =
    melhor.totalDedos * 12 +
    abertura * 10 +
    melhor.pestanas * 16 +
    Math.max(0, menorTraste - 1) * 0.6 +
    (excepcional ? 30 : 0);

  let dificuldade = "Avançada";
  if (executavel && abertura <= 2 && melhor.totalDedos <= 2 && !usaPestana) {
    dificuldade = "Fácil";
  } else if (executavel && !excepcional && abertura <= limiteNormal) {
    dificuldade = "Intermediária";
  }

  return {
    totalDedos: melhor.totalDedos,
    abertura,
    menorTraste,
    maiorTraste,
    pestanas: melhor.pestanas,
    executavel,
    recomendavel: executavel && !excepcional,
    excepcional,
    dificuldade,
    pontuacaoErgonomica,
    digitacao: melhor.digitacao,
    usaPestana,
    estrategia: usaPestana ? "com pestana" : "sem pestana"
  };
}
