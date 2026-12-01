import { cn } from "cn"
import logoUrl from "@/assets/brand/permit-one-logo.png"
import symbolUrl from "@/assets/brand/permit-one-symbol.png"

/**
 * Logo do produto Permit One. É SEMPRE o arquivo oficial do manual da marca (pacote PermitOne, em
 * `src/assets/brand/`) — nunca uma recriação em SVG nem um redesenho. Para trocar a arte, troque o arquivo.
 * O menu usa o logo horizontal (símbolo + "PermitOne") quando expandido e só o símbolo quando recolhido.
 */

/** Só o símbolo oficial (decorativo). O chamador dá o tamanho (ex.: `size-8`). */
export function PermitOneSymbol({ className }: { className?: string }) {
  return <img src={symbolUrl} alt="" aria-hidden className={cn("shrink-0 object-contain", className)} />
}

/** Logo horizontal oficial (símbolo + "PermitOne"); o texto da imagem dá o nome acessível. */
export function PermitOneLogo({ className }: { className?: string }) {
  return <img src={logoUrl} alt="Permit One" className={cn("h-[25px] w-auto shrink-0 object-contain", className)} />
}
