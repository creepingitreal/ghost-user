import { describe, it, expect } from 'vitest'
import { validatePack, SUPPORTED_FORMAT_VERSION } from './validatePack'
import { minimal, minimalPack, type BrokenPack } from './fixtures'

const errorsFor = (mutate: (p: BrokenPack) => void) => {
  const pack = minimalPack()
  mutate(pack)
  return validatePack(pack).errors
}

describe('validatePack — valid packs', () => {
  it('accepts the minimal fixture', () => {
    expect(validatePack(minimal)).toEqual({ valid: true, errors: [] })
  })

  it('accepts optional fields being absent', () => {
    expect(
      errorsFor((p) => {
        delete p.version
        delete p.ui.stats
        delete p.tracks[0].skills
        delete p.tracks[0].tasks[0].answerPlaceholder
      }),
    ).toEqual([])
  })

  it('does not require clue references: standalone clues that state answers are valid', () => {
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].story = 'The answer to the last case was 42. Now count the users.'
        p.tracks[0].tasks[0].clue.evidence = 'There are 2 users: ann and bob.'
        p.finale.prompt = 'User 1 is ann. Confirm their name.'
      }),
    ).toEqual([])
  })

  it('accepts a database file reference instead of inline SQL', () => {
    expect(
      errorsFor((p) => {
        p.database = { file: 'database.sql' }
      }),
    ).toEqual([])
  })
})

