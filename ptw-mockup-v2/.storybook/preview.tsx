import type { Preview } from "@storybook/react-vite"
import "../src/index.css"

/**
 * Carrega o DS do app (`src/index.css`: tokens, type-*, elevação, movimento) e deixa alternar
 * claro/escuro pela barra de ferramentas — o mesmo mecanismo do app: a classe `.light` / `.dark`
 * no `<html>` (ver `components/theme-provider.tsx`; Tailwind v4 `@custom-variant dark`).
 */
const preview: Preview = {
  parameters: {
    layout: "centered",
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    docs: { toc: true },
    options: {
      storySort: {
        order: [
          "Introduction",
          "Foundations",
          ["Typography", "Colors", "Elevation & motion"],
          "Components",
          ["Button", "Badge", "Status", "Alert", "Empty", "Field", "Selection", "Segmented", "Combobox", "Chip", "Content", "Table", "Dialog", "Drawer", "Menu", "Navigation", "Tabs", "Tooltip", "Scroll area", "Overlays"],
          "Layout",
        ],
      },
    },
  },
  initialGlobals: { theme: "light" },
  globalTypes: {
    theme: {
      description: "Tema do DS",
      toolbar: {
        title: "Tema",
        icon: "mirror",
        items: [
          { value: "light", title: "Claro" },
          { value: "dark", title: "Escuro" },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme === "dark" ? "dark" : "light"
      const root = document.documentElement
      root.classList.remove("light", "dark")
      root.classList.add(theme)
      root.style.colorScheme = theme
      document.body.style.background = "var(--background)"
      document.body.style.color = "var(--foreground)"
      return <Story />
    },
  ],
}

export default preview
