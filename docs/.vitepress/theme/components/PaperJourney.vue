<script setup lang="ts">
import { BADMINTON_FRAMES, BADMINTON_SHEET } from './paperBadminton'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { PAPER_SCENES, poseFrame, type PaperScene } from './paperJourney'
import { stageShot, interpolateStage, centerFirstFold, type StageShot } from './paperStage'
import { loadPaperSprite, normalisePaperArea, paperSpritePlacement, loadPaperFrameSheet, drawPaperFrame, type PaperFrameSequence } from './paperSprite'
import { PAPER_BASELINE, PAPER_PRINT_SIZE, PAPER_STAGE_HEIGHT, PAPER_PERSON_SCALE } from './paperLayout'
import { PAPER_SKELETON_PATHS } from './paperSkeleton'

type JourneyScene = PaperScene | 'intro'
const JOURNEY_SCENES: readonly JourneyScene[] = ['intro', ...PAPER_SCENES]
// Matches .stage-gallery-mat top insets (19.5% default, 25% for seated chat).
const STAGE_MAT_TOP_RATIO = .195
const STAGE_MAT_BOTTOM_RATIO = .048
const CHAT_MAT_TOP_RATIO = .25

const props = withDefaults(defineProps<{ motion: boolean; locale?: 'zh' | 'en'; inlineScene?: PaperScene }>(), { locale: 'zh' })
const layer = ref<HTMLElement>()
const stage = ref<HTMLElement>()
const mat = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const caption = ref<HTMLElement>()
const mounted = ref(false)
const current = ref<JourneyScene>(props.inlineScene ?? 'intro')
const inHero = ref(true)
const sceneNumber = computed(() => JOURNEY_SCENES.indexOf(current.value) + 1)
const plateNumber = computed(() => String(sceneNumber.value).padStart(2, '0'))
const plateLabels: Record<JourneyScene, string> = {
  intro: 'JUSTIN3GO',
  code: 'WORK',
  photo: 'PHOTOGRAPHY',
  badminton: 'BADMINTON',
  walk: 'JOURNEY',
  chat: 'CONTACT',
}
const descriptions = computed(() => props.locale === 'en' ? {
  intro: ['Hi, I’m Justin3go.', 'Welcome to my little corner of the world.'],
  code: ['A little idea, made real.', 'One line of code at a time.'],
  photo: ['A different point of view.', 'There is a story in the everyday.'],
  badminton: ['Find another rhythm.', 'Eyes on the next shot.'],
  walk: ['Still on the way.', 'Every step becomes part of the story.'],
  chat: ['And now, over to you.', 'Every conversation is a new beginning.'],
} : {
  intro: ['你好，我是 Justin3go。', '很高兴，在这里遇见你。'],
  code: ['把小想法，写成日常。', '故事，从一行代码开始。'],
  photo: ['换个角度，看世界。', '平凡的一天，也值得留住。'],
  badminton: ['给生活，换个节奏。', '下一拍，继续全力以赴。'],
  walk: ['一路走来，继续向前。', '每一步，都算数。'],
  chat: ['接下来，听你说。', '新的故事，从一句你好开始。'],
})

const sprites = new Map<JourneyScene, HTMLCanvasElement | PaperFrameSequence>()
const skeletons = new Map<JourneyScene, HTMLCanvasElement>()
let skeletonInk = ''
const pending = new Set<JourneyScene>()
const failed = new Set<JourneyScene>()
let crumple: ReturnType<typeof import('./paperCrumple').createPaperCrumple> | undefined
let crumpleRequested = false
function prepareCrumple() {
  if (crumpleRequested || props.inlineScene || mobile || !props.motion) return
  crumpleRequested = true
  void import('./paperCrumple').then(({ createPaperCrumple }) => {
    if (alive) { crumple = createPaperCrumple(); schedule() }
  }).catch(() => { /* Keep the Canvas fallback if WebGL is unavailable. */ })
}
let root: HTMLElement | null = null
let hero: HTMLElement | null = null
let shots: { section: HTMLElement; anchor: HTMLElement; scene: JourneyScene }[] = []
let shot: StageShot = { from: 0, to: 0, mix: 0 }
let mobile = false
let context: CanvasRenderingContext2D | null = null
let observer: ResizeObserver | undefined
let themeObserver: MutationObserver | undefined
let raf = 0
let alive = true
let dirty = true
let lastPaint = 0
let pointer = Number.NaN
let pointerY = 0
let pointerAt = 0
let scrollPosition = 0
let previousScroll = 0
let scrollEnergy = 0
let size = 440
let ink = '#313136'
let isVisible = true
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
const ease = (value: number) => {
  const t = clamp(value, 0, 1)
  return t * t * (3 - 2 * t)
}

