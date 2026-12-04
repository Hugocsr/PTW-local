/** SPEC 038: a rubrica na demonstração (porta em memória). */
import { describe, expect, it } from "vitest"
import { byId } from "@/core/indexes"
import { exemplo } from "@/demo/exemplo"
import { createMemoryPort } from "./memory"

const png = () => new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 9, 9])], { type: "image/png" })

/** A primeira pessoa e assinatura que as regras aceitam numa PT em análise (num porto de ensaio). */
function who() {
  const probe = createMemoryPort(exemplo)
  const p = probe.permits.get().permits.find((x) => x.state === "em_analise")!
  const slots = byId(exemplo.registry.templates, p.templateId)!.versions.find((v) => v.id === p.versionId)!.stages.flatMap((s) => s.slots.map((sl) => sl.id))
  for (const person of exemplo.registry.people) for (const slotId of slots) {
    if (!probe.permits.act({ kind: "sign", permitId: p.id, slotId, personId: person.id }).refused) return { permitId: p.id, slotId, personId: person.id }
  }
  throw new Error("ninguém pôde assinar")
}

describe("memória: rubrica (SPEC 038)", () => {
  it("o desenho vira blob da demonstração e fica na assinatura e no evento da trilha", async () => {
    const w = who()
    const port = createMemoryPort(exemplo)
    port.session.setPerson(w.personId)
    const r = await port.permits.act({ kind: "sign", ...w, mark: { kind: "desenho" }, markPng: png() }).done
    expect(r).toBeNull()
    const sig = port.permits.get().signatures.find((g) => g.permitId === w.permitId && g.slotId === w.slotId && g.personId === w.personId)!
    expect(sig.mark?.kind).toBe("desenho")
    expect(sig.mark?.sha256).toMatch(/^[0-9a-f]{64}$/)
    expect(port.permits.get().blobs[sig.mark!.sha256]?.mime).toBe("image/png")
    expect(port.permits.markUrl(sig)).toBe(port.permits.get().blobs[sig.mark!.sha256]!.url)
    const ev = port.audit.get().filter((e) => e.action === "pt.assinatura").at(-1)!
    expect(ev.data).toMatchObject({ rubrica: "desenho", rubrica_sha256: sig.mark!.sha256 })
  })

  it("cadastrar, usar a cadastrada e remover", async () => {
    const w = who()
    const port = createMemoryPort(exemplo)
    port.session.setPerson(w.personId)
    expect(await port.session.saveMySignature(png())).toBeNull()
    const mine = await port.session.mySignature()
    expect(mine && "sha256" in mine ? mine.sha256 : "").toMatch(/^[0-9a-f]{64}$/)
    expect(await port.permits.act({ kind: "sign", ...w, mark: { kind: "cadastrada" } }).done).toBeNull()
    const sig = port.permits.get().signatures.at(-1)!
    expect(sig.mark).toEqual({ kind: "cadastrada", sha256: (mine as { sha256: string }).sha256 })
    expect(await port.session.removeMySignature()).toBeNull()
    expect(await port.session.mySignature()).toBeNull()
    expect(await port.session.revokeSignature(w.personId, "x")).toEqual({ revoked: false })
  })
})
