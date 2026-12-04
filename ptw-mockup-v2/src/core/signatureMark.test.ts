import { describe, expect, it } from "vitest"
import { MARK_MAX, fitMark, markBounds, markProblem, strokeLength, type MarkStroke } from "./signatureMark"

const line = (x0: number, y0: number, x1: number, y1: number, n = 10): MarkStroke =>
  Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n, p: 0.5 }))

describe("rubrica desenhada (SPEC 038)", () => {
  it("vazio, ponto solto e risco reto curto não valem; uma assinatura de um traço só vale", () => {
    expect(markProblem([])).toBe("vazio")
    expect(markProblem([[{ x: 5, y: 5, p: 0.5 }]])).toBe("vazio")
    expect(markProblem([line(0, 10, 30, 10)])).toBe("curto")
    expect(markProblem([line(0, 0, 200, 0)])).toBe("curto") // reto: sem altura
    const zigue: MarkStroke = [...line(0, 0, 60, 30), ...line(60, 30, 120, 0), ...line(120, 0, 180, 30)]
    expect(markProblem([zigue])).toBeNull()
    expect(markProblem([line(0, 0, 80, 20), line(10, 25, 90, 5)])).toBeNull()
  })

  it("comprimento e caixa", () => {
    expect(strokeLength(line(0, 0, 30, 40))).toBeCloseTo(50)
    expect(markBounds([line(10, 20, 30, 5), line(-4, 8, 2, 50)])).toEqual({ x0: -4, y0: 5, x1: 30, y1: 50 })
    expect(markBounds([])).toBeNull()
  })

  it("encaixe: nunca amplia, reduz o que passa de 600 × 200 e deixa margem", () => {
    const small = fitMark({ x0: 100, y0: 50, x1: 300, y1: 110 })
    expect(small).toMatchObject({ scale: 1, w: 216, h: 76, dx: -92, dy: -42 })
    const wide = fitMark({ x0: 0, y0: 0, x1: 1200, y1: 100 })
    expect(wide.w).toBeLessThanOrEqual(MARK_MAX.w)
    expect(wide.h).toBeLessThanOrEqual(MARK_MAX.h)
    expect(wide.scale).toBeCloseTo((600 - 16) / 1200)
    const tall = fitMark({ x0: 0, y0: 0, x1: 100, y1: 800 })
    expect(tall.h).toBeLessThanOrEqual(MARK_MAX.h)
  })
})
