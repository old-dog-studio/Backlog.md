/**
 * Renders an HTML document (a self-contained page, "artifact") in a sandboxed iframe that scrolls on its own.
 * The sandbox has no allow-same-origin, so the page cannot touch the Backlog UI, its cookies or its API.
 * Scripts are allowed so interactive studies work.
 *
 * A srcdoc page resolves relative links against the Backlog app's `<base href="/">`, so a menu link like
 * `#summary` would load the app inside the frame. The appended script scrolls to the target instead.
 */
const ANCHOR_LINKS = `<script>addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();var id=decodeURIComponent(a.getAttribute("href").slice(1));var t=id?document.getElementById(id):document.documentElement;if(t)t.scrollIntoView()})</script>`;

export default function HtmlEmbed({ html, title }: { html: string; title: string }) {
	return (
		<iframe
			title={title}
			sandbox="allow-scripts allow-popups"
			srcDoc={html + ANCHOR_LINKS}
			className="block h-[80vh] min-h-96 w-full rounded-control border border-line bg-white"
		/>
	);
}
