import {
  notas,
  acordes,
  tiposAcordes,
  afinacoes,
  intervalosAcordes
} from "./dados-musicais.js";

import { gerarAcordes } from "./gerador-acordes.js";

const { createApp, ref, computed, watch } = Vue;

createApp({
  setup() {
    const ano = new Date().getFullYear();

    const numeroDeCordas = [
      { id: 4, nome: "4 cordas" },
      { id: 6, nome: "6 cordas" }
    ];

    const numeroSelecionado = ref(4);
    const afinacaoSelecionada = ref("dgbe");

    const afinacoesDisponiveis = computed(() =>
      afinacoes.filter(a => a.cordas.length === numeroSelecionado.value)
    );

    watch(numeroSelecionado, () => {
      afinacaoSelecionada.value = afinacoesDisponiveis.value[0]?.id || "";
    });

    const afinacaoAtual = computed(() =>
      afinacoes.find(a => a.id === afinacaoSelecionada.value)
    );

    const acordeSelecionado = ref("C");
    const tipoSelecionado = ref("maj");

    const fundamental = computed(() =>
      acordeSelecionado.value.split("/")[0]
    );

    const nomeAcorde = computed(() =>
      fundamental.value +
      (tipoSelecionado.value === "maj" ? "" : tipoSelecionado.value)
    );

    const notasDoAcorde = computed(() => {
      const indiceRaiz = notas.indexOf(fundamental.value);
      const formula = intervalosAcordes[tipoSelecionado.value];

      if (indiceRaiz < 0 || !formula) return [];

      return [...new Set(formula)].map(i =>
        notas[(indiceRaiz + i) % 12]
      );
    });

    const maxFret = ref(16);
    const maxSpan = ref(6);

    const posicoesTrastes = [
      0.7, 6, 14.5, 21.9, 29.5, 36.8, 43.8, 50.8, 57.5,
      63.5, 70.5, 76.5, 81.7, 85.8, 90, 94.3, 98.3
    ];

    const categoria = ref("recomendadas");
    const ordenacao = ref("melhores");

    const resultados = computed(() => {
      if (!afinacaoAtual.value) return [];

      return gerarAcordes({
        fundamental: fundamental.value,
        tipo: tipoSelecionado.value,
        afinacao: afinacaoAtual.value,
        maxFret: maxFret.value,
        maxSpan: maxSpan.value
      });
    });

    const quantidadeExecutaveis = computed(() =>
      resultados.value.filter(p => p.executavel).length
    );

    const quantidadeRecomendadas = computed(() =>
      resultados.value.filter(p => p.recomendavel).length
    );

    const resultadosFiltrados = computed(() => {
      let lista = [...resultados.value];

      if (categoria.value === "executaveis") {
        lista = lista.filter(p => p.executavel);
      }

      if (categoria.value === "recomendadas" || categoria.value === "melhores") {
        lista = lista.filter(p => p.recomendavel);
      }

      if (ordenacao.value === "facilidade") {
        lista.sort((a, b) =>
          a.pontuacaoErgonomica - b.pontuacaoErgonomica
        );
      } else if (ordenacao.value === "regiao") {
        lista.sort((a, b) => a.menorTraste - b.menorTraste);
      } else if (ordenacao.value === "musical") {
        lista.sort((a, b) => a.pontuacao - b.pontuacao);
      } else {
        lista.sort((a, b) =>
          Number(b.todasCordasTocadas) - Number(a.todasCordasTocadas) ||
          a.cordasAbafadas - b.cordasAbafadas ||
          a.pontuacaoErgonomica - b.pontuacaoErgonomica
        );
      }

      if (categoria.value === "melhores") {
        lista = lista.slice(0, 10);
      }

      return lista;
    });

    const quantidadeVisivel = ref(60);

    const posicoesVisiveis = computed(() =>
      resultadosFiltrados.value.slice(0, quantidadeVisivel.value)
    );

    const carregarMais = () => {
      quantidadeVisivel.value += 60;
    };

    watch(
      [
        acordeSelecionado,
        tipoSelecionado,
        numeroSelecionado,
        afinacaoSelecionada,
        maxFret,
        maxSpan,
        categoria,
        ordenacao
      ],
      () => {
        quantidadeVisivel.value = 60;
      }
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
      carregarMais
    };
  }
}).mount("#app");
