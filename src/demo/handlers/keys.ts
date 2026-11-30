import {
  MOCK_ACCOUNT,
  attributeError,
  bodyAttributes,
  bodyRelationship,
  destroyMock,
  emitMockEvent,
  environmentRelationship,
  fail,
  inAccount,
  isUuid,
  makeMockRow,
  mockRoute,
  mockStore,
  paginateMock,
  registerMockSerializer,
  relationshipError,
  requireVisible,
  resource,
  resourcePath,
  scoped,
  toOne,
  typeMismatch,
  unprocessable,
  uuid,
  visible,
  assertWritable,
  type MockContext,
  type MockResource,
  type MockRow,
} from "@/demo/server"

const TYPE = "keys"
const LABEL = "key"
const RESERVED_KEYS = ["actions", "action"]
const MIN_KEY_LENGTH = 8
const MAX_KEY_LENGTH = 1024

const keys = () => mockStore.table(TYPE)
const policies = () => mockStore.table("policies")
const licenses = () => mockStore.table("licenses")

export function serializeMockKey(ctx: MockContext, row: MockRow): MockResource {
  const self = resourcePath(ctx, TYPE, row.id)
  const policy = row.refs.policy ? policies().get(row.refs.policy.id) : null

  return resource(
    ctx,
    row,
    {
      key: row.attributes.key,
      created: row.created,
      updated: row.updated,
    },
    {
      environment: environmentRelationship(ctx, row.refs.environment),
      product: toOne(ctx, policy?.refs.product ?? null, `${self}/product`),
      policy: toOne(ctx, row.refs.policy, `${self}/policy`),
    },
  )
}

registerMockSerializer(TYPE, serializeMockKey)

function requirePoolPolicy(ctx: MockContext): MockRow {
  const { linkage } = bodyRelationship(ctx, "policy")
  const policy = linkage ? visible(ctx, policies(), linkage.id) : undefined
  if (!policy) {
    fail(unprocessable(relationshipError("policy", "NOT_FOUND", "must exist")))
  }
  if (policy.attributes.usePool !== true) {
    fail(
      unprocessable(
        relationshipError(
          "policy",
          "NOT_SUPPORTED",
          "cannot be added to an unpooled policy",
        ),
      ),
    )
  }
  return policy
}

function validateKey(ctx: MockContext, value: unknown): string {
  if (value === undefined || value === null || value === "") {
    fail(unprocessable(attributeError("key", "BLANK", "can't be blank")))
  }
  if (typeof value !== "string") {
    fail(typeMismatch("/data/attributes/key", value, "string"))
  }
  if (RESERVED_KEYS.includes(value.toLowerCase())) {
    fail(unprocessable(attributeError("key", "EXCLUSION", "is reserved")))
  }
  if (value.length < MIN_KEY_LENGTH) {
    fail(
      unprocessable(
        attributeError(
          "key",
          "TOO_SHORT",
          `is too short (minimum is ${MIN_KEY_LENGTH} characters)`,
        ),
      ),
    )
  }
  if (value.length > MAX_KEY_LENGTH) {
    fail(
      unprocessable(
        attributeError(
          "key",
          "TOO_LONG",
          `is too long (maximum is ${MAX_KEY_LENGTH} characters)`,
        ),
      ),
    )
  }

  // keys are unique (case-sensitive) across the whole account
  const taken = keys().find(
    (row) => inAccount(ctx, row) && row.attributes.key === value,
  )
  if (taken) {
    fail(
      unprocessable(attributeError("key", "TAKEN", "has already been taken")),
    )
  }
  if (isUuid(value) && licenses().has(value)) {
    fail(
      unprocessable(
        attributeError(
          "key",
          "CONFLICT",
          "must not conflict with another license's identifier (UUID)",
        ),
      ),
    )
  }
  const used = licenses().find(
    (row) => inAccount(ctx, row) && row.attributes.key === value,
  )
  if (used) {
    fail(
      unprocessable(
        attributeError(
          "key",
          "CONFLICT",
          "is already being used as a license's key",
        ),
      ),
    )
  }

  return value
}

mockRoute("GET", `${MOCK_ACCOUNT}/keys`, (ctx) => {
  const policy = ctx.query.get("policy")
  const product = ctx.query.get("product")
  const rows = scoped(ctx, keys().all()).filter((row) => {
    if (policy && row.refs.policy?.id !== policy) return false
    if (product) {
      const parent = row.refs.policy
        ? policies().get(row.refs.policy.id)
        : undefined
      if (parent?.refs.product?.id !== product) return false
    }
    return true
  })
  return {
    status: 200,
    body: paginateMock(ctx, rows, (row) => serializeMockKey(ctx, row)),
  }
})

mockRoute("GET", `${MOCK_ACCOUNT}/keys/:id`, (ctx) => {
  const row = requireVisible(ctx, keys(), ctx.params.id, LABEL)
  ctx.resource = { type: TYPE, id: row.id }
  return { status: 200, body: { data: serializeMockKey(ctx, row) } }
})

mockRoute("POST", `${MOCK_ACCOUNT}/keys`, (ctx) => {
  const attributes = bodyAttributes(ctx)
  const policy = requirePoolPolicy(ctx)
  assertWritable(ctx, policy)
  const key = validateKey(ctx, attributes.key)

  const row = makeMockRow(
    TYPE,
    uuid(),
    { key },
    {
      account: { type: "accounts", id: ctx.accountId },
      environment: policy.refs.environment ?? null,
      policy: { type: "policies", id: policy.id },
    },
  )
  keys().insert(row)
  ctx.resource = { type: TYPE, id: row.id }

  emitMockEvent(ctx, "key.created", { resource: row })

  return { status: 201, body: { data: serializeMockKey(ctx, row) } }
})

mockRoute("DELETE", `${MOCK_ACCOUNT}/keys/:id`, (ctx) => {
  const row = requireVisible(ctx, keys(), ctx.params.id, LABEL)
  assertWritable(ctx, row)
  ctx.resource = { type: TYPE, id: row.id }

  destroyMock(ctx, TYPE, row.id)
  emitMockEvent(ctx, "key.deleted", { resource: row })

  return { status: 204 }
})
