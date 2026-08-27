import { registerFormat } from "./formatRegistry.js";
import { canonicalFormat } from "./formats/canonicalFormat.js";
import { resfinityFormat } from "./formats/resfinityFormat.js";

registerFormat(canonicalFormat);
registerFormat(resfinityFormat);