describe('validatePack — readable schema errors', () => {
  it('rejects non-objects', () => {
    expect(validatePack(null).errors).toEqual(['pack: must be a JSON object'])
    expect(validatePack([]).errors).toEqual(['pack: must be a JSON object'])
  })

  it('names the task by position and id for a missing field', () => {
    expect(
      errorsFor((p) => {
        delete p.tracks[0].tasks[0].solution
      }),
    ).toEqual(['tracks[0] (basic) › tasks[0] (count-users): missing required field "solution"'])
  })

  it('reports every problem at once, not just the first', () => {
    const errors = errorsFor((p) => {
      delete p.meta.title
      p.finale.requires = 'some'
      p.ui.stats[0].tone = 'pink'
    })
    expect(errors).toEqual(
      expect.arrayContaining([
        'meta: missing required field "title"',
        'finale › requires: must be one of "all"',
        'ui › stats[0] › tone: must be one of "danger", "warning"',
      ]),
    )
    expect(errors).toHaveLength(3)
  })

  it('flags unknown fields and suggests the likely intended one', () => {
    expect(
      errorsFor((p) => {
        const t = p.tracks[0].tasks[0]
        t.hint = t.hints
        delete t.hints
      }),
    ).toEqual([
      'tracks[0] (basic) › tasks[0] (count-users): missing required field "hints"',
      'tracks[0] (basic) › tasks[0] (count-users): unknown field "hint" — did you mean "hints"?',
    ])
    expect(
      errorsFor((p) => {
        p.colour = 'red'
      }),
    ).toEqual(['pack: unknown field "colour"'])
  })

  it('enforces 1–3 hints', () => {
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].hints = []
      }),
    ).toEqual(['tracks[0] (basic) › tasks[0] (count-users) › hints: must have 1–3 items (has 0)'])
    expect(
      errorsFor((p) => {
        p.finale.hints = ['a', 'b', 'c', 'd']
      }),
    ).toEqual(['finale › hints: must have 1–3 items (has 4)'])
  })

  it('explains slug, version and file-name formats', () => {
    expect(
      errorsFor((p) => {
        p.id = 'Test Pack'
      }),
    ).toEqual(['id: must be lowercase letters, numbers and single hyphens, e.g. "count-shell-accounts"'])
    expect(
      errorsFor((p) => {
        p.version = 'v1'
      }),
    ).toEqual(['version: must look like 1.0.0'])
    expect(
      errorsFor((p) => {
        p.database = { file: 'data.txt' }
      }),
    ).toEqual(['database › file: must be a .sql file name next to pack.json, e.g. "database.sql"'])
  })

  it('requires exactly one of database.file or database.sql', () => {
    expect(
      errorsFor((p) => {
        p.database.file = 'database.sql'
      }),
    ).toEqual(['database: use exactly one of "file" or "sql"'])
    expect(
      errorsFor((p) => {
        p.database = {}
      }),
    ).toEqual(['database: use exactly one of "file" or "sql"'])
  })

  it('rejects empty text and wrong types', () => {
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].story = ''
      }),
    ).toEqual(['tracks[0] (basic) › tasks[0] (count-users) › story: must not be empty'])
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].check.answer = true
      }),
    ).toEqual(['tracks[0] (basic) › tasks[0] (count-users) › check › answer: must be text or a number'])
    expect(
      errorsFor((p) => {
        p.meta.estimatedMinutes = 0
      }),
    ).toEqual(['meta › estimatedMinutes: must be at least 1'])
  })

  it('requires at least one track and one task per track', () => {
    expect(
      errorsFor((p) => {
        p.tracks = []
      }),
    ).toEqual(['tracks: must have at least 1 item'])
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks = []
      }),
    ).toEqual(['tracks[0] (basic) › tasks: must have at least 1 item'])
  })

  it('does not allow a clue on the finale', () => {
    expect(
      errorsFor((p) => {
        p.finale.clue = { word: 'X', evidence: 'Y' }
      }),
    ).toEqual(['finale: unknown field "clue"'])
  })

  it('rejects executable validators: answers are checked only by declarative check rules', () => {
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].validate = 'answer => answer == 2'
      }),
    ).toEqual(['tracks[0] (basic) › tasks[0] (count-users): unknown field "validate"'])
    expect(
      errorsFor((p) => {
        p.finale.validate = 'answer => true'
      }),
    ).toEqual(['finale: unknown field "validate"'])
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].check.fn = 'return true'
      }),
    ).toEqual(['tracks[0] (basic) › tasks[0] (count-users) › check: unknown field "fn"'])
  })

  it('accepts resultContains as a list of values or false, and nothing else', () => {
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].check.resultContains = [4, '3']
      }),
    ).toEqual([])
    expect(
      errorsFor((p) => {
        p.finale.check.resultContains = false
      }),
    ).toEqual([])
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].check.resultContains = true
      }),
    ).toEqual([
      'tracks[0] (basic) › tasks[0] (count-users) › check › resultContains: must be false or a list of values',
    ])
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].check.resultContains = []
      }),
    ).toEqual(['tracks[0] (basic) › tasks[0] (count-users) › check › resultContains: must have at least 1 item'])
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].check.resultContains = 'x'
      }),
    ).toEqual([
      'tracks[0] (basic) › tasks[0] (count-users) › check › resultContains: must be false or a list of values',
    ])
  })
})

