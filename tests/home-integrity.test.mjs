import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { compileStyle, parse } from 'vue/compiler-sfc'
import { clampStageStops, stageShot } from '../docs/.vitepress/theme/components/paperStage.ts'

test('scoped theme styles never compile dark overrides into a bare global .dark rule', () => {
  const dir = join(process.cwd(), 'docs/.vitepress/theme/components')
  const vueFiles = readdirSync(dir).filter(file => file.endsWith('.vue'))
  assert.ok(vueFiles.length > 0)

  for (const file of vueFiles) {
    const source = readFileSync(join(dir, file), 'utf8')
    const { descriptor } = parse(source, { filename: file })
    for (const [index, block] of descriptor.styles.entries()) {
      if (!block.scoped) continue
      const compiled = compileStyle({
        source: block.content,
        filename: `${file}#style-${index}`,
        id: 'data-v-test1234',
        scoped: true,
      })
      assert.deepEqual(compiled.errors, [], `${file} scoped style failed to compile`)
      const bareDarkRule = /(?:^|[}\s,])\.dark\s*(?:,|\{)/m
      assert.equal(
        bareDarkRule.test(compiled.code),
        false,
        `${file} produced a bare global .dark selector:\n${compiled.code}`,
      )
    }
  }
})

test('clampStageStops clamps only unreachable trailing stops while preserving monotonicity', () => {
  const stops = [0, 900, 2800, 4100, 5400, 7000]

  // Reachable stops are returned unchanged.
  assert.deepEqual(clampStageStops(stops, 8000), stops)

  // Only the unreachable closing stop is clamped; earlier chapter stops do not drift.
  assert.deepEqual(clampStageStops(stops, 6600), [0, 900, 2800, 4100, 5400, 6600])

  // Multiple unreachable trailing stops remain strictly increasing and valid for stageShot.
  const tallClamped = clampStageStops(stops, 5200)
  assert.deepEqual(tallClamped, [0, 900, 2800, 4100, 5199, 5200])
  for (let i = 1; i < tallClamped.length; i += 1) {
    assert.ok(tallClamped[i] > tallClamped[i - 1], `stop ${i} must be strictly greater than stop ${i - 1}`)
  }
  assert.deepEqual(stageShot(5200, tallClamped, 900, true), { from: 5, to: 5, mix: 0 })
  assert.deepEqual(stageShot(2800, tallClamped, 900, true), { from: 2, to: 2, mix: 0 })
})
