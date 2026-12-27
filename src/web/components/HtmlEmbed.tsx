import { useEffect, useRef, useState } from "react";

/**
 * Renders an HTML document (a self-contained page, "artifact") in a sandboxed iframe.
 * The sandbox has no allow-same-origin, so the page cannot touch the Backlog UI, its cookies or its API.
 * Scripts are allowed so interactive studies work. A tiny script appended to the page reports its height.
 */
const HEIGHT_REPORTER = `<script>(function(){function s(){parent.postMessage({htmlEmbedHeight:document.documentElement.scrollHeight},"*")}new ResizeObserver(s).observe(document.documentElement);addEventListener("load",s)})()</script>`;

export default function HtmlEmbed({ html, title }: { html: string; title: string }) {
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
			title={title}
			sandbox="allow-scripts allow-popups"
			srcDoc={html + HEIGHT_REPORTER}
			style={{ width: "100%", height, border: "1px solid var(--color-line, #ccc)", borderRadius: 8, background: "#fff" }}
		/>
	);
}
