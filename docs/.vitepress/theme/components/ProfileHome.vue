<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { withBase } from 'vitepress'
import PaperJourney from './PaperJourney.vue'
import ProfileProjects from './ProfileProjects.vue'
import ProfileTimeline from './ProfileTimeline.vue'
import ContactImageDialog from './ContactImageDialog.vue'

const props = withDefaults(defineProps<{ locale?: 'zh' | 'en' }>(), { locale: 'zh' })
const en = computed(() => props.locale === 'en')
const page = ref<HTMLElement>()
const reduced = ref(false)
const motion = computed(() => !reduced.value)
const active = ref('projects')
let media: MediaQueryList | undefined
let revealObserver: IntersectionObserver | undefined
let frame = 0
let hashFrame = 0

const copy = computed(() => en.value ? {
  hello: 'Hi, I’m Justin3go.', role: 'Independent maker · Beijing, China',
  headline: ['Little pieces of', 'work & life.'],
  intro: 'Write code. Collect moments.',
  detail: 'Independent projects, photography, and badminton. Turning curiosity into things I make, and ordinary days into moments I keep.',
  work: 'Explore my work', blog: 'Read the blog',
  nav: ['Work', 'About', 'Journey', 'Contact'],
  workTitle: 'Made to be used.', workIntro: 'Small ideas, real products. A selection of the tools and experiments I keep building.',
  aboutTitle: 'More than a screen.',
  about: 'My background is in software engineering. What keeps me going is turning a real problem into something useful, then making it a little better.',
  aboutMore: 'I enjoy open source and sharing what I learn. Finish something, learn from it, and keep going.',
  photo: 'Seeing the everyday', photoBody: 'Landscapes, street corners, and the light on an ordinary day. Usually with a Sony A7C II.',
  sport: 'Time away from the desk', sportBody: 'At least three hours of badminton a week. A different kind of focus, and a good reason to close the laptop.',
  journeyTitle: 'Still on the way.', journeyIntro: 'From learning to build, to building things that matter to me.',
  future: '2101: hopefully still here. 3001: still figuring things out.',
  contactTitle: 'Let’s make a connection.', contactIntro: 'An idea, a question, or a simple hello — my inbox is open. A little context is always welcome.',
  motto: 'Execution wins. Persistence compounds.', journal: 'Read blog',
  photography: 'PHOTOGRAPHY', badminton: 'BADMINTON', top: 'Back to top', social: ['WeChat', 'X / Twitter', 'GitHub', 'Juejin', 'WeChat articles']
} : {
  hello: 'Hi，我是 Justin3go。', role: '独立产品创造者 · 中国北京',
  headline: ['把想法，', '拼成日常。'],
  intro: '写代码，也收集生活的碎片。',
  detail: '独立开发、摄影、羽毛球。把好奇心做成作品，把普通的一天认真收藏。',
  work: '看看我的作品', blog: '阅读博客',
  nav: ['作品', '关于', '经历', '联系'],
  workTitle: '做些真正用得上的东西。', workIntro: '从一个小念头开始，做成可以打开、可以使用的产品。这里是我的一些实践。',
  aboutTitle: '屏幕之外，也有热爱。',
  about: '我的职业背景是软件工程。比起罗列使用过的框架，我更在意有没有解决真实问题，把产品做出来，再一点点打磨好。',
  aboutMore: '喜欢开源、分享，也习惯公开记录。先完成，再学习，然后继续创造。',
  photo: '留住普通的一天', photoBody: '风光、街角、生活里的光线。拿着 Sony A7C II，把走过的日常多看一眼。',
  sport: '给生活换个节奏', sportBody: '每周至少 3 小时羽毛球。离开屏幕，专心接好下一拍，也希望球价能早日降下来。',
  journeyTitle: '一路走来，继续向前。', journeyIntro: '从学习如何写代码，到慢慢找到自己想创造的东西。',
  future: '2101，希望我还活着；3001，千年修为，我还在修炼。',
  contactTitle: '聊聊你的想法。', contactIntro: '关于产品、技术，或者打个招呼。如果你从博客而来，记得简单介绍一下来意。',
  motto: '赢在执行力，贵在坚持。', journal: '阅读博客',
  photography: 'PHOTOGRAPHY / 摄影', badminton: 'BADMINTON / 羽毛球', top: '回到顶部', social: ['微信', 'X / 推特', 'GitHub', '掘金', '公众号']
})
const sections = ['projects', 'about', 'journey', 'contact']
const socialUrls = ['https://oss.justin3go.com/weixin.jpg', 'https://x.com/Justin1024go', 'https://github.com/Justin3go', 'https://juejin.cn/user/220366354020749/posts', 'https://oss.justin3go.com/wxgzh.jpg']

