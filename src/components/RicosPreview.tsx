import { useCallback, useEffect, useMemo, useState, type ReactElement } from "react";
import type { RicosViewerProps } from "@wix/ricos/viewer";
import type { HTMLData } from "@wix/auto_sdk_blog_draft-posts";
import type { RicosNode } from "../lib/article-document";
import { htmlPreviewFrame } from "../lib/html-preview";
import "@wix/ricos/css/all-plugins-viewer.css";
import "./ricos-preview.css";

const loadViewer = () => import("@wix/ricos/viewer").then(({ RicosViewer, quickStartViewerPlugins, pluginTextColorViewer, pluginTextHighlightViewer }) => {
  const colorPlugins = [pluginTextColorViewer(), pluginTextHighlightViewer()];
  const colorTypes = new Set(colorPlugins.map((plugin) => plugin.type));
  return {
    Viewer: RicosViewer,
    plugins: [...quickStartViewerPlugins().filter((plugin) => !colorTypes.has(plugin.type)), ...colorPlugins],
  };
});

let viewerModule: ReturnType<typeof loadViewer> | undefined;

type Navigation = { blockIds: Array<string | null>; onJump: (button: HTMLButtonElement, id: string) => void };

// The Wix HTML plugin uses a hosted iframe. Render local HTML directly in a
// frame so the editor can display it even without the hosted iframe service.
const PreviewHtml = ({ node }: { node: unknown }) => {
  const data = (node as { htmlData?: HTMLData }).htmlData;
  const { srcDoc, src, width, height } = htmlPreviewFrame(data);
  if (!srcDoc && !src) return <p>HTML content is empty.</p>;
  return <div className="ricos-preview-html">
    <iframe title="HTML embed preview" srcDoc={srcDoc} src={src}
      sandbox="allow-scripts" width={width} height={height}
      style={{ display: "block", width, maxWidth: "100%", height, minHeight: height, border: 0 }}/>
  </div>;
};

const previewSegments = (nodes: RicosNode[]) => {
  const segments: Array<{ html: boolean; nodes: RicosNode[] }> = [];
  for (const node of nodes) {
    const html = node.type === "HTML";
    const last = segments[segments.length - 1];
    if (!html && last && !last.html) last.nodes.push(node);
    else segments.push({ html, nodes: [node] });
  }
  return segments;
};

const JumpButton = ({ id, onJump }: { id: string; onJump: Navigation["onJump"] }) =>
  <button type="button" aria-label="Jump to block in editor" title="Jump to block in editor"
    className="absolute left-[-24px] top-1/2 -translate-y-1/2 bg-blue-700 px-1 text-xs leading-6 text-white opacity-60 hover:opacity-100 focus:opacity-100"
    style={{ width: 22, clipPath: "polygon(35% 0, 100% 0, 100% 100%, 35% 100%, 0 50%)" }}
    onClick={(event) => onJump(event.currentTarget, id)}>◀</button>;

export const RicosPreview = ({ content, isMobile = false, navigation }: {
  content: { nodes: RicosNode[] }; isMobile?: boolean; navigation?: Navigation;
}) => {
  const [viewer, setViewer] = useState<Awaited<ReturnType<typeof loadViewer>> | null>(null);
  const [failed, setFailed] = useState(false);
  const segments = useMemo(() => previewSegments(content.nodes), [content]);
  useEffect(() => {
    let active = true;
    viewerModule ??= loadViewer();
    void viewerModule.then((loaded) => {
      if (active) setViewer(loaded);
    }).catch((error: unknown) => {
      if (import.meta.env.DEV) console.error("Could not load the Wix Ricos viewer.", error);
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, []);
  useEffect(() => { setFailed(false); }, [content]);
  const onViewerError = useCallback((error: unknown) => {
    if (import.meta.env.DEV) console.error("The Wix Ricos viewer failed.", error);
    queueMicrotask(() => setFailed(true));
  }, []);
  const plugins = useMemo(() => {
    if (!viewer) return [];
    const imageLayoutPlugin = {
      type: "previewImageLayout", config: {}, nodeViewDecorators: [{
        rule: (node: RicosNode) => node.type === "IMAGE",
        decorate: ({ node, element }: { node: RicosNode; element?: ReactElement }) => {
          if (!element) return <></>;
          const container = node.imageData?.containerData as { width?: { custom?: string } } | undefined;
          const width = Number(container?.width?.custom);
          const maxWidth = Number.isFinite(width) && width > 0 ? width : undefined;
          return <div className="ricos-preview-image" style={{ maxWidth }}>{element}</div>;
        },
      }],
    };
    const withImages = [...viewer.plugins, imageLayoutPlugin];
    if (!navigation) return withImages as NonNullable<RicosViewerProps["plugins"]>;
    const navigationPlugin = {
      type: "previewNavigation", config: {}, nodeViewDecorators: [{
        rule: () => true,
        decorate: ({ node, element, isRoot }: { node: unknown; element?: ReactElement; isRoot: boolean }) => {
          const index = isRoot ? content.nodes.findIndex((candidate) => candidate.id === (node as RicosNode).id) : -1;
          const id = navigation.blockIds[index];
          if (!id || !element) return element ?? <></>;
          return <div className="relative flow-root">
            <button type="button" aria-label="Jump to block in editor" title="Jump to block in editor"
              className="absolute left-[-24px] top-1/2 -translate-y-1/2 bg-blue-700 px-1 text-xs leading-6 text-white opacity-60 hover:opacity-100 focus:opacity-100"
              style={{ width: 22, clipPath: "polygon(35% 0, 100% 0, 100% 100%, 35% 100%, 0 50%)" }}
              onClick={(event) => navigation.onJump(event.currentTarget, id)}>◀</button>{element}
          </div>;
        },
      }],
    };
    return [...withImages, navigationPlugin] as NonNullable<RicosViewerProps["plugins"]>;
  }, [viewer, navigation, content]);
  return <div data-ricos-preview="">{segments.map((segment) => {
    const first = segment.nodes[0]!;
    if (segment.html) {
      const index = content.nodes.indexOf(first);
      const id = navigation?.blockIds[index];
      return <div key={first.id ?? index} className="relative flow-root">
        {id && navigation && <JumpButton id={id} onJump={navigation.onJump}/>}
        <PreviewHtml node={first}/>
      </div>;
    }
    const key = first.id ?? content.nodes.indexOf(first);
    if (failed) return <p key={key} role="alert">The Wix content preview could not be rendered.</p>;
    if (!viewer) return <p key={key} role="status">Loading content preview…</p>;
    const Viewer = viewer.Viewer;
    return <Viewer key={key} content={{ nodes: segment.nodes } as NonNullable<RicosViewerProps["content"]>} plugins={plugins}
      isMobile={isMobile} shouldNormalizeRichContent={false} onError={onViewerError}/>;
  })}</div>;
};
