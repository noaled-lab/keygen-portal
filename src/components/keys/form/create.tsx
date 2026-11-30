import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@/components/ui/form"

import * as Schemas from "@/schemas"
import { useCreatePolicyKey } from "@/queries/keys"
import { settleMutations } from "@/queries/utils"
import { KeyAttributeDescriptions } from "@/types/keys"

import { toast } from "@/lib/toast"
import { capitalize } from "@/lib/utils"

import * as Forms from "@/components/forms"
import TagInput from "@/components/tag-input"

interface CreateKeyFormProps {
  policyId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

// thrown to keep the dialog open after keys failed, since the
// errors are already shown on the field and in a toast
class PartialCreateError extends Error {
  constructor() {
    super("Failed to add key(s)")
    this.name = "PartialCreateError"
  }
}

export default function CreateKeyForm({
  policyId,
  open,
  onOpenChange,
}: CreateKeyFormProps) {
  // keys the server refused stay in the field, flagged with their reason,
  // until they're removed from the list
  const [rejected, setRejected] = useState<Schemas.Keys.RejectedKeys>({})
  const rejectedRef = useRef(rejected)
  rejectedRef.current = rejected

  const form = useForm<
    Schemas.Keys.CreateFormValues,
    unknown,
    Schemas.Keys.CreateValues
  >({
    resolver: (values, context, options) =>
      zodResolver(Schemas.Keys.createSchema(rejectedRef.current))(
        values,
        context,
        options,
      ),
    mode: "onChange",
    defaultValues: {
      keys: [],
    },
  })
  const createKey = useCreatePolicyKey(policyId)

  const keys = useWatch({ control: form.control, name: "keys" })
  const { invalid } = useMemo(
    () => Schemas.Keys.findKeyIssues(keys ?? [], rejected),
    [keys, rejected],
  )

  // forget a rejection once its key is removed, so it can be entered again
  useEffect(() => {
    const subscription = form.watch(({ keys: current }) => {
      setRejected((prev) => {
        const kept = Object.fromEntries(
          Object.entries(prev).filter(([key]) => current?.includes(key)),
        )

        return Object.keys(kept).length === Object.keys(prev).length
          ? prev
          : kept
      })
    })

    return () => subscription.unsubscribe()
  }, [form])

  const handleSubmit = useCallback(
    async ({ keys }: Schemas.Keys.CreateValues) => {
      const [created, errors] = await settleMutations(
        keys.map((key) => createKey.mutateAsync({ key })),
      )

      if (errors.length === 0) {
        toast({
          message:
            created.length === 1
              ? "Key added to pool"
              : `${created.length} keys added to pool`,
          variant: "success",
        })
        setRejected({})
        form.reset()
        return
      }

      // keep only the failed keys, each flagged with the reason it failed
      const failed: Schemas.Keys.RejectedKeys = Object.fromEntries(
        errors.map(({ index, reason }) => [
          keys[index],
          capitalize(reason.detail ?? reason.message),
        ]),
      )

      rejectedRef.current = failed
      setRejected(failed)
      form.setValue("keys", Object.keys(failed), { shouldValidate: true })

      if (keys.length === 1) {
        toast({ message: "Failed to add key", variant: "error" })
      } else {
        toast({
          message: `Added ${created.length}, failed ${errors.length}`,
          description: "Failed keys were kept in the form.",
          variant: created.length > 0 ? "warning" : "error",
        })
      }

      throw new PartialCreateError()
    },
    [createKey, form],
  )

  return (
    <Forms.Provider form={form}>
      <Forms.Container.Dialog
        open={open}
        onOpenChange={onOpenChange}
        size="compact"
      >
        <Forms.Layout.Sheet
          title="Adding keys to the pool"
          onSubmit={handleSubmit}
          errorMessage="Failed to add key"
          isPending={createKey.isPending}
          submitLabel="Add keys"
          size="compact"
        >
          <FormField
            control={form.control}
            name="keys"
            render={() => (
              <FormItem>
                <Forms.Field.Header
                  label="Keys"
                  variant="stacking"
                  tooltip={`${KeyAttributeDescriptions.key}\nPress Enter after each key, or paste a list separated by new lines, spaces or commas.`}
                >
                  <FormControl>
                    <TagInput
                      name="keys"
                      placeholder="Enter a key and press Enter..."
                      delimiters={["Enter", "Tab"]}
                      splitOnPaste
                      allowDuplicates
                      isTagInvalid={(index) => invalid.has(index)}
                      autoFocus
                      className="font-mono"
                    />
                  </FormControl>
                </Forms.Field.Header>
                <FormMessage className="items-start break-all whitespace-pre-line" />
              </FormItem>
            )}
          />
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}