function readScroll() {
  frame = 0
  if (!page.value) return
  let current = sections[0]
  for (const id of sections) {
    const section = page.value.querySelector(`#${id}`)
    if (section && section.getBoundingClientRect().top < innerHeight * .45) current = id
  }
  active.value = current
}
function scroll() { if (!frame) frame = requestAnimationFrame(readScroll) }
function jumpTo(event: MouseEvent, id: string) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  const target = id === 'profile-top' ? page.value : page.value?.querySelector<HTMLElement>(`#${id}`)
  if (!target) return
  target.scrollIntoView({ behavior: motion.value ? 'smooth' : 'instant', block: 'start' })
  history.replaceState(history.state, '', `#${id}`)
}
function alignHash() {
  cancelAnimationFrame(hashFrame)
  // VitePress uses its blog offset in a capture-phase handler and schedules
  // hash scrolling for the next frame. Align this page's deeper sticky stack
  // after that initial pass, including direct links and browser Back/Forward.
  hashFrame = requestAnimationFrame(() => {
    hashFrame = requestAnimationFrame(() => {
      let id = ''
      try { id = decodeURIComponent(location.hash.slice(1)) } catch { return }
      const target = document.getElementById(id)
      if (target && page.value?.contains(target)) target.scrollIntoView({ behavior: 'instant', block: 'start' })
    })
  })
}
function mediaChanged() { reduced.value = media?.matches ?? false }
onMounted(() => {
  media = matchMedia('(prefers-reduced-motion: reduce)')
  mediaChanged()
  media.addEventListener('change', mediaChanged)
  readScroll()
  addEventListener('scroll', scroll, { passive: true })
  addEventListener('resize', scroll)
  addEventListener('hashchange', alignHash)
  addEventListener('popstate', alignHash)
  alignHash()
  // Content is visible in SSR and without JS. Motion adds only a small entrance.
  revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      if (motion.value) entry.target.classList.add('has-arrived')
      revealObserver?.unobserve(entry.target)
    }
  }, { threshold: .08 })
  page.value?.querySelectorAll('[data-reveal], .profile-project-card, .profile-timeline li').forEach(el => revealObserver?.observe(el))
})
onUnmounted(() => {
  cancelAnimationFrame(frame)
  cancelAnimationFrame(hashFrame)
  removeEventListener('scroll', scroll)
  removeEventListener('resize', scroll)
  removeEventListener('hashchange', alignHash)
  removeEventListener('popstate', alignHash)
  media?.removeEventListener('change', mediaChanged)
  revealObserver?.disconnect()
})
</script>


