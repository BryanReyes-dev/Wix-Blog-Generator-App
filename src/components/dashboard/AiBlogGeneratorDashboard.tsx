import { Page, WixDesignSystemProvider } from "@wix/design-system";
import "@wix/design-system/styles.global.css";
import styles from "./AiBlogGeneratorDashboard.module.css";
import CreditsPanel from "../../extensions/dashboard/pages/ai-blog-generator/components/CreditsPanel";
import MemberAccessPanel from "../../extensions/dashboard/pages/ai-blog-generator/components/MemberAccessPanel";
import SetupStatusPanel from "../../extensions/dashboard/pages/ai-blog-generator/components/SetupStatusPanel";
import SummaryCards from "../../extensions/dashboard/pages/ai-blog-generator/components/SummaryCards";
import SiteContextPanel from "../../extensions/dashboard/pages/ai-blog-generator/components/SiteContextPanel";
import { useAdminDashboard } from "../../extensions/dashboard/pages/ai-blog-generator/hooks/useAdminDashboard";

export default function DashboardPage() {
  const dashboard = useAdminDashboard();

  const setupPending =
    dashboard.creditsLoading ||
    dashboard.membersLoading ||
    dashboard.wixBlogStatusLoading;
  const setupReady =
    !setupPending &&
    !dashboard.creditsError &&
    !dashboard.membersError &&
    !dashboard.wixBlogStatusError &&
    dashboard.wixBlogStatus?.installed === true &&
    dashboard.accessStorageAvailable;
  const setupStatusLabel = setupPending
    ? "Checking permissions"
    : setupReady ? "Connected" : "Action needed";
  const blogStatusLabel = dashboard.wixBlogStatusLoading
    ? "Checking installation"
    : dashboard.wixBlogStatusError
      ? "Unable to verify"
      : dashboard.wixBlogStatus?.installed
        ? "Installed"
        : "Not detected";
  const blogStatusCopy = dashboard.wixBlogStatusLoading
    ? "Checking the current site’s installed Wix apps…"
    : dashboard.wixBlogStatusError
      ? "Wix could not confirm the installation. Check the app-instance diagnostic or server logs."
      : dashboard.wixBlogStatus?.installed
        ? "Wix Blog is installed on this site."
        : "Wix’s app-instance list did not include the Wix Blog ID. Check the diagnostic details below before reinstalling Blog.";
  const blogStatusDot =
    !dashboard.wixBlogStatusLoading &&
    !dashboard.wixBlogStatusError &&
    dashboard.wixBlogStatus?.installed
      ? styles.statusReady
      : styles.statusPending;
  const blogInventoryDiagnostic = dashboard.wixBlogStatus && !dashboard.wixBlogStatus.installed
    ? [
        dashboard.wixBlogStatus.siteId ? "Site ID: " + dashboard.wixBlogStatus.siteId : null,
        dashboard.wixBlogStatus.instanceId
          ? "App instance: " + dashboard.wixBlogStatus.instanceId
          : null,
        "Expected Wix Blog ID: " +
          (dashboard.wixBlogStatus.expectedBlogAppId ?? "not returned"),
        "IDs reported by Wix: " + (dashboard.wixBlogStatus.installedApps?.length
          ? dashboard.wixBlogStatus.installedApps.join(", ")
          : "(empty list)"),
      ].filter(Boolean).join(" · ")
    : "";

  return (
    <WixDesignSystemProvider>
      <Page>
        <Page.Header
          title="AI Blog Generator"
          subtitle="Manage member access, site instructions, and Wix AI credits."
        />
        <Page.Content>
          <main className={styles.dashboard} aria-label="AI Blog Generator dashboard">
            <section className={styles.intro}>
              <p className={styles.eyebrow}>WORKSPACE OVERVIEW</p>
              <h2 className={styles.headline}>Blog workflow settings</h2>
              <p className={styles.introCopy}>
                Approve members, set site instructions, and check credits. Members can generate and edit articles before saving unpublished Wix Blog drafts.
              </p>
            </section>

            <SetupStatusPanel
              setupPending={setupPending}
              setupReady={setupReady}
              setupStatusLabel={setupStatusLabel}
              membersLoading={dashboard.membersLoading}
              membersError={dashboard.membersError}
              creditsLoading={dashboard.creditsLoading}
              creditsError={dashboard.creditsError}
              accessStorageAvailable={dashboard.accessStorageAvailable}
              blogStatusCopy={blogStatusCopy}
              blogStatusDot={blogStatusDot}
              onRecheck={dashboard.recheckSetup}
            />

            <SummaryCards
              accessStorageAvailable={dashboard.accessStorageAvailable}
              wixBlogStatus={dashboard.wixBlogStatus}
              wixBlogStatusLoading={dashboard.wixBlogStatusLoading}
              wixBlogStatusError={dashboard.wixBlogStatusError}
              blogStatusLabel={blogStatusLabel}
              blogStatusDot={blogStatusDot}
              blogInventoryDiagnostic={blogInventoryDiagnostic}
            />

            <CreditsPanel
              credits={dashboard.credits}
              loading={dashboard.creditsLoading}
              error={dashboard.creditsError}
              onRefresh={() => void dashboard.loadCredits()}
            />

            <SiteContextPanel />

            <MemberAccessPanel
              members={dashboard.members}
              loading={dashboard.membersLoading}
              error={dashboard.membersError}
              memberSearch={dashboard.memberSearch}
              onSearchChange={dashboard.setMemberSearch}
              activeSearch={dashboard.activeSearch}
              offset={dashboard.offset}
              totalMembers={dashboard.totalMembers}
              hasMore={dashboard.hasMore}
              accessStorageAvailable={dashboard.accessStorageAvailable}
              updatingMemberId={dashboard.updatingMemberId}
              onSearch={dashboard.submitSearch}
              onClearSearch={() => {
                dashboard.setMemberSearch("");
                void dashboard.loadMembers(0, "");
              }}
              onRefresh={() => void dashboard.loadMembers(dashboard.offset, dashboard.activeSearch)}
              onPageChange={(nextOffset) => {
                void dashboard.loadMembers(nextOffset, dashboard.activeSearch);
              }}
              onChangeAccess={(member) => {
                void dashboard.changeAccess(member);
              }}
            />

            <p className={styles.footerNote}>
              Approval is stored per Wix site installation. Site-member routes validate the signed-in member on the server.
              Blog articles are saved as unpublished drafts only after an explicit member action.
            </p>
          </main>
        </Page.Content>
      </Page>
    </WixDesignSystemProvider>
  );
}
