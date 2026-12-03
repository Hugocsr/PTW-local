import { createCn } from "cn/config"

/**
 * `cn` do DS, com os tokens tipográficos registrados. O engine base (pacote `cn`) não conhece os
 * utilitários `type-*` (@utility em `index.css`), então não removia o `text-sm`/`font-medium`/
 * `leading-none` que componentes como o `Label` injetam: o token ficava, mas a classe base vencia na
 * cascata e o texto saía no tamanho/peso errado. Aqui os `type-*` viram um grupo próprio que **remove
 * as classes tipográficas base anteriores** — e só as anteriores (direcional): um override explícito
 * do autor depois do token (ex.: `type-meta text-foreground`, `type-meta leading-tight`) continua
 * valendo, como antes. Assim o DS alimenta o texto de verdade, sem workaround por componente.
 */
const TYPE_TOKENS = [
  "type-page", "type-title", "type-heading", "type-subtitle", "type-section",
  "type-body", "type-field", "type-label", "type-meta", "type-th", "type-timer",
  "type-data", "type-data-title",
]

export const cn = createCn<"typography">({
  extend: {
    classGroups: { typography: TYPE_TOKENS },
    // Um type-* apaga as classes tipográficas base que vieram antes (tamanho, peso, entrelinha,
    // espaçamento, itálico). O inverso não é declarado de propósito: o override do autor vem depois.
    conflictingClassGroups: { typography: ["font-size", "font-weight", "leading", "tracking", "font-style"] },
  },
})
