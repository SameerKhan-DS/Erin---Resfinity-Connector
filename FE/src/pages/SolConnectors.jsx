import Topbar from "../layout/Topbar.jsx";
import SolConnectorsTab from "../components/SolConnectorsTab.jsx";

// Promoted from a SolPlatform tab to its own top-level route — a first-class
// page, not a tab buried inside "SOL Platform". Fetches on mount, same as
// it did as a tab; that's actually a better fit here, since a route change
// naturally remounts it (no `active` prop plumbing needed to catch a
// revisit going stale, unlike SolPlatform's own keep-alive tabs).
export default function SolConnectors() {
  return (
    <div>
      <Topbar title="Connectors" subtitle="Enable or disable SOL's source and consumer-format connectors" />
      <SolConnectorsTab />
    </div>
  );
}
