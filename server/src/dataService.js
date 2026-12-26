// Chooses where the data comes from.
// The routes only use this file, so they do not need to know the source.
//
// To use real UAV data later:
//   1. Create providers/realProvider.js with the same functions as mockProvider.js
//   2. Import it below and add it to the providers list
//   3. Set DATA_SOURCE=real in the .env file
import * as mockProvider from "./providers/mockProvider.js";
// import * as realProvider from "./providers/realProvider.js";

const providers = {
  mock: mockProvider,
  // real: realProvider,
};

export const dataSource = process.env.DATA_SOURCE || "mock";

if (!providers[dataSource]) {
  throw new Error(`Unknown DATA_SOURCE "${dataSource}". Use one of: ${Object.keys(providers).join(", ")}`);
}

const data = providers[dataSource];
export default data;