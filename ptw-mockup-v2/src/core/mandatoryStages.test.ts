/** SPEC 027: mandatory stages can be renamed (rules follow `kind`), and their "why" texts exist in every language. */
import { describe, expect, it } from "vitest"
import { DICT } from "./i18n"
import { copyVersion } from "./templateVersions"
import { exportarModelo, importarModelo } from "./templatePackage"
import { seed } from "@/registry/seed"
import { registryStep, type Action, type WithId } from "@/data/memory/registry"
import type { StageKind } from "@/registry/modelTypes"

const KINDS: StageKind[] = ["solicitacao", "emissao", "aceite_campo", "entrega", "aceite_area"]
const NAMES: Record<StageKind, string> = { solicitacao: "Pedido", emissao: "Liberação da operação", aceite_campo: "Liberação no local", entrega: "Devolução", aceite_area: "Encerramento" }

describe("SPEC 027 · etapas obrigatórias", () => {
  it("renomear as cinco no rascunho é aceito e não muda tipo, trava, assinaturas nem posição", () => {
    const tpl = seed.templates[0]
    const draft = { ...copyVersion(tpl.versions[0], 99, "2026-12-02T10:00:00-03:00"), id: "v-ren" }
    const renamed = { ...draft, stages: draft.stages.map((s) => (s.kind ? { ...s, name: NAMES[s.kind] } : s)) }
    const action: Action = { kind: "update", list: "templates", id: tpl.id, fn: (t) => ({ ...(t as unknown as typeof tpl), versions: [...(t as unknown as typeof tpl).versions, renamed] }) as unknown as WithId }
    const step = registryStep(seed, action, [], { at: "2026-12-02T10:00:00-03:00", actorId: null, auth: "sessao" })
    expect(step.denied?.message).toBeUndefined()
    const saved = step.state.templates.find((t) => t.id === tpl.id)!.versions.find((v) => v.id === "v-ren")!
    expect(saved.stages.map((s) => s.kind)).toEqual(draft.stages.map((s) => s.kind))
    expect(saved.stages.map((s) => !!s.locked)).toEqual(draft.stages.map((s) => !!s.locked))
    expect(saved.stages.map((s) => s.slots.map((x) => x.id))).toEqual(draft.stages.map((s) => s.slots.map((x) => x.id)))
    for (const s of saved.stages) if (s.kind) expect(s.name).toBe(NAMES[s.kind])
  })

  it("o pacote leva o nome novo com o mesmo tipo", () => {
    const tpl = seed.templates[0]
    const ver = { ...tpl.versions[0], stages: tpl.versions[0].stages.map((s) => (s.kind ? { ...s, name: NAMES[s.kind] } : s)) }
    const pkg = exportarModelo({ ...tpl, versions: [ver] }, seed, { agora: "2026-12-02T10:00:00-03:00", versaoId: ver.id })
    const r = importarModelo(pkg, { ...seed, templates: [] }, { agora: "2026-12-02T10:00:00-03:00" })
    expect(r.rascunho, JSON.stringify(r.problemas.filter((p) => p.nivel === "erro"))).not.toBeNull()
    for (const s of r.rascunho!.versao.stages) if (s.kind) expect(s.name).toBe(NAMES[s.kind])
  })

  it("selo, papel e porquê de cada etapa em pt e en; nenhum 'esqueleto' na interface", () => {
    for (const lang of Object.keys(DICT) as (keyof typeof DICT)[]) {
      const d = DICT[lang] as Record<string, string>
      for (const key of ["fe.mandatory", "fe.whyAria", "fe.whyCan", ...KINDS.flatMap((k) => [`fe.role.${k}`, `fe.why.${k}`])]) expect(d[key], `${lang} ${key}`).toBeTruthy()
      expect(Object.values(d).some((v) => /esqueleto|skeleton/i.test(v)), lang).toBe(false)
    }
  })
})