async function ensure(scene: JourneyScene) {
  if (!alive || sprites.has(scene) || pending.has(scene) || failed.has(scene)) return
  pending.add(scene)
  try {
    const sprite = scene === 'badminton'
      ? await loadPaperFrameSheet(BADMINTON_SHEET, BADMINTON_FRAMES, PAPER_PERSON_SCALE.badminton)
      : await loadPaperSprite(`https://oss.justin3go.com/paper-journey/paper-journey/${scene}.png`, undefined, false, PAPER_PERSON_SCALE[scene])
    if (!alive) return
    sprites.set(scene, sprite)
    schedule()
  } catch {
    // An unavailable decorative asset never prevents reading or navigation.
    failed.add(scene)
  } finally { pending.delete(scene) }
}

function measure() {
  if (props.inlineScene && layer.value) {
    dirty = false
    mobile = innerWidth < 860
    const rect = layer.value.getBoundingClientRect()
    size = rect.width
    isVisible = mobile && size > 0 && rect.bottom > 64 && rect.top < innerHeight
    measureCanvas()
    return
  }
  if (!root || !hero || !shots.length || !stage.value || !caption.value || !layer.value) return
  dirty = false
  scrollPosition = window.scrollY
  mobile = innerWidth < 860
  const heroRect = hero.getBoundingClientRect()
  // Every chapter uses the hero's actual width. There is no miniature dock.
  size = heroRect.width
  const stageHeight = size * PAPER_STAGE_HEIGHT / 600
  const matTopOffset = stageHeight * STAGE_MAT_TOP_RATIO
  const captionBottomOffset = size * (PAPER_BASELINE + 30) / 600 + 64
  const visualCenterOffset = (matTopOffset + captionBottomOffset) / 2
  const minMatTop = 88
  // Center the framed plate + caption within the viewport below the 64px top nav,
  // while keeping at least 24px breathing room below the navbar for headroom.
  const restingY = Math.max(minMatTop - matTopOffset, (innerHeight + 64) / 2 - visualCenterOffset)
  // The tall illustration needs room to render, but its height must not delay
  // the story's scroll stops. Keep the cadence of the original square stage.
  const timingY = Math.max(96, (innerHeight - size) / 2 + 15)
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight)
  const stops = shots.map(({ section }, index) => index === 0 ? 0 :
    section.getBoundingClientRect().top + scrollPosition + parseFloat(getComputedStyle(section).paddingTop) - timingY)
  // The last chapter must be reachable even in unusually tall viewports.
  if (stops[stops.length - 1] > maxScroll) {
    const ratio = maxScroll / stops[stops.length - 1]
    for (let i = 1; i < stops.length; i++) stops[i] *= ratio
  }
  // The hero itself scrolls away, so begin its curl immediately; later chapter
  // pairs keep their eased timing while their artwork stays in view.
  shot = mobile ? { from: 0, to: 0, mix: 0 } : stageShot(scrollPosition, stops, Math.min(940, size * 1.65), true)
  if (!props.motion && shot.from !== shot.to) {
    const index = shot.mix < .5 ? shot.from : shot.to
    shot = { from: index, to: index, mix: 0 }
  }
  inHero.value = shot.from === 0 && shot.to === 0
  const photoShot = shots.find(item => item.scene === 'photo')
  const photoCardRect = photoShot?.section.querySelector<HTMLElement>('.life-card')?.getBoundingClientRect()
  const closingSection = shots[shots.length - 1].section
  const closingCard = closingSection.querySelector<HTMLElement>('.contact-letter')
  const closingCardRect = closingCard?.getBoundingClientRect()
  const point = (index: number) => {
    const rect = shots[index].anchor.getBoundingClientRect()
    // On phones the illustration remains in normal hero flow and scrolls away.
    // Desktop shots stay alongside the text, with their centres below the nav.
    // The introductory figure is bottom-anchored inside a taller canvas.
    // Offset that canvas into the shorter backing paper, with equal head/foot room.
    let y = mobile ? heroRect.top : index === 0 ? heroRect.top - size * .225 : restingY
    // Tall cutouts keep their area on short screens and scroll with the chapter,
    // rather than remaining fixed with their feet permanently below the viewport.
    if (!mobile && index > 0 && captionBottomOffset - matTopOffset + minMatTop + 16 > innerHeight) {
      const section = shots[index].section
      y = Math.min(restingY, section.getBoundingClientRect().top + parseFloat(getComputedStyle(section).paddingTop) - matTopOffset)
    }
    if (!mobile && shots[index].scene === 'photo' && photoCardRect) {
      // Lock PLATE 03 vertically to the photography card while it is in the reading band.
      const matHeight = stageHeight * (1 - STAGE_MAT_TOP_RATIO - STAGE_MAT_BOTTOM_RATIO)
      const maxMatTop = Math.max(minMatTop, innerHeight - matHeight - 82)
      const alignedMatTop = clamp(photoCardRect.top, minMatTop, maxMatTop)
      y = alignedMatTop - matTopOffset
    }
    if (!mobile && index === shots.length - 1 && closingCardRect) {
      // Align PLATE 06's gallery frame top directly with the contact card top
      // so both framed cards share exact top & bottom edges at the page end.
      y = closingCardRect.top - stageHeight * CHAT_MAT_TOP_RATIO
    }
    return { x: rect.left + (rect.width - size) / 2, y }
  }
  const position = interpolateStage(point(shot.from), point(shot.to), shot.mix, size)
  const { x } = position
  const lockedToClosing = !mobile && shot.from === shots.length - 1 && shot.to === shots.length - 1 && Boolean(closingCardRect)
  let y = mobile || lockedToClosing ? position.y : Math.min(position.y, root.getBoundingClientRect().bottom - stageHeight - 125)
  if (!mobile && shot.from === 0 && shot.to === 1) {
    const printCenterY = (PAPER_BASELINE - PAPER_PRINT_SIZE / 2) * size / 600
    y = centerFirstFold(y, shot.mix, innerHeight, printCenterY)
  }
  stage.value.style.transform = `translate3d(${x}px, ${y}px, 0)`
  stage.value.style.width = `${size}px`
  stage.value.style.height = `${stageHeight}px`

  // Aperture release & viewfinder focus-lock choreography during scroll transitions:
  // the frame unlocks and dissolves cleanly before the 3D fold travels across
  // whitespace, then the four viewfinder corners glide inward and lock onto the next plate.
  let matFocus = 1
  let cornerFocus = 1
  let cornerSpread = 0
  let metaShift = 0
  if (shot.from !== shot.to) {
    if (shot.mix < .5) {
      const matOut = ease(shot.mix / .14)
      const cornerOut = ease(shot.mix / .2)
      matFocus = 1 - matOut
      cornerFocus = 1 - cornerOut
      cornerSpread = cornerOut * 11
      metaShift = -matOut * 6
    } else {
      const matIn = ease((shot.mix - .84) / .16)
      const cornerIn = ease((shot.mix - .76) / .24)
      matFocus = matIn
      cornerFocus = cornerIn
      cornerSpread = (1 - cornerIn) * 12
      metaShift = (1 - matIn) * 6
    }
  }
  if (mat.value) {
    mat.value.style.setProperty('--mat-focus', `${matFocus}`)
    mat.value.style.setProperty('--corner-focus', `${cornerFocus}`)
    mat.value.style.setProperty('--corner-spread', `${cornerSpread.toFixed(2)}px`)
    mat.value.style.setProperty('--meta-shift', `${metaShift.toFixed(2)}px`)
  }
  caption.value.style.transform = `translate3d(${x}px, ${y + size * (PAPER_BASELINE + 30) / 600 + (1 - matFocus) * 8}px, 0)`
  caption.value.style.width = `${size}px`
  caption.value.style.opacity = `${matFocus}`
  isVisible = y + stageHeight + 70 > 64 && y < innerHeight && root.getBoundingClientRect().bottom > 64
  if (mobile) isVisible = isVisible && heroRect.bottom > 64
  layer.value.style.visibility = isVisible ? 'visible' : 'hidden'

  prepareCrumple()
  measureCanvas()
}

