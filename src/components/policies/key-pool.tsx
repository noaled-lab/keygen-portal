import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"

import { EllipsisVertical } from "lucide-react"

import { usePagination } from "@/hooks/use-pagination"
import { useCursors, cursorFromLink } from "@/hooks/use-cursors"

import {
  useListPolicyKeys,
  useCountPolicyKeys,
  useRemovePolicyKey,
} from "@/queries/keys"

import { toast } from "@/lib/toast"

import { Key } from "@/types/keys"
import { Policy } from "@/types/policies"

import * as Keys from "@/components/keys"
import * as Attribute from "@/components/attribute"
import Can from "@/components/can"
import Timestamp from "@/components/timestamp"
import Pagination from "@/components/pagination"
import ClipboardButton from "@/components/clipboard-button"
import CollapsibleCard from "@/components/collapsible-card"
import ConfirmationModal from "@/components/confirmation-modal"

const PAGE_SIZE = 10

interface PolicyKeyPoolProps {
  policy: Policy
}

export default function PolicyKeyPool({ policy }: PolicyKeyPoolProps) {
  const { page, setPage } = usePagination()
  const { cursor, goToPage } = useCursors(page, setPage)

  const {
    data: keys,
    links,
    isLoading,
    isFetching,
    isError,
  } = useListPolicyKeys(policy.id, { cursor, pageSize: PAGE_SIZE })
  const {
    data: count,
    isLoading: countLoading,
    isError: countError,
  } = useCountPolicyKeys(policy.id)
  const removeKey = useRemovePolicyKey(policy.id)

  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<Key | null>(null)

  const nextCursor = cursorFromLink(links?.next)

  const handleDeleteKey = () => {
    if (!deleting) return

    removeKey.mutate(
      { id: deleting.id },
      {
        onSuccess: () => {
          toast({ message: "Key deleted", variant: "success" })
          setDeleting(null)

          // step back if we removed the last key on this page
          if (keys.length === 1 && page > 1) {
            goToPage(page - 1, null)
          }
        },
        onError: () => {
          toast({ message: "Failed to delete key", variant: "error" })
        },
      },
    )
  }

  return (
    <>
      <CollapsibleCard
        title="Key pool"
        footer={
          <Can permission="key.create">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setCreating(true)}
              className="h-12 w-full rounded-t-none rounded-b-sm border-t border-accent text-sm text-primary transition-colors hover:bg-background-2"
            >
              Add key
            </Button>
          </Can>
        }
      >
        <Attribute.Field
          variant="text"
          label="Keys remaining"
          tooltip="Each new license for this policy takes one key from the pool. Creating a license fails when the pool is empty."
          value={
            countError ? (
              <Badge variant="destructive">ERROR</Badge>
            ) : countLoading ? (
              <Skeleton className="h-5 w-12 rounded-sm" />
            ) : (
              (count ?? "Unknown")
            )
          }
        />

        <div className="space-y-3">
          {isError ? (
            <Badge variant="destructive">ERROR</Badge>
          ) : isLoading || isFetching ? (
            <div className="flex w-full justify-between">
              <Skeleton className="h-5 w-48 rounded-sm" />
              <Skeleton className="h-5 w-24 rounded-sm" />
            </div>
          ) : keys.length > 0 ? (
            keys.map((key) => (
              <div
                key={key.id}
                className="flex items-center justify-between gap-4"
              >
                <ClipboardButton
                  value={key.attributes.key}
                  truncateStyle="middle"
                  maxLength={32}
                />

                <div className="flex items-center gap-2">
                  <Timestamp
                    value={key.attributes.created}
                    className="text-sm text-content-subdued"
                  />
                  <Can permission="key.delete">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Key actions"
                          className="size-7 text-content-muted"
                        >
                          <EllipsisVertical className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="p-0">
                        <DropdownMenuItem
                          onClick={(e) => {
                            setDeleting(key)
                            e.currentTarget.blur()
                          }}
                          className="pb-2 text-base"
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </Can>
                </div>
              </div>
            ))
          ) : (
            <span className="px-2 text-sm text-content-subdued">
              No keys in pool
            </span>
          )}
        </div>

        {(page > 1 || !!nextCursor) && (
          <div className="flex justify-end">
            <Pagination
              page={page}
              hasNext={!!nextCursor}
              onPageChange={(nextPage) => goToPage(nextPage, nextCursor)}
              isLoading={isLoading}
            />
          </div>
        )}
      </CollapsibleCard>

      <Keys.Form.Create
        policyId={policy.id}
        open={creating}
        onOpenChange={setCreating}
      />

      <ConfirmationModal
        title="Delete key"
        description={`Are you sure you want to delete the key "${deleting?.attributes.key ?? ""}" from the ${policy.attributes.name} pool? It can no longer be used for new licenses.`}
        open={!!deleting}
        disabled={removeKey.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={handleDeleteKey}
        label="Delete"
        variant="destructive"
      />
    </>
  )
}
