<template>
	<div class="profile-projects" :class="{ 'is-motion-disabled': !props.motion || reducedMotion }">
		<div class="profile-project-grid">
			<a
				v-for="(project, index) in cardProjects"
				:key="project.name"
				class="profile-project-card"
				:href="project.url"
				target="_blank"
				rel="noopener noreferrer"
			>
				<div class="profile-project-media" @pointermove="handlePointerMove" @pointerleave="resetPointer">
					<img :src="withBase(project.image)" :alt="`${project.name} ${previewLabel}`" width="1200" height="675" loading="lazy" />
				</div>
				<div class="profile-project-copy">
					<div class="profile-project-caption" aria-hidden="true"><span class="profile-project-number">{{ String(index + 1).padStart(2, "0") }}</span><span class="profile-project-domain">{{ project.domain }}</span></div>
					<div class="profile-project-title">
						<strong>{{ project.name }}</strong>
						<span aria-hidden="true">↗</span>
					</div>
					<p>{{ project.description }}</p>
				</div>
			</a>
		</div>
		<section class="profile-more-projects" aria-labelledby="more-projects-title">
			<h3 id="more-projects-title">{{ props.locale === 'en' ? 'More projects' : '更多项目' }}</h3>
			<ul class="profile-project-list">
				<li v-for="project in textProjects" :key="project.name">
					<a class="profile-project-row" :href="project.url" target="_blank" rel="noopener noreferrer">
						<span class="profile-project-row-copy">
							<span class="profile-project-row-name"><strong>{{ project.name }}</strong><span class="profile-project-row-arrow" aria-hidden="true">↗</span></span>
							<span class="profile-project-row-description">{{ project.description }}</span>
						</span>
					</a>
				</li>
			</ul>
		</section>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { withBase } from "vitepress";

const props = withDefaults(defineProps<{ locale?: "zh" | "en"; motion?: boolean }>(), {
	locale: "zh",
	motion: true,
});

const baseProjects = [
	{ name: "Turbo0", domain: "turbo0.com", url: "https://turbo0.com", image: "/projects/turbo0-home.jpg" },
	{ name: "HUNT0", domain: "hunt0.com", url: "https://hunt0.com", image: "/projects/hunt0-home.jpg" },
	{ name: "Mux0", domain: "mux0.com", url: "https://mux0.com", image: "/projects/mux0.jpg" },
	{ name: "Input0", domain: "input0.com", url: "https://input0.com", image: "/projects/input0.jpg" },
	{ name: "FAV0", domain: "fav0.com", url: "https://fav0.com/", image: "/projects/fav0.jpg" },
	{ name: "FindHarness", domain: "findharness.com", url: "https://findharness.com/", image: "/projects/findharness.jpg" },
	{ name: "Edit0", domain: "edit0.com", url: "https://edit0.com", image: "/projects/edit0-home.jpg" },
	{ name: "心之链 · Xin2link", domain: "xin2.link", url: "https://xin2.link", image: "/projects/xin2link-home.jpg" },
	{ name: "Template0", domain: "template0.com", url: "https://template0.com", image: "/projects/template0-home.jpg" },
	{ name: "PDFuck", domain: "pdfuck.com", url: "https://pdfuck.com", image: "/projects/pdfuck-home.jpg" },
];

const zhDescriptions = [
	"面向内容创作者的工具与资源导航站。",
	"支持 AI 提交与声望系统的产品发布平台。",
	"支持工作区、标签页与分屏，并实时显示 AI Agent 状态的原生 macOS 终端。",
	"集本地语音转写、AI 润色与自动粘贴于一体的 macOS 语音输入工具。",
	"每日精选 AI 新闻、模型发布与行业动态。",
	"发现、筛选并获取 DeepSeek-Harness 插件安装命令的导航站。",
	"支持版本管理与对话式操作的 AI 图像编辑器。",
	"基于换位思考、AI 分析与可视化对比的心理问卷小程序。",
	"近千份免费前端模板，可按用途、技术栈与预览图筛选。",
	"40+ 纯浏览器运行、注重隐私的免费 PDF 工具。",
];

