import { type RefObject, useEffect } from "react";
import { useTheme } from "../contexts/ThemeContext";
import type { OutlineEntry } from "./RecordPage";

/**
 * Renders an HTML document (a self-contained page, "artifact") in a sandboxed iframe that scrolls on its own.
 * The sandbox has no allow-same-origin, so the page cannot touch the Backlog UI, its cookies or its API.
 * Scripts are allowed so interactive studies work.
 *
 * The appended script does two things the sandbox cannot do from outside:
 * - A srcdoc page resolves relative links against the Backlog app's `<base href="/">`, so a menu link like
 *   `#summary` would load the app inside the frame. The script scrolls to the target instead.
 * - It scrolls to a heading when the outline asks, see {@link htmlOutline}.
 * - It sets `data-theme` on the page's root element to Backlog's light or dark theme, so a page that styles
 *   `:root[data-theme="dark"]` follows the app.
 */
const FRAME_SCRIPT = `<script>
addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();var id=decodeURIComponent(a.getAttribute("href").slice(1));var t=id?document.getElementById(id):document.documentElement;if(t)t.scrollIntoView()});
addEventListener("message",function(e){var m=e.data&&e.data.scrollToHeading;if(!m)return;var seen=0;var all=document.querySelectorAll("h1,h2,h3,h4,h5,h6");for(var i=0;i<all.length;i++){if(all[i].textContent.replace(/\\s+/g," ").trim()===m.label&&seen++===m.occurrence){all[i].scrollIntoView();return}}});
addEventListener("message",function(e){var t=e.data&&e.data.theme;if(t)document.documentElement.setAttribute("data-theme",t)});
</script>`;

const HEADING_SELECTOR = "h1,h2,h3,h4,h5,h6";

/**
 * "On this page" entries for an HTML document: its top two heading levels, like the outline of a Markdown
 * document. The document is parsed without running it. Selecting an entry asks the frame to scroll to the
 * heading with the same text, counting repeats, so headings that the page builds itself do not shift the match.
 */
export function htmlOutline(html: string, frame: { current: HTMLIFrameElement | null }): OutlineEntry[] {
	const headings = Array.from(new DOMParser().parseFromString(html, "text/html").querySelectorAll(HEADING_SELECTOR));
	const firstLevel = Math.min(...headings.map((heading) => Number(heading.tagName.slice(1))));
	const seen = new Map<string, number>();
	return headings.flatMap((heading) => {
		const level = Number(heading.tagName.slice(1));
		const label = heading.textContent?.replace(/\s+/g, " ").trim();
		if (!label) return [];
		const occurrence = seen.get(label) ?? 0;
		seen.set(label, occurrence + 1);
		if (level > firstLevel + 1) return [];
		return {
			label,
			level,
			onSelect: () => frame.current?.contentWindow?.postMessage({ scrollToHeading: { label, occurrence } }, "*"),
		};
	});
}

/**
 * The `<meta name="backlog:...">` tags of an HTML document, shown as properties. The name after `backlog:` is the label.
 */
export function htmlMetadata(html: string): { name: string; value: string }[] {
	const metas = new DOMParser().parseFromString(html, "text/html").querySelectorAll('meta[name^="backlog:"]');
	return Array.from(metas, (meta) => ({
		name: (meta.getAttribute("name") ?? "").slice("backlog:".length),
		value: meta.getAttribute("content") ?? "",
	})).filter((entry) => entry.name && entry.value);
}

export default function HtmlEmbed({
	html,
	title,
	frameRef,
}: {
	html: string;
	title: string;
	frameRef: RefObject<HTMLIFrameElement | null>;
}) {
	const { theme } = useTheme();
	const sendTheme = () => frameRef.current?.contentWindow?.postMessage({ theme }, "*");
	// biome-ignore lint/correctness/useExhaustiveDependencies: the frame is told again whenever the theme changes
	useEffect(sendTheme, [theme]);
	return (
		<iframe
			ref={frameRef}
			title={title}
			onLoad={sendTheme}
			sandbox="allow-scripts allow-popups"
			srcDoc={html + FRAME_SCRIPT}
			className="block h-[80vh] min-h-96 w-full rounded-control border border-line bg-white @3xl:h-auto @3xl:min-h-0 @3xl:flex-1"
		/>
	);
}
