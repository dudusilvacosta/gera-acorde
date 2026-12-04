// Análise heurística da digitação no braço.
// A ordem de trastes recebida é a mesma do diagrama: corda aguda -> corda grave.
// Cada grupo de cordas pressionadas na mesma casa só compartilha um dedo
// quando forma um bloco contínuo (pestana ou meia-pestana).

function obterBlocosDaMesmaCasa(trastes) {
  const blocos = [];
  const casas = [...new Set(trastes.filter(t => Number.isInteger(t) && t > 0))]
    .sort((a, b) => a - b);

  for (const casa of casas) {
    let inicio = -1;

    for (let corda = 0; corda <= trastes.length; corda++) {
      const pertence = corda < trastes.length && trastes[corda] === casa;

      if (pertence && inicio === -1) inicio = corda;

      if (!pertence && inicio !== -1) {
        const cordas = Array.from(
          { length: corda - inicio },
          (_, indice) => inicio + indice
        );
        blocos.push({ casa, cordas });
        inicio = -1;
      }
    }
  }

  return blocos;
}

// Gera maneiras de dividir um bloco contínuo. Um segmento com uma corda
// usa um dedo individual; segmentos com duas ou mais cordas usam pestana.
function dividirBloco(bloco) {
  const resultados = [];

  function visitar(posicao, grupos) {
    if (posicao >= bloco.cordas.length) {
      resultados.push(grupos);
      return;
    }

    // Uma corda pressionada individualmente.
    visitar(posicao + 1, [
      ...grupos,
      {
        casa: bloco.casa,
        cordas: [bloco.cordas[posicao]],
        pestana: false
      }
    ]);

    // Pestanas parciais ou completas sobre cordas consecutivas.
    for (let fim = posicao + 2; fim <= bloco.cordas.length; fim++) {
      visitar(fim, [
        ...grupos,
        {
          casa: bloco.casa,
          cordas: bloco.cordas.slice(posicao, fim),
          pestana: true
        }
      ]);
    }
  }

  visitar(0, []);
  return resultados;
}

function calcularCruzamentos(grupos) {
  let cruzamentos = 0;

  for (let i = 0; i < grupos.length; i++) {
    for (let j = i + 1; j < grupos.length; j++) {
      const a = grupos[i];
      const b = grupos[j];
      if (a.casa === b.casa) continue;

      const menorCasa = a.casa < b.casa ? a : b;
      const maiorCasa = a.casa < b.casa ? b : a;
      const centroMenor = (menorCasa.cordas[0] + menorCasa.cordas.at(-1)) / 2;
      const centroMaior = (maiorCasa.cordas[0] + maiorCasa.cordas.at(-1)) / 2;

      // Quando o dedo da casa mais alta precisa ficar mais para o lado
      // agudo do que o dedo da casa mais baixa, há uma inversão de ordem.
      if (centroMenor > centroMaior) cruzamentos++;
    }
  }

  return cruzamentos;
}

function montarPlano(gruposOriginais, quantidadeCordas) {
  const grupos = [...gruposOriginais].sort((a, b) =>
    a.casa - b.casa || a.cordas[0] - b.cordas[0]
  );

  if (grupos.length > 4) return null;

  const digitacao = Array.from({ length: quantidadeCordas }, () => []);
  const gruposComDedos = grupos.map((grupo, indice) => ({
    ...grupo,
    dedo: indice + 1
  }));

  for (const grupo of gruposComDedos) {
    for (const corda of grupo.cordas) {
      // Proteção: um dedo não pode cobrir duas posições diferentes na mesma
      // corda, nem dois grupos podem reivindicar a mesma posição.
      if (digitacao[corda][grupo.casa]) return null;
      digitacao[corda][grupo.casa] = grupo.dedo;
    }
  }

  const pestanas = gruposComDedos.filter(g => g.pestana).length;
  const cruzamentos = calcularCruzamentos(gruposComDedos);
  const extensaoPestanas = gruposComDedos
    .filter(g => g.pestana)
    .reduce((soma, g) => soma + Math.max(0, g.cordas.length - 2), 0);

  // A pontuação prefere uma mão sem cruzamentos; depois considera o número
  // de dedos e o esforço adicional de pestanas longas.
  const custo =
    gruposComDedos.length * 100 +
    cruzamentos * 85 +
    pestanas * 10 +
    extensaoPestanas * 1.5;

  return {
    totalDedos: gruposComDedos.length,
    digitacao,
    pestanas,
    cruzamentos,
    custo,
    gruposDedos: gruposComDedos.map(g => ({
      dedo: g.dedo,
      casa: g.casa,
      cordas: [...g.cordas],
      tipo: g.pestana ? "pestana" : "individual"
    }))
  };
}