const enDescriptions = [
	"A curated directory of tools and resources for content creators.",
	"A product launchpad with AI-assisted submissions and a reputation system.",
	"A native macOS terminal with workspaces, tabs, splits, and live AI agent status.",
	"A macOS voice input tool with local transcription, AI text refinement, and automatic pasting.",
	"A daily selection of AI news, model releases, and industry updates.",
	"A directory to discover and filter DeepSeek-Harness plugins and find install commands.",
	"A conversational AI image editor with version management.",
	"A psychological questionnaire mini program using empathy, AI analysis, and visual comparison.",
	"Nearly a thousand free front-end templates, filterable by use case, stack, and preview.",
	"40+ free, privacy-focused PDF tools that run entirely in the browser.",
];

const projects = computed(() => {
	const descriptions = props.locale === "en" ? enDescriptions : zhDescriptions;
	return baseProjects.map((project, index) => ({ ...project, description: descriptions[index] }));
});

const textProjectDomains = ["xin2.link", "template0.com", "pdfuck.com", "fav0.com"];
const cardProjects = computed(() => projects.value.filter((project) => !textProjectDomains.includes(project.domain)));
const textProjects = computed(() => projects.value
	.filter((project) => textProjectDomains.includes(project.domain))
	.sort((a, b) => textProjectDomains.indexOf(a.domain) - textProjectDomains.indexOf(b.domain)));

const previewLabel = computed(() => (props.locale === "en" ? "project preview" : "项目预览图"));

const reducedMotion = ref(false);
let motionQuery: MediaQueryList | undefined;

function syncMotionPreference() {
	reducedMotion.value = motionQuery?.matches ?? false;
}

function handlePointerMove(event: PointerEvent) {
	if (!props.motion || reducedMotion.value || (event.pointerType && event.pointerType !== "mouse")) return;
	const media = event.currentTarget as HTMLElement | null;
	if (!media) return;

	const bounds = media.getBoundingClientRect();
	if (!bounds.width || !bounds.height) return;

	const x = Math.max(-0.5, Math.min(0.5, (event.clientX - bounds.left) / bounds.width - 0.5));
	const y = Math.max(-0.5, Math.min(0.5, (event.clientY - bounds.top) / bounds.height - 0.5));
	media.style.setProperty("--project-tilt-x", `${(-y * 6).toFixed(2)}deg`);
	media.style.setProperty("--project-tilt-y", `${(x * 6).toFixed(2)}deg`);
	media.style.setProperty("--project-shift-x", `${(x * 4).toFixed(2)}px`);
	media.style.setProperty("--project-shift-y", `${(y * 4).toFixed(2)}px`);
	media.style.setProperty("--project-scale", "1.018");
}

function resetPointer(event: PointerEvent) {
	const media = event.currentTarget as HTMLElement | null;
	if (!media) return;
	media.style.removeProperty("--project-tilt-x");
	media.style.removeProperty("--project-tilt-y");
	media.style.removeProperty("--project-shift-x");
	media.style.removeProperty("--project-shift-y");
	media.style.removeProperty("--project-scale");
}

onMounted(() => {
	motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
	syncMotionPreference();
	motionQuery.addEventListener("change", syncMotionPreference);
});

onUnmounted(() => {
	motionQuery?.removeEventListener("change", syncMotionPreference);
});
</script>