<template>
  <main ref="page" class="profile-home" :class="{ 'motion-off': !motion, 'is-english': en }" id="profile-top">
    <section class="home-hero" data-paper-section="intro" aria-labelledby="hero-title">
      <span id="关于我" class="anchor-alias"></span><span id="about-me" class="anchor-alias"></span>
      <div class="hero-copy">
        <div class="identity"><img :src="withBase('/ava.png')" alt="" width="44" height="44"><div><p>{{ copy.hello }}</p><span>{{ copy.role }}</span></div></div>
        <p class="hero-kicker">{{ en ? 'A SMALL COLLECTION OF WORK & LIFE' : '一些创造，一些生活，一直保持好奇。' }}</p>
        <h1 id="hero-title"><span class="hero-title-line">{{ copy.headline[0] }}</span><span class="hero-title-line hero-accent">{{ copy.headline[1] }}</span></h1>
        <div class="hero-statement">
          <p class="hero-intro">{{ copy.intro }}</p>
          <p class="hero-detail">{{ copy.detail }}</p>
        </div>
        <div class="hero-links">
          <a class="primary-link vp-raw" href="#projects" @click="jumpTo($event, 'projects')">
            <span class="btn-label">{{ copy.work }}</span><span class="btn-arrow" aria-hidden="true">↘</span>
          </a>
          <a class="text-link" :href="withBase(en ? '/en/blog' : '/blog')">
            <span class="btn-corner tl" aria-hidden="true"></span><span class="btn-corner tr" aria-hidden="true"></span><span class="btn-corner bl" aria-hidden="true"></span><span class="btn-corner br" aria-hidden="true"></span>
            <span class="btn-label">{{ copy.blog }}</span><span class="btn-arrow" aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
      <div class="hero-art scene-anchor" data-paper-anchor aria-hidden="true">
        <div class="hero-gallery-mat">
          <span class="gallery-corner tl"></span><span class="gallery-corner tr"></span><span class="gallery-corner bl"></span><span class="gallery-corner br"></span>
          <div class="gallery-meta-top"><span>PLATE 01</span><span>JUSTIN3GO</span></div>
          <span class="gallery-watermark source-han-serif">01</span>
        </div>
      </div>
      <div class="hero-footnote"><span>CREATE. EXPLORE. REPEAT.</span><span>{{ copy.motto }}</span></div>
    </section>

    <nav class="section-nav" :aria-label="en ? 'On this page' : '页面章节'">
      <span class="chapter-caption" aria-hidden="true"><span class="chapter-cut"></span>{{ en ? 'SCENE SELECT' : '故事分镜' }}</span>
      <div class="section-links vp-raw"><a v-for="(id, i) in sections" :key="id" :href="`#${id}`" :aria-current="active === id ? 'location' : undefined" @click="jumpTo($event, id)"><span class="nav-number">0{{ i + 1 }}</span>{{ copy.nav[i] }}</a></div>
      <a class="journal-link" :href="withBase(en ? '/en/blog' : '/blog')">{{ copy.journal }} <span aria-hidden="true">↗</span></a>
    </nav>

    <section id="projects" class="home-section story-spread art-left projects-section" data-paper-section="code" aria-labelledby="projects-title">
      <div class="scene-visual" aria-hidden="true"><div class="scene-anchor" data-paper-anchor><PaperJourney inline-scene="code" :motion="motion" :locale="locale" /></div></div>
      <div class="spread-copy">
        <header class="section-heading" data-reveal><p class="eyebrow">01 / SELECTED WORK</p><h2 id="projects-title">{{ copy.workTitle }}</h2><p class="section-description">{{ copy.workIntro }}</p></header>
        <ProfileProjects :locale="locale" :motion="motion" />
      </div>
    </section>

    <section id="about" class="home-section story-spread art-right about-section" data-paper-section="photo" aria-labelledby="about-title">
      <span id="生活之外" class="anchor-alias"></span><span id="beyond-work" class="anchor-alias"></span>
      <div class="scene-visual" aria-hidden="true"><div class="scene-anchor" data-paper-anchor><PaperJourney inline-scene="photo" :motion="motion" :locale="locale" /></div></div>
      <div class="spread-copy">
        <header class="section-heading" data-reveal><p class="eyebrow">02 / OFF THE SCREEN</p><h2 id="about-title">{{ copy.aboutTitle }}</h2><p class="section-description">{{ copy.about }}</p></header>
        <article class="gallery-card life-card camera-card" data-reveal>
          <span class="frame-corner tl" aria-hidden="true"></span><span class="frame-corner tr" aria-hidden="true"></span><span class="frame-corner bl" aria-hidden="true"></span><span class="frame-corner br" aria-hidden="true"></span>
          <div class="card-plate-meta"><span>PLATE 03 · A</span><span>SONY A7C II</span></div>
          <div class="landscape-print" aria-hidden="true">
            <svg viewBox="0 0 440 200" fill="none">
              <rect class="sky-field" x="0" y="0" width="440" height="200" />
              <g class="thirds" stroke-width="0.75" opacity="0.35">
                <path d="M146.7 0V200M293.3 0V200M0 66.7H440M0 133.3H440" />
              </g>
              <circle class="sun-core" cx="312" cy="62" r="22" />
              <circle class="sun-ring" cx="312" cy="62" r="36" />
              <path class="focus-mark" d="M312 54V70M304 62H320" />
              <path class="focus-mark" d="M300 50h5v5M324 50h-5v5M300 74h5v-5M324 74h-5v-5" />
              <path class="horizon-back" d="M0 158L96 118L168 146L246 104L340 150L440 120V200H0Z" />
              <path class="horizon-front" d="M0 182L112 150L204 176L288 146L380 172L440 160V200H0Z" />
            </svg>
            <div class="landscape-exif"><span>35MM · F/1.8 · ISO 100</span><span>EVERYDAY, THROUGH MY LENS.</span></div>
          </div>
          <p class="eyebrow">{{ copy.photography }}</p><h3>{{ copy.photo }}</h3><p class="life-description">{{ copy.photoBody }}</p>
        </article>
        <p class="margin-note">{{ copy.aboutMore }}</p>
      </div>
    </section>

    <section id="play" class="home-section story-spread art-left play-section" data-paper-section="badminton" aria-labelledby="play-title">
      <div class="scene-visual" aria-hidden="true"><div class="scene-anchor" data-paper-anchor><PaperJourney inline-scene="badminton" :motion="motion" :locale="locale" /></div></div>
      <div class="spread-copy badminton-card">
        <p class="eyebrow">02 / A DIFFERENT RHYTHM</p>
        <h2 id="play-title">{{ copy.sport }}</h2>
        <p class="section-description">{{ copy.sportBody }}</p>
        <div class="gallery-card court-note">
          <span class="frame-corner tl" aria-hidden="true"></span><span class="frame-corner tr" aria-hidden="true"></span><span class="frame-corner bl" aria-hidden="true"></span><span class="frame-corner br" aria-hidden="true"></span>
          <div class="card-plate-meta"><span>PLATE 04 · A</span><span>13.4M × 6.1M</span></div>
          <svg class="court-sketch" viewBox="0 0 360 156" fill="none" aria-hidden="true">
            <path d="M36 16h288v124H36zM66 16v124M294 16v124M36 44h288M36 112h288M180 16v124" />
            <path class="court-net" d="M36 78h288" />
            <path class="court-flight" d="M62 104 Q 180 6 294 64" />
            <circle class="court-origin" cx="62" cy="104" r="3.5" />
            <circle class="court-target" cx="294" cy="64" r="3" />
            <circle class="court-target-ring" cx="294" cy="64" r="7.5" />
          </svg>
          <p>{{ en ? 'Close the laptop. Play the next shot.' : '合上电脑，接好下一拍。' }}</p>
          <span>{{ en ? 'A little focus. A lot of joy.' : '专心一点，也尽兴一点。' }}</span>
        </div>
      </div>
    </section>

    <section id="journey" class="home-section story-spread art-right journey-section" data-paper-section="walk" aria-labelledby="journey-title">
      <span id="经历" class="anchor-alias"></span><span id="experience" class="anchor-alias"></span>
      <div class="scene-visual" aria-hidden="true"><div class="scene-anchor" data-paper-anchor><PaperJourney inline-scene="walk" :motion="motion" :locale="locale" /></div></div>
      <div class="spread-copy">
        <header class="section-heading" data-reveal><p class="eyebrow">03 / THE JOURNEY</p><h2 id="journey-title">{{ copy.journeyTitle }}</h2><p class="section-description">{{ copy.journeyIntro }}</p></header>
        <ProfileTimeline :locale="locale" /><p class="future-note">{{ copy.future }}</p>
      </div>
    </section>

    <section id="contact" class="home-section story-spread art-left contact-section" data-paper-section="chat" aria-labelledby="contact-title">
      <span id="联系我" class="anchor-alias"></span><span id="contact-me" class="anchor-alias"></span>
      <div class="scene-visual" aria-hidden="true"><div class="scene-anchor" data-paper-anchor><PaperJourney inline-scene="chat" :motion="motion" :locale="locale" /></div></div>
      <div class="spread-copy gallery-card contact-letter">
        <span class="frame-corner tl" aria-hidden="true"></span><span class="frame-corner tr" aria-hidden="true"></span><span class="frame-corner bl" aria-hidden="true"></span><span class="frame-corner br" aria-hidden="true"></span>
        <div class="card-plate-meta"><span>PLATE 06 · A</span><span>CORRESPONDENCE</span></div>
        <p class="eyebrow">04 / SAY HELLO</p><h2 id="contact-title">{{ copy.contactTitle }}</h2><p class="contact-intro">{{ copy.contactIntro }}</p>
        <a class="email-link" href="mailto:just@justin3go.com">just@justin3go.com <span aria-hidden="true">↗</span></a>
        <div class="social-links"><template v-for="(url, i) in socialUrls" :key="url"><ContactImageDialog v-if="i === 0 || i === 4" :src="url" :label="copy.social[i]" :en="en" /><a v-else :href="url" target="_blank" rel="noopener noreferrer">{{ copy.social[i] }} <span aria-hidden="true">↗</span></a></template></div>
        <p class="letter-signature">See you around,<br><span>Justin3go</span></p>
      </div>
    </section>

    <footer class="home-footer"><span>Justin3go <span class="footer-dot">·</span> {{ copy.motto }}</span><a class="vp-raw" href="#profile-top" @click="jumpTo($event, 'profile-top')">{{ copy.top }} ↑</a></footer>
    <PaperJourney :motion="motion" :locale="locale" />
  </main>
