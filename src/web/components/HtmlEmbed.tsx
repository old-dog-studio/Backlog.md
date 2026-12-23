import { type ComponentProps, useEffect, useRef, useState } from "react";

/**
 * Renders a self-contained HTML page (an "artifact") in a sandboxed iframe.
 * The sandbox has no allow-same-origin, so the page cannot touch the Backlog UI, its cookies or its API.
 * Scripts are allowed so interactive studies work. A tiny script appended to the page reports its height.
 */
const HEIGHT_REPORTER = `<script>(function(){function s(){parent.postMessage({htmlEmbedHeight:document.documentElement.scrollHeight},"*")}new ResizeObserver(s).observe(document.documentElement);addEventListener("load",s)})()</script>`;

export function HtmlEmbed({ html }: { html: string }) {
	const ref = useRef<HTMLIFrameElement>(null);
	const [height, setHeight] = useState(480);
	useEffect(() => {
		const onMessage = (event: MessageEvent) => {
			if (event.source !== ref.current?.contentWindow) return;
			const value = (event.data as { htmlEmbedHeight?: number } | null)?.htmlEmbedHeight;
			if (typeof value === "number" && value > 0) setHeight(Math.min(Math.ceil(value), 20000));
		};
		window.addEventListener("message", onMessage);
		return () => window.removeEventListener("message", onMessage);
	}, []);
	return (
		<iframe
			ref={ref}
			title="html-embed"
			sandbox="allow-scripts allow-popups"
			srcDoc={html + HEIGHT_REPORTER}
			style={{ width: "100%", height, border: "1px solid var(--color-line, #ccc)", borderRadius: 8, background: "#fff" }}
		/>
	);
}

type HastNode = { type?: string; value?: string; tagName?: string; properties?: { className?: string[] }; children?: HastNode[] };

function nodeText(node: HastNode | undefined): string {
	if (!node) return "";
	if (node.type === "text") return node.value ?? "";
	return (node.children ?? []).map(nodeText).join("");
}

/** A fenced block with the language `html-embed` becomes an isolated iframe; any other block stays a normal <pre>. */
export function EmbedAwarePre({ node, ...props }: ComponentProps<"pre"> & { node?: HastNode }) {
	const code = node?.children?.find((child) => child.tagName === "code");
	const isEmbed = code?.properties?.className?.some((name) => name === "language-html-embed");
	if (isEmbed) return <HtmlEmbed html={nodeText(code)} />;
	return <pre {...props} />;
}
