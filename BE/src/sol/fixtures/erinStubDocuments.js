// Static fixture shaped like ERIN's real "documents[]" entries (the
// aggregated-content-search response erin.js already fetches — see
// villa_response_format.md §2c and erinTransform.js). Used only to prove the
// ingestion pipeline's mechanics before Phase 2 swaps this for a live fetch —
// canonicalize.js/the rule pipeline are written against this exact real
// shape, unchanged, so nothing here is a shortcut.
export const erinStubDocuments = [
  {
    stockItemId: 49301,
    accommodationName: "Villa Aphrodite",
    countryName: "Greece",
    countryRegionName: "Crete",
    resortName: "Almyrida",
    description: "<p>A four-bedroom villa with a private pool and sea views over Souda Bay.</p>",
    numberOfBedrooms: 4,
    numberOfBathrooms: 3,
    numberOfPools: 1,
    maxOccupancy: 8,
    distanceFromBeach: 400,
    distanceFromAirport: 12500,
    distanceFromRestaurant: 300,
    distanceFromShop: 500,
    hasPrivatePool: true,
    hasSeaView: true,
    hasWifi: true,
    hasAirConditioning: true,
    images: [
      { url: "https://cdn.example.com/villa-aphrodite-1.jpg" },
      { url: "https://cdn.example.com/villa-aphrodite-2.jpg" },
    ],
    duration: 7,
    accommodationOnlyPrices: [
      { price: 345000, includedDiscounts: 20000, includedSupplements: 9100, includedSupplementIds: ["13202"], targetDate: "2026-05-02" },
      { price: 345000, includedDiscounts: 0, includedSupplements: 9100, includedSupplementIds: ["13202"], targetDate: "2026-05-09" },
    ],
    packagePrices: [
      { price: 545000, includedDiscounts: 20000, includedSupplements: 9100, includedSupplementIds: [], targetDate: "2026-05-02" },
    ],
  },
  {
    stockItemId: 51820,
    accommodationName: "Villa Calypso",
    countryName: "Greece",
    countryRegionName: "Crete",
    resortName: "Chania",
    description: "<p>A cosy two-bedroom villa with a heated pool, walking distance to the beach.</p>",
    numberOfBedrooms: 2,
    numberOfBathrooms: 2,
    numberOfPools: 1,
    maxOccupancy: 4,
    distanceFromBeach: 150,
    distanceFromAirport: 9800,
    distanceFromRestaurant: 200,
    distanceFromShop: 250,
    hasHeatedPool: true,
    hasWifi: true,
    hasGarden: true,
    images: [{ url: "https://cdn.example.com/villa-calypso-1.jpg" }],
    duration: 7,
    accommodationOnlyPrices: [
      { price: 198000, includedDiscounts: 0, includedSupplements: 4500, includedSupplementIds: [], targetDate: "2026-05-02" },
    ],
    packagePrices: [],
  },
];
