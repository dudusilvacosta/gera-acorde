// Análise heurística de digitação. Não substitui a avaliação física do músico.
export function analisarErgonomia(trastes) {
  const casas = trastes.map((traste, corda) => ({ traste, corda }))
    .filter(({ traste }) => Number.isInteger(traste) && traste > 0);
  const digitacaoVazia = trastes.map(() => []);
  if (!casas.length) return {
    totalDedos: 0, abertura: 0, menorTraste: 0, maiorTraste: 0,
    pestanas: 0, executavel: true, dificuldade: "Fácil",
    pontuacaoErgonomica: 0, digitacao: digitacaoVazia,
    usaPestana: false, estrategia: "sem pestana"
  };

  const valores = casas.map(x => x.traste);
  const menorTraste = Math.min(...valores);
  const maiorTraste = Math.max(...valores);
  const abertura = maiorTraste - menorTraste;

  // Primeiro tenta uma digitação independente, sem pestana.
  const digitacaoSemPestana = trastes.map(() => []);
  casas.slice().sort((a, b) => a.traste - b.traste || a.corda - b.corda)
    .forEach((item, indice) => { digitacaoSemPestana[item.corda][item.traste] = indice + 1; });
  let melhor = {
    totalDedos: casas.length,
    pestanas: 0,
    digitacao: digitacaoSemPestana
  };

  // Pestanas candidatas: dois ou mais trastes iguais em cordas consecutivas.
  const candidatos = [];
  for (const casa of [...new Set(valores)]) {
    const indices = trastes.map((t, i) => t === casa ? i : -1).filter(i => i >= 0);
    let inicio = indices[0];
    let anterior = indices[0];
    for (let k = 1; k <= indices.length; k++) {
      const atual = indices[k];
      if (atual === anterior + 1) { anterior = atual; continue; }
      if (anterior - inicio + 1 >= 2) {
        candidatos.push({ casa, cobertas: Array.from({ length: anterior - inicio + 1 }, (_, n) => inicio + n) });
      }
      inicio = atual;
      anterior = atual;
    }
  }

  // Só recorre à pestana quando a alternativa sem pestana excede quatro dedos.
  if (melhor.totalDedos > 4) {
    let melhorCusto = Infinity;
    for (const candidato of candidatos) {
      const cobertas = new Set(candidato.cobertas);
      const totalDedos = casas.filter(x => !cobertas.has(x.corda)).length + 1;
      if (totalDedos > 4) continue;
      const custo = totalDedos * 10 + 24 + candidato.cobertas.length * 0.5;
      if (custo >= melhorCusto) continue;
      melhorCusto = custo;
      const digitacao = trastes.map(() => []);
      candidato.cobertas.forEach(i => { digitacao[i][candidato.casa] = 1; });
      let dedo = 2;
      casas.filter(x => !cobertas.has(x.corda))
        .sort((a, b) => a.traste - b.traste || a.corda - b.corda)
        .forEach(x => { digitacao[x.corda][x.traste] = dedo++; });
      melhor = { totalDedos, pestanas: 1, digitacao };
    }
  }

  const usaPestana = melhor.pestanas > 0;
  const pontuacaoErgonomica = melhor.totalDedos * 12 + abertura * 9 + melhor.pestanas * 28 + Math.max(0, menorTraste - 1) * 0.8;
  const executavel = melhor.totalDedos <= 4 && abertura <= 5;
  let dificuldade = "Avançada";
  if (executavel && abertura <= 2 && melhor.totalDedos <= 2 && !usaPestana) dificuldade = "Fácil";
  else if (executavel && abertura <= 4) dificuldade = "Intermediária";

  return {
    totalDedos: melhor.totalDedos, abertura, menorTraste, maiorTraste,
    pestanas: melhor.pestanas, executavel, dificuldade,
    pontuacaoErgonomica, digitacao: melhor.digitacao,
    usaPestana, estrategia: usaPestana ? "com pestana" : "sem pestana"
  };
}