</template>

<style scoped>
.profile-home {
  --home-accent: var(--vp-c-brand-1);
  --paper-sheet: color-mix(in srgb, var(--vp-c-bg) 94%, var(--vp-c-brand-1) 6%);
  --paper-ink: var(--vp-c-text-1);
  --scene-size: min(560px, calc((100vw - 176px) / 2));
  --chapter-padding: 230px;
  --chapter-scroll-offset: calc(max(144px, calc(50vh - var(--scene-size) / 2 + 15px)) - var(--chapter-padding));
  width: min(calc(var(--vp-layout-max-width) - 64px), calc(100% - 64px)); margin: 0 auto; color: var(--paper-ink); scroll-margin-top: var(--vp-nav-height);
}
.profile-home *, .profile-home *::before, .profile-home *::after { box-sizing: border-box; }
.profile-home a { color: inherit; text-decoration: none; }
.profile-home a:focus-visible, .profile-home button:focus-visible { outline: 2px solid var(--home-accent); outline-offset: 5px; }
.profile-home p, .profile-home h1, .profile-home h2, .profile-home h3 { margin: 0; }
.home-hero { position: relative; display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 80px; min-height: clamp(680px, calc(100vh - var(--vp-nav-height) - 64px), 780px); padding: 40px 0 132px; }
.hero-copy { position: relative; z-index: 1; padding-left: 14px; }
.identity { display: flex; align-items: center; gap: 14px; margin-bottom: 32px; }
.identity img { width: 44px; height: 44px; padding: 2px; border: 1px solid var(--vp-c-divider); border-radius: 50%; background: var(--vp-c-bg); object-fit: cover; }
.identity p { font-size: 14px; font-weight: 600; color: var(--vp-c-text-1); line-height: 1.35; }.identity span { display: block; margin-top: 2px; color: var(--vp-c-text-2); font-size: 12px; letter-spacing: .01em; }
.hero-kicker { display: inline-flex; align-items: center; gap: 12px; margin-bottom: 20px !important; color: var(--vp-c-text-2); font: 11px/1.5 var(--vp-font-family-mono); letter-spacing: .08em; }
.hero-kicker::before { content: ''; width: 24px; height: 1px; background: var(--home-accent); flex-shrink: 0; }
.hero-copy h1 { font-size: clamp(44px, 5.2vw, 76px); line-height: 1.16; font-weight: 650; letter-spacing: -.045em; }
.hero-title-line { display: block; color: var(--vp-c-text-1); }
.hero-title-line.hero-accent { margin-top: 2px; color: var(--home-accent); }
@supports (background-clip: text) {
  .hero-title-line.hero-accent { background: linear-gradient(125deg, var(--vp-c-brand-1) 0%, var(--vp-c-brand-2) 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
}
.hero-statement { margin-top: 30px; padding-left: 18px; border-left: 2px solid color-mix(in srgb, var(--home-accent) 34%, var(--vp-c-divider)); }
.hero-copy .hero-intro { font-size: 18px; font-weight: 550; line-height: 1.5; letter-spacing: -.015em; color: var(--vp-c-text-1); }
.hero-copy .hero-detail { margin-top: 10px; max-width: 480px; font-size: 14px; line-height: 1.85; color: var(--vp-c-text-2); text-wrap: pretty; }
.is-english .hero-copy .hero-detail { max-width: 440px; }
.hero-links { display: flex; flex-wrap: wrap; align-items: center; gap: 24px; margin-top: 36px; }
.hero-links a { white-space: nowrap; }
.primary-link { position: relative; isolation: isolate; overflow: hidden; display: inline-flex; align-items: stretch; border: 1px solid var(--vp-c-text-1); border-radius: 0; background: var(--vp-c-text-1); color: var(--vp-c-bg) !important; font-size: 13px; font-weight: 550; letter-spacing: .04em; box-shadow: none; transition: border-color .3s cubic-bezier(.22,1,.36,1); }
.primary-link::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--home-accent); transform: scaleX(0); transform-origin: left; transition: transform .34s cubic-bezier(.22,1,.36,1); }
.primary-link:hover { border-color: var(--home-accent); }
.primary-link:hover::before { transform: scaleX(1); }
.primary-link .btn-label { display: inline-flex; align-items: center; padding: 12px 22px; }
.primary-link .btn-arrow { display: inline-flex; align-items: center; justify-content: center; padding: 0 15px; border-left: 1px solid color-mix(in srgb, var(--vp-c-bg) 22%, transparent); transition: transform .28s cubic-bezier(.22,1,.36,1), border-color .28s ease; }
.primary-link:hover .btn-arrow { border-left-color: color-mix(in srgb, var(--vp-c-bg) 35%, transparent); transform: translateX(2px); }
.text-link { position: relative; display: inline-flex; align-items: center; gap: 10px; padding: 12px 22px; border: 1px solid var(--vp-c-divider); border-radius: 0; background: var(--vp-c-bg); color: var(--vp-c-text-1); font-size: 13px; font-weight: 500; letter-spacing: .03em; box-shadow: none; transition: color .25s ease, border-color .25s ease; }
.btn-corner { position: absolute; width: 7px; height: 7px; border: 0 solid var(--home-accent); opacity: 0; transform: scale(.8); pointer-events: none; transition: opacity .24s ease, transform .24s cubic-bezier(.22,1,.36,1); }
.btn-corner.tl { top: -1px; left: -1px; border-top-width: 1.5px; border-left-width: 1.5px; transform-origin: top left; }
.btn-corner.tr { top: -1px; right: -1px; border-top-width: 1.5px; border-right-width: 1.5px; transform-origin: top right; }
.btn-corner.bl { bottom: -1px; left: -1px; border-bottom-width: 1.5px; border-left-width: 1.5px; transform-origin: bottom left; }
.btn-corner.br { bottom: -1px; right: -1px; border-bottom-width: 1.5px; border-right-width: 1.5px; transform-origin: bottom right; }
.text-link:hover { color: var(--home-accent); border-color: color-mix(in srgb, var(--home-accent) 32%, var(--vp-c-divider)); }
.text-link:hover .btn-corner { opacity: 1; transform: scale(1); }
.text-link .btn-arrow { transition: transform .24s cubic-bezier(.22,1,.36,1); }
.text-link:hover .btn-arrow { transform: translate(2px, -2px); }
.hero-art { position: relative; justify-self: center; isolation: isolate; }
.scene-anchor { width: var(--scene-size); aspect-ratio: 600 / 780; margin-inline: auto; }
@media (min-width: 860px) { .hero-art.scene-anchor { aspect-ratio: 600 / 650; } }
.hero-gallery-mat { position: absolute; inset: 3% 8% 6.5% 8%; border: 1px solid color-mix(in srgb, var(--vp-c-divider) 90%, transparent); border-radius: 0; background: radial-gradient(70% 62% at 50% 44%, color-mix(in srgb, var(--home-accent) 7%, var(--vp-c-bg)) 0%, color-mix(in srgb, var(--vp-c-bg-soft) 74%, var(--vp-c-bg)) 68%, var(--vp-c-bg) 100%); }
.hero-gallery-mat::before { content: ''; position: absolute; inset: 10px; border: 1px solid color-mix(in srgb, var(--vp-c-divider) 50%, transparent); pointer-events: none; background-image: radial-gradient(color-mix(in srgb, var(--home-accent) 16%, transparent) 1px, transparent 1px); background-size: 24px 24px; background-position: center; opacity: .45; }
.gallery-corner { position: absolute; width: 10px; height: 10px; border: 0 solid color-mix(in srgb, var(--home-accent) 55%, var(--vp-c-divider)); }
.gallery-corner.tl { top: -1px; left: -1px; border-top-width: 1.5px; border-left-width: 1.5px; }
.gallery-corner.tr { top: -1px; right: -1px; border-top-width: 1.5px; border-right-width: 1.5px; }
.gallery-corner.bl { bottom: -1px; left: -1px; border-bottom-width: 1.5px; border-left-width: 1.5px; }
.gallery-corner.br { bottom: -1px; right: -1px; border-bottom-width: 1.5px; border-right-width: 1.5px; }
.gallery-meta-top { position: absolute; top: 20px; left: 22px; right: 22px; display: flex; justify-content: space-between; align-items: center; font: 9.5px/1 var(--vp-font-family-mono); letter-spacing: .14em; color: var(--vp-c-text-3); }
.gallery-watermark { position: absolute; top: 34px; left: 20px; font-size: clamp(92px, 11vw, 148px); line-height: .95; font-weight: 900; color: transparent; -webkit-text-stroke: 1px color-mix(in srgb, var(--home-accent) 18%, var(--vp-c-divider)); opacity: .55; user-select: none; pointer-events: none; }
:global(.dark) .gallery-watermark { -webkit-text-stroke-color: color-mix(in srgb, var(--home-accent) 28%, var(--vp-c-divider)); opacity: .75; }
.hero-footnote { position: absolute; left: 0; right: 0; bottom: 20px; display: flex; justify-content: space-between; align-items: center; padding-top: 14px; border-top: 1px solid color-mix(in srgb, var(--vp-c-divider) 75%, transparent); font-size: 11px; color: var(--vp-c-text-2); }.hero-footnote span:first-child { font: 10px var(--vp-font-family-mono); letter-spacing: .14em; color: var(--vp-c-text-3); }
.section-nav { position: sticky; top: var(--vp-nav-height); z-index: 20; display: grid; grid-template-columns: 1fr auto 1fr; gap: 24px; align-items: center; min-height: 64px; padding-block: 8px; isolation: isolate; }
/* Extend the opaque navigation surface without widening its content or scroll area. */
.section-nav::before { content: ''; position: absolute; inset: 0; z-index: -1; background: var(--vp-c-bg); border-top: 1px solid var(--vp-c-divider); border-bottom: 1px solid var(--vp-c-divider); box-shadow: 0 0 0 100vmax var(--vp-c-bg); clip-path: inset(0 -100vmax); pointer-events: none; }
.chapter-caption { display: flex; align-items: center; gap: 10px; color: var(--vp-c-text-3); font: 10px var(--vp-font-family-mono); letter-spacing: .12em; }
.chapter-cut { width: 14px; height: 1px; background: var(--home-accent); border: 0; transform: none; }
.section-links { display: flex; align-items: center; gap: 12px; }
.section-links a { position: relative; display: flex; align-items: center; gap: 8px; padding: 8px 14px; border: 0; border-radius: 0; background: transparent; font-size: 12.5px; color: var(--vp-c-text-2); white-space: nowrap; transition: color .2s ease; }
.section-links a::after { content: ''; position: absolute; left: 14px; right: 14px; bottom: 0; height: 1.5px; background: var(--home-accent); transform: scaleX(0); transform-origin: center; transition: transform .25s cubic-bezier(.22,1,.36,1); }
.section-links a:hover { color: var(--vp-c-text-1); background: transparent; }
.section-links a[aria-current] { color: var(--home-accent); font-weight: 550; background: transparent; border: 0; }
.section-links a[aria-current]::after { transform: scaleX(1); }
.nav-number { font: 10px var(--vp-font-family-mono); font-variant-numeric: tabular-nums; opacity: .6; }
.section-links a[aria-current] .nav-number { opacity: 1; }
.journal-link { justify-self: end; display: flex; align-items: center; gap: 7px; font-size: 11px; color: var(--vp-c-text-2); padding: 10px 0 10px 10px; white-space: nowrap; }.journal-link:hover { color: var(--home-accent); }.journal-link span { font-size: 12px; }
.home-section { position: relative; padding: var(--chapter-padding) 0; scroll-margin-top: var(--chapter-scroll-offset); }
.home-section + .home-section::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px; background: var(--vp-c-divider); transform: none; opacity: .7; }
.story-spread { display: grid; grid-template-columns: minmax(0, var(--scene-size)) minmax(0, 1fr); gap: 32px; min-height: 880px; align-items: start; }
.scene-visual { position: sticky; top: max(144px, calc(50vh - var(--scene-size) / 2 + 15px)); align-self: start; height: calc(var(--scene-size) * 1.3 + 76px); }
.art-left .scene-visual { grid-column: 1; grid-row: 1; }.art-left .spread-copy { grid-column: 2; grid-row: 1; }
.art-right { grid-template-columns: minmax(0, 1fr) minmax(0, var(--scene-size)); }
.art-right .scene-visual { grid-column: 2; grid-row: 1; }.art-right .spread-copy { grid-column: 1; grid-row: 1; }
.spread-copy { min-width: 0; position: relative; }
.profile-home .eyebrow { margin-bottom: 18px; color: var(--home-accent); font: 10px var(--vp-font-family-mono); letter-spacing: .09em; }
.profile-home h2 { font-size: clamp(28px, 3vw, 43px); letter-spacing: -.04em; line-height: 1.4; font-weight: 550; }
.section-heading { margin-bottom: 35px; }.section-description { max-width: 520px; font-size: 15px; line-height: 1.95; color: var(--vp-c-text-2); margin-top: 21px !important; text-wrap: pretty; }
.gallery-card { position: relative; background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); border-radius: 0; box-shadow: none; }
.frame-corner { position: absolute; width: 9px; height: 9px; border: 0 solid color-mix(in srgb, var(--home-accent) 50%, var(--vp-c-divider)); pointer-events: none; }
.frame-corner.tl { top: -1px; left: -1px; border-top-width: 1.5px; border-left-width: 1.5px; }
.frame-corner.tr { top: -1px; right: -1px; border-top-width: 1.5px; border-right-width: 1.5px; }
.frame-corner.bl { bottom: -1px; left: -1px; border-bottom-width: 1.5px; border-left-width: 1.5px; }
.frame-corner.br { bottom: -1px; right: -1px; border-bottom-width: 1.5px; border-right-width: 1.5px; }
.card-plate-meta { display: flex; justify-content: space-between; align-items: center; padding-bottom: 14px; margin-bottom: 18px; border-bottom: 1px solid color-mix(in srgb, var(--vp-c-divider) 65%, transparent); font: 9.5px/1 var(--vp-font-family-mono); letter-spacing: .14em; color: var(--vp-c-text-3); }
.life-card { padding: 20px 22px 26px; transform: none; }
.landscape-print { position: relative; margin-bottom: 22px; padding-bottom: 10px; background: var(--vp-c-bg-soft); border: 1px solid color-mix(in srgb, var(--vp-c-divider) 80%, transparent); border-radius: 0; }
.landscape-print svg { display: block; width: 100%; }
.landscape-print .sky-field { fill: color-mix(in srgb, var(--home-accent) 5%, var(--vp-c-bg)); }
.landscape-print .thirds { stroke: color-mix(in srgb, var(--vp-c-text-3) 55%, transparent); }
.landscape-print .sun-core { fill: color-mix(in srgb, var(--home-accent) 30%, var(--vp-c-bg)); }
.landscape-print .sun-ring { stroke: color-mix(in srgb, var(--home-accent) 55%, var(--vp-c-divider)); stroke-width: 1; }
.landscape-print .focus-mark { stroke: color-mix(in srgb, var(--vp-c-text-1) 55%, transparent); stroke-width: 1; }
.landscape-print .horizon-back { fill: color-mix(in srgb, var(--home-accent) 12%, var(--vp-c-bg)); }
.landscape-print .horizon-front { fill: color-mix(in srgb, var(--home-accent) 22%, var(--vp-c-bg)); }
.landscape-exif { display: flex; justify-content: space-between; gap: 12px; padding: 10px 12px 0; color: var(--vp-c-text-3); font: 8px var(--vp-font-family-mono); letter-spacing: .08em; }
.life-card .eyebrow { margin-bottom: 9px; }.life-card h3 { font-size: 25px; line-height: 1.5; font-weight: 550; letter-spacing: -.03em; }.life-description { margin-top: 12px !important; font-size: 14px; line-height: 1.9; color: var(--vp-c-text-2); }
.margin-note { margin: 28px 0 0 !important; padding-left: 16px; border-left: 2px solid color-mix(in srgb, var(--home-accent) 30%, var(--vp-c-divider)); font-size: 13.5px; line-height: 1.9; color: var(--vp-c-text-2); }
.play-section .spread-copy { padding-top: 42px; }
.court-note { margin-top: 36px; padding: 24px 24px 22px; transform: none; clip-path: none; }
.court-sketch { display: block; width: 100%; max-height: 170px; padding: 14px; margin-bottom: 18px; background: color-mix(in srgb, var(--vp-c-bg-soft) 70%, var(--vp-c-bg)); border: 1px solid color-mix(in srgb, var(--vp-c-divider) 65%, transparent); stroke: var(--home-accent); stroke-width: 1; opacity: .85; }
.court-net { stroke-width: 1.5; }
.court-flight { stroke-width: 1.25; stroke-dasharray: 3 4; }
.court-target { fill: var(--home-accent); }
.court-note p { font-size: 16px; margin-top: 0; line-height: 1.6; }.court-note > p + span { font-size: 12px; color: var(--vp-c-text-2); line-height: 2; }
.future-note { font-size: 12px; line-height: 1.9; color: var(--vp-c-text-2); margin-top: 32px !important; padding-left: 16px; border-left: 2px solid color-mix(in srgb, var(--home-accent) 30%, var(--vp-c-divider)); }
.contact-section { min-height: 900px; }
.contact-letter { padding: 30px 36px 34px; }
.contact-section h2 { font-size: clamp(29px, 3vw, 43px); }
.contact-intro { font-size: 14px; line-height: 1.9; color: var(--vp-c-text-2); margin-top: 21px !important; }
.email-link { position: relative; display: inline-flex; align-items: center; gap: 16px; font-size: clamp(22px, 2.6vw, 38px); letter-spacing: -.055em; margin-top: 28px; border-bottom: 1px solid var(--vp-c-divider); padding-bottom: 8px; white-space: nowrap; transition: color .24s ease; }
.email-link::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 1.5px; background: var(--home-accent); transform: scaleX(0); transform-origin: left; transition: transform .32s cubic-bezier(.22,1,.36,1); }
.email-link:hover { color: var(--home-accent); }
.email-link:hover::after { transform: scaleX(1); }
.email-link span { font-size: .8em; transition: transform .24s cubic-bezier(.22,1,.36,1); }
.email-link:hover span { transform: translate(2px, -2px); }
.social-links { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 26px; font-size: 12.5px; color: var(--vp-c-text-2); }
.social-links a { position: relative; display: inline-flex; align-items: center; gap: 4px; padding: 8px 14px; border: 1px solid var(--vp-c-divider); border-radius: 0; background: var(--vp-c-bg); color: var(--vp-c-text-2); transition: color .22s ease, border-color .22s ease; }
.social-links a::before, .social-links a::after { content: ''; position: absolute; width: 6px; height: 6px; border: 0 solid var(--home-accent); opacity: 0; transform: scale(.8); pointer-events: none; transition: opacity .22s ease, transform .24s cubic-bezier(.22,1,.36,1); }
.social-links a::before { top: -1px; left: -1px; border-top-width: 1.5px; border-left-width: 1.5px; transform-origin: top left; }
.social-links a::after { bottom: -1px; right: -1px; border-bottom-width: 1.5px; border-right-width: 1.5px; transform-origin: bottom right; }
.social-links a:hover { color: var(--home-accent); border-color: color-mix(in srgb, var(--home-accent) 32%, var(--vp-c-divider)); background: var(--vp-c-bg); }
.social-links a:hover::before, .social-links a:hover::after { opacity: 1; transform: scale(1); }
.social-links span { margin-left: 3px; opacity: .6; }
.letter-signature { font-size: 13px; line-height: 1.8; margin-top: 36px !important; color: var(--vp-c-text-2); }.letter-signature span { font-family: "Niconne", "SourceHanSerifCN", serif; font-size: 28px; color: var(--home-accent); }
.home-footer { display: flex; justify-content: space-between; gap: 20px; border-top: 1px solid var(--vp-c-divider); padding: 26px 0 35px; font-size: 10px; color: var(--vp-c-text-2); }.home-footer a:hover { color: var(--home-accent); }.footer-dot { padding: 0 7px; }.anchor-alias { position: absolute; top: 0; scroll-margin-top: var(--chapter-scroll-offset); }.home-hero .anchor-alias { scroll-margin-top: var(--vp-nav-height); }
.profile-home :deep(.has-arrived) { animation: home-arrive .7s cubic-bezier(.2,.7,.2,1) both; }@keyframes home-arrive { from { opacity: .35; translate: 0 20px; } to { opacity: 1; translate: 0 0; } }
.motion-off :deep(*), .motion-off :deep(*::before), .motion-off :deep(*::after) { animation: none !important; transition: none !important; }
.is-english .hero-copy h1 { font-size: clamp(38px, 4.5vw, 66px); }
/* Short text and narrow portraits compose as one centered spread. */
@media (min-width: 1100px) {
  .home-hero, .journey-section { grid-template-columns: minmax(0, 520px) var(--scene-size); justify-content: center; column-gap: 48px; }
  .home-hero .hero-copy { padding-left: 0; }
}
@media (max-width: 1099px) and (min-width: 860px) {
  .profile-home { width: calc(100% - 64px); --scene-size: calc((100vw - 104px) / 2); --chapter-padding: 180px; }.home-hero { gap: 40px; }.story-spread { gap: 24px; }.home-hero { min-height: 680px; padding-top: 38px; padding-bottom: 124px; }.hero-copy { padding-left: 0; }.hero-copy h1 { font-size: 46px; }.is-english .hero-copy h1 { font-size: 40px; }.hero-kicker { font-size: 10px; }.hero-copy .hero-intro { font-size: 16px; }.hero-copy .hero-detail { font-size: 13.5px; }.hero-links { margin-top: 28px; }.story-spread { min-height: 760px; }.profile-home h2 { font-size: 30px; }.section-description { font-size: 14px; }.contact-letter { padding: 36px 23px 28px; }.email-link { font-size: 25px; gap: 10px; }
}
@media (max-width: 859px) {
  .profile-home { width: calc(100% - 40px); --scene-size: min(440px, calc(100vw - 40px)); }.home-hero { display: flex; flex-direction: column; align-items: stretch; padding: 34px 0 52px; gap: 0; min-height: 0; }.hero-copy { padding-left: 0; }.identity { margin-bottom: 26px; }.hero-kicker { font-size: 9.5px; gap: 10px; margin-bottom: 17px !important; }.hero-kicker::before { width: 18px; }.hero-copy h1 { font-size: clamp(44px, 10vw, 68px); }.is-english .hero-copy h1 { font-size: clamp(38px, 8.7vw, 58px); }.hero-statement { margin-top: 24px; padding-left: 14px; }.hero-copy .hero-intro { font-size: 16px; }.hero-copy .hero-detail { max-width: 430px; font-size: 13.5px; line-height: 1.8; }.hero-links { margin-top: 26px; gap: 18px; }.hero-art { margin: 28px auto 110px; flex-shrink: 0; }.hero-gallery-mat { inset: 4% 5% 6% 5%; }.gallery-watermark { top: 30px; font-size: clamp(84px, 26vw, 120px); }.gallery-meta-top { top: 18px; left: 18px; right: 18px; }.hero-footnote { bottom: 18px; font-size: 10px; gap: 18px; padding-top: 12px; }.hero-footnote span:last-child { text-align: right; }.hero-footnote span:first-child { font-size: 9px; letter-spacing: .1em; }
  .section-nav { min-height: 53px; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; }.chapter-caption { display: none; }.section-links { gap: 4px; justify-content: space-between; }.section-links a { font-size: 11px; padding: 7px 8px; gap: 5px; }.section-links a::after { left: 8px; right: 8px; }.nav-number { display: none; }.journal-link { font-size: 10px; gap: 5px; }
  .story-spread { display: flex; flex-direction: column; min-height: 0; gap: 0; }.story-spread > .spread-copy { width: 100%; }.scene-visual { display: block; position: relative; top: auto; order: 1; width: 100%; height: auto; margin-top: 28px; }.scene-visual .scene-anchor { width: min(100%, 440px); height: auto; margin-inline: auto; }.home-section { padding: 66px 0; scroll-margin-top: 132px; }.anchor-alias { scroll-margin-top: 132px; }.profile-home h2 { font-size: 28px; }.section-heading { margin-bottom: 27px; }.section-description { font-size: 14px; margin-top: 18px !important; max-width: 600px; }.profile-home .eyebrow { font-size: 9px; margin-bottom: 15px; }.life-card { max-width: 560px; padding: 14px 17px 22px; margin: 0 auto; }.life-card h3 { font-size: 23px; }.landscape-print { margin-bottom: 19px; }.margin-note { margin-top: 26px !important; }.play-section .spread-copy { padding-top: 0; }.court-note { padding: 24px 22px; margin-top: 30px; }.contact-letter { padding: 32px 23px 27px; }.contact-section h2 { font-size: 28px; }.email-link { font-size: clamp(21px, 6.5vw, 34px); gap: 12px; }.home-footer { font-size: 9px; }.footer-dot { padding: 0 3px; }
}
@media (max-width: 380px) { .section-links { gap: 2px; }.section-links a { padding-inline: 6px; }.section-links a::after { left: 6px; right: 6px; }.journal-link { font-size: 9px; white-space: nowrap; }.hero-copy h1 { font-size: 40px; }.is-english .hero-copy h1 { font-size: 34px; }.hero-kicker { font-size: 8.5px; letter-spacing: .06em; }.hero-copy .hero-intro { font-size: 14px; }.primary-link { font-size: 12.5px; }.primary-link .btn-label { padding: 11px 16px; }.primary-link .btn-arrow { padding: 0 11px; }.text-link { padding: 11px 14px; font-size: 12.5px; }.hero-links { gap: 14px; }.hero-links a { white-space: nowrap; }.gallery-watermark { font-size: 76px; }.contact-letter { padding-inline: 16px; }.email-link { font-size: 21px; } }
@media (prefers-reduced-motion: reduce) { .profile-home :deep(*), .profile-home :deep(*::before), .profile-home :deep(*::after) { animation: none !important; transition: none !important; } }
</style>
<style>
.portfolio-page .VPLocalNav { display: none; }
@media (max-width: 959px) { .portfolio-page .VPNav { position: sticky; top: 0; } }
</style>
