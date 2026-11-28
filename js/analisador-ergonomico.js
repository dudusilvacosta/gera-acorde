export function analisarErgonomia(trastes) {
  const digitacao = trastes.map(() => []);

  const posicoes = trastes
    .map((traste, corda) => ({ corda, traste }))
    .filter(({ traste }) => traste !== null && traste > 0);

  if (posicoes.length === 0) {
    return {
      totalDedos: 0,
      abertura: 0,
      menorTraste: 0,
      maiorTraste: 0,
      pestanas: 0,
      executavel: true,
      dificuldade: "Fácil",
      pontuacaoErgonomica: 0,
      digitacao
    };
  }

  const casas = posicoes.map(p => p.traste);

  const menorTraste = Math.min(...casas);
  const maiorTraste = Math.max(...casas);
  const abertura = maiorTraste - menorTraste;

  const grupos = [];

  /*
   * PRIMEIRA ETAPA:
   * Identifica a possibilidade de pestana.
   *
   * A pestana é priorizada na menor casa.
   * Ela pode atravessar cordas pressionadas
   * em casas posteriores.
   */
  const cordasMenorCasa = posicoes
    .filter(p => p.traste === menorTraste)
    .map(p => p.corda)
    .sort((a, b) => a - b);

  let pestanaFormada = false;

  if (cordasMenorCasa.length >= 2) {
    const primeira = cordasMenorCasa[0];
    const ultima = cordasMenorCasa[cordasMenorCasa.length - 1];

    let podeFazerPestana = true;

    for (let corda = primeira; corda <= ultima; corda++) {
      const traste = trastes[corda];

      if (
        traste === null ||
        traste === 0 ||
        traste < menorTraste
      ) {
        podeFazerPestana = false;
        break;
      }
    }

    if (podeFazerPestana) {
      grupos.push({
        traste: menorTraste,
        cordas: cordasMenorCasa,
        pestana: true
      });

      pestanaFormada = true;
    }
  }

  /*
   * SEGUNDA ETAPA:
   * Distribui as demais notas individualmente.
   *
   * A ordem é:
   * - Casas menores primeiro.
   * - Na mesma casa, corda mais grave primeiro.
   *
   * Isso garante que, no exemplo:
   *
   * Corda 1: casa 3
   * Corda 2: casa 5
   * Corda 3: casa 5
   * Corda 4: casa 5
   *
   * A distribuição seja:
   *
   * Corda 1: dedo 1
   * Corda 4: dedo 2
   * Corda 3: dedo 3
   * Corda 2: dedo 4
   */
  const restantes = posicoes
    .filter(p => {
      if (!pestanaFormada) return true;

      return p.traste !== menorTraste;
    })
    .sort((a, b) => {
      return (
        a.traste - b.traste ||
        b.corda - a.corda
      );
    });

  for (const posicao of restantes) {
    grupos.push({
      traste: posicao.traste,
      cordas: [posicao.corda],
      pestana: false
    });
  }

  /*
   * TERCEIRA ETAPA:
   * Numera os dedos.
   */
  grupos.forEach((grupo, index) => {
    const dedo = index + 1;

    for (const corda of grupo.cordas) {
      digitacao[corda][grupo.traste] = dedo;
    }
  });

  const totalDedos = grupos.length;

  const pestanas = grupos.filter(
    grupo => grupo.pestana
  ).length;

  const executavel =
    totalDedos <= 4 &&
    abertura <= 4;

  let dificuldade = "Avançada";

  if (
    totalDedos <= 2 &&
    abertura <= 1 &&
    pestanas === 0
  ) {
    dificuldade = "Fácil";
  } else if (
    totalDedos <= 3 &&
    abertura <= 3 &&
    pestanas <= 1
  ) {
    dificuldade = "Intermediária";
  }

  const pontuacaoErgonomica =
    totalDedos * 15 +
    abertura * 10 +
    pestanas * 32 +
    maiorTraste * 1.5;

  return {
    totalDedos,
    abertura,
    menorTraste,
    maiorTraste,
    pestanas,
    executavel,
    dificuldade,
    pontuacaoErgonomica,
    digitacao
  };
}