function measureCanvas() {
  if (!root) return
  const styles = getComputedStyle(root)
  ink = styles.getPropertyValue('--vp-c-text-1').trim() || ink
  const pixels = Math.round(Math.max(150, size) * Math.min(devicePixelRatio || 1, 2))
  if (canvas.value && canvas.value.width !== pixels) {
    canvas.value.width = pixels
    canvas.value.height = Math.round(pixels * PAPER_STAGE_HEIGHT / 600)
  }
}

// The fallback is an atlas too: frame selection, mirroring, pointer movement,
// badminton blending and crumple transitions all use the real actor pipeline.
function skeletonAtlas(scene: JourneyScene) {
  if (skeletonInk !== ink) { skeletons.clear(); skeletonInk = ink }
  const cached = skeletons.get(scene)
  if (cached) return cached
  const outlines = PAPER_SKELETON_PATHS[scene]
  const atlas = document.createElement('canvas')
  atlas.width = 1024
  atlas.height = 512 * (outlines.length / 2)
  const ctx = atlas.getContext('2d')!
  outlines.forEach((outline, index) => {
    ctx.save()
    ctx.translate((index % 2) * 512, Math.floor(index / 2) * 512)
    const contour = new Path2D(outline)
    // Preserve holes and keep the border inside the source's alpha silhouette.
    ctx.clip(contour, 'evenodd')
    ctx.fillStyle = ink
    ctx.globalAlpha = .055
    ctx.fill(contour, 'evenodd')
    ctx.strokeStyle = ink
    ctx.globalAlpha = .22
    ctx.lineWidth = 2
    ctx.lineJoin = 'round'
    ctx.stroke(contour)
    ctx.restore()
  })
  const normalised = normalisePaperArea(atlas, true, PAPER_PERSON_SCALE[scene])
  skeletons.set(scene, normalised)
  return normalised
}

