import { z } from "zod"

export const MIN_KEY_LENGTH = 8

// keys the server refused, mapped to the reason it gave
export type RejectedKeys = Record<string, string>

export interface KeyIssues {
  // indexes of keys that can't be submitted as they are
  invalid: Set<number>
  messages: string[]
}

// Checks the entered keys for anything that would block submitting them:
// keys repeated in the list (every copy after the first), keys that are too
// short, and keys the server already rejected.
export function findKeyIssues(
  keys: string[],
  rejected: RejectedKeys = {},
): KeyIssues {
  const invalid = new Set<number>()
  const seen = new Set<string>()
  const duplicates: string[] = []
  const short: string[] = []
  const refused: string[] = []

  keys.forEach((key, index) => {
    if (seen.has(key)) {
      invalid.add(index)
      if (!duplicates.includes(key)) duplicates.push(key)
      return
    }
    seen.add(key)

    if (key in rejected) {
      invalid.add(index)
      refused.push(key)
    } else if (key.length < MIN_KEY_LENGTH) {
      invalid.add(index)
      short.push(key)
    }
  })

  const messages: string[] = []
  if (duplicates.length > 0) {
    messages.push(`Duplicate key: ${duplicates.join(", ")}`)
  }
  if (short.length > 0) {
    messages.push(
      `Keys must be at least ${MIN_KEY_LENGTH} characters: ${short.join(", ")}`,
    )
  }
  for (const key of refused) {
    messages.push(`${key}: ${rejected[key]}`)
  }

  return { invalid, messages }
}

export function createSchema(rejected: RejectedKeys = {}) {
  return z.object({
    keys: z
      .array(z.string())
      .transform((keys) => keys.map((key) => key.trim()).filter(Boolean))
      .superRefine((keys, ctx) => {
        if (keys.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "At least one key is required",
          })
          return
        }

        const { messages } = findKeyIssues(keys, rejected)
        if (messages.length > 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: messages.join("\n"),
          })
        }
      }),
  })
}

export const CreateSchema = createSchema()

export type CreateFormValues = z.input<typeof CreateSchema>
export type CreateValues = z.output<typeof CreateSchema>

export type CreateKeyValues = { key: string }
