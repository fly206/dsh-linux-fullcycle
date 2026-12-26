/**
 * Host half of @fly206/dsh-linux-fullcycle.
 *
 * Registers the eight stage skills bundled in ./skills with ctx.skills so the
 * linux-fullcycle agent preset can load them in any workspace, independent of
 * the workspace's .dsh/skills or .agents/skills directories.
 *
 * The bundle patch (cordis.patch.yml) separately inserts the preset row
 * `preset-linux-fullcycle` via @deepseek-ai/dsh-agent-preset; this module only
 * provides the packaged skills.
 */
import { readFile } from 'node:fs/promises'
import { isAbsolute, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Standard precedence rank for packaged skill providers (matches @deepseek-ai/dsh-skill BUNDLED_SKILL_RANK). */
const BUNDLED_SKILL_RANK = 600

export const name = '@fly206/dsh-linux-fullcycle'
export const inject = ['skills']

/** Bundled skill directory names; frontmatter `name` matches each directory name. */
const SKILL_IDS = [
  'lf-pipeline',
  'lf-requirements',
  'lf-research',
  'lf-prototype',
  'lf-coding',
  'lf-testing',
  'lf-tuning',
  'lf-deploy',
]

/**
 * Minimal frontmatter reader for our single-line `name:` and `description:` fields.
 * Only used on packaged, trusted SKILL.md files.
 */
function parseSkillFrontmatter(raw, path) {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(raw)
  if (frontmatter?.[1] === undefined) {
    throw new Error(`linux-fullcycle: ${path} has no YAML frontmatter`)
  }
  const fields = {}
  for (const line of frontmatter[1].split(/\r?\n/u)) {
    const m = /^([A-Za-z_]+):\s*(.*)$/u.exec(line)
    if (!m) continue
    let value = m[2].trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    fields[m[1]] = value
  }
  if (typeof fields.name !== 'string' || fields.name.length === 0) {
    throw new Error(`linux-fullcycle: ${path} has no skill name`)
  }
  if (typeof fields.description !== 'string' || fields.description.length === 0) {
    throw new Error(`linux-fullcycle: ${path} has no description`)
  }
  return {
    skillName: fields.name,
    description: fields.description,
    content: raw.slice(frontmatter[0].length).trim(),
  }
}

function persistentReadFailure(error) {
  const code = error instanceof Error && 'code' in error ? error.code : undefined
  return code === 'ENOENT' || code === 'ENOTDIR'
}

export function apply(ctx, config = {}) {
  const root = config.skillsRoot ?? fileURLToPath(new URL('./skills/', import.meta.url))
  if (!isAbsolute(root)) throw new Error('linux-fullcycle: skillsRoot must be an absolute directory')

  const reportedFailures = new Map()

  async function readSkill(skillId, signal) {
    const path = join(root, skillId, 'SKILL.md')
    let raw
    try {
      raw = await readFile(path, { encoding: 'utf8', signal })
    } catch (error) {
      if (signal?.aborted === true) throw error
      return failed(skillId, error, persistentReadFailure(error))
    }
    let skill
    try {
      skill = parseSkillFrontmatter(raw, path)
    } catch (error) {
      return failed(skillId, error, true)
    }
    reportedFailures.delete(skillId)
    return { kind: 'loaded', ...skill }
  }

  function failed(skillId, error, persistent) {
    const failure = String(error)
    if (reportedFailures.get(skillId) !== failure) {
      reportedFailures.set(skillId, failure)
      ctx.logger?.warn?.(`linux-fullcycle: skill "${skillId}" unavailable: ${failure}`)
    }
    return { kind: 'failed', error, persistent }
  }

  ctx.skills.registerProvider((control) => ({
    name: 'linux-fullcycle',
    async list(options) {
      const reads = await Promise.all(SKILL_IDS.map(async (skillId) => ({
        skillId,
        read: await readSkill(skillId, options.signal),
      })))
      const candidates = []
      for (const { skillId, read } of reads) {
        if (read.kind === 'failed') continue
        const directory = join(root, skillId)
        candidates.push({
          name: read.skillName,
          description: read.description,
          invocation: { modelInvocable: true, userInvocable: true },
          provider: 'linux-fullcycle',
          source: 'bundled',
          rank: BUNDLED_SKILL_RANK,
          resourceBase: { kind: 'directory', path: directory.split(sep).join('/') },
          locator: join(directory, 'SKILL.md'),
        })
      }
      return {
        candidates,
        complete: reads.every(({ read }) => read.kind === 'loaded' || read.persistent),
      }
    },
    async get(candidate, options) {
      const { rank: _rank, locator: _locator, ...summary } = candidate
      const read = await readSkill(candidate.name, options.signal)
      if (read.kind === 'failed') {
        if (!read.persistent) throw read.error
        control.invalidate()
        return
      }
      return { ...summary, content: read.content }
    },
  }))
}