function drawActor(from: JourneyScene, to: JourneyScene, mix: number, tick: number, mouse: number) {
  const ctx = context!
  const frameFor = (scene: JourneyScene) => poseFrame(mouse, scene === 'walk' ? (props.inlineScene ? tick : scrollPosition / 300) : (scene === 'code' || scene === 'badminton' ? tick : tick * (scene === 'intro' ? .12 : .25)), scene === 'intro' ? 'chat' : scene, props.motion)
  const draw = (scene: JourneyScene, ctx = context!) => {
    const atlas = sprites.get(scene) ?? skeletonAtlas(scene)
    const frame = frameFor(scene)
    if ('frames' in atlas) { drawPaperFrame(ctx, atlas, frame); return }
    const cell = atlas.width / 2
    const placement = paperSpritePlacement(atlas)
    ctx.save()
    ctx.imageSmoothingQuality = 'high'
    // Face the project content on the right without mirroring the scene lettering.
    if (scene === 'code') { ctx.translate(600, 0); ctx.scale(-1, 1) }
    const drawFrame = (index: number) => ctx.drawImage(atlas, (index % 2) * cell, Math.floor(index / 2) * cell, cell, cell, placement.x, placement.y, placement.size, placement.size)
    drawFrame(frame)
    ctx.restore()
  }
  ctx.save()
  const lean = Number.isFinite(mouse) && props.motion ? mouse * 5 : 0
  ctx.translate(lean, props.motion ? pointerY * 2 : 0)
  if (!props.motion || from === to || mix <= 0 || mix >= 1) { draw(mix >= .5 ? to : from); ctx.restore(); return }
  const drawPrint = (target: CanvasRenderingContext2D, next: number) => {
    target.save()
    // Add premultiplied prints so shared pixels remain opaque at the midpoint.
    target.globalCompositeOperation = 'lighter'
    if (next < 1) { target.globalAlpha = 1 - next; draw(from, target) }
    if (next > 0) { target.globalAlpha = next; draw(to, target) }
    target.restore()
  }
  if (!crumple?.draw(ctx, mix, canvas.value!.width, drawPrint, !sprites.has(from) || !sprites.has(to))) {
    // WebGL failure keeps both scenes readable, with no torn fragments.
    drawPrint(ctx, mix)
  }
  ctx.restore()
}