describe('validatePack — rules beyond the schema', () => {
  it.each(['guide', 'about', 'how-to-play'])('reserves the pack id "%s", used by an app page', (id) => {
    expect(
      errorsFor((p) => {
        p.id = id
      }),
    ).toEqual([`pack: id "${id}" is reserved (it's part of the app's URLs) — choose another`])
  })

  it('rejects a newer formatVersion with an upgrade message', () => {
    const errors = errorsFor((p) => {
      p.formatVersion = SUPPORTED_FORMAT_VERSION + 1
    })
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch(/format version 2, but this app supports up to version 1/)
  })

  it('reserves the track ids used in URLs', () => {
    expect(
      errorsFor((p) => {
        p.tracks[0].id = 'final'
      }),
    ).toEqual(['tracks[0] (final): track id "final" is reserved (it\'s part of the app\'s URLs) — choose another'])
  })

  it('rejects duplicate track ids and duplicate task ids across the pack', () => {
    const errors = errorsFor((p) => {
      p.tracks.push(structuredClone(p.tracks[0]))
      p.finale.id = 'count-users'
    })
    expect(errors).toEqual([
      'tracks[1] (basic): duplicate track id "basic" (also used by tracks[0])',
      'tracks[1] (basic) › tasks[0] (count-users): duplicate task id "count-users" (also used by tracks[0] (basic) › tasks[0] (count-users))',
      'finale: duplicate task id "count-users" (also used by tracks[0] (basic) › tasks[0] (count-users))',
    ])
  })

  it('rejects a placeholder that reveals the answer or an accepted alternative', () => {
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].answerPlaceholder = 'e.g. 2'
      }),
    ).toEqual(['tracks[0] (basic) › tasks[0] (count-users) › answerPlaceholder: must not reveal the answer ("2")'])
    expect(
      errorsFor((p) => {
        p.finale.check.accept = ['annie']
        p.finale.answerPlaceholder = 'a name like Annie'
      }),
    ).toEqual(['finale › answerPlaceholder: must not reveal the answer ("annie")'])
  })

  it('checks [CLUE] references in story, prompt and evidence', () => {
    expect(
      errorsFor((p) => {
        p.finale.prompt = 'Using [TWO], what is the name of user 1?'
      }),
    ).toEqual([])
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].clue.evidence = 'See [TOW].'
        p.finale.story = 'As [ORIGIN] showed…'
      }),
    ).toEqual([
      'tracks[0] (basic) › tasks[0] (count-users) › clue › evidence: references unknown clue [TOW]',
      'finale › story: references unknown clue [ORIGIN]',
    ])
  })

  it('rejects clue references in hints — hints guide the query, the prompt names the clue', () => {
    expect(
      errorsFor((p) => {
        p.finale.hints = ['Remember [TWO].']
      }),
    ).toEqual([
      'finale › hints[0]: hints should guide the query, not reference clues — name [TWO] in the prompt instead',
    ])
  })

  it('rejects references to a clue found later in the same track, allows other tracks', () => {
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].story = 'Remember [TWO].'
      }),
    ).toEqual([
      'tracks[0] (basic) › tasks[0] (count-users) › story: references [TWO], which is only found by solving this task',
    ])

    expect(
      errorsFor((p) => {
        const later = structuredClone(p.tracks[0].tasks[0])
        later.id = 'count-again'
        later.clue.word = 'AGAIN'
        p.tracks[0].tasks.push(later)
        p.tracks[0].tasks[0].prompt = 'Think about [AGAIN].'
      }),
    ).toEqual([
      'tracks[0] (basic) › tasks[0] (count-users) › prompt: references [AGAIN], which is only found later in this track',
    ])

    expect(
      errorsFor((p) => {
        const other = structuredClone(p.tracks[0])
        other.id = 'advanced'
        other.tasks[0].id = 'other-task'
        other.tasks[0].clue.word = 'OTHER'
        other.tasks[0].story = 'Cross-track reference to [TWO] is fine.'
        p.tracks.push(other)
        p.tracks[0].tasks[0].story = 'And back to [OTHER] is fine too.'
      }),
    ).toEqual([])
  })

  it('ignores brackets in solutions and lowercase brackets in text', () => {
    expect(
      errorsFor((p) => {
        p.finale.solution = "SELECT COALESCE(name, '[UNKNOWN]') FROM users;"
        p.finale.story = 'A [redacted] report.'
      }),
    ).toEqual([])
  })

  it('rejects tolerance on a non-numeric answer', () => {
    expect(
      errorsFor((p) => {
        p.finale.check.tolerance = 0.1
      }),
    ).toEqual(['finale › check › tolerance: only applies to numeric answers, but the answer is "ann"'])
    expect(
      errorsFor((p) => {
        p.tracks[0].tasks[0].check.tolerance = 0.5
      }),
    ).toEqual([])
  })
})
