// Vigneshwaran · Noxbyte portfolio: scroll effects (vanilla JS, no libraries).
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

// Hero name: split into letters for the staggered rise.
$$('.split').forEach((el) => {
  el.innerHTML = [...el.textContent].map((c, i) => `<span class="ch" style="--d:${i}">${c}</span>`).join('')
})
// Safety net: the name must be visible even if the browser skips the animation.
setTimeout(() => $$('.split').forEach((el) => el.classList.add('done')), 1800)

// About text: split into words, lit one by one as you scroll.
$$('.scrub').forEach((el) => {
  el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ')
})

// Rotating words in the hero.
const rot = $$('.rotator span')
if (rot.length) {
  let i = 0
  rot[0].classList.add('is-on')
  if (!reduce) {
    setInterval(() => {
      const cur = rot[i]
      cur.classList.remove('is-on')
      cur.classList.add('is-out')
      setTimeout(() => cur.classList.remove('is-out'), 700)
      i = (i + 1) % rot.length
      rot[i].classList.add('is-on')
    }, 2400)
  }
}

// Reveal-on-scroll with a small stagger for groups.
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }),
  { rootMargin: '0px 0px -8% 0px' }
)
$$('.reveal').forEach((el) => {
  const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'))
  el.style.setProperty('--rd', `${(sibs.indexOf(el) % 8) * 70}ms`)
  io.observe(el)
})

// Case study: whichever step is nearest the middle of the screen drives the sticky visual.
const steps = $$('.cstep')
const devices = $$('.device')
let curStep = '0'
function syncCase(vh) {
  let best = null, bestD = Infinity
  steps.forEach((st) => {
    const r = st.getBoundingClientRect()
    const d = Math.abs(r.top + r.height / 2 - vh / 2)
    if (d < bestD) { bestD = d; best = st }
  })
  const n = best?.dataset.step
  if (!n || n === curStep) return
  curStep = n
  steps.forEach((st) => st.classList.toggle('is-on', st.dataset.step === n))
  devices.forEach((d) => d.classList.toggle('is-on', d.dataset.step === n))
}

// Elements driven every frame by scroll position.
const bar = $('.progress span')
const nav = $('.nav')
const heroInner = $('.hero__inner')
const words = $$('.scrub .w')
const about = $('.about__text')
const cards = $$('.scard')
const work = $('.work')
const pin = $('.work__pin')
const track = $('.work__track')
const timeline = $('.timeline')
const navLinks = $$('.nav nav a')
const sections = navLinks.map((a) => $(a.getAttribute('href')))
const pinned = () => getComputedStyle(pin).position === 'sticky'

function sizeWork() {
  // The section is as tall as the horizontal distance to travel, so vertical scroll maps 1:1.
  if (pinned()) work.style.height = `${track.scrollWidth - innerWidth + innerHeight}px`
  else work.style.height = ''
}

let lastY = scrollY
function frame() {
  const y = scrollY
  const vh = innerHeight
  const max = document.documentElement.scrollHeight - vh

  bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`
  nav.classList.toggle('is-hidden', y > 300 && y > lastY + 2)
  if (y < lastY - 2 || y < 300) nav.classList.remove('is-hidden')
  lastY = y

  if (!reduce) {
    // Hero parallax + fade.
    const p = clamp(y / vh)
    heroInner.style.transform = `translateY(${p * 120}px)`
    heroInner.style.opacity = String(1 - p * 1.1)

    // About: light words by how far the paragraph has scrolled through the viewport.
    const r = about.getBoundingClientRect()
    const prog = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35))
    const lit = Math.round(prog * words.length)
    words.forEach((w, i) => w.classList.toggle('lit', i < lit))

    // Services: earlier cards shrink and dim as the next one covers them.
    cards.forEach((c, i) => {
      const next = cards[i + 1]
      if (!next) return
      const top = c.getBoundingClientRect().top
      const nt = next.getBoundingClientRect().top
      const k = clamp(1 - (nt - top) / (c.offsetHeight || 1))
      c.style.transform = `scale(${1 - k * 0.06})`
      c.style.filter = `brightness(${1 - k * 0.35})`
    })
  } else {
    words.forEach((w) => w.classList.add('lit'))
  }

  // Work: translate the track horizontally while the section is pinned.
  if (pinned()) {
    const wr = work.getBoundingClientRect()
    const dist = track.scrollWidth - innerWidth
    const prog = clamp(-wr.top / (wr.height - vh))
    track.style.transform = `translateX(${-prog * dist}px)`
  }

  syncCase(vh)

  // Timeline fill.
  const tr = timeline.getBoundingClientRect()
  timeline.style.setProperty('--p', clamp((vh * 0.6 - tr.top) / tr.height).toFixed(3))

  // Active nav link.
  let active = -1
  sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * 0.4) active = i })
  navLinks.forEach((a, i) => a.classList.toggle('is-active', i === active))
}

let ticking = false
const onScroll = () => {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => { frame(); ticking = false })
}
addEventListener('scroll', onScroll, { passive: true })
addEventListener('resize', () => { sizeWork(); onScroll() })
addEventListener('load', () => { sizeWork(); frame() })
sizeWork()
frame()

// Custom cursor + magnetic buttons (mouse only).
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
  const cur = $('.cursor')
  let cx = 0, cy = 0, tx = 0, ty = 0
  addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; cur.classList.add('is-on') })
  document.addEventListener('mouseleave', () => cur.classList.remove('is-on'))
  ;(function loop() {
    cx += (tx - cx) * 0.2
    cy += (ty - cy) * 0.2
    cur.style.transform = `translate(${cx}px, ${cy}px)`
    requestAnimationFrame(loop)
  })()
  $$('a, button').forEach((el) => {
    el.addEventListener('mouseenter', () => cur.classList.add('is-big'))
    el.addEventListener('mouseleave', () => cur.classList.remove('is-big'))
  })
  $$('.magnetic').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect()
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`
    })
    el.addEventListener('mouseleave', () => { el.style.transform = '' })
  })
}