<style scoped>
.profile-projects {
  width: 100%; max-width: 720px; margin: 36px auto 40px;
}
.profile-project-grid {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 20px;
}
.profile-more-projects { margin: 42px 6px 0; }
.profile-more-projects h3 {
  display: flex; align-items: center; gap: 10px; margin: 0 0 18px; padding-bottom: 10px;
  border-bottom: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-1); font-size: 15px; font-weight: 600; line-height: 1.5; letter-spacing: .01em;
}
.profile-more-projects h3::before {
  content: ''; flex: 0 0 auto; width: 12px; height: 1px; background: var(--vp-c-brand-1);
}
.profile-project-list { display: grid; gap: 0; list-style: none; margin: 0; padding: 0; }
.profile-project-list > li { margin: 0; padding: 0; }
.profile-project-row {
  display: block; padding: 13px 0;
  border-bottom: 1px solid color-mix(in srgb, var(--vp-c-divider) 65%, transparent);
  color: var(--vp-c-text-1); text-decoration: none !important;
  transition: border-color .2s ease;
}
.profile-project-row-copy { min-width: 0; display: block; font-size: 13px; line-height: 1.95; }
.profile-project-row-name { display: inline-flex; align-items: baseline; gap: 6px; margin-right: 12px; }
.profile-project-row strong {
  font-size: 14px; font-weight: 600; line-height: 1.65;
  text-decoration: none; transition: color .2s ease;
}
.profile-project-row-description { color: var(--vp-c-text-2); }
.profile-project-row-arrow { font-size: 12px; color: var(--vp-c-brand-1); }
.profile-project-row:hover { border-bottom-color: color-mix(in srgb, var(--vp-c-brand-1) 45%, var(--vp-c-divider)); }
.profile-project-row:hover strong, .profile-project-row:hover .profile-project-row-arrow { color: var(--vp-c-brand-1); }
.profile-project-row:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 3px; }
.profile-project-card {
  display: flex; flex-direction: column; min-width: 0;
  background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); border-radius: 2px;
  padding: 0; color: var(--vp-c-text-1); cursor: pointer; text-decoration: none !important;
  overflow: hidden; transition: border-color .2s ease, background-color .2s ease;
}
.profile-project-card:hover {
  border-color: color-mix(in srgb, var(--vp-c-brand-1) 50%, var(--vp-c-divider));
  background: color-mix(in srgb, var(--vp-c-brand-1) 2.5%, var(--vp-c-bg));
  transform: none; filter: none; box-shadow: none;
}
.profile-project-card:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 5px; }
.profile-project-media {
  position: relative; overflow: hidden; background: var(--vp-c-bg-soft); border-bottom: 1px solid var(--vp-c-divider);
  --project-tilt-x: 0deg; --project-tilt-y: 0deg; --project-shift-x: 0px; --project-shift-y: 0px; --project-scale: 1;
}
.profile-project-media > img {
  display: block; width: 100%; aspect-ratio: 16 / 9; margin: 0; border: 0; border-radius: 0; object-fit: cover; cursor: inherit;
  transform: perspective(900px) rotateX(var(--project-tilt-x)) rotateY(var(--project-tilt-y)) translate3d(var(--project-shift-x), var(--project-shift-y), 0) scale(var(--project-scale));
  transform-origin: center; transition: transform 240ms cubic-bezier(.22,1,.36,1);
}
.profile-project-copy { display: flex; flex: 1; flex-direction: column; padding: 16px 18px 18px; }
.profile-project-caption { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; color: var(--vp-c-text-2); font: 10px/1.4 var(--vp-font-family-mono); letter-spacing: .02em; }
.profile-project-number { flex: 0 0 auto; color: var(--vp-c-brand-1); font-variant-numeric: tabular-nums; border-right: 1px solid var(--vp-c-divider); padding-right: 8px; }
.profile-project-domain { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.profile-project-title { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.profile-project-title strong { font-size: 15px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.profile-project-title span { flex: 0 0 auto; font-size: 16px; color: var(--vp-c-brand-1); transition: transform .2s ease; }
.profile-project-card:hover .profile-project-title strong { color: var(--vp-c-brand-1); }
.profile-project-card:hover .profile-project-title span { transform: translate(2px, -2px); }
.profile-project-copy p { margin: 9px 0 0; font-size: 13px; line-height: 1.75; color: var(--vp-c-text-2); }
.profile-projects.is-motion-disabled .profile-project-media > img { transform: none; transition: none; }
.profile-projects.is-motion-disabled .profile-project-card { transition: none; }
@media (prefers-reduced-motion: reduce) { .profile-project-media > img { transform: none; transition: none; }.profile-project-card { transition: none; } }
@media (max-width: 640px) {
  .profile-projects { max-width: none; }
  .profile-project-grid { grid-template-columns: 1fr; gap: 20px; }
  .profile-more-projects { margin: 34px 4px 0; }
  .profile-more-projects h3 { margin-bottom: 16px; font-size: 14.5px; }
  .profile-project-row { padding: 12px 0; }
  .profile-project-row-description { display: block; margin-top: 4px; }
  .profile-project-copy { padding: 16px 16px 18px; }
}
</style>
