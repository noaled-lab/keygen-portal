import { z } from "zod"

export const MIN_KEY_LENGTH = 8

export const CreateSchema = z.object({
  key: z
    .string()
    .min(1, "Key is required")
    .min(MIN_KEY_LENGTH, `Key must be at least ${MIN_KEY_LENGTH} characters`),
})

export type CreateFormValues = z.input<typeof CreateSchema>
export type CreateValues = z.output<typeof CreateSchema>
