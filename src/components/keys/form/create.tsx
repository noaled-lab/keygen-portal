import { useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { Input } from "@/components/ui/input"
import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@/components/ui/form"

import * as Schemas from "@/schemas"
import { useCreatePolicyKey } from "@/queries/keys"
import { KeyAttributeDescriptions } from "@/types/keys"

import { toast } from "@/lib/toast"

import * as Forms from "@/components/forms"

interface CreateKeyFormProps {
  policyId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CreateKeyForm({
  policyId,
  open,
  onOpenChange,
}: CreateKeyFormProps) {
  const form = useForm<
    Schemas.Keys.CreateFormValues,
    unknown,
    Schemas.Keys.CreateValues
  >({
    resolver: zodResolver(Schemas.Keys.CreateSchema),
    mode: "onChange",
    defaultValues: {
      key: "",
    },
  })
  const createKey = useCreatePolicyKey(policyId)

  const handleSubmit = useCallback(
    async (values: Schemas.Keys.CreateValues) => {
      await createKey.mutateAsync(values)
      toast({ message: "Key added to pool", variant: "success" })
      form.reset()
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
          title="Adding a key to the pool"
          onSubmit={handleSubmit}
          errorMessage="Failed to add key"
          isPending={createKey.isPending}
          submitLabel="Add key"
          size="compact"
        >
          <FormField
            control={form.control}
            name="key"
            render={({ field }) => (
              <FormItem>
                <Forms.Field.Header
                  label="Key"
                  variant="stacking"
                  tooltip={KeyAttributeDescriptions.key}
                >
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      placeholder="Enter key..."
                      className="font-mono"
                      autoFocus
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </FormControl>
                </Forms.Field.Header>
                <FormMessage />
              </FormItem>
            )}
          />
        </Forms.Layout.Sheet>
      </Forms.Container.Dialog>
    </Forms.Provider>
  )
}
