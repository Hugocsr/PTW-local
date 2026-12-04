import { useId } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { MARK_PROBLEM_TEXT, markProblem, type MarkKind, type MarkStroke } from "@/core/signatureMark"
import type { MySignature } from "@/data/port"
import { cn } from "@/lib/utils"
import { NAME_FONT, nameToPng, strokesToPng } from "./render"
import { SignaturePad } from "./SignaturePad"

/** As opções do passo "Sua assinatura" (SPEC 038). */
export type MarkOption = "usar" | "cadastrar" | "rabiscar" | "nome"
export interface MarkChoice { option: MarkOption; strokes: MarkStroke[]; keep: boolean }

/** A escolha inicial: a cadastrada, se houver; senão, cadastrar uma. */
export const initialChoice = (saved: MySignature | null): MarkChoice => ({ option: saved ? "usar" : "cadastrar", strokes: [], keep: true })

/** Por que ainda não dá para assinar com esta escolha (nulo = pronto). */
export function choiceProblem(c: MarkChoice, saved: MySignature | null, loading: boolean): string | null {
  if (c.option === "usar") return loading ? "Carregando sua rubrica…" : saved ? null : "Você ainda não tem rubrica cadastrada: desenhe uma."
  if (c.option === "nome") return null
  const p = markProblem(c.strokes)
  return p ? MARK_PROBLEM_TEXT[p] : null
}

/** O que vai para o ato: o tipo da rubrica, o PNG (desenho e nome) e se guarda como a cadastrada. */
export async function resolveChoice(c: MarkChoice, personName: string): Promise<{ kind: MarkKind; png?: Blob; keep: boolean }> {
  if (c.option === "usar") return { kind: "cadastrada", keep: false }
  if (c.option === "nome") return { kind: "nome", png: await nameToPng(personName), keep: c.keep }
  return { kind: "desenho", png: await strokesToPng(c.strokes), keep: c.option === "cadastrar" && c.keep }
}

/**
 * Passo "Sua assinatura" (SPEC 038). Com rubrica cadastrada: usar a cadastrada, rabiscar agora ou escrever
 * o nome. Sem: cadastrar uma (desenha e guarda), rabiscar só desta vez ou escrever o nome. O desenho fica
 * no quadro; o nome escrito usa a fonte manuscrita (a alternativa sem desenho, pelo teclado).
 */
export function SignatureChooser({ personName, saved, loading, value, onChange, disabled = false, mode = "assinar" }: {
  personName: string
  saved: MySignature | null
  loading: boolean
  value: MarkChoice
  onChange: (c: MarkChoice) => void
  disabled?: boolean
  /** "cadastrar": só o desenho e o nome, para "Minha assinatura" (sem "usar a cadastrada" nem "só desta vez"). */
  mode?: "assinar" | "cadastrar"
}) {
  const id = useId()
  const options: { value: MarkOption; label: string; hint?: string }[] = mode === "cadastrar"
    ? [{ value: "cadastrar", label: "Desenhar" }, { value: "nome", label: "Escrever meu nome", hint: "Seu nome com letra manuscrita, sem desenhar." }]
    : saved
      ? [{ value: "usar", label: "Usar minha assinatura" }, { value: "rabiscar", label: "Rabiscar agora" }, { value: "nome", label: "Escrever meu nome", hint: "Seu nome com letra manuscrita, sem desenhar." }]
      : [{ value: "cadastrar", label: "Cadastrar minha assinatura", hint: "Desenhe uma vez; nas próximas, é só usar." }, { value: "rabiscar", label: "Rabiscar só desta vez" }, { value: "nome", label: "Escrever meu nome", hint: "Seu nome com letra manuscrita, sem desenhar." }]
  const drawing = value.option === "cadastrar" || value.option === "rabiscar"
  const problem = choiceProblem(value, saved, loading)
  const showKeep = mode === "assinar" && !saved && (value.option === "cadastrar" || value.option === "nome")

  return (
    <div className="flex flex-col gap-3">
      <RadioGroup value={value.option} onValueChange={(v) => onChange({ ...value, option: v as MarkOption })} disabled={disabled} aria-label="Como assinar" className="gap-2">
        {options.map((o) => (
          <div key={o.value} className="flex items-start gap-2">
            <RadioGroupItem value={o.value} id={`${id}-${o.value}`} className="mt-0.5" />
            <Label htmlFor={`${id}-${o.value}`} className="flex flex-col items-start gap-0.5 font-normal">
              <span className="type-body font-medium">{o.label}</span>
              {o.hint && <span className="type-meta">{o.hint}</span>}
            </Label>
          </div>
        ))}
      </RadioGroup>

      {value.option === "usar" && (
        <div className="flex min-h-20 items-center justify-center rounded-md border bg-white p-2">
          {loading ? <span className="type-meta text-gray-600">Carregando sua rubrica…</span>
            : saved ? <img src={saved.url} alt={`Rubrica cadastrada de ${personName}`} className="max-h-20 max-w-full object-contain" />
            : <span className="type-meta text-gray-600">Sem rubrica cadastrada.</span>}
        </div>
      )}

      {drawing && (
        <SignaturePad strokes={value.strokes} onChange={(strokes) => onChange({ ...value, strokes })} disabled={disabled}
          label={`Quadro para desenhar a rubrica de ${personName} com o mouse, o dedo ou a caneta`} describedBy={problem ? `${id}-problem` : undefined} />
      )}

      {value.option === "nome" && (
        <div className="flex min-h-20 items-center justify-center rounded-md border bg-white px-3 py-2">
          <span className="truncate text-4xl leading-tight text-gray-900" style={{ fontFamily: `"${NAME_FONT}", cursive` }} aria-label={`Rubrica: ${personName} escrito à mão`}>{personName}</span>
        </div>
      )}

      {showKeep && (
        <div className="flex items-center gap-2">
          <Checkbox id={`${id}-keep`} checked={value.keep} disabled={disabled} onCheckedChange={(v) => onChange({ ...value, keep: v === true })} />
          <Label htmlFor={`${id}-keep`} className="font-normal">Guardar para as próximas vezes</Label>
        </div>
      )}

      {problem && !loading && <p id={`${id}-problem`} className={cn("type-meta", drawing && value.strokes.length > 0 ? "text-st-attention-fg" : "text-muted-foreground")}>{problem}</p>}
      <p className="type-meta">A rubrica identifica visualmente o seu ato. A validade vem do seu acesso ao sistema e do registro auditado de quem assinou, quando e o quê.</p>
    </div>
  )
}
