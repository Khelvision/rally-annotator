import { defineConfig } from "wxt";

// One MV3 source tree; WXT emits per-browser bundles (Chrome now; Firefox/Safari are
// the north-star targets — `wxt build -b firefox` etc.) and manages the background
// service-worker vs event-page split per browser. Version comes from package.json.
export default defineConfig({
  manifest: {
    name: "Rally Annotator",
    description:
      "Mark match rallies or cricket batting actions to CSV while watching web video " +
      "(HTML5 <video>, incl. youtube.com/watch), with per-video sport metadata.",
    permissions: ["storage", "downloads"],
    host_permissions: ["<all_urls>"],
    action: { default_title: "Toggle Rally Annotator panel" },
  },
});