function paint(timestamp: number) {
  raf = 0
  if (!alive || document.hidden || !context || !canvas.value) return
  if (dirty) measure()
  if (!isVisible || (!props.inlineScene && !shots.length)) return
  if (timestamp - lastPaint < 32 && props.motion) { raf = requestAnimationFrame(paint); return }
  lastPaint = timestamp
  const blend = props.inlineScene ? { from: props.inlineScene, to: props.inlineScene, mix: 0 } : { from: shots[shot.from].scene, to: shots[shot.to].scene, mix: shot.mix }
  const scene = blend.mix >= .5 ? blend.to : blend.from
  current.value = scene
  void ensure(blend.from); void ensure(blend.to)
  const next = JOURNEY_SCENES[JOURNEY_SCENES.indexOf(scene) + 1]
  if (!props.inlineScene && !mobile && next && sprites.has(scene)) void ensure(next)
  const tick = props.motion ? timestamp / 1000 : 0
  const mouse = !props.inlineScene && timestamp - pointerAt < 1800 ? pointer : Number.NaN
  const ctx = context
  ctx.setTransform(canvas.value.width / 600, 0, 0, canvas.value.height / PAPER_STAGE_HEIGHT, 0, 0)
  ctx.clearRect(0, 0, 600, PAPER_STAGE_HEIGHT)
  ctx.save()
  // Camera drift responds to scrolling without changing native scroll behaviour.
  ctx.translate(300, 280)
  const camera = props.motion ? clamp(scrollEnergy / 900, -.018, .018) : 0
  ctx.rotate(camera)
  ctx.translate(-300, -280)
  scrollEnergy *= .84
  ctx.fillStyle = ink; ctx.globalAlpha = .055
  ctx.beginPath(); ctx.ellipse(300, PAPER_BASELINE + 3, 122, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1
  drawActor(blend.from, blend.to, blend.mix, tick, mouse)
  ctx.restore()
  if (props.motion) raf = requestAnimationFrame(paint)
}

function schedule() { if (alive && !raf && !document.hidden) raf = requestAnimationFrame(paint) }
function scroll() {
  scrollEnergy = window.scrollY - previousScroll
  previousScroll = window.scrollY
  dirty = true; schedule()
}
function refresh() { dirty = true; schedule() }
function move(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || !props.motion) return
  pointer = clamp(event.clientX / innerWidth * 2 - 1, -1, 1)
  pointerY = clamp(event.clientY / innerHeight * 2 - 1, -1, 1)
  pointerAt = performance.now(); schedule()
}
function visibility() { cancelAnimationFrame(raf); raf = 0; refresh() }
watch(() => props.motion, refresh)
onMounted(() => {
  root = layer.value?.closest('.profile-home') ?? null
  hero = root?.querySelector('.hero-art') ?? null
  shots = Array.from(root?.querySelectorAll<HTMLElement>('[data-paper-section]') ?? []).flatMap(section => {
    const anchor = section.querySelector<HTMLElement>('[data-paper-anchor]')
    const scene = section.dataset.paperSection as JourneyScene
    return anchor && JOURNEY_SCENES.includes(scene) ? [{ section, anchor, scene }] : []
  })
  context = canvas.value?.getContext('2d') ?? null
  mounted.value = true
  observer = new ResizeObserver(refresh)
  if (root) observer.observe(root)
  if (hero) observer.observe(hero)
  if (props.inlineScene && layer.value) observer.observe(layer.value)
  themeObserver = new MutationObserver(refresh)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] })
  addEventListener('scroll', scroll, { passive: true })
  addEventListener('resize', refresh)
  addEventListener('pointermove', move, { passive: true })
  document.addEventListener('visibilitychange', visibility)
  document.fonts?.ready.then(() => { if (alive) refresh() })
  // Start at the requested section on deep links, then preload just its neighbour.
  measure()
  previousScroll = window.scrollY
  if (isVisible && (props.inlineScene || shots.length)) void ensure(props.inlineScene ?? shots[shot.from].scene)
  schedule()
})
onUnmounted(() => {
  alive = false
  cancelAnimationFrame(raf)
  observer?.disconnect(); themeObserver?.disconnect()
  removeEventListener('scroll', scroll); removeEventListener('resize', refresh)
  removeEventListener('pointermove', move)
  document.removeEventListener('visibilitychange', visibility)
  crumple?.dispose()
  sprites.clear()
  skeletons.clear()
})
</script>

