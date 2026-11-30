/** Disjuntor: após `threshold` falhas seguidas, recusa por `openMs` sem bater no provedor. */
export class Breaker {
  private failures = 0
  private openedAt: number | null = null
  constructor(private readonly threshold = 5, private readonly openMs = 60_000, private readonly now: () => number = Date.now) {}

  allow(): boolean {
    if (this.openedAt === null) return true
    if (this.now() - this.openedAt >= this.openMs) { this.openedAt = null; this.failures = this.threshold - 1; return true } // meia-abertura: uma tentativa
    return false
  }
  success(): void { this.failures = 0; this.openedAt = null }
  failure(): void {
    this.failures++
    if (this.failures >= this.threshold) this.openedAt = this.now()
  }
  get open(): boolean { return this.openedAt !== null && this.now() - this.openedAt < this.openMs }
}
