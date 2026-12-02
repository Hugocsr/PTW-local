(() => {
  const panels = [...document.querySelectorAll(".panel[data-tab]")]
  const tabs = [...document.querySelectorAll(".tabs a")]
  const search = document.getElementById("p-busca")
  const q = document.getElementById("q")

  function show(id, anchor) {
    const tab = panels.find((p) => p.dataset.tab === id) ? id : "inicio"
    panels.forEach((p) => (p.hidden = p.dataset.tab !== tab))
    search.hidden = true
    tabs.forEach((a) => a.setAttribute("aria-selected", String(a.dataset.tab === tab)))
    if (anchor) {
      const el = document.getElementById(anchor)
      if (el) { if (el.tagName === "DETAILS") el.open = true; el.scrollIntoView(); return }
    }
    window.scrollTo(0, 0)
  }
  function route() {
    const h = decodeURIComponent(location.hash.slice(1))
    if (!h) return show("inicio")
    if (panels.some((p) => p.dataset.tab === h)) return show(h)
    const el = document.getElementById(h)
    const panel = el && el.closest(".panel[data-tab]")
    show(panel ? panel.dataset.tab : "inicio", h)
  }
  window.addEventListener("hashchange", route)
  route()

  // Subabas (diagramas por domínio)
  document.querySelectorAll(".subtabs").forEach((bar) => {
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-sub]"); if (!b) return
      bar.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", String(x === b)))
      bar.parentElement.querySelectorAll(".subpanel").forEach((p) => (p.hidden = p.id !== b.dataset.sub))
    })
  })

  // Filtro de tabela (API)
  document.querySelectorAll("input.filter").forEach((inp) => {
    const rows = [...document.getElementById(inp.dataset.target).querySelectorAll("tbody tr:not(.group)")]
    inp.addEventListener("input", () => {
      const t = inp.value.toLowerCase()
      rows.forEach((r) => (r.hidden = t && !r.textContent.toLowerCase().includes(t)))
    })
  })

  // Filtro das specs
  const fs = document.querySelector(".filter-specs"), only = document.querySelector(".only-pending")
  function filterSpecs() {
    const t = (fs.value || "").toLowerCase()
    document.querySelectorAll("#p-specs details.spec").forEach((d) => {
      const okText = !t || d.textContent.toLowerCase().includes(t)
      const okKind = !only.checked || (d.dataset.kind && d.dataset.kind !== "ok")
      d.hidden = !(okText && okKind)
    })
  }
  fs && fs.addEventListener("input", filterSpecs); only && only.addEventListener("change", filterSpecs)

  // Ampliar diagrama
  const dlg = document.getElementById("zoom")
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".zoom"); if (!b) return
    dlg.querySelector("img").src = b.closest("figure").querySelector("img").src
    dlg.showModal()
  })
  dlg.querySelector(".close").addEventListener("click", () => dlg.close())

  // Busca global: títulos (h2/h3), specs e tabelas do banco
  const index = []
  panels.forEach((p) => {
    const tabName = tabs.find((a) => a.dataset.tab === p.dataset.tab)?.textContent || ""
    p.querySelectorAll("h2, h3, details.spec, details.tbl, .box, li, td").forEach((el, i) => {
      if (!el.id) el.id = `${p.dataset.tab}-i${i}`
      const title = el.matches("details") ? el.querySelector("summary").textContent : el.textContent
      index.push({ el, tab: p.dataset.tab, tabName, title: title.trim().slice(0, 140), text: el.textContent.toLowerCase() })
    })
  })
  let timer
  q.addEventListener("input", () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const t = q.value.trim().toLowerCase()
      if (t.length < 2) { route(); return }
      const hits = index.filter((x) => x.text.includes(t)).slice(0, 80)
      const ol = document.getElementById("results")
      ol.innerHTML = ""
      hits.forEach((h) => {
        const li = document.createElement("li"), a = document.createElement("a"), s = document.createElement("small")
        a.href = `#${h.el.id}`; a.textContent = h.title || "(sem título)"; s.textContent = h.tabName
        li.append(a, s); ol.append(li)
      })
      if (!hits.length) ol.innerHTML = "<li>Nada encontrado.</li>"
      panels.forEach((p) => (p.hidden = true)); search.hidden = false
      tabs.forEach((a) => a.setAttribute("aria-selected", "false"))
    }, 200)
  })
})()