function encontrarMelhorPlano(trastes) {
  const blocos = obterBlocosDaMesmaCasa(trastes);
  if (!blocos.length) {
    return {
      totalDedos: 0,
      digitacao: trastes.map(() => []),
      pestanas: 0,
      cruzamentos: 0,
      custo: 0,
      gruposDedos: []
    };
  }

  const opcoesPorBloco = blocos.map(dividirBloco);
  let melhor = null;

  function combinar(indice, grupos) {
    if (grupos.length > 4) return;

    if (indice === opcoesPorBloco.length) {
      const plano = montarPlano(grupos, trastes.length);
      if (plano && (!melhor || plano.custo < melhor.custo)) melhor = plano;
      return;
    }

    for (const opcao of opcoesPorBloco[indice]) {
      combinar(indice + 1, [...grupos, ...opcao]);
    }
  }

  combinar(0, []);
  return melhor;
}

export function analisarErgonomia(trastes, { maxSpan = 6 } = {}) {
  const casasPressionadas = trastes
    .map((traste, corda) => ({ traste, corda }))
    .filter(item => Number.isInteger(item.traste) && item.traste > 0);

  const digitacaoVazia = trastes.map(() => []);

  if (!casasPressionadas.length) {
    return {
      totalDedos: 0,
      abertura: 0,
      menorTraste: 0,
      maiorTraste: 0,
      pestanas: 0,
      executavel: true,
      recomendavel: true,
      excepcional: false,
      dificuldade: "Fácil",
      pontuacaoErgonomica: 0,
      digitacao: digitacaoVazia,
      gruposDedos: [],
      cruzamentos: 0,
      distribuicaoValida: true,
      usaPestana: false,
      estrategia: "sem pestana"
    };
  }

  const valores = casasPressionadas.map(item => item.traste);
  const menorTraste = Math.min(...valores);
  const maiorTraste = Math.max(...valores);
  const abertura = maiorTraste - menorTraste;
  const plano = encontrarMelhorPlano(trastes);

  const limiteNormal = Math.min(menorTraste > 9 ? 5 : 4, maxSpan);
  const limiteExcepcional = menorTraste > 9
    ? Math.min(6, maxSpan)
    : limiteNormal;
  const excepcional = abertura > limiteNormal && abertura <= limiteExcepcional;
  const aberturaAceitavel = abertura <= limiteExcepcional;
  const executavel = Boolean(plano) && plano.totalDedos <= 4 && aberturaAceitavel;

  const totalDedos = plano?.totalDedos ?? 99;
  const pestanas = plano?.pestanas ?? 0;
  const cruzamentos = plano?.cruzamentos ?? 99;
  const distribuicaoValida = Boolean(plano) && cruzamentos === 0;
  const usaPestana = pestanas > 0;

  const pontuacaoErgonomica =
    totalDedos * 12 +
    abertura * 10 +
    pestanas * 16 +
    cruzamentos * 35 +
    Math.max(0, menorTraste - 1) * 0.6 +
    (excepcional ? 30 : 0);

  let dificuldade = "Avançada";
  if (
    executavel && distribuicaoValida && abertura <= 2 &&
    totalDedos <= 2 && !usaPestana
  ) {
    dificuldade = "Fácil";
  } else if (
    executavel && distribuicaoValida && !excepcional &&
    abertura <= limiteNormal
  ) {
    dificuldade = "Intermediária";
  }

  return {
    totalDedos,
    abertura,
    menorTraste,
    maiorTraste,
    pestanas,
    executavel,
    recomendavel: executavel && distribuicaoValida && !excepcional,
    excepcional,
    dificuldade,
    pontuacaoErgonomica,
    digitacao: plano?.digitacao ?? digitacaoVazia,
    gruposDedos: plano?.gruposDedos ?? [],
    cruzamentos,
    distribuicaoValida,
    usaPestana,
    estrategia: usaPestana ? "com pestana" : "sem pestana"
  };
}
