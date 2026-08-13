// Registers every built-in connector TYPE with the registry. Adding a new
// supplier later means writing connectors/definitions/<newSupplier>.js and
// registering it here — factory.js and the orchestrator never change.
import { registerConnectorType } from "./registry.js";
import { erinConnectorType } from "./definitions/erin.js";
import { resfinityConnectorType } from "./definitions/resfinity.js";
import { ttsConnectorType } from "./definitions/tts.js";

registerConnectorType(erinConnectorType);
registerConnectorType(resfinityConnectorType);
registerConnectorType(ttsConnectorType);
