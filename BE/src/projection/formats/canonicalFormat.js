// The default/identity format — the canonical model itself, versioned JSON,
// usable by any consumer. This is the actual "product": Resfinity is one
// optional adapter on top of this, not the shape of the endpoint.
export const canonicalFormat = {
  format: "canonical",
  contentType: "application/json",
  serialize(properties, meta) {
    return { meta: { ...meta, format: "canonical" }, data: { properties } };
  },
};
