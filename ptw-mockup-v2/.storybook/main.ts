import type { StorybookConfig } from "@storybook/react-vite"

/**
 * Storybook do DS (SGI Forces · PTW). As stories ficam em `stories/`, fora de `src/`, para não entrar
 * no bundle do app nem no `eslint src`/`tsc -b` do produto. O builder Vite do Storybook reaproveita
 * o `vite.config.ts` do projeto (plugin do Tailwind v4 e alias `@`), então as stories renderizam com
 * exatamente os mesmos tokens e componentes reais, o DS, não uma cópia.
 */
const config: StorybookConfig = {
  stories: ["../stories/**/*.mdx", "../stories/**/*.stories.@(ts|tsx)"],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  framework: { name: "@storybook/react-vite", options: {} },
}

export default config
