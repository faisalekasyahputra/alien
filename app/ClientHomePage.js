"use client";
import Script from "next/script";
import { useProjectConfig } from "../lib/useProjectConfig";
import { useEffect, useState } from "react";

export default function ClientHomePage({
	initialHtml,
	runtimeConfig,
	importMap,
}) {
	const { config } = useProjectConfig();
	const [html, setHtml] = useState(initialHtml);

	useEffect(() => {
		if (config && typeof window !== "undefined") {
			console.log("[DEBUG] Syncing data from Supabase:", config);

			// Update runtime config dynamically
			window.__APP_CONFIG__ = {
				...window.__APP_CONFIG__,
				tokenAddress: config.contract_address,
				pairAddress: config.dexscreener_url || "",
			};

			// Dispatch event for data.js to pick up
			window.dispatchEvent(
				new CustomEvent("tokenAddressUpdated", {
					detail: { address: config.contract_address },
				}),
			);

			// Update Social Links and CA in the legacy HTML DOM manually
			const updateLinks = () => {
				const twitterLinks = document.querySelectorAll(
					'a[href*="twitter.com"], .desktop-icon[onclick*="twitter.com"], #dock-btn-x',
				);
				twitterLinks.forEach((link) => {
					if (link.tagName === "A") {
						link.href = config.twitter_url;
					} else {
						link.setAttribute(
							"onclick",
							`window.open('${config.twitter_url}', '_blank')`,
						);
					}
				});

				// Update Community button
				const communityBtn = document.getElementById("dock-btn-community");
				if (communityBtn && config.community_url) {
					communityBtn.setAttribute("onclick", `window.open('${config.community_url}', '_blank')`);
				}

				const buyLinks = document.querySelectorAll(
					'a[href*="pump.fun"], [onclick*="pump.fun"], #dock-btn-buy',
				);
				console.log(`[DEBUG] Found ${buyLinks.length} buy links to update`);
				buyLinks.forEach((link) => {
					const platform = (config.buy_platform || "pumpfun").toLowerCase();
					let buyUrl = platform;

					if (platform.includes("pump")) {
						buyUrl = config.contract_address
							? `https://pump.fun/coin/${config.contract_address}`
							: "https://pump.fun/board";
					} else if (platform.includes("jup")) {
						buyUrl = config.contract_address
							? `https://jup.ag/swap/SOL-${config.contract_address}`
							: "https://jup.ag";
					} else if (platform.includes("ray")) {
						buyUrl = config.contract_address
							? `https://raydium.io/swap/?inputMint=sol&outputMint=${config.contract_address}`
							: "https://raydium.io";
					} else if (platform.includes("moon")) {
						buyUrl = config.contract_address
							? `https://moonshot.buy/${config.contract_address}`
							: "https://moonshot.buy";
					} else if (platform.includes("dex")) {
						buyUrl = config.dexscreener_url || "https://dexscreener.com";
					}

					if (link.tagName === "A") {
						link.href = buyUrl;
					} else {
						link.setAttribute("onclick", `window.open('${buyUrl}', '_blank')`);
					}
				});

				// Update CA display
				const caBox = document.getElementById("ca-box-address");
				if (caBox && config.contract_address) {
					caBox.textContent = config.contract_address;
					// Force update visibility if it was hidden
					caBox.style.display = "none"; // Keep it hidden if it's supposed to be toggled, or show it?
					// In legacy-body.html it's display:none but maybe it's used for copying.
				}

				// Update UI Name elements
				if (config.title) {
					const bgTitle = document.querySelector(".bg-title");
					if (bgTitle) bgTitle.textContent = config.title;
					
					const clayName = document.querySelector(".clay-name");
					if (clayName) clayName.textContent = config.title;

					const modalTitle = document.querySelector("#info-panel h2");
					if (modalTitle) modalTitle.innerHTML = `Meet ${config.title}!`;
				}
			};

			const updateTwitterEmbed = () => {
				const panelContent = document.querySelector(
					"#twitter-panel .xp-content",
				);

				const targetUrl = config.twitter_url;
				
				if (targetUrl && panelContent) {
					// Extract handle from URL, fallback to default handle
					const handleMatch = targetUrl.match(
						/(?:twitter\.com|x\.com)\/([^\/?]+)/,
					);
					const handle = handleMatch ? handleMatch[1] : targetUrl.replace('@', ''); // Assuming it might just be a handle string

					panelContent.innerHTML = `<a class="twitter-timeline" data-theme="light" data-tweet-limit="3" href="https://twitter.com/${handle}">Posts by @${handle}</a>`;

					// If Twitter widget script is already loaded, tell it to scan the DOM again
					if (window.twttr && window.twttr.widgets) {
						window.twttr.widgets.load(panelContent);
					}
				}
			};

			// Update Document Title
			if (config.title) {
				document.title = config.title;
			} else {
				document.title = "SNOOT";
			}

			// Run immediately and also after a short delay to ensure DOM is ready
			updateLinks();
			updateTwitterEmbed();
			setTimeout(() => {
				updateLinks();
				updateTwitterEmbed();
			}, 1000);
		}
	}, [config]);

	return (
		<>
			<main
				dangerouslySetInnerHTML={{ __html: html }}
				suppressHydrationWarning
			/>
			<Script
				id="legacy-runtime-config"
				strategy="beforeInteractive"
				dangerouslySetInnerHTML={{
					__html: `window.__APP_CONFIG__ = ${runtimeConfig};`,
				}}
			/>
			<Script
				id="legacy-importmap"
				type="importmap"
				strategy="beforeInteractive"
				dangerouslySetInnerHTML={{ __html: importMap }}
			/>
			<Script
				id="legacy-main"
				src="/js/main.js?v=20241225-01"
				type="module"
				strategy="afterInteractive"
			/>
			<Script
				id="twitter-widget"
				src="https://platform.twitter.com/widgets.js"
				strategy="lazyOnload"
				onLoad={() => {
					const panelContent = document.querySelector(
						"#twitter-panel .xp-content",
					);
					if (window.twttr && window.twttr.widgets && panelContent) {
						window.twttr.widgets.load(panelContent);
					}
				}}
			/>
		</>
	);
}
