console.log("APP.JS FOI CARREGADO!");

import {
  notas,
  acordes,
  tiposAcordes,
  afinacoes,
  intervalosAcordes,
} from "./dados-musicais.js";

import { gerarAcordes } from "./gerador-acordes.js";

const { createApp, ref, computed, watch } = Vue;

createApp({
  setup() {
    const ano = new Date().getFullYear();

    // Instrumentos
    const numeroDeCordas = [
      { id: 4, nome: "4 cordas" },
      { id: 6, nome: "6 cordas" },
    ];

    const numeroSelecionado = ref(4);

    // Afinação
    const afinacaoSelecionada = ref("dgbe");

    const afinacoesDisponiveis = computed(() => {
      return afinacoes.filter(
        (afinacao) => afinacao.cordas.length === numeroSelecionado.value,
      );
    });

    watch(numeroSelecionado, () => {
      afinacaoSelecionada.value = afinacoesDisponiveis.value[0]?.id || "";
    });

    const afinacaoAtual = computed(() => {
      return afinacoes.find(
        (afinacao) => afinacao.id === afinacaoSelecionada.value,
      );
    });

    // Seleção do acorde
    const acordeSelecionado = ref("C");
    const tipoSelecionado = ref("maj");

    const fundamental = computed(() => {
      return acordeSelecionado.value.split("/")[0];
    });

    const nomeAcorde = computed(() => {
      const tipo = tipoSelecionado.value === "maj" ? "" : tipoSelecionado.value;

      return fundamental.value + tipo;
    });

    const notasDoAcorde = computed(() => {
      const indiceRaiz = notas.indexOf(fundamental.value);
      const intervalos = intervalosAcordes[tipoSelecionado.value];

      if (indiceRaiz < 0 || !intervalos) {
        return [];
      }

      return intervalos.map(
        (intervalo) => notas[(indiceRaiz + intervalo) % 12],
      );
    });

    // Configurações
    const maxFret = ref(16);
    const maxSpan = ref(7);

    const posicoesTrastes = [
      0.7, // 0 ok
      6, // 1 ok
      14.5, // 2 ok
      21.9, // 3 ok
      29.5, // 4
      36.8, // 5 ok
      43.8, // 6
      50.8, // 7
      57.5, // 8 ok
      63.5, // 9 ok
      70.5, // 10 ok
      76.5, // 11
      81.7, // 12
      85.8, // 13
      90, // 14
      94.3, // 15
      98.3, // 16
    ];

    // A tela começa mostrando recomendações
    const categoria = ref("recomendadas");
    const ordenacao = ref("melhores");

    // Geração dos resultados
    const resultados = computed(() => {
      if (!afinacaoAtual.value) {
        return [];
      }

      return gerarAcordes({
        fundamental: fundamental.value,
        tipo: tipoSelecionado.value,
        afinacao: afinacaoAtual.value,
        maxFret: maxFret.value,
        maxSpan: maxSpan.value,
      });
    });

    // Quantidade executável
    const quantidadeExecutaveis = computed(() => {
      return resultados.value.filter((posicao) => posicao.executavel).length;
    });

    // Quantidade recomendada
    const quantidadeRecomendadas = computed(() => {
      return resultados.value.filter((posicao) => {
        return posicao.recomendavel;
      }).length;
    });

    // Filtros e ordenação
    const resultadosFiltrados = computed(() => {
      let lista = [...resultados.value];

      // ====================================
      // CATEGORIAS
      // ====================================

      if (categoria.value === "executaveis") {
        lista = lista.filter((posicao) => posicao.executavel);
      }

      if (categoria.value === "recomendadas") {
        lista = lista.filter((posicao) => posicao.recomendavel);
      }

      if (categoria.value === "melhores") {
        lista = lista.filter((posicao) => posicao.recomendavel);
      }

      // ====================================
      // ORDENAÇÃO
      // ====================================

      if (ordenacao.value === "facilidade") {
        lista.sort((a, b) => {
          return (
            a.pontuacaoErgonomica - b.pontuacaoErgonomica ||
            a.pontuacao - b.pontuacao ||
            a.pontuacaoDiversidade - b.pontuacaoDiversidade
          );
        });
      } else if (ordenacao.value === "regiao") {
        lista.sort((a, b) => {
          return (
            a.menorTraste - b.menorTraste ||
            a.pontuacao - b.pontuacao ||
            a.pontuacaoDiversidade - b.pontuacaoDiversidade
          );
        });
      } else if (ordenacao.value === "musical") {
        lista.sort((a, b) => {
          return (
            a.pontuacao - b.pontuacao ||
            a.pontuacaoDiversidade - b.pontuacaoDiversidade
          );
        });
      } else {
        lista.sort((a, b) => {
          const pontuacaoA =
            a.pontuacao + a.pontuacaoErgonomica + a.pontuacaoDiversidade;

          const pontuacaoB =
            b.pontuacao + b.pontuacaoErgonomica + b.pontuacaoDiversidade;

          return pontuacaoA - pontuacaoB;
        });
      }

      // ====================================
      // MELHORES RESULTADOS
      // ====================================

      if (categoria.value === "melhores") {
        lista = lista.slice(0, 10);
      }

      return lista;
    });

    // Paginação
    const quantidadeVisivel = ref(60);

    const posicoesVisiveis = computed(() => {
      return resultadosFiltrados.value.slice(0, quantidadeVisivel.value);
    });

    // Reinicia paginação ao alterar parâmetros
    watch(
      [
        acordeSelecionado,
        tipoSelecionado,
        numeroSelecionado,
        afinacaoSelecionada,
        maxFret,
        maxSpan,
        categoria,
        ordenacao,
      ],
      () => {
        quantidadeVisivel.value = 60;
      },
    );

    return {
      ano,
      notas,
      acordes,
      tiposAcordes,
      numeroDeCordas,
      numeroSelecionado,
      afinacoesDisponiveis,
      afinacaoSelecionada,
      acordeSelecionado,
      tipoSelecionado,
      nomeAcorde,
      notasDoAcorde,
      fundamental,
      maxFret,
      maxSpan,
      categoria,
      ordenacao,
      resultados,
      resultadosFiltrados,
      posicoesVisiveis,
      quantidadeExecutaveis,
      quantidadeRecomendadas,
      posicoesTrastes,
    };
  },
}).mount("#app");
