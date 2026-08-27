import Topbar from "../layout/Topbar.jsx";
import SolConsumersTab from "../components/SolConsumersTab.jsx";

// Promoted from a SolPlatform tab to its own top-level route — see
// SolConnectors.jsx's comment for why (same reasoning applies here).
export default function SolConsumers() {
  return (
    <div>
      <Topbar title="Consumers" subtitle="Manage real consumer identities — client credentials and default output format" />
      <SolConsumersTab />
    </div>
  );
}