<template>
  <div ref="layer" class="paper-journey" :class="{ 'is-mounted': mounted, 'is-hero': inHero && !inlineScene, 'is-inline': inlineScene }" :data-scene="current" :data-motion="motion ? 'playing' : 'paused'" aria-hidden="true">
    <div ref="stage" class="paper-stage">
      <div ref="mat" class="stage-gallery-mat">
        <div class="stage-gallery-surface"></div>
        <span class="stage-corner tl"></span><span class="stage-corner tr"></span><span class="stage-corner bl"></span><span class="stage-corner br"></span>
        <div class="stage-meta-top"><span>PLATE {{ plateNumber }}</span><span>{{ plateLabels[current] }}</span></div>
        <span class="stage-watermark source-han-serif">{{ plateNumber }}</span>
      </div>
      <canvas ref="canvas" class="paper-canvas"></canvas>
    </div>
    <div ref="caption" class="paper-caption">
      <div class="paper-scene-index"><span>0{{ sceneNumber }}</span><span class="paper-scene-line"></span><span>06</span></div>
      <p class="paper-scene-title">{{ descriptions[current][0] }}</p>
      <p class="paper-scene-detail">{{ descriptions[current][1] }}</p>
    </div>
  </div>
</template>

<style scoped>
.paper-journey { position: fixed; inset: 0 auto auto 0; width: 0; height: 0; z-index: 21; pointer-events: none; opacity: 0; }
.paper-journey.is-mounted { opacity: 1; }
.paper-stage { position: absolute; top: 0; left: 0; will-change: transform; }
.stage-gallery-mat { position: absolute; inset: 19.5% 8% 4.8% 8%; z-index: 0; pointer-events: none; --mat-focus: 1; --corner-focus: 1; --corner-spread: 0px; --meta-shift: 0px; }
.paper-journey[data-scene="chat"]:not(.is-inline) .stage-gallery-mat { top: 25%; }
.stage-gallery-surface { position: absolute; inset: 0; border: 1px solid color-mix(in srgb, var(--vp-c-divider) 90%, transparent); border-radius: 10px; background: radial-gradient(70% 62% at 50% 44%, color-mix(in srgb, var(--vp-c-brand-1) 7%, var(--vp-c-bg)) 0%, color-mix(in srgb, var(--vp-c-bg-soft) 74%, var(--vp-c-bg)) 68%, var(--vp-c-bg) 100%); opacity: var(--mat-focus); transform: scale(calc(.985 + .015 * var(--mat-focus))); will-change: opacity, transform; }
.stage-gallery-surface::before { content: ''; position: absolute; inset: 10px; border: 1px solid color-mix(in srgb, var(--vp-c-divider) 50%, transparent); border-radius: 5px; background-image: radial-gradient(color-mix(in srgb, var(--vp-c-brand-1) 16%, transparent) 1px, transparent 1px); background-size: 24px 24px; background-position: center; opacity: .45; pointer-events: none; }
.stage-corner { position: absolute; width: 14px; height: 14px; border: 0 solid color-mix(in srgb, var(--vp-c-brand-1) 58%, var(--vp-c-divider)); opacity: var(--corner-focus); will-change: opacity, transform; }
.stage-corner.tl { top: -1px; left: -1px; border-top-width: 1.5px; border-left-width: 1.5px; border-top-left-radius: 10px; transform: translate3d(calc(-1 * var(--corner-spread)), calc(-1 * var(--corner-spread)), 0); }
.stage-corner.tr { top: -1px; right: -1px; border-top-width: 1.5px; border-right-width: 1.5px; border-top-right-radius: 10px; transform: translate3d(var(--corner-spread), calc(-1 * var(--corner-spread)), 0); }
.stage-corner.bl { bottom: -1px; left: -1px; border-bottom-width: 1.5px; border-left-width: 1.5px; border-bottom-left-radius: 10px; transform: translate3d(calc(-1 * var(--corner-spread)), var(--corner-spread), 0); }
.stage-corner.br { bottom: -1px; right: -1px; border-bottom-width: 1.5px; border-right-width: 1.5px; border-bottom-right-radius: 10px; transform: translate3d(var(--corner-spread), var(--corner-spread), 0); }
.stage-meta-top { position: absolute; top: 20px; left: 22px; right: 22px; display: flex; justify-content: space-between; font: 9.5px/1 var(--vp-font-family-mono); letter-spacing: .14em; color: var(--vp-c-text-3); opacity: var(--mat-focus); transform: translate3d(0, var(--meta-shift), 0); will-change: opacity, transform; }
.stage-watermark { position: absolute; top: 34px; left: 20px; font-size: clamp(84px, 10vw, 136px); line-height: .95; font-weight: 900; color: transparent; -webkit-text-stroke: 1px color-mix(in srgb, var(--vp-c-brand-1) 18%, var(--vp-c-divider)); opacity: calc(.55 * var(--mat-focus)); transform: translate3d(0, var(--meta-shift), 0); pointer-events: none; user-select: none; will-change: opacity, transform; }
:global(.dark) .stage-watermark { -webkit-text-stroke-color: color-mix(in srgb, var(--vp-c-brand-1) 28%, var(--vp-c-divider)); opacity: calc(.75 * var(--mat-focus)); }
.paper-canvas { position: relative; z-index: 1; width: 100%; height: 100%; display: block; }
.paper-caption { position: absolute; top: 0; left: 0; text-align: center; color: var(--vp-c-text-2); will-change: transform; }
.paper-scene-index { display: flex; gap: 9px; align-items: center; justify-content: center; font: 9px var(--vp-font-family-mono); letter-spacing: .08em; color: var(--vp-c-brand-1); }
.paper-scene-line { width: 45px; height: 1px; background: currentColor; opacity: .4; }
.paper-scene-title { margin: 9px 0 0 !important; font-size: 13px; letter-spacing: .035em; line-height: 1.6; color: var(--vp-c-text-1); }
.paper-scene-detail { margin: 5px 0 0 !important; font-size: 10px; line-height: 1.7; }
.paper-journey.is-inline { display: none; }
@media (max-width: 859px) {
  .paper-journey.is-inline { display: block; position: relative; inset: auto; width: 100%; height: auto; z-index: auto; }
  .is-inline .paper-stage { position: relative; width: 100%; aspect-ratio: 600 / 780; will-change: auto; }
  .is-inline .paper-caption { position: relative; width: 100%; margin-top: -5%; will-change: auto; }
  .paper-journey .stage-gallery-mat { inset: 14% 5% 6% 5%; }
  .paper-journey .stage-watermark { font-size: clamp(72px, 22vw, 112px); top: 28px; left: 16px; }
  .paper-journey .stage-meta-top { top: 16px; left: 16px; right: 16px; }
}
</style>
