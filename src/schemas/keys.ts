import { z } from "zod"

export const MIN_KEY_LENGTH = 8

export const CreateSchema = z.object({
  keys: z
    .array(z.string())
    .transform((keys) =>
      Array.from(new Set(keys.map((key) => key.trim()).filter(Boolean))),
    )
    .superRefine((keys, ctx) => {
      if (keys.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "At least one key is required",
        })
        return
      }

      const short = keys.filter((key) => key.length < MIN_KEY_LENGTH)
      if (short.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Keys must be at least ${MIN_KEY_LENGTH} characters: ${short.join(", ")}`,
        })
      }
    }),
})

export type CreateFormValues = z.input<typeof CreateSchema>
export type CreateValues = z.output<typeof CreateSchema>

export type CreateKeyValues = { key: string }
