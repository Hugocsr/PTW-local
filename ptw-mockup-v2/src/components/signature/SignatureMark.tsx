import { useState } from "react"
import { useData } from "@/data/hooks"
import type { SignatureRec } from "@/permit/types"
import { cn } from "@/lib/utils"

/** SPEC 038: a rubrica gravada com a assinatura (sempre sobre fundo branco); nada quando não há. */
export function SignatureMark({ sig, personName, className }: { sig: SignatureRec; personName: string; className?: string }) {
  const { permits } = useData()
  const [broken, setBroken] = useState(false)
  const url = permits.markUrl(sig)
  if (!url || broken) return null
  const how = sig.mark?.kind === "nome" ? "nome escrito" : "rubrica"
  return <img src={url} alt={`${how} de ${personName}`} loading="lazy" onError={() => setBroken(true)}
    className={cn("h-8 w-auto max-w-40 rounded-sm bg-white object-contain px-1", className)} />
}